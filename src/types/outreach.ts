export type NavRoute =
  | 'dashboard'
  | 'leads'
  | 'niches'
  | 'campaigns'
  | 'inbox'
  | 'services'
  | 'sequences'
  | 'templates'
  | 'crm'
  | 'analytics'
  | 'deliverability'
  | 'mailboxes'
  | 'integrations'
  | 'settings';

export type EmailVerificationStatus =
  | 'valid'
  | 'role-based'
  | 'catch-all'
  | 'suppressed'
  | 'invalid';

export interface Lead {
  id: string;
  company: string;
  domain: string;
  firstName: string;
  lastName: string;
  role: string;
  email: string;
  verificationStatus: EmailVerificationStatus;
  niche: string;
  avatar: string;
  city: string;
  country: string;
  listIds: string[];
  notes?: string;
}

export interface LeadList {
  id: string;
  name: string;
  description: string;
  createdAt: string;
}

export interface AvatarICP {
  id: string;
  name: string;
  leadsCount: number;
  needs: string;
  offerLabel: string;
}

export interface Niche {
  id: string;
  name: string;
  status: 'Activo' | 'Pausado' | 'Archivado';
  region: string;
  hypothesis: string;
  servicesLabel: string;
  description: string;
  summaryAvatarText: string;
  leadsCount: number;
  avatars: AvatarICP[];
}

export interface ServiceOffer {
  id: string;
  codeLabel: string;
  title: string;
  priceLabel: string;
  bullets: string[];
}

export interface SequenceStep {
  id: string;
  stepNumber: number;
  dayOffset: number;
  label: string;
  subject: string;
  body: string;
  active: boolean;
}

export interface SequenceTemplate {
  id: string;
  name: string;
  nicheName: string;
  description: string;
  steps: SequenceStep[];
}

export interface EmailTemplate {
  id: string;
  name: string;
  category: string;
  subject: string;
  body: string;
}

export interface CampaignSchedule {
  days: string[];
  startTime: string;
  endTime: string;
  timezone: string;
  dailyLimit: number;
  intervalMinutes: number;
}

export interface Campaign {
  id: string;
  name: string;
  status: 'Borrador' | 'Autorizada' | 'Pausada' | 'Completada';
  nicheId: string;
  nicheName: string;
  avatarName: string;
  serviceId: string;
  serviceName: string;
  mailboxIds: string[];
  recipientIds: string[];
  steps: SequenceStep[];
  schedule: CampaignSchedule;
  sentToday: number;
  totalSent: number;
  repliesCount: number;
  bouncesCount: number;
  createdAt: string;
}

export type InboxCategory =
  | 'Interesado'
  | 'Solicita precio'
  | 'Solicita información'
  | 'Quiere una demo'
  | 'Solicita reunión'
  | 'No interesado'
  | 'No es el momento'
  | 'Solicita baja';

export interface InboxMessage {
  id: string;
  sender: string;
  isOutbound: boolean;
  label: string;
  body: string;
  timestamp: string;
}

export interface InboxThread {
  id: string;
  leadId?: string;
  company: string;
  contactName: string;
  contactEmail: string;
  nicheName: string;
  category: InboxCategory;
  unread: boolean;
  sequenceStopped: boolean;
  messages: InboxMessage[];
}

export type CrmStage =
  | 'Lead nuevo'
  | 'Respondió'
  | 'Demo solicitada'
  | 'Cotización enviada'
  | 'Cerrado';

export interface CrmDeal {
  id: string;
  leadId?: string;
  company: string;
  contactName: string;
  nicheName: string;
  stage: CrmStage;
  interestOrAction: string;
  valueUsd?: number;
  notes?: string;
}

export interface Mailbox {
  id: string;
  email: string;
  provider: 'Instantly' | 'Google Workspace' | 'SMTP / Zoho' | 'Brevo' | 'Resend';
  status: 'Sin conectar' | 'Conectado' | 'Pausado';
  dailyLimit: number;
  sentToday: number;
  spf: 'Sin verificar' | 'Válido' | 'Error';
  dkim: 'Sin verificar' | 'Válido' | 'Error';
  dmarc: 'Sin verificar' | 'Válido' | 'Error';
  bounceRate: number;
  note?: string;
}

export interface SuppressionEntry {
  id: string;
  email: string;
  reason: 'Solicita baja' | 'Rebote duro' | 'Manual' | 'Queja spam';
  origin: string;
  addedAt: string;
}

export interface IntegrationSettings {
  smtpConfigured: boolean;
  smtpProvider: 'Gmail OAuth 2.0' | 'Zoho Mail Free' | 'Brevo Free' | 'Resend Free' | 'SMTP Personalizado';
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  instantlyConnected: boolean;
  instantlyApiKeyMasked: string;
  googleWorkspaceConnected: boolean;
  googleWorkspaceEmail: string;
  autoPauseBounceThreshold: number;
  workspaceName: string;
  workspaceSubtitle: string;
}

export interface OutreachState {
  leads: Lead[];
  leadLists: LeadList[];
  niches: Niche[];
  services: ServiceOffer[];
  campaigns: Campaign[];
  activeCampaignId: string;
  sequences: SequenceTemplate[];
  templates: EmailTemplate[];
  inboxThreads: InboxThread[];
  crmDeals: CrmDeal[];
  mailboxes: Mailbox[];
  suppressionList: SuppressionEntry[];
  integrations: IntegrationSettings;
}
