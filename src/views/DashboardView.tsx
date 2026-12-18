import React, { useState } from 'react';
import { PageHeader } from '../components/PageHeader';
import { useOutreach } from '../store/OutreachContext';

interface DashboardViewProps {
  onOpenMobileMenu: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onOpenMobileMenu }) => {
  const {
    state,
    setActiveRoute,
    setLeadsFilterNiche,
    setOpenCsvModalOnLeads,
    createNiche,
    createCampaignFromSelection,
  } = useOutreach();

  const [nicheModalOpen, setNicheModalOpen] = useState(false);
  const [nicheName, setNicheName] = useState('');
  const [nicheRegion, setNicheRegion] = useState('');
  const [nicheServices, setNicheServices] = useState('');

  const totalDailyQuota = state.mailboxes.reduce((sum, m) => sum + m.dailyLimit, 0);
  const totalSentToday = state.mailboxes.reduce((sum, m) => sum + m.sentToday, 0);
  const validLeadsCount = state.leads.filter((l) => l.verificationStatus === 'valid').length;
  const suppressedCount = state.suppressionList.length;
  const draftCampaignsCount = state.campaigns.filter((c) => c.status === 'Borrador').length;
  const authorizedCampaignsCount = state.campaigns.filter((c) => c.status === 'Autorizada').length;
  const anyConnectedMailbox = state.mailboxes.some((m) => m.status === 'Conectado');

  const handleOpenImportCsv = () => {
    setOpenCsvModalOnLeads(true);
    setActiveRoute('leads');
  };

  const handleCreateNicheSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nicheName.trim()) return;
    createNiche({
      name: nicheName,
      region: nicheRegion,
      servicesLabel: nicheServices,
    });
    setNicheName('');
    setNicheRegion('');
    setNicheServices('');
    setNicheModalOpen(false);
  };

  const getNicheLeadCount = (nicheNameVal: string, fallback: number) => {
    const matched = state.leads.filter(
      (l) => l.niche.toLowerCase() === nicheNameVal.toLowerCase()
    ).length;
    return matched > 0 ? matched : fallback;
  };

  return (
    <div className="flex-1 flex flex-col min-w-0">
      <PageHeader
        title="Dashboard"
        badge="Datos de demostración"
        onOpenMobileMenu={onOpenMobileMenu}
        actions={
          <>
            <button
              type="button"
              onClick={handleOpenImportCsv}
              className="inline-flex items-center justify-center gap-gutter-sm bg-surface text-on-surface px-gutter-lg py-gutter-sm rounded border border-outline-strong hover:bg-surface-subtle transition-colors duration-150 whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                upload_file
              </span>
              <span className="font-label text-label-lg">Importar CSV</span>
            </button>
            <button
              type="button"
              onClick={() => createCampaignFromSelection()}
              className="inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary px-gutter-lg py-gutter-sm rounded border border-primary hover:opacity-90 transition-opacity duration-150 whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                add
              </span>
              <span className="font-label text-label-lg">Nueva campaña</span>
            </button>
          </>
        }
      />

      <main className="p-gutter-xl flex flex-col gap-gutter-xl max-w-7xl w-full mx-auto">
        {/* Integration Transparency Notice */}
        <section
          aria-label="Estado de integraciones"
          className="bg-surface border border-outline rounded-lg p-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md"
        >
          <div className="flex items-center gap-gutter-md">
            <div
              className={`w-9 h-9 rounded flex items-center justify-center shrink-0 ${
                anyConnectedMailbox
                  ? 'bg-success-container text-on-success-container'
                  : 'bg-warning-container text-on-warning-container'
              }`}
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                {anyConnectedMailbox ? 'check_circle' : 'info'}
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-title text-title-md text-on-surface">
                {anyConnectedMailbox
                  ? 'Motor de envío configurado y listo'
                  : 'Motores de envío pendientes de conexión real'}
              </span>
              <p className="font-body text-body-sm text-on-surface-muted">
                {anyConnectedMailbox
                  ? 'Tienes buzones activos en tu espacio de trabajo. Puedes ajustar límites diarios o añadir proveedores adicionales.'
                  : 'Instantly y Google Workspace aún no tienen credenciales activas. Los envíos reales requieren conectar al menos un buzón autorizado.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveRoute('integrations')}
            className="inline-flex items-center justify-center gap-gutter-sm bg-surface text-on-surface px-gutter-md py-gutter-xs rounded border border-outline-strong hover:bg-surface-subtle transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            <span className="font-label text-label-lg">Configurar integraciones</span>
          </button>
        </section>

        {/* KPI Grid */}
        <section
          aria-label="Métricas operativas"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch"
        >
          <article className="bg-surface border border-outline rounded-lg p-gutter-xl shadow-xs flex flex-col justify-between gap-gutter-md h-full">
            <header className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-label text-label-lg text-on-surface-muted">
                Objetivo diario configurado
              </h2>
              <span
                className="material-symbols-outlined text-[18px] text-on-surface-muted"
                aria-hidden="true"
              >
                schedule_send
              </span>
            </header>
            <div className="flex items-baseline gap-gutter-sm">
              <span className="font-display text-display-lg text-on-surface tabular-nums">
                {totalSentToday} / {totalDailyQuota}
              </span>
              <span className="font-body text-body-sm text-on-surface-muted">enviados hoy</span>
            </div>
            <p className="font-body text-body-sm text-on-surface-muted">
              Capacidad escalable según cuotas de buzones conectados.
            </p>
          </article>

          <article className="bg-surface border border-outline rounded-lg p-gutter-xl shadow-xs flex flex-col justify-between gap-gutter-md h-full">
            <header className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-label text-label-lg text-on-surface-muted">Leads disponibles</h2>
              <span
                className="material-symbols-outlined text-[18px] text-on-surface-muted"
                aria-hidden="true"
              >
                group
              </span>
            </header>
            <div className="flex items-baseline gap-gutter-sm">
              <span className="font-display text-display-lg text-on-surface tabular-nums">
                {state.leads.length}
              </span>
              <span className="font-body text-body-sm text-on-surface-muted">
                en {state.niches.length} nichos (demo)
              </span>
            </div>
            <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
              {validLeadsCount} con sintaxis válida · {suppressedCount} en supresión global.
            </p>
          </article>

          <article className="bg-surface border border-outline rounded-lg p-gutter-xl shadow-xs flex flex-col justify-between gap-gutter-md h-full">
            <header className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-label text-label-lg text-on-surface-muted">Campañas</h2>
              <span
                className="material-symbols-outlined text-[18px] text-on-surface-muted"
                aria-hidden="true"
              >
                campaign
              </span>
            </header>
            <div className="flex items-baseline gap-gutter-sm">
              <span className="font-display text-display-lg text-on-surface tabular-nums">
                {authorizedCampaignsCount > 0 ? authorizedCampaignsCount : draftCampaignsCount}
              </span>
              <span className="font-body text-body-sm text-on-surface-muted">
                {authorizedCampaignsCount > 0 ? 'autorizadas' : 'en borrador'}
              </span>
            </div>
            <p className="font-body text-body-sm text-on-surface-muted">
              Requieren autorización manual antes de iniciar envíos.
            </p>
          </article>

          <article className="bg-surface border border-outline rounded-lg p-gutter-xl shadow-xs flex flex-col justify-between gap-gutter-md h-full">
            <header className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-label text-label-lg text-on-surface-muted">Respuestas reales</h2>
              <span
                className="material-symbols-outlined text-[18px] text-on-surface-muted"
                aria-hidden="true"
              >
                mark_email_read
              </span>
            </header>
            <div className="flex items-baseline gap-gutter-sm">
              <span className="font-display text-display-lg text-on-surface tabular-nums">
                {anyConnectedMailbox ? state.inboxThreads.length : 0}
              </span>
              <span className="font-body text-body-sm text-on-surface-muted">registradas</span>
            </div>
            <p className="font-body text-body-sm text-on-surface-muted">
              Sin métricas simuladas; sincronización vía webhook.
            </p>
          </article>
        </section>

        {/* Two-Column Operational Split */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-lg items-start">
          {/* Left: Dynamic Niches & Avatars (2 cols) */}
          <div className="lg:col-span-2 bg-surface border border-outline rounded-lg p-gutter-xl flex flex-col gap-gutter-lg">
            <div className="flex flex-wrap items-center justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-headline text-headline-md text-on-surface">
                  Nichos y avatares configurados
                </h2>
                <p className="font-body text-body-sm text-on-surface-muted">
                  Sistema 100% dinámico: crea, edita o archiva cualquier sector sin modificar código.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNicheModalOpen(true)}
                className="inline-flex items-center justify-center gap-gutter-xs bg-surface text-on-surface px-gutter-md py-gutter-xs rounded border border-outline-strong hover:bg-surface-subtle transition-colors duration-150 whitespace-nowrap shrink-0"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  add
                </span>
                <span className="font-label text-label-lg">Crear nicho</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              {state.niches.map((niche) => (
                <article
                  key={niche.id}
                  onClick={() => {
                    setLeadsFilterNiche(niche.name);
                    setActiveRoute('niches');
                  }}
                  className="border border-outline rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-sm hover:border-outline-strong transition-colors duration-150 cursor-pointer"
                >
                  <div className="flex flex-col gap-gutter-sm">
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <span className="font-title text-title-md text-on-surface">{niche.name}</span>
                      <span
                        className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full ${
                          niche.status === 'Activo'
                            ? 'bg-success-container text-on-success-container'
                            : 'bg-surface-subtle text-on-surface-muted'
                        }`}
                      >
                        <span className="font-label text-label-sm">{niche.status}</span>
                      </span>
                    </div>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      {niche.summaryAvatarText}
                    </p>
                  </div>
                  <div className="pt-gutter-sm border-t border-outline flex items-center justify-between text-on-surface-muted">
                    <span className="font-label text-label-sm tabular-nums">
                      {getNicheLeadCount(niche.name, niche.leadsCount)} leads ·{' '}
                      {niche.avatars.length}{' '}
                      {niche.avatars.length === 1 ? 'avatar' : 'avatares'}
                    </span>
                    <span className="font-label text-label-sm truncate max-w-[140px]">
                      {niche.servicesLabel}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </div>

          {/* Right: Daily Sending Capacity & Commercial Offers */}
          <div className="flex flex-col gap-gutter-lg">
            <div className="bg-surface border border-outline rounded-lg p-gutter-xl flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between">
                <h2 className="font-title text-title-md text-on-surface">
                  Distribución por buzón
                </h2>
                <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                  Meta: {totalDailyQuota}/día
                </span>
              </div>
              <p className="font-body text-body-sm text-on-surface-muted">
                El motor distribuye envíos según las cuotas individuales configuradas, evitando ráfagas.
              </p>
              <div className="flex flex-col gap-gutter-sm">
                {state.mailboxes.map((mb) => (
                  <button
                    key={mb.id}
                    type="button"
                    onClick={() => setActiveRoute('mailboxes')}
                    className="w-full text-left p-gutter-md rounded border border-outline bg-background hover:border-outline-strong flex items-center justify-between transition-colors"
                  >
                    <div className="flex flex-col min-w-0">
                      <span className="font-mono text-mono-sm text-on-surface truncate">
                        {mb.email}
                      </span>
                      <span className="font-label text-label-sm text-on-surface-muted">
                        {mb.provider} · {mb.status}
                      </span>
                    </div>
                    <span className="font-label text-label-lg text-on-surface tabular-nums shrink-0">
                      {mb.dailyLimit} / día
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-surface border border-outline rounded-lg p-gutter-xl flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between">
                <h2 className="font-title text-title-md text-on-surface">Ofertas de Cacique</h2>
                <button
                  type="button"
                  onClick={() => setActiveRoute('services')}
                  className="font-label text-label-sm text-on-surface-muted hover:text-on-surface"
                >
                  Ver catálogo
                </button>
              </div>
              <ul className="flex flex-col gap-gutter-sm">
                {state.services.slice(0, 3).map((srv, idx) => (
                  <li
                    key={srv.id}
                    className={`flex items-center justify-between py-gutter-xs ${
                      idx < Math.min(state.services.length, 3) - 1 ? 'border-b border-outline' : ''
                    }`}
                  >
                    <span className="font-body text-body-sm text-on-surface">{srv.title}</span>
                    <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                      {srv.priceLabel}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </main>

      {/* Quick Create Niche Modal */}
      {nicheModalOpen && (
        <div className="fixed inset-0 z-40 bg-primary/40 backdrop-blur-sm flex items-center justify-center p-4 sm:p-gutter-xl">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="dashNicheTitle"
            className="bg-surface border border-outline rounded-xl max-w-xl w-full p-gutter-xl shadow-xl flex flex-col gap-gutter-lg"
          >
            <header className="flex items-center justify-between border-b border-outline pb-gutter-md">
              <h2 id="dashNicheTitle" className="font-headline text-headline-md text-on-surface">
                Crear nuevo nicho
              </h2>
              <button
                type="button"
                onClick={() => setNicheModalOpen(false)}
                aria-label="Cerrar modal"
                className="w-8 h-8 rounded border border-outline flex items-center justify-center text-on-surface-muted hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  close
                </span>
              </button>
            </header>
            <form onSubmit={handleCreateNicheSubmit} className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-on-surface">Nombre del nicho</span>
                <input
                  type="text"
                  required
                  value={nicheName}
                  onChange={(e) => setNicheName(e.target.value)}
                  placeholder="Ej. Estudios contables, Empresas de logística..."
                  className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md text-on-surface focus:border-primary focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-on-surface">País / Región</span>
                <input
                  type="text"
                  value={nicheRegion}
                  onChange={(e) => setNicheRegion(e.target.value)}
                  placeholder="Ej. México, Colombia"
                  className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md text-on-surface focus:border-primary focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-on-surface">
                  Servicios de Cacique relevantes
                </span>
                <input
                  type="text"
                  value={nicheServices}
                  onChange={(e) => setNicheServices(e.target.value)}
                  placeholder="Ej. Página web profesional, Automatización WhatsApp"
                  className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md text-on-surface focus:border-primary focus:outline-none"
                />
              </label>
              <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-md border-t border-outline">
                <button
                  type="button"
                  onClick={() => setNicheModalOpen(false)}
                  className="px-gutter-lg py-gutter-sm rounded border border-outline-strong bg-surface text-on-surface hover:bg-surface-subtle"
                >
                  <span className="font-label text-label-lg">Cancelar</span>
                </button>
                <button
                  type="submit"
                  className="px-gutter-lg py-gutter-sm rounded bg-primary text-on-primary hover:opacity-90"
                >
                  <span className="font-label text-label-lg">Guardar nicho</span>
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
