export const phenomena = ['Huaico', 'Desborde de quebrada', 'Inundación', 'Deslizamiento', 'Otro'] as const;
export const stages = ['Inminente', 'En curso'] as const;
export const riskLevels = ['Alto', 'Moderado', 'Bajo'] as const;

export type Phenomenon = typeof phenomena[number];
export type Stage = typeof stages[number];
export type Risk = typeof riskLevels[number];

export interface EmergencyAlert {
  id: string;
  ubigeo: string;
  departamento: string;
  provincia: string;
  distrito: string;
  phenomenon: Phenomenon;
  title: string;
  sector: string;
  detail: string;
  instructions: string;
  phase: Stage;
  risk: Risk;
  status: Stage | 'Vencida' | 'Cerrada';
  updated_ms: number;
  expires_ms: number;
  revision: number;
}
