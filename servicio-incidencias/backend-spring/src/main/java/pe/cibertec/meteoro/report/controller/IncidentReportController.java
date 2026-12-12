package pe.cibertec.meteoro.report.controller;

import jakarta.validation.Valid;
import pe.cibertec.meteoro.report.dto.CreateIncidentRequest;
import pe.cibertec.meteoro.report.dto.CreateIncidentResponse;
import pe.cibertec.meteoro.report.dto.PublicReportTrackingResponse;
import pe.cibertec.meteoro.report.service.IncidentReportService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;

@RestController
@RequestMapping("/api/v1")
public class IncidentReportController {

    private final IncidentReportService service;

    public IncidentReportController(IncidentReportService service) {
        this.service = service;
    }

    @PostMapping("/reports")
    public ResponseEntity<CreateIncidentResponse> createReport(
            @Valid @RequestBody CreateIncidentRequest request
    ) {
        CreateIncidentResponse response = service.create(request);
        URI trackingUri = URI.create("/api/v1/public/reports/" + response.trackingCode());

        return ResponseEntity.created(trackingUri).body(response);
    }

    @GetMapping("/public/reports/{trackingCode}")
    public ResponseEntity<PublicReportTrackingResponse> getPublicTracking(
            @PathVariable String trackingCode
    ) {
        return ResponseEntity.ok(service.findPublicTracking(trackingCode));
    }
}
