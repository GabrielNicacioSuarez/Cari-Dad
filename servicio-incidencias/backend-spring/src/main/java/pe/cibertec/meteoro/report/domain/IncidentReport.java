package pe.cibertec.meteoro.report.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.UUID;

@Entity
@Table(name = "incident_reports")
public class IncidentReport {

    @Id
    @Column(nullable = false, updatable = false)
    private UUID id;

    @Column(name = "tracking_code", nullable = false, unique = true, length = 80)
    private String trackingCode;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(name = "occurred_at")
    private OffsetDateTime occurredAt;

    @Column(nullable = false)
    private Double latitude;

    @Column(nullable = false)
    private Double longitude;

    @Column(name = "address_reference", length = 500)
    private String addressReference;

    @Enumerated(EnumType.STRING)
    @Column(name = "suggested_category", length = 50)
    private IncidentCategory suggestedCategory;

    @Enumerated(EnumType.STRING)
    @Column(name = "confirmed_category", length = 50)
    private IncidentCategory confirmedCategory;

    @Enumerated(EnumType.STRING)
    @Column(name = "suggested_priority", length = 20)
    private IncidentPriority suggestedPriority;

    @Enumerated(EnumType.STRING)
    @Column(name = "confirmed_priority", length = 20)
    private IncidentPriority confirmedPriority;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private ReportStatus status;

    @Column(name = "ai_summary", columnDefinition = "TEXT")
    private String aiSummary;

    @Column(name = "ai_confidence", precision = 5, scale = 4)
    private BigDecimal aiConfidence;

    @Column(name = "ai_model", length = 120)
    private String aiModel;

    @Column(name = "decision_notes", columnDefinition = "TEXT")
    private String decisionNotes;

    @Column(name = "public_message", columnDefinition = "TEXT")
    private String publicMessage;

    @Column(name = "reviewed_by", length = 120)
    private String reviewedBy;

    @Column(name = "reviewed_at")
    private OffsetDateTime reviewedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    protected IncidentReport() {
        // Required by JPA.
    }

    public IncidentReport(
            String trackingCode,
            String description,
            OffsetDateTime occurredAt,
            Double latitude,
            Double longitude,
            String addressReference
    ) {
        // El identificador existe desde la creación en memoria, antes del primer save().
        this.id = UUID.randomUUID();
        this.trackingCode = trackingCode;
        this.description = description;
        this.occurredAt = occurredAt;
        this.latitude = latitude;
        this.longitude = longitude;
        this.addressReference = addressReference;
        this.status = ReportStatus.RECEIVED;
    }

    @PrePersist
    void onCreate() {
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);
        if (id == null) {
            id = UUID.randomUUID();
        }
        if (createdAt == null) {
            createdAt = now;
        }
        updatedAt = now;
        if (status == null) {
            status = ReportStatus.RECEIVED;
        }
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = OffsetDateTime.now(ZoneOffset.UTC);
    }

    public UUID getId() {
        return id;
    }

    public String getTrackingCode() {
        return trackingCode;
    }

    public String getDescription() {
        return description;
    }

    public OffsetDateTime getOccurredAt() {
        return occurredAt;
    }

    public Double getLatitude() {
        return latitude;
    }

    public Double getLongitude() {
        return longitude;
    }

    public String getAddressReference() {
        return addressReference;
    }

    public IncidentCategory getSuggestedCategory() {
        return suggestedCategory;
    }

    public IncidentCategory getConfirmedCategory() {
        return confirmedCategory;
    }

    public IncidentPriority getSuggestedPriority() {
        return suggestedPriority;
    }

    public IncidentPriority getConfirmedPriority() {
        return confirmedPriority;
    }

    public ReportStatus getStatus() {
        return status;
    }

    public String getAiSummary() {
        return aiSummary;
    }

    public BigDecimal getAiConfidence() {
        return aiConfidence;
    }

    public String getAiModel() {
        return aiModel;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public OffsetDateTime getUpdatedAt() {
        return updatedAt;
    }

    public String getDecisionNotes() {
        return decisionNotes;
    }

    public String getPublicMessage() {
        return publicMessage;
    }

    public String getReviewedBy() {
        return reviewedBy;
    }

    public OffsetDateTime getReviewedAt() {
        return reviewedAt;
    }

    public IncidentPriority getDisplayPriority() {
        return confirmedPriority != null ? confirmedPriority : suggestedPriority;
    }

    /** Decisión humana: la categoría y prioridad confirmadas prevalecen sobre las sugeridas por la IA. */
    public void applyReview(
            ReportStatus newStatus,
            IncidentCategory category,
            IncidentPriority priority,
            String internalNotes,
            String publicMessage,
            String reviewer
    ) {
        this.status = newStatus;
        if (category != null) {
            this.confirmedCategory = category;
        }
        if (priority != null) {
            this.confirmedPriority = priority;
        }
        this.decisionNotes = internalNotes;
        this.publicMessage = publicMessage;
        this.reviewedBy = reviewer;
        this.reviewedAt = OffsetDateTime.now(ZoneOffset.UTC);
    }

    public IncidentCategory getDisplayCategory() {
        return confirmedCategory != null ? confirmedCategory : suggestedCategory;
    }

    public void applyAiClassification(
            IncidentCategory category,
            IncidentPriority priority,
            String summary,
            BigDecimal confidence,
            String model
    ) {
        this.suggestedCategory = category;
        this.suggestedPriority = priority;
        this.aiSummary = summary;
        this.aiConfidence = confidence;
        this.aiModel = model;
        this.status = ReportStatus.AI_ANALYZED;
    }
}
