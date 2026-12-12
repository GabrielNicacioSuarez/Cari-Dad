// Contratos PROPUESTOS para acordar entre compañeros; no son endpoints implementados.
// M2 conserva su API. M3/M4/M5 deben validar permisos, datos y límites en servidor.
export interface ReportDraft {department:string;provinceOrDistrict:string;category:string;description:string}
export interface ReportReceipt {id:string;status:'received'|'under_review';createdAt:string}
export interface ReportsGateway {submit(draft:ReportDraft):Promise<ReportReceipt>}
export interface AssistantReply {text:string;sources:{title:string;url:string}[];actions:{label:string;route:string}[];needsHumanReview:boolean}
export interface AssistantGateway {ask(message:string):Promise<AssistantReply>}
export interface Organization {id:string;name:string;officialUrl:string;campaignUrl:string;reviewedAt:string;status:'draft'|'reviewed'|'withdrawn'}
export interface TeamMember {id:string;role:'admin'|'editor'}
export const proposedApi={prevention:'/api/v1/prevencion',organizations:'/api/v1/organizations',reports:'/api/v1/reports',assistant:'/api/v1/assistant',session:'/api/v1/session'} as const;
