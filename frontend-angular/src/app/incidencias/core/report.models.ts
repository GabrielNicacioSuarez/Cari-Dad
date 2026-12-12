export type IncidentCategory =
  | 'FLOODING'
  | 'LANDSLIDE'
  | 'SEWER_OVERFLOW'
  | 'ROAD_BLOCKED'
  | 'INFRASTRUCTURE_DAMAGE'
  | 'PUBLIC_SERVICES_AFFECTED'
  | 'OTHER';

export type IncidentPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type ReportStatus =
  | 'RECEIVED'
  | 'AI_ANALYZED'
  | 'UNDER_REVIEW'
  | 'VERIFIED'
  | 'IN_PROGRESS'
  | 'RESOLVED'
  | 'REJECTED';

export interface GeoPoint {
  latitude: number;
  longitude: number;
}

export interface CreateIncidentRequest {
  description: string;
  occurredAt: string | null;
  location: GeoPoint;
  addressReference: string | null;
}

export interface CreateIncidentResponse {
  reportId: string;
  trackingCode: string;
  status: ReportStatus;
  suggestedCategory: IncidentCategory | null;
  suggestedPriority: IncidentPriority | null;
  aiSummary: string | null;
  aiConfidence: number | null;
  createdAt: string;
  relatedReportsCount: number | null;
}

export interface EvidenceMetadata {
  id: string;
  originalFilename: string;
  contentType: 'image/jpeg' | 'image/png';
  uploadedAt: string;
}

export interface PublicReportTrackingResponse {
  trackingCode: string;
  status: ReportStatus;
  category: IncidentCategory | null;
  createdAt: string;
  lastUpdatedAt: string;
  publicNote: string | null;
}

export interface ApiError {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
}

export interface AdminReportSummary {
  id: string;
  trackingCode: string;
  status: ReportStatus;
  category: IncidentCategory | null;
  priority: IncidentPriority | null;
  descriptionPreview: string;
  latitude: number;
  longitude: number;
  createdAt: string;
}

export interface AdminReportPage {
  items: AdminReportSummary[];
  page: number;
  size: number;
  total: number;
  countsByStatus: Record<ReportStatus, number>;
}

/** Ubicación y metadatos no descriptivos para marcadores protegidos del panel. */
export interface AdminMapReport {
  id: string;
  trackingCode: string;
  status: ReportStatus;
  category: IncidentCategory | null;
  priority: IncidentPriority | null;
  latitude: number;
  longitude: number;
  createdAt: string;
}

export interface AdminMapReports {
  items: AdminMapReport[];
  total: number;
  truncated: boolean;
}

export interface AdminHistoryEntry {
  previousStatus: ReportStatus | null;
  newStatus: ReportStatus;
  note: string | null;
  actor: string | null;
  changedAt: string;
}

export interface AdminReportDetail {
  id: string;
  trackingCode: string;
  status: ReportStatus;
  description: string;
  occurredAt: string | null;
  latitude: number;
  longitude: number;
  addressReference: string | null;
  suggestedCategory: IncidentCategory | null;
  confirmedCategory: IncidentCategory | null;
  suggestedPriority: IncidentPriority | null;
  confirmedPriority: IncidentPriority | null;
  aiSummary: string | null;
  aiConfidence: number | null;
  aiModel: string | null;
  decisionNotes: string | null;
  publicMessage: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
  history: AdminHistoryEntry[];
  evidence: EvidenceMetadata[];
}

export interface RelatedReportItem {
  reportId: string;
  status: ReportStatus;
  category: IncidentCategory | null;
  descriptionPreview: string;
  occurredAt: string | null;
  distanceMeters: number;
  hoursApart: number;
  semanticSimilarity: number;
  score: number;
}

export interface RelatedReportsResponse {
  reportId: string;
  relatedReports: RelatedReportItem[];
}

export interface ReviewRequest {
  status: ReportStatus;
  category: IncidentCategory | null;
  priority: IncidentPriority | null;
  publicMessage: string | null;
  internalNote: string | null;
  reviewer: string | null;
}
