import { IncidentCategory, IncidentPriority, ReportStatus } from './report.models';

export const CATEGORY_LABELS: Record<IncidentCategory, string> = {
  FLOODING: 'Inundación o aniego',
  LANDSLIDE: 'Huaico o deslizamiento',
  SEWER_OVERFLOW: 'Desborde de desagüe',
  ROAD_BLOCKED: 'Vía bloqueada',
  INFRASTRUCTURE_DAMAGE: 'Daño en viviendas o infraestructura',
  PUBLIC_SERVICES_AFFECTED: 'Servicio público afectado',
  OTHER: 'Otra incidencia',
};

export const PRIORITY_LABELS: Record<IncidentPriority, string> = {
  LOW: 'Baja',
  MEDIUM: 'Media',
  HIGH: 'Alta',
  CRITICAL: 'Crítica',
};

/** Orden del avance normal de un reporte. REJECTED queda fuera de la secuencia. */
export const STATUS_FLOW: ReportStatus[] = [
  'RECEIVED',
  'AI_ANALYZED',
  'UNDER_REVIEW',
  'VERIFIED',
  'IN_PROGRESS',
  'RESOLVED',
];

export const STATUS_LABELS: Record<ReportStatus, { title: string; detail: string }> = {
  RECEIVED: { title: 'Recibido', detail: 'Tu reporte quedó registrado.' },
  AI_ANALYZED: { title: 'Clasificado', detail: 'Se sugirió un tipo de incidencia para revisarlo más rápido.' },
  UNDER_REVIEW: { title: 'En revisión', detail: 'Un responsable está revisando la información.' },
  VERIFIED: { title: 'Verificado', detail: 'Un responsable confirmó la incidencia.' },
  IN_PROGRESS: { title: 'En atención', detail: 'La incidencia fue derivada para su atención.' },
  RESOLVED: { title: 'Resuelto', detail: 'La incidencia fue atendida.' },
  REJECTED: { title: 'No procede', detail: 'El reporte fue revisado y no se tramitará.' },
};

export function categoryLabel(category: IncidentCategory | null | undefined): string {
  return category ? CATEGORY_LABELS[category] : 'Pendiente de clasificar';
}
