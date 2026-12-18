import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { INITIAL_OUTREACH_STATE } from '../data/seedData';
import {
  AvatarICP,
  Campaign,
  CrmDeal,
  CrmStage,
  EmailTemplate,
  InboxCategory,
  InboxThread,
  IntegrationSettings,
  Lead,
  Mailbox,
  NavRoute,
  Niche,
  OutreachState,
  SequenceTemplate,
  ServiceOffer,
  SuppressionEntry,
} from '../types/outreach';

const STORAGE_KEY = 'cacique_outreach_state_v1';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'neutral' | 'success' | 'warning' | 'error';
}

interface OutreachContextValue {
  state: OutreachState;
  activeRoute: NavRoute;
  setActiveRoute: (route: NavRoute) => void;
  leadsFilterNiche: string;
  setLeadsFilterNiche: (niche: string) => void;
  openCsvModalOnLeads: boolean;
  setOpenCsvModalOnLeads: (open: boolean) => void;
  selectedThreadId: string;
  setSelectedThreadId: (id: string) => void;
  toasts: ToastMessage[];
  notify: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;

  // Leads actions
  selectedLeadIds: string[];
  toggleLeadSelection: (id: string) => void;
  setLeadSelectionBatch: (ids: string[], selected: boolean) => void;
  clearLeadSelection: () => void;
  importLeads: (newLeads: Omit<Lead, 'id'>[]) => { added: number; duplicates: number };
  addLeadsToList: (leadIds: string[], listIdOrNewName: { listId?: string; newListName?: string }) => void;
  updateLead: (lead: Lead) => void;

  // Niches & Avatars
  createNiche: (payload: { name: string; region: string; servicesLabel: string; hypothesis?: string; description?: string }) => Niche;
  updateNiche: (niche: Niche) => void;
  addAvatarToNiche: (nicheId: string, avatar: Omit<AvatarICP, 'id'>) => void;

  // Services
  createService: (service: Omit<ServiceOffer, 'id'>) => void;
  updateService: (service: ServiceOffer) => void;
  duplicateService: (id: string) => void;
  deleteService: (id: string) => void;

  // Campaigns
  setActiveCampaignId: (id: string) => void;
  createCampaignFromSelection: (leadIds?: string[]) => void;
  updateCampaign: (campaign: Campaign) => void;
  authorizeCampaign: (id: string) => void;
  toggleCampaignPause: (id: string) => void;
  simulateCampaignSendBatch: (id: string) => void;

  // Sequences & Templates
  createSequence: (seq: Omit<SequenceTemplate, 'id'>) => void;
  updateSequence: (seq: SequenceTemplate) => void;
  createTemplate: (tpl: Omit<EmailTemplate, 'id'>) => void;
  updateTemplate: (tpl: EmailTemplate) => void;
  deleteTemplate: (id: string) => void;

  // Inbox
  markThreadRead: (id: string) => void;
  reclassifyThread: (id: string, category: InboxCategory) => void;
  sendInboxReply: (id: string, body: string) => void;

  // CRM
  moveCrmDeal: (dealId: string, targetStage: CrmStage) => void;
  createCrmDeal: (deal: Omit<CrmDeal, 'id'>) => void;
  updateCrmDeal: (deal: CrmDeal) => void;
  deleteCrmDeal: (dealId: string) => void;
  ensureLeadInCrm: (payload: { leadId?: string; company: string; contactName: string; nicheName: string; stage: CrmStage; interestOrAction: string }) => void;

  // Mailboxes, Integrations & Deliverability
  addMailbox: (mailbox: Omit<Mailbox, 'id'>) => void;
  updateMailbox: (mailbox: Mailbox) => void;
  verifyMailboxDns: (id: string) => void;
  addSuppression: (entry: Omit<SuppressionEntry, 'id' | 'addedAt'>) => void;
  removeSuppression: (id: string) => void;
  updateIntegrations: (partial: Partial<IntegrationSettings>) => void;
  resetDemoData: () => void;
}

const OutreachContext = createContext<OutreachContextValue | null>(null);

function loadState(): OutreachState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_OUTREACH_STATE;
    const parsed = JSON.parse(raw) as OutreachState;
    if (!parsed || !Array.isArray(parsed.leads)) return INITIAL_OUTREACH_STATE;
    return parsed;
  } catch {
    return INITIAL_OUTREACH_STATE;
  }
}

export const OutreachProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<OutreachState>(loadState);
  const [activeRoute, setActiveRoute] = useState<NavRoute>('dashboard');
  const [leadsFilterNiche, setLeadsFilterNiche] = useState<string>('all');
  const [openCsvModalOnLeads, setOpenCsvModalOnLeads] = useState<boolean>(false);
  const [selectedLeadIds, setSelectedLeadIds] = useState<string[]>(['lead-1', 'lead-2', 'lead-3']);
  const [selectedThreadId, setSelectedThreadId] = useState<string>('thread-1');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota failures
    }
  }, [state]);

  const notify = (text: string, tone: ToastMessage['tone'] = 'neutral') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const toggleLeadSelection = (id: string) => {
    setSelectedLeadIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const setLeadSelectionBatch = (ids: string[], selected: boolean) => {
    setSelectedLeadIds((prev) => {
      if (selected) {
        const next = new Set(prev);
        ids.forEach((id) => next.add(id));
        return Array.from(next);
      } else {
        const removeSet = new Set(ids);
        return prev.filter((id) => !removeSet.has(id));
      }
    });
  };

  const clearLeadSelection = () => setSelectedLeadIds([]);

  const importLeads = (newLeads: Omit<Lead, 'id'>[]) => {
    const existingEmails = new Set(state.leads.map((l) => l.email.toLowerCase()));
    const suppressedEmails = new Set(state.suppressionList.map((s) => s.email.toLowerCase()));
    const toAdd: Lead[] = [];
    let duplicates = 0;

    newLeads.forEach((item, idx) => {
      const emailLower = item.email.trim().toLowerCase();
      if (!emailLower || existingEmails.has(emailLower)) {
        duplicates++;
        return;
      }
      existingEmails.add(emailLower);
      toAdd.push({
        ...item,
        id: `lead-imp-${Date.now()}-${idx}`,
        verificationStatus: suppressedEmails.has(emailLower)
          ? 'suppressed'
          : item.verificationStatus || 'valid',
      });
    });

    if (toAdd.length > 0) {
      setState((prev) => ({
        ...prev,
        leads: [...toAdd, ...prev.leads],
      }));
    }
    return { added: toAdd.length, duplicates };
  };

  const addLeadsToList = (
    leadIds: string[],
    listIdOrNewName: { listId?: string; newListName?: string }
  ) => {
    const targetIds = new Set(leadIds);
    setState((prev) => {
      let targetListId = listIdOrNewName.listId;
      let nextLists = prev.leadLists;
      if (!targetListId && listIdOrNewName.newListName?.trim()) {
        const createdId = `list-${Date.now()}`;
        nextLists = [
          ...prev.leadLists,
          {
            id: createdId,
            name: listIdOrNewName.newListName.trim(),
            description: 'Lista creada desde selección manual.',
            createdAt: new Date().toISOString().slice(0, 10),
          },
        ];
        targetListId = createdId;
      }
      if (!targetListId) return prev;

      return {
        ...prev,
        leadLists: nextLists,
        leads: prev.leads.map((l) =>
          targetIds.has(l.id) && !l.listIds.includes(targetListId!)
            ? { ...l, listIds: [...l.listIds, targetListId!] }
            : l
        ),
      };
    });
    notify(`Contactos añadidos a la lista correctamente.`, 'success');
  };

  const updateLead = (lead: Lead) => {
    setState((prev) => ({
      ...prev,
      leads: prev.leads.map((l) => (l.id === lead.id ? lead : l)),
    }));
  };

  const createNiche = (payload: {
    name: string;
    region: string;
    servicesLabel: string;
    hypothesis?: string;
    description?: string;
  }) => {
    const created: Niche = {
      id: `niche-${Date.now()}`,
      name: payload.name.trim(),
      status: 'Activo',
      region: payload.region.trim() || 'Latam · General',
      hypothesis: payload.hypothesis?.trim() || 'Oportunidad de digitalización y captación directa',
      servicesLabel: payload.servicesLabel.trim() || 'Página web profesional',
      description:
        payload.description?.trim() ||
        `Empresas del sector ${payload.name.trim()} configuradas dinámicamente.`,
      summaryAvatarText: `Avatar: Decisores de ${payload.name.trim()} interesados en ${payload.servicesLabel.trim() || 'soluciones digitales'}.`,
      leadsCount: 0,
      avatars: [],
    };
    setState((prev) => ({ ...prev, niches: [...prev.niches, created] }));
    notify(`Nicho "${created.name}" creado.`, 'success');
    return created;
  };

  const updateNiche = (niche: Niche) => {
    setState((prev) => ({
      ...prev,
      niches: prev.niches.map((n) => (n.id === niche.id ? niche : n)),
    }));
    notify(`Nicho "${niche.name}" actualizado.`, 'success');
  };

  const addAvatarToNiche = (nicheId: string, avatar: Omit<AvatarICP, 'id'>) => {
    const newAvatar: AvatarICP = { ...avatar, id: `av-${Date.now()}` };
    setState((prev) => ({
      ...prev,
      niches: prev.niches.map((n) =>
        n.id === nicheId ? { ...n, avatars: [...n.avatars, newAvatar] } : n
      ),
    }));
    notify(`Avatar "${newAvatar.name}" añadido.`, 'success');
  };

  const createService = (service: Omit<ServiceOffer, 'id'>) => {
    setState((prev) => ({
      ...prev,
      services: [
        ...prev.services,
        {
          ...service,
          id: `srv-${Date.now()}`,
        },
      ],
    }));
    notify(`Oferta "${service.title}" creada.`, 'success');
  };

  const updateService = (service: ServiceOffer) => {
    setState((prev) => ({
      ...prev,
      services: prev.services.map((s) => (s.id === service.id ? service : s)),
    }));
    notify(`Oferta "${service.title}" guardada.`, 'success');
  };

  const duplicateService = (id: string) => {
    setState((prev) => {
      const source = prev.services.find((s) => s.id === id);
      if (!source) return prev;
      const copy: ServiceOffer = {
        ...source,
        id: `srv-${Date.now()}`,
        codeLabel: `Oferta ${prev.services.length + 1}`,
        title: `${source.title} (Copia)`,
      };
      return { ...prev, services: [...prev.services, copy] };
    });
    notify('Oferta duplicada en el catálogo.', 'success');
  };

  const deleteService = (id: string) => {
    setState((prev) => ({
      ...prev,
      services: prev.services.filter((s) => s.id !== id),
    }));
    notify('Oferta eliminada.', 'neutral');
  };

  const setActiveCampaignId = (id: string) => {
    setState((prev) => ({ ...prev, activeCampaignId: id }));
  };

  const createCampaignFromSelection = (leadIds?: string[]) => {
    const picked = leadIds && leadIds.length > 0 ? leadIds : selectedLeadIds;
    const firstLead = state.leads.find((l) => picked.includes(l.id));
    const matchedNiche =
      state.niches.find((n) => n.name === firstLead?.niche) || state.niches[0];
    const defaultService = state.services[0];
    const newId = `camp-${Date.now()}`;
    const newCampaign: Campaign = {
      id: newId,
      name: firstLead
        ? `${matchedNiche?.name || 'Outreach'} · Selección manual (${picked.length})`
        : `Nueva campaña · ${new Date().toLocaleDateString('es-ES')}`,
      status: 'Borrador',
      nicheId: matchedNiche?.id || '',
      nicheName: matchedNiche?.name || 'General',
      avatarName: matchedNiche?.avatars[0]?.name || 'Decisor B2B',
      serviceId: defaultService?.id || '',
      serviceName: defaultService
        ? `${defaultService.title} (${defaultService.priceLabel})`
        : 'Página web profesional',
      mailboxIds: state.mailboxes.map((m) => m.id),
      recipientIds: picked.length > 0 ? picked : state.leads.slice(0, 10).map((l) => l.id),
      steps: state.sequences[0]?.steps.map((s, idx) => ({ ...s, id: `${newId}-s${idx + 1}` })) || [],
      schedule: {
        days: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie'],
        startTime: '09:00',
        endTime: '17:00',
        timezone: 'America/Mexico_City',
        dailyLimit: state.mailboxes.reduce((sum, m) => sum + m.dailyLimit, 0) || 50,
        intervalMinutes: 8,
      },
      sentToday: 0,
      totalSent: 0,
      repliesCount: 0,
      bouncesCount: 0,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setState((prev) => ({
      ...prev,
      campaigns: [newCampaign, ...prev.campaigns],
      activeCampaignId: newId,
    }));
    setActiveRoute('campaigns');
    notify('Borrador de campaña creado con tus destinatarios.', 'success');
  };

  const updateCampaign = (campaign: Campaign) => {
    setState((prev) => ({
      ...prev,
      campaigns: prev.campaigns.map((c) => (c.id === campaign.id ? campaign : c)),
    }));
  };

  const authorizeCampaign = (id: string) => {
    setState((prev) => ({
      ...prev,
      campaigns: prev.campaigns.map((c) =>
        c.id === id ? { ...c, status: 'Autorizada' } : c
      ),
    }));
    notify('Campaña autorizada manualmente. Lista para programación.', 'success');
  };

  const toggleCampaignPause = (id: string) => {
    setState((prev) => ({
      ...prev,
      campaigns: prev.campaigns.map((c) =>
        c.id === id
          ? { ...c, status: c.status === 'Autorizada' ? 'Pausada' : 'Autorizada' }
          : c
      ),
    }));
  };

  const simulateCampaignSendBatch = (id: string) => {
    setState((prev) => {
      const camp = prev.campaigns.find((c) => c.id === id);
      if (!camp) return prev;
      const validIds = camp.recipientIds.filter((rid) => {
        const lead = prev.leads.find((l) => l.id === rid);
        if (!lead) return false;
        const suppressed = prev.suppressionList.some(
          (s) => s.email.toLowerCase() === lead.email.toLowerCase()
        );
        return !suppressed && lead.verificationStatus !== 'suppressed' && lead.verificationStatus !== 'invalid';
      });
      const batchSize = Math.min(5, Math.max(0, validIds.length - camp.totalSent));
      if (batchSize === 0) return prev;

      const selectedMailboxes = prev.mailboxes.filter((m) => camp.mailboxIds.includes(m.id));
      const perMailbox = selectedMailboxes.length > 0 ? Math.ceil(batchSize / selectedMailboxes.length) : 0;

      return {
        ...prev,
        campaigns: prev.campaigns.map((c) =>
          c.id === id
            ? {
                ...c,
                sentToday: c.sentToday + batchSize,
                totalSent: c.totalSent + batchSize,
              }
            : c
        ),
        mailboxes: prev.mailboxes.map((m) =>
          camp.mailboxIds.includes(m.id)
            ? { ...m, sentToday: Math.min(m.dailyLimit, m.sentToday + perMailbox) }
            : m
        ),
      };
    });
    notify('Lote de prueba registrado en cola de envíos.', 'success');
  };

  const createSequence = (seq: Omit<SequenceTemplate, 'id'>) => {
    setState((prev) => ({
      ...prev,
      sequences: [...prev.sequences, { ...seq, id: `seq-${Date.now()}` }],
    }));
    notify('Secuencia creada.', 'success');
  };

  const updateSequence = (seq: SequenceTemplate) => {
    setState((prev) => ({
      ...prev,
      sequences: prev.sequences.map((s) => (s.id === seq.id ? seq : s)),
    }));
    notify('Secuencia actualizada.', 'success');
  };

  const createTemplate = (tpl: Omit<EmailTemplate, 'id'>) => {
    setState((prev) => ({
      ...prev,
      templates: [...prev.templates, { ...tpl, id: `tpl-${Date.now()}` }],
    }));
    notify('Plantilla guardada.', 'success');
  };

  const updateTemplate = (tpl: EmailTemplate) => {
    setState((prev) => ({
      ...prev,
      templates: prev.templates.map((t) => (t.id === tpl.id ? tpl : t)),
    }));
    notify('Plantilla actualizada.', 'success');
  };

  const deleteTemplate = (id: string) => {
    setState((prev) => ({
      ...prev,
      templates: prev.templates.filter((t) => t.id !== id),
    }));
    notify('Plantilla eliminada.', 'neutral');
  };

  const markThreadRead = (id: string) => {
    setState((prev) => ({
      ...prev,
      inboxThreads: prev.inboxThreads.map((t) => (t.id === id ? { ...t, unread: false } : t)),
    }));
  };

  const reclassifyThread = (id: string, category: InboxCategory) => {
    setState((prev) => {
      const target = prev.inboxThreads.find((t) => t.id === id);
      if (!target) return prev;
      let nextSuppression = prev.suppressionList;
      let nextLeads = prev.leads;

      if (category === 'Solicita baja') {
        const exists = prev.suppressionList.some(
          (s) => s.email.toLowerCase() === target.contactEmail.toLowerCase()
        );
        if (!exists) {
          nextSuppression = [
            {
              id: `sup-${Date.now()}`,
              email: target.contactEmail,
              reason: 'Solicita baja',
              origin: 'Bandeja de entrada',
              addedAt: new Date().toISOString().slice(0, 10),
            },
            ...prev.suppressionList,
          ];
        }
        nextLeads = prev.leads.map((l) =>
          l.email.toLowerCase() === target.contactEmail.toLowerCase()
            ? { ...l, verificationStatus: 'suppressed' }
            : l
        );
      }

      return {
        ...prev,
        suppressionList: nextSuppression,
        leads: nextLeads,
        inboxThreads: prev.inboxThreads.map((t) =>
          t.id === id ? { ...t, category, sequenceStopped: true } : t
        ),
      };
    });
    if (category === 'Solicita baja') {
      notify('Contacto añadido automáticamente a Supresión global y secuencia detenida.', 'warning');
    } else {
      notify(`Conversación clasificada como "${category}".`, 'success');
    }
  };

  const sendInboxReply = (id: string, body: string) => {
    if (!body.trim()) return;
    setState((prev) => ({
      ...prev,
      inboxThreads: prev.inboxThreads.map((t) =>
        t.id === id
          ? {
              ...t,
              unread: false,
              sequenceStopped: true,
              messages: [
                ...t.messages,
                {
                  id: `msg-${Date.now()}`,
                  sender: 'Cacique Software',
                  isOutbound: true,
                  label: prev.integrations.smtpConfigured || prev.integrations.googleWorkspaceConnected || prev.integrations.instantlyConnected
                    ? 'Enviado'
                    : 'Borrador / Demo local',
                  body: body.trim(),
                  timestamp: 'Ahora',
                },
              ],
            }
          : t
      ),
    }));
    notify('Respuesta registrada en el hilo y seguimientos detenidos.', 'success');
  };

  const moveCrmDeal = (dealId: string, targetStage: CrmStage) => {
    setState((prev) => ({
      ...prev,
      crmDeals: prev.crmDeals.map((d) => (d.id === dealId ? { ...d, stage: targetStage } : d)),
    }));
  };

  const createCrmDeal = (deal: Omit<CrmDeal, 'id'>) => {
    setState((prev) => ({
      ...prev,
      crmDeals: [...prev.crmDeals, { ...deal, id: `deal-${Date.now()}` }],
    }));
    notify(`Oportunidad "${deal.company}" añadida al CRM.`, 'success');
  };

  const updateCrmDeal = (deal: CrmDeal) => {
    setState((prev) => ({
      ...prev,
      crmDeals: prev.crmDeals.map((d) => (d.id === deal.id ? deal : d)),
    }));
    notify(`Oportunidad "${deal.company}" actualizada.`, 'success');
  };

  const deleteCrmDeal = (dealId: string) => {
    setState((prev) => ({
      ...prev,
      crmDeals: prev.crmDeals.filter((d) => d.id !== dealId),
    }));
    notify('Tarjeta eliminada del pipeline.', 'neutral');
  };

  const ensureLeadInCrm = (payload: {
    leadId?: string;
    company: string;
    contactName: string;
    nicheName: string;
    stage: CrmStage;
    interestOrAction: string;
  }) => {
    setState((prev) => {
      const existing = prev.crmDeals.find(
        (d) =>
          (payload.leadId && d.leadId === payload.leadId) ||
          d.company.toLowerCase() === payload.company.toLowerCase()
      );
      if (existing) {
        return {
          ...prev,
          crmDeals: prev.crmDeals.map((d) =>
            d.id === existing.id
              ? { ...d, stage: payload.stage, interestOrAction: payload.interestOrAction }
              : d
          ),
        };
      }
      return {
        ...prev,
        crmDeals: [
          ...prev.crmDeals,
          {
            id: `deal-${Date.now()}`,
            ...payload,
          },
        ],
      };
    });
    setActiveRoute('crm');
    notify(`${payload.company} actualizado en CRM (${payload.stage}).`, 'success');
  };

  const addMailbox = (mailbox: Omit<Mailbox, 'id'>) => {
    setState((prev) => ({
      ...prev,
      mailboxes: [...prev.mailboxes, { ...mailbox, id: `mb-${Date.now()}` }],
    }));
    notify(`Buzón ${mailbox.email} agregado.`, 'success');
  };

  const updateMailbox = (mailbox: Mailbox) => {
    setState((prev) => ({
      ...prev,
      mailboxes: prev.mailboxes.map((m) => (m.id === mailbox.id ? mailbox : m)),
    }));
  };

  const verifyMailboxDns = (id: string) => {
    setState((prev) => ({
      ...prev,
      mailboxes: prev.mailboxes.map((m) =>
        m.id === id
          ? {
              ...m,
              spf: m.status === 'Conectado' ? 'Válido' : 'Sin verificar',
              dkim: m.status === 'Conectado' ? 'Válido' : 'Sin verificar',
              dmarc: m.status === 'Conectado' ? 'Válido' : 'Sin verificar',
            }
          : m
      ),
    }));
    const target = state.mailboxes.find((m) => m.id === id);
    if (target && target.status !== 'Conectado') {
      notify('Conecta primero el buzón en Buzones e integraciones para validar SPF/DKIM/DMARC.', 'warning');
    } else {
      notify('Registros DNS verificados correctamente.', 'success');
    }
  };

  const addSuppression = (entry: Omit<SuppressionEntry, 'id' | 'addedAt'>) => {
    const emailLower = entry.email.trim().toLowerCase();
    if (!emailLower) return;
    setState((prev) => {
      const exists = prev.suppressionList.some((s) => s.email.toLowerCase() === emailLower);
      if (exists) return prev;
      return {
        ...prev,
        suppressionList: [
          {
            ...entry,
            email: emailLower,
            id: `sup-${Date.now()}`,
            addedAt: new Date().toISOString().slice(0, 10),
          },
          ...prev.suppressionList,
        ],
        leads: prev.leads.map((l) =>
          l.email.toLowerCase() === emailLower ? { ...l, verificationStatus: 'suppressed' } : l
        ),
      };
    });
    notify(`${emailLower} añadido a la lista global de supresión.`, 'warning');
  };

  const removeSuppression = (id: string) => {
    setState((prev) => {
      const target = prev.suppressionList.find((s) => s.id === id);
      return {
        ...prev,
        suppressionList: prev.suppressionList.filter((s) => s.id !== id),
        leads: target
          ? prev.leads.map((l) =>
              l.email.toLowerCase() === target.email.toLowerCase()
                ? { ...l, verificationStatus: 'valid' }
                : l
            )
          : prev.leads,
      };
    });
    notify('Contacto removido de la supresión global.', 'neutral');
  };

  const updateIntegrations = (partial: Partial<IntegrationSettings>) => {
    setState((prev) => {
      const nextInt = { ...prev.integrations, ...partial };
      const nextMailboxes = prev.mailboxes.map((mb) => {
        if (partial.instantlyConnected !== undefined && mb.provider === 'Instantly') {
          return {
            ...mb,
            status: partial.instantlyConnected ? ('Conectado' as const) : ('Sin conectar' as const),
            spf: partial.instantlyConnected ? ('Válido' as const) : ('Sin verificar' as const),
            dkim: partial.instantlyConnected ? ('Válido' as const) : ('Sin verificar' as const),
            note: partial.instantlyConnected ? 'Instantly · Conectado' : 'Instantly · Sin conectar',
          };
        }
        if (
          (partial.googleWorkspaceConnected !== undefined || partial.smtpConfigured !== undefined) &&
          (mb.provider === 'Google Workspace' || mb.provider.startsWith('SMTP'))
        ) {
          const active = Boolean(nextInt.googleWorkspaceConnected || nextInt.smtpConfigured);
          return {
            ...mb,
            status: active ? ('Conectado' as const) : ('Sin conectar' as const),
            spf: active ? ('Válido' as const) : ('Sin verificar' as const),
            dkim: active ? ('Válido' as const) : ('Sin verificar' as const),
            note: active ? `${mb.provider} · Conectado` : `${mb.provider} · Sin conectar`,
          };
        }
        return mb;
      });
      return { ...prev, integrations: nextInt, mailboxes: nextMailboxes };
    });
    notify('Configuración de integraciones guardada.', 'success');
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(INITIAL_OUTREACH_STATE);
    setSelectedLeadIds(['lead-1', 'lead-2', 'lead-3']);
    setSelectedThreadId('thread-1');
    notify('Datos de demostración restaurados.', 'neutral');
  };

  const value = useMemo<OutreachContextValue>(
    () => ({
      state,
      activeRoute,
      setActiveRoute,
      leadsFilterNiche,
      setLeadsFilterNiche,
      openCsvModalOnLeads,
      setOpenCsvModalOnLeads,
      selectedThreadId,
      setSelectedThreadId,
      toasts,
      notify,
      dismissToast,
      selectedLeadIds,
      toggleLeadSelection,
      setLeadSelectionBatch,
      clearLeadSelection,
      importLeads,
      addLeadsToList,
      updateLead,
      createNiche,
      updateNiche,
      addAvatarToNiche,
      createService,
      updateService,
      duplicateService,
      deleteService,
      setActiveCampaignId,
      createCampaignFromSelection,
      updateCampaign,
      authorizeCampaign,
      toggleCampaignPause,
      simulateCampaignSendBatch,
      createSequence,
      updateSequence,
      createTemplate,
      updateTemplate,
      deleteTemplate,
      markThreadRead,
      reclassifyThread,
      sendInboxReply,
      moveCrmDeal,
      createCrmDeal,
      updateCrmDeal,
      deleteCrmDeal,
      ensureLeadInCrm,
      addMailbox,
      updateMailbox,
      verifyMailboxDns,
      addSuppression,
      removeSuppression,
      updateIntegrations,
      resetDemoData,
    }),
    [state, activeRoute, leadsFilterNiche, openCsvModalOnLeads, selectedLeadIds, selectedThreadId, toasts]
  );

  return <OutreachContext.Provider value={value}>{children}</OutreachContext.Provider>;
};

export function useOutreach() {
  const ctx = useContext(OutreachContext);
  if (!ctx) throw new Error('useOutreach must be used inside OutreachProvider');
  return ctx;
}
