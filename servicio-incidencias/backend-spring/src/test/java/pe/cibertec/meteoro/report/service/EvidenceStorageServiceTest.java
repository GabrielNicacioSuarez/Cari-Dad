package pe.cibertec.meteoro.report.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.server.ResponseStatusException;
import pe.cibertec.meteoro.report.domain.IncidentEvidence;
import pe.cibertec.meteoro.report.repository.IncidentEvidenceRepository;
import pe.cibertec.meteoro.report.repository.IncidentReportRepository;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class EvidenceStorageServiceTest {

    @TempDir
    Path storageDirectory;

    @Mock
    private IncidentReportRepository reports;

    @Mock
    private IncidentEvidenceRepository evidences;

    private UUID reportId;
    private EvidenceStorageService service;

    @BeforeEach
    void setUp() {
        reportId = UUID.randomUUID();
        service = new EvidenceStorageService(reports, evidences, storageDirectory.toString());
    }

    @Test
    void storesDecodedPngWithGeneratedKeyAndSanitizedFilename() throws Exception {
        when(reports.existsById(reportId)).thenReturn(true);
        when(reports.lockExistingReport(reportId)).thenReturn(Optional.of(reportId));
        when(evidences.countByReportId(reportId)).thenReturn(0);

        var file = new MockMultipartFile(
                "file",
                "C:\\private\\lluvia.png",
                "text/plain",
                pngBytes()
        );

        var metadata = service.store(reportId, file);

        assertEquals("lluvia.png", metadata.originalFilename());
        assertEquals("image/png", metadata.contentType());
        var captor = ArgumentCaptor.forClass(IncidentEvidence.class);
        verify(evidences).save(captor.capture());
        IncidentEvidence stored = captor.getValue();
        assertEquals(reportId, stored.reportId());
        assertTrue(stored.storageKey().startsWith(reportId + "/"));
        assertTrue(stored.storageKey().endsWith(".png"));
        Path storedFile = storageDirectory.resolve(stored.storageKey());
        assertTrue(Files.exists(storedFile));
        assertNotNull(ImageIO.read(storedFile.toFile()));
    }

    @Test
    void rejectsAnUnsupportedFileEvenWhenTheBrowserClaimsItIsPng() throws Exception {
        when(reports.existsById(reportId)).thenReturn(true);
        when(reports.lockExistingReport(reportId)).thenReturn(Optional.of(reportId));
        when(evidences.countByReportId(reportId)).thenReturn(0);

        var file = new MockMultipartFile("file", "fake.png", "image/png", "<svg></svg>".getBytes());

        assertThrows(ResponseStatusException.class, () -> service.store(reportId, file));
        verify(evidences, never()).save(any());
    }

    @Test
    void refusesMoreThanFiveFilesForOneReport() {
        when(reports.existsById(reportId)).thenReturn(true);
        when(reports.lockExistingReport(reportId)).thenReturn(Optional.of(reportId));
        when(evidences.countByReportId(reportId)).thenReturn(5);

        var file = new MockMultipartFile("file", "photo.png", "image/png", new byte[]{1});

        var error = assertThrows(ResponseStatusException.class, () -> service.store(reportId, file));
        assertEquals(409, error.getStatusCode().value());
        verify(evidences, never()).save(any());
    }

    @Test
    void refusesFilesLargerThanFiveMegabytes() {
        byte[] oversized = new byte[(int) EvidenceStorageService.MAX_FILE_BYTES + 1];
        var file = new MockMultipartFile("file", "large.png", "image/png", oversized);

        var error = assertThrows(ResponseStatusException.class, () -> service.store(reportId, file));
        assertEquals(413, error.getStatusCode().value());
        verifyNoInteractions(reports, evidences);
    }

    @Test
    void refusesEvidenceForUnknownReport() {
        when(reports.existsById(reportId)).thenReturn(false);
        var file = new MockMultipartFile("file", "photo.png", "image/png", new byte[]{1});

        var error = assertThrows(ResponseStatusException.class, () -> service.store(reportId, file));
        assertEquals(404, error.getStatusCode().value());
        verify(evidences, never()).save(any());
    }

    private byte[] pngBytes() throws Exception {
        BufferedImage image = new BufferedImage(4, 4, BufferedImage.TYPE_INT_RGB);
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        assertTrue(ImageIO.write(image, "png", output));
        return output.toByteArray();
    }
}
