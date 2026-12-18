package pe.cibertec.prevencion;

import java.nio.charset.StandardCharsets;
import java.util.*;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/ciudadano")
class CiudadanoApi {
    private static final String SESSION_USER_ID = "caridad.ciudadano.id";
    private static final String SESSION_USER_EMAIL = "caridad.ciudadano.email";
    private static final String SESSION_USER_NAME = "caridad.ciudadano.name";
    private static final Set<String> BLOOD_TYPES = Set.of("", "O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-");

    private final CiudadanoStore store;
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
    private final String dummyHash = encoder.encode("caridad-dummy-check");

    CiudadanoApi(CiudadanoStore store) {
        this.store = store;
    }

    record AuthRequest(String email, String password, String displayName) {}

    record SosCardRequest(
        String fullName,
        String dni,
        String bloodType,
        String contactName,
        String contactPhone,
        String medicalNotes,
        String addressRef,
        String qrMode
    ) {}

    private static ResponseEntity<Object> json(HttpStatus status, Map<String, Object> body) {
        return ResponseEntity.status(status).header("Cache-Control", "no-store").body((Object) body);
    }

    private static ResponseEntity<Object> err(HttpStatus status, String message) {
        return json(status, Map.of("error", message));
    }

    private static String clean(String value, int max) {
        if (value == null) return "";
        String t = value.trim();
        if (t.indexOf(0) >= 0 || t.length() > max) {
            throw new IllegalArgumentException("Un campo supera el tamaño permitido (" + max + " caracteres).");
        }
        return t;
    }

    private static String normalizeEmail(String email) {
        String e = clean(email, 254).toLowerCase(Locale.ROOT);
        if (!e.matches("[^@\\s]+@[^@\\s]+\\.[^@\\s]+")) {
            throw new IllegalArgumentException("Ingresa un correo electrónico válido.");
        }
        return e;
    }

    private static String requirePassword(String password) {
        if (password == null || password.length() < 8) {
            throw new IllegalArgumentException("La contraseña debe tener al menos 8 caracteres.");
        }
        if (password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new IllegalArgumentException("La contraseña no debe superar los 72 bytes.");
        }
        return password;
    }

    private static String requireCardId(String id) {
        String cleaned = clean(id, 36);
        if (cleaned.isEmpty() || !cleaned.matches("[a-zA-Z0-9\\-]+")) {
            throw new IllegalArgumentException("Identificador de tarjeta no válido.");
        }
        return cleaned;
    }

    private static CiudadanoStore.SosCard validateCard(SosCardRequest payload) {
        String dni = clean(payload.dni(), 8);
        if (!dni.isEmpty() && !dni.matches("\\d{1,8}")) {
            throw new IllegalArgumentException("El DNI debe contener solo números (hasta 8 dígitos).");
        }
        String blood = clean(payload.bloodType(), 4).toUpperCase(Locale.ROOT);
        if (!BLOOD_TYPES.contains(blood)) {
            throw new IllegalArgumentException("Grupo sanguíneo no válido.");
        }
        String contactPhone = clean(payload.contactPhone(), 30);
        if (!contactPhone.isEmpty() && !contactPhone.matches("[0-9+()\\-\\s#]{1,30}")) {
            throw new IllegalArgumentException("Ingresa un teléfono válido (solo números, +, -, paréntesis o espacios).");
        }
        String qrMode = clean(payload.qrMode(), 10).toLowerCase(Locale.ROOT);
        if (qrMode.isEmpty()) qrMode = "vcard";
        if (!qrMode.equals("vcard") && !qrMode.equals("gps")) {
            throw new IllegalArgumentException("Modo de QR no válido.");
        }
        return new CiudadanoStore.SosCard(
            "",
            clean(payload.fullName(), 120),
            dni,
            blood,
            clean(payload.contactName(), 100),
            contactPhone,
            clean(payload.medicalNotes(), 240),
            clean(payload.addressRef(), 200),
            qrMode,
            0L,
            0L
        );
    }

    private static Map<String, Object> sessionPayload(
            boolean enabled,
            String userId,
            String email,
            String name,
            List<CiudadanoStore.SosCard> cards,
            CsrfToken csrf) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("enabled", enabled);
        boolean auth = enabled && userId != null && !userId.isBlank();
        body.put("authenticated", auth);
        body.put("maxCards", CiudadanoStore.MAX_CARDS_PER_USER);
        if (auth) {
            Map<String, Object> user = new LinkedHashMap<>();
            user.put("id", userId);
            user.put("email", email);
            user.put("displayName", name == null ? "" : name);
            body.put("user", user);
            List<CiudadanoStore.SosCard> safeCards = cards == null ? List.of() : cards;
            body.put("cards", safeCards);
            body.put("card", safeCards.isEmpty() ? null : safeCards.get(0));
        } else {
            body.put("user", null);
            body.put("cards", List.of());
            body.put("card", null);
        }
        body.put("token", csrf.getToken());
        return body;
    }

    private static String currentUserId(HttpServletRequest req) {
        HttpSession session = req.getSession(false);
        if (session == null) return null;
        Object id = session.getAttribute(SESSION_USER_ID);
        return (id instanceof String s && !s.isBlank()) ? s : null;
    }

    private static void clearSession(HttpServletRequest req) {
        HttpSession session = req.getSession(false);
        if (session != null) {
            session.removeAttribute(SESSION_USER_ID);
            session.removeAttribute(SESSION_USER_EMAIL);
            session.removeAttribute(SESSION_USER_NAME);
        }
    }

    private void attachSession(HttpServletRequest req, CiudadanoStore.UserRow user) {
        HttpSession session = req.getSession(true);
        req.changeSessionId();
        session.setAttribute(SESSION_USER_ID, user.id());
        session.setAttribute(SESSION_USER_EMAIL, user.email());
        session.setAttribute(SESSION_USER_NAME, user.displayName());
    }

    @GetMapping("/sesion")
    ResponseEntity<Object> session(HttpServletRequest req, CsrfToken csrf) {
        if (!store.ready()) {
            return json(HttpStatus.OK, sessionPayload(false, null, null, null, List.of(), csrf));
        }
        String userId = currentUserId(req);
        if (userId == null) {
            return json(HttpStatus.OK, sessionPayload(true, null, null, null, List.of(), csrf));
        }
        var userOpt = store.findUserById(userId);
        if (userOpt.isEmpty()) {
            clearSession(req);
            return json(HttpStatus.OK, sessionPayload(true, null, null, null, List.of(), csrf));
        }
        var user = userOpt.get();
        return json(HttpStatus.OK, sessionPayload(true, user.id(), user.email(), user.displayName(), store.listCards(user.id()), csrf));
    }

    @PostMapping("/registro")
    ResponseEntity<Object> register(
            @RequestBody AuthRequest reqBody, HttpServletRequest req, CsrfToken csrf) {
        if (!store.ready()) {
            return err(HttpStatus.SERVICE_UNAVAILABLE,
                "Base de datos no disponible. Puedes usar y descargar tu tarjeta SOS sin cuenta.");
        }
        try {
            String email = normalizeEmail(reqBody.email());
            String password = requirePassword(reqBody.password());
            String displayName = clean(reqBody.displayName(), 80);
            if (store.findUserByEmail(email).isPresent()) {
                return err(HttpStatus.CONFLICT, "Ya existe una cuenta registrada con ese correo.");
            }
            var user = store.createUser(email, encoder.encode(password), displayName);
            attachSession(req, user);
            return json(HttpStatus.CREATED, sessionPayload(true, user.id(), user.email(), user.displayName(), List.of(), csrf));
        } catch (DuplicateKeyException e) {
            return err(HttpStatus.CONFLICT, "Ya existe una cuenta registrada con ese correo.");
        } catch (IllegalArgumentException e) {
            return err(HttpStatus.BAD_REQUEST, e.getMessage());
        }
    }

    @PostMapping("/login")
    ResponseEntity<Object> login(
            @RequestBody AuthRequest reqBody, HttpServletRequest req, CsrfToken csrf) {
        if (!store.ready()) {
            return err(HttpStatus.SERVICE_UNAVAILABLE,
                "Base de datos no disponible. Puedes usar y descargar tu tarjeta SOS sin cuenta.");
        }
        String email;
        try {
            email = normalizeEmail(reqBody.email());
        } catch (IllegalArgumentException e) {
            return err(HttpStatus.BAD_REQUEST, e.getMessage());
        }
        String password = reqBody.password() == null ? "" : reqBody.password();
        var userOpt = store.findUserByEmail(email);
        if (userOpt.isEmpty()) {
            encoder.matches(password, dummyHash);
            return err(HttpStatus.UNAUTHORIZED, "Correo o contraseña incorrectos.");
        }
        var user = userOpt.get();
        if (password.isEmpty() || !encoder.matches(password, user.passwordHash())) {
            return err(HttpStatus.UNAUTHORIZED, "Correo o contraseña incorrectos.");
        }
        attachSession(req, user);
        return json(HttpStatus.OK, sessionPayload(true, user.id(), user.email(), user.displayName(), store.listCards(user.id()), csrf));
    }

    @PostMapping("/logout")
    ResponseEntity<Object> logout(HttpServletRequest req, CsrfToken csrf) {
        clearSession(req);
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("ok", true);
        body.put("token", csrf.getToken());
        return json(HttpStatus.OK, body);
    }

    @PostMapping("/tarjetas")
    ResponseEntity<Object> createCard(@RequestBody SosCardRequest payload, HttpServletRequest req) {
        if (!store.ready()) {
            return err(HttpStatus.SERVICE_UNAVAILABLE, "Base de datos no disponible.");
        }
        String userId = currentUserId(req);
        if (userId == null) {
            return err(HttpStatus.UNAUTHORIZED, "Inicia sesión para guardar tu tarjeta SOS.");
        }
        try {
            var saved = store.createCard(userId, validateCard(payload));
            return json(HttpStatus.CREATED, Map.of("card", saved, "cards", store.listCards(userId)));
        } catch (CiudadanoStore.UserNotFoundException e) {
            clearSession(req);
            return err(HttpStatus.UNAUTHORIZED, "Tu sesión ya no es válida. Vuelve a iniciar sesión.");
        } catch (CiudadanoStore.CardLimitException e) {
            return err(HttpStatus.CONFLICT,
                "Ya alcanzaste el máximo de " + CiudadanoStore.MAX_CARDS_PER_USER
                + " tarjetas guardadas. Elimina una para agregar otra.");
        } catch (IllegalArgumentException e) {
            return err(HttpStatus.BAD_REQUEST, e.getMessage());
        }
    }

    @PutMapping("/tarjetas/{id}")
    ResponseEntity<Object> updateCard(
            @PathVariable String id, @RequestBody SosCardRequest payload, HttpServletRequest req) {
        if (!store.ready()) {
            return err(HttpStatus.SERVICE_UNAVAILABLE, "Base de datos no disponible.");
        }
        String userId = currentUserId(req);
        if (userId == null) {
            return err(HttpStatus.UNAUTHORIZED, "Inicia sesión para actualizar tu tarjeta SOS.");
        }
        try {
            String cardId = requireCardId(id);
            var updated = store.updateCard(userId, cardId, validateCard(payload));
            if (updated.isEmpty()) {
                return err(HttpStatus.NOT_FOUND, "No se encontró esa tarjeta en tu cuenta.");
            }
            return json(HttpStatus.OK, Map.of("card", updated.get(), "cards", store.listCards(userId)));
        } catch (IllegalArgumentException e) {
            return err(HttpStatus.BAD_REQUEST, e.getMessage());
        }
    }

    @DeleteMapping("/tarjetas/{id}")
    ResponseEntity<Object> deleteCard(@PathVariable String id, HttpServletRequest req) {
        if (!store.ready()) {
            return err(HttpStatus.SERVICE_UNAVAILABLE, "Base de datos no disponible.");
        }
        String userId = currentUserId(req);
        if (userId == null) {
            return err(HttpStatus.UNAUTHORIZED, "Inicia sesión para eliminar tu tarjeta guardada.");
        }
        try {
            String cardId = requireCardId(id);
            if (!store.deleteCard(userId, cardId)) {
                return err(HttpStatus.NOT_FOUND, "No se encontró esa tarjeta en tu cuenta.");
            }
            return json(HttpStatus.OK, Map.of("ok", true, "cards", store.listCards(userId)));
        } catch (IllegalArgumentException e) {
            return err(HttpStatus.BAD_REQUEST, e.getMessage());
        }
    }
}
