package pe.cibertec.meteoro.report.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import pe.cibertec.meteoro.report.domain.IncidentEvidence;
import pe.cibertec.meteoro.report.dto.EvidenceMetadata;
import pe.cibertec.meteoro.report.repository.IncidentEvidenceRepository;
import pe.cibertec.meteoro.report.repository.IncidentReportRepository;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.nio.file.attribute.PosixFileAttributeView;
import java.nio.file.attribute.PosixFilePermission;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.EnumSet;
import java.util.Iterator;
import java.util.List;
import java.util.UUID;

@Service
public class EvidenceStorageService {

    public static final int MAX_FILES_PER_REPORT = 5;
    public static final long MAX_FILE_BYTES = 5L * 1024L * 1024L;
    private static final long MAX_IMAGE_PIXELS = 20_000_000L;

    private final IncidentReportRepository reports;
    private final IncidentEvidenceRepository evidences;
    private final Path storageRoot;

    public EvidenceStorageService(
            IncidentReportRepository reports,
            IncidentEvidenceRepository evidences,
            @Value("${app.evidence.storage-dir:}") String configuredDirectory
    ) {
        this.reports = reports;
        this.evidences = evidences;
        String directory = configuredDirectory == null ? "" : configuredDirectory.trim();
        this.storageRoot = (directory.isEmpty()
                ? Path.of(System.getProperty("user.home"), "meteoro-evidence")
                : Path.of(directory)).toAbsolutePath().normalize();
    }

    @Transactional
    public EvidenceMetadata store(UUID reportId, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw badRequest("Selecciona una imagen para adjuntar.");
        }
        if (file.getSize() > MAX_FILE_BYTES) {
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE,
                    "Cada fotografía debe pesar como máximo 5 MB.");
        }
        if (!reports.existsById(reportId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe el reporte al que intentas adjuntar la imagen.");
        }

        // Serializa el recuento y la inserción por reporte para evitar superar el máximo con cargas simultáneas.
        jdbcLockReport(reportId);
        if (evidences.countByReportId(reportId) >= MAX_FILES_PER_REPORT) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Este reporte ya alcanzó el máximo de 5 fotografías.");
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No se pudo leer el archivo enviado.");
        }

        ImageData image = validateAndSanitizeImage(bytes);
        String contentType = image.contentType();
        byte[] sanitizedBytes = image.bytes();
        String originalFilename = sanitizeFilename(file.getOriginalFilename());
        UUID evidenceId = UUID.randomUUID();
        String extension = contentType.equals("image/png") ? ".png" : ".jpg";
        String storageKey = reportId + "/" + evidenceId + extension;
        Path destination = resolveStoragePath(storageKey);

        try {
            Files.createDirectories(storageRoot);
            restrictPermissions(storageRoot, true);
            Files.createDirectories(destination.getParent());
            restrictPermissions(destination.getParent(), true);
            Files.write(destination, sanitizedBytes, StandardOpenOption.CREATE_NEW, StandardOpenOption.WRITE);
            restrictPermissions(destination, false);
            IncidentEvidence evidence = new IncidentEvidence(
                    evidenceId,
                    reportId,
                    storageKey,
                    originalFilename,
                    contentType,
                    OffsetDateTime.now(ZoneOffset.UTC)
            );
            evidences.save(evidence);
            return toMetadata(evidence);
        } catch (IOException exception) {
            deleteQuietly(destination);
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "No se pudo guardar la fotografía en el almacenamiento.");
        } catch (RuntimeException exception) {
            deleteQuietly(destination);
            throw exception;
        }
    }

    @Transactional(readOnly = true)
    public List<EvidenceMetadata> listMetadata(UUID reportId) {
        return evidences.findAllByReportId(reportId).stream().map(this::toMetadata).toList();
    }

    @Transactional(readOnly = true)
    public EvidenceContent loadContent(UUID reportId, UUID evidenceId) {
        IncidentEvidence evidence = evidences.findByIdAndReportId(evidenceId, reportId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe esa fotografía para el reporte."));
        Path file = resolveStoragePath(evidence.storageKey());
        try {
            return new EvidenceContent(evidence.contentType(), Files.readAllBytes(file));
        } catch (IOException exception) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "El archivo de evidencia ya no está disponible.");
        }
    }

    private void jdbcLockReport(UUID reportId) {
        // El bloqueo de fila mantiene el límite de cinco archivos incluso con dos solicitudes paralelas.
        // SELECT FOR UPDATE debe ejecutarse dentro de la transacción de store().
        if (reports.lockExistingReport(reportId).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe el reporte al que intentas adjuntar la imagen.");
        }
    }

    private ImageData validateAndSanitizeImage(byte[] bytes) {
        String detectedType;
        if (bytes.length >= 8
                && (bytes[0] & 0xff) == 0x89
                && bytes[1] == 0x50 && bytes[2] == 0x4e && bytes[3] == 0x47
                && bytes[4] == 0x0d && bytes[5] == 0x0a && bytes[6] == 0x1a && bytes[7] == 0x0a) {
            detectedType = "image/png";
        } else if (bytes.length >= 3
                && (bytes[0] & 0xff) == 0xff && (bytes[1] & 0xff) == 0xd8 && (bytes[2] & 0xff) == 0xff) {
            detectedType = "image/jpeg";
        } else {
            throw badRequest("Formato no permitido. Adjunta una fotografía JPG o PNG.");
        }

        try (ImageInputStream input = ImageIO.createImageInputStream(new ByteArrayInputStream(bytes))) {
            if (input == null) throw badRequest("La imagen no tiene un formato válido.");
            Iterator<ImageReader> readers = ImageIO.getImageReaders(input);
            if (!readers.hasNext()) throw badRequest("No se pudo reconocer la imagen.");
            ImageReader reader = readers.next();
            try {
                reader.setInput(input, true, true);
                int width = reader.getWidth(0);
                int height = reader.getHeight(0);
                if (width < 1 || height < 1 || (long) width * height > MAX_IMAGE_PIXELS) {
                    throw badRequest("La fotografía supera las dimensiones permitidas (20 megapíxeles).");
                }
                BufferedImage decoded = reader.read(0);
                if (decoded == null) throw badRequest("La imagen está dañada o incompleta.");

                // Re-encodear solo los píxeles elimina EXIF y otros metadatos incrustados
                // (por ejemplo coordenadas GPS del teléfono) antes de guardar la evidencia.
                ByteArrayOutputStream output = new ByteArrayOutputStream();
                String format = detectedType.equals("image/png") ? "png" : "jpeg";
                if (!ImageIO.write(decoded, format, output)) {
                    throw badRequest("No se pudo normalizar la fotografía.");
                }
                byte[] sanitized = output.toByteArray();
                if (sanitized.length > MAX_FILE_BYTES) {
                    throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE,
                            "La fotografía normalizada supera el límite de 5 MB.");
                }
                return new ImageData(detectedType, sanitized);
            } finally {
                reader.dispose();
            }
        } catch (IOException exception) {
            throw badRequest("La imagen está dañada o incompleta.");
        }
    }

    private record ImageData(String contentType, byte[] bytes) {
    }

    private Path resolveStoragePath(String storageKey) {
        Path resolved = storageRoot.resolve(storageKey).normalize();
        if (!resolved.startsWith(storageRoot)) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "La referencia del archivo no es válida.");
        }
        return resolved;
    }

    private String sanitizeFilename(String filename) {
        if (filename == null || filename.isBlank()) return "fotografia";
        String leaf = filename.replace('\\', '/');
        leaf = leaf.substring(leaf.lastIndexOf('/') + 1);
        String safe = leaf.replaceAll("[\\p{Cntrl}]", "").trim();
        if (safe.isEmpty()) safe = "fotografia";
        return safe.length() > 255 ? safe.substring(0, 255) : safe;
    }

    private void restrictPermissions(Path path, boolean directory) throws IOException {
        if (Files.getFileAttributeView(path, PosixFileAttributeView.class) == null) {
            return; // Windows y otros sistemas usan sus ACL nativas.
        }
        var permissions = directory
                ? EnumSet.of(PosixFilePermission.OWNER_READ, PosixFilePermission.OWNER_WRITE, PosixFilePermission.OWNER_EXECUTE)
                : EnumSet.of(PosixFilePermission.OWNER_READ, PosixFilePermission.OWNER_WRITE);
        Files.setPosixFilePermissions(path, permissions);
    }

    private void deleteQuietly(Path path) {
        try {
            Files.deleteIfExists(path);
        } catch (IOException ignored) {
            // La referencia no se registra; el archivo huérfano puede limpiarse manualmente.
        }
    }

    private EvidenceMetadata toMetadata(IncidentEvidence evidence) {
        return new EvidenceMetadata(
                evidence.id(),
                evidence.originalFilename(),
                evidence.contentType(),
                evidence.uploadedAt()
        );
    }

    private ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    public record EvidenceContent(String contentType, byte[] bytes) {
    }
}
