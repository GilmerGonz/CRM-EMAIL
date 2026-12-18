import React, { useState } from 'react';
import { PageHeader } from '../components/PageHeader';
import { useOutreach } from '../store/OutreachContext';
import { IntegrationSettings, Mailbox } from '../types/outreach';

interface IntegrationsViewProps {
  onOpenMobileMenu: () => void;
  focusSection?: 'mailboxes' | 'integrations';
}

export const IntegrationsView: React.FC<IntegrationsViewProps> = ({
  onOpenMobileMenu,
  focusSection = 'mailboxes',
}) => {
  const { state, addMailbox, updateMailbox, updateIntegrations, notify } = useOutreach();

  const [smtpModalOpen, setSmtpModalOpen] = useState(false);
  const [instantlyModalOpen, setInstantlyModalOpen] = useState(false);
  const [addMailboxOpen, setAddMailboxOpen] = useState(false);

  // SMTP form
  const [smtpProvider, setSmtpProvider] = useState<IntegrationSettings['smtpProvider']>(
    state.integrations.smtpProvider
  );
  const [smtpHost, setSmtpHost] = useState(state.integrations.smtpHost);
  const [smtpPort, setSmtpPort] = useState(String(state.integrations.smtpPort));
  const [smtpUser, setSmtpUser] = useState(
    state.integrations.smtpUser || 'comercial@cacique.example'
  );

  // Instantly form
  const [instantlyKey, setInstantlyKey] = useState('');

  // New mailbox form
  const [newMbEmail, setNewMbEmail] = useState('');
  const [newMbProvider, setNewMbProvider] = useState<Mailbox['provider']>('SMTP / Zoho');
  const [newMbLimit, setNewMbLimit] = useState('25');

  const handleSaveSmtp = (e: React.FormEvent) => {
    e.preventDefault();
    updateIntegrations({
      smtpConfigured: true,
      smtpProvider,
      smtpHost,
      smtpPort: Number(smtpPort) || 587,
      smtpUser,
      googleWorkspaceConnected: smtpProvider === 'Gmail OAuth 2.0',
      googleWorkspaceEmail: smtpUser,
    });
    setSmtpModalOpen(false);
  };

  const handleSaveInstantly = (e: React.FormEvent) => {
    e.preventDefault();
    if (!instantlyKey.trim()) return;
    const masked =
      instantlyKey.length > 8
        ? `${instantlyKey.slice(0, 4)}••••${instantlyKey.slice(-4)}`
        : '••••••••';
    updateIntegrations({
      instantlyConnected: true,
      instantlyApiKeyMasked: masked,
    });
    setInstantlyKey('');
    setInstantlyModalOpen(false);
  };

  const handleAddMailbox = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMbEmail.trim() || !newMbEmail.includes('@')) return;
    addMailbox({
      email: newMbEmail.trim(),
      provider: newMbProvider,
      status: 'Conectado',
      dailyLimit: Number(newMbLimit) || 25,
      sentToday: 0,
      spf: 'Sin verificar',
      dkim: 'Sin verificar',
      dmarc: 'Sin verificar',
      bounceRate: 0,
    });
    setNewMbEmail('');
    setAddMailboxOpen(false);
  };

  return (
    <div className="flex-1 flex flex-col min-w-0">
      <PageHeader
        title={focusSection === 'integrations' ? 'Integraciones y motores de envío' : 'Buzones e integraciones'}
        onOpenMobileMenu={onOpenMobileMenu}
        actions={
          <button
            type="button"
            onClick={() => setAddMailboxOpen(true)}
            className="inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary px-gutter-lg py-gutter-sm rounded border border-primary hover:opacity-90 whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              add
            </span>
            <span className="font-label text-label-lg">Añadir buzón</span>
          </button>
        }
      />

      <main className="p-gutter-xl flex flex-col gap-gutter-xl max-w-7xl w-full mx-auto">
        {/* Integration Cards */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
          <article className="bg-surface border border-outline rounded-lg p-gutter-xl flex flex-col justify-between gap-gutter-lg">
            <div className="flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-headline text-headline-md text-on-surface">
                  Motor Propio SMTP / Gmail ($0/mes)
                </h2>
                <span className="px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container shrink-0">
                  <span className="font-label text-label-sm">
                    {state.integrations.smtpConfigured ? 'Configurado' : 'Sin costo mensual'}
                  </span>
                </span>
              </div>
              <p className="font-body text-body-sm text-on-surface-muted">
                Envía directo desde tu servidor Node.js usando Gmail OAuth 2.0, Zoho Mail Free,
                Brevo Free (300/día) o Resend Free (100/día), sin pagar Instantly.
              </p>
              <span className="font-mono text-mono-sm text-on-surface-muted">
                {state.integrations.smtpConfigured
                  ? `${state.integrations.smtpProvider} · ${state.integrations.smtpUser}`
                  : 'Cola interna · Intervalos anti-ráfaga'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSmtpModalOpen(true)}
              className="inline-flex items-center justify-center bg-primary text-on-primary px-gutter-lg py-gutter-sm rounded hover:opacity-90"
            >
              <span className="font-label text-label-lg">
                {state.integrations.smtpConfigured
                  ? 'Editar configuración SMTP / Gmail'
                  : 'Configurar buzón SMTP / Gmail'}
              </span>
            </button>
          </article>

          <article className="bg-surface border border-outline rounded-lg p-gutter-xl flex flex-col justify-between gap-gutter-lg">
            <div className="flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-headline text-headline-md text-on-surface">
                  Instantly API v2 (Opcional)
                </h2>
                <span
                  className={`px-gutter-sm py-gutter-xs rounded-full border shrink-0 ${
                    state.integrations.instantlyConnected
                      ? 'bg-success-container text-on-success-container border-transparent'
                      : 'bg-surface-subtle text-on-surface border-outline'
                  }`}
                >
                  <span className="font-label text-label-sm">
                    {state.integrations.instantlyConnected ? 'Conectado' : 'Opcional · De pago'}
                  </span>
                </span>
              </div>
              <p className="font-body text-body-sm text-on-surface-muted">
                No es obligatorio. Puedes operar al 100% con el motor propio SMTP/Gmail gratuito y
                conectar Instantly solo si decides contratarlo más adelante.
              </p>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-mono-sm text-on-surface-muted truncate">
                  Webhook: /api/webhooks/instantly
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(`${window.location.origin}/api/webhooks/instantly`);
                    notify('URL de webhook copiada.', 'neutral');
                  }}
                  className="font-label text-label-sm text-on-surface hover:underline shrink-0"
                >
                  Copiar
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setInstantlyModalOpen(true)}
              className="inline-flex items-center justify-center bg-surface text-on-surface px-gutter-lg py-gutter-sm rounded border border-outline-strong hover:bg-surface-subtle"
            >
              <span className="font-label text-label-lg">
                {state.integrations.instantlyConnected
                  ? `API Key activa (${state.integrations.instantlyApiKeyMasked})`
                  : 'Conectar API Key (opcional)'}
              </span>
            </button>
          </article>
        </section>

        {/* Mailboxes Quota Config */}
        <section className="bg-surface border border-outline rounded-lg p-gutter-xl flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-title text-title-md text-on-surface">
                Límites diarios por buzón
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted">
                Configura la cuota individual de cada buzón. El volumen total (50+ diarios) es
                escalable sin tope fijo en código.
              </p>
            </div>
            <span className="font-label text-label-lg text-on-surface tabular-nums">
              Capacidad total: {state.mailboxes.reduce((s, m) => s + m.dailyLimit, 0)} / día
            </span>
          </div>

          <div className="overflow-x-auto border border-outline rounded">
            <table className="w-full text-left border-collapse">
              <thead className="bg-background border-b border-outline">
                <tr>
                  <th className="px-gutter-lg py-gutter-md">
                    <span className="font-label text-label-sm text-on-surface-muted uppercase">
                      Dirección
                    </span>
                  </th>
                  <th className="px-gutter-lg py-gutter-md">
                    <span className="font-label text-label-sm text-on-surface-muted uppercase">
                      Proveedor
                    </span>
                  </th>
                  <th className="px-gutter-lg py-gutter-md">
                    <span className="font-label text-label-sm text-on-surface-muted uppercase">
                      Estado
                    </span>
                  </th>
                  <th className="px-gutter-lg py-gutter-md">
                    <span className="font-label text-label-sm text-on-surface-muted uppercase">
                      Límite diario
                    </span>
                  </th>
                  <th className="px-gutter-lg py-gutter-md text-right">
                    <span className="font-label text-label-sm text-on-surface-muted uppercase">
                      Acción
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline">
                {state.mailboxes.map((mb) => (
                  <tr key={mb.id}>
                    <td className="px-gutter-lg py-gutter-md">
                      <span className="font-mono text-mono-sm text-on-surface">{mb.email}</span>
                    </td>
                    <td className="px-gutter-lg py-gutter-md">
                      <span className="font-body text-body-sm text-on-surface">{mb.provider}</span>
                    </td>
                    <td className="px-gutter-lg py-gutter-md">
                      <span
                        className={`px-gutter-sm py-gutter-xs rounded-full ${
                          mb.status === 'Conectado'
                            ? 'bg-success-container text-on-success-container'
                            : mb.status === 'Pausado'
                            ? 'bg-surface-subtle text-on-surface-muted'
                            : 'bg-warning-container text-on-warning-container'
                        }`}
                      >
                        <span className="font-label text-label-sm">{mb.status}</span>
                      </span>
                    </td>
                    <td className="px-gutter-lg py-gutter-md">
                      <div className="inline-flex items-center gap-2">
                        <input
                          type="number"
                          min={1}
                          max={500}
                          value={mb.dailyLimit}
                          aria-label={`Límite diario de ${mb.email}`}
                          onChange={(e) =>
                            updateMailbox({
                              ...mb,
                              dailyLimit: Math.max(1, Number(e.target.value) || 1),
                            })
                          }
                          className="w-20 rounded border border-outline-strong bg-surface px-2 py-1 text-body-sm tabular-nums"
                        />
                        <span className="font-body text-body-sm text-on-surface-muted">/ día</span>
                      </div>
                    </td>
                    <td className="px-gutter-lg py-gutter-md text-right">
                      <button
                        type="button"
                        onClick={() => {
                          const nextStatus =
                            mb.status === 'Conectado' ? 'Pausado' : 'Conectado';
                          updateMailbox({ ...mb, status: nextStatus });
                          notify(
                            `${mb.email} marcado como ${nextStatus}.`,
                            nextStatus === 'Conectado' ? 'success' : 'neutral'
                          );
                        }}
                        className="px-gutter-md py-gutter-xs rounded border border-outline-strong bg-surface text-on-surface hover:bg-surface-subtle font-label text-label-sm"
                      >
                        {mb.status === 'Conectado' ? 'Pausar' : 'Activar'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* SMTP / Gmail Modal */}
      {smtpModalOpen && (
        <div className="fixed inset-0 z-40 bg-primary/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="bg-surface border border-outline rounded-xl max-w-lg w-full p-gutter-xl shadow-xl flex flex-col gap-gutter-lg"
          >
            <header className="flex items-center justify-between border-b border-outline pb-gutter-md">
              <h2 className="font-headline text-headline-md text-on-surface">
                Configurar Motor Propio SMTP / Gmail
              </h2>
              <button
                type="button"
                onClick={() => setSmtpModalOpen(false)}
                className="w-8 h-8 rounded border border-outline flex items-center justify-center text-on-surface-muted hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  close
                </span>
              </button>
            </header>
            <form onSubmit={handleSaveSmtp} className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-on-surface">Proveedor gratuito</span>
                <select
                  value={smtpProvider}
                  onChange={(e) =>
                    setSmtpProvider(e.target.value as IntegrationSettings['smtpProvider'])
                  }
                  className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md"
                >
                  <option value="Gmail OAuth 2.0">Gmail OAuth 2.0</option>
                  <option value="Zoho Mail Free">Zoho Mail Free</option>
                  <option value="Brevo Free">Brevo Free (300/día)</option>
                  <option value="Resend Free">Resend Free (100/día)</option>
                  <option value="SMTP Personalizado">SMTP Personalizado</option>
                </select>
              </label>
              <div className="grid grid-cols-3 gap-gutter-md">
                <label className="col-span-2 flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg text-on-surface">Servidor SMTP</span>
                  <input
                    type="text"
                    value={smtpHost}
                    onChange={(e) => setSmtpHost(e.target.value)}
                    className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md font-mono"
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg text-on-surface">Puerto</span>
                  <input
                    type="number"
                    value={smtpPort}
                    onChange={(e) => setSmtpPort(e.target.value)}
                    className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md tabular-nums"
                  />
                </label>
              </div>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-on-surface">
                  Usuario / Email emisor
                </span>
                <input
                  type="email"
                  required
                  value={smtpUser}
                  onChange={(e) => setSmtpUser(e.target.value)}
                  className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md font-mono"
                />
              </label>
              <footer className="flex justify-end gap-gutter-sm pt-gutter-md border-t border-outline">
                <button
                  type="button"
                  onClick={() => setSmtpModalOpen(false)}
                  className="px-gutter-lg py-gutter-sm rounded border border-outline-strong bg-surface text-on-surface"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-gutter-lg py-gutter-sm rounded bg-primary text-on-primary"
                >
                  Guardar y conectar
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}

      {/* Instantly Modal */}
      {instantlyModalOpen && (
        <div className="fixed inset-0 z-40 bg-primary/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="bg-surface border border-outline rounded-xl max-w-md w-full p-gutter-xl shadow-xl flex flex-col gap-gutter-lg"
          >
            <header className="flex items-center justify-between border-b border-outline pb-gutter-md">
              <h2 className="font-headline text-headline-md text-on-surface">
                Conectar Instantly API v2
              </h2>
              <button
                type="button"
                onClick={() => setInstantlyModalOpen(false)}
                className="w-8 h-8 rounded border border-outline flex items-center justify-center text-on-surface-muted hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  close
                </span>
              </button>
            </header>
            <form onSubmit={handleSaveInstantly} className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-on-surface">API Key v2</span>
                <input
                  type="password"
                  required
                  value={instantlyKey}
                  onChange={(e) => setInstantlyKey(e.target.value)}
                  placeholder="ins_live_••••••••••••••••"
                  className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md font-mono"
                />
              </label>
              <footer className="flex justify-end gap-gutter-sm pt-gutter-md border-t border-outline">
                <button
                  type="button"
                  onClick={() => setInstantlyModalOpen(false)}
                  className="px-gutter-lg py-gutter-sm rounded border border-outline-strong bg-surface text-on-surface"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-gutter-lg py-gutter-sm rounded bg-primary text-on-primary"
                >
                  Conectar Instantly
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}

      {/* Add Mailbox Modal */}
      {addMailboxOpen && (
        <div className="fixed inset-0 z-40 bg-primary/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="bg-surface border border-outline rounded-xl max-w-md w-full p-gutter-xl shadow-xl flex flex-col gap-gutter-lg"
          >
            <header className="flex items-center justify-between border-b border-outline pb-gutter-md">
              <h2 className="font-headline text-headline-md text-on-surface">
                Añadir nuevo buzón emisor
              </h2>
              <button
                type="button"
                onClick={() => setAddMailboxOpen(false)}
                className="w-8 h-8 rounded border border-outline flex items-center justify-center text-on-surface-muted hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  close
                </span>
              </button>
            </header>
            <form onSubmit={handleAddMailbox} className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-on-surface">Dirección de correo</span>
                <input
                  type="email"
                  required
                  value={newMbEmail}
                  onChange={(e) => setNewMbEmail(e.target.value)}
                  placeholder="ventas@cacique.example"
                  className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md font-mono"
                />
              </label>
              <div className="grid grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg text-on-surface">Proveedor</span>
                  <select
                    value={newMbProvider}
                    onChange={(e) => setNewMbProvider(e.target.value as Mailbox['provider'])}
                    className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md"
                  >
                    <option value="SMTP / Zoho">SMTP / Zoho</option>
                    <option value="Google Workspace">Google Workspace</option>
                    <option value="Brevo">Brevo</option>
                    <option value="Resend">Resend</option>
                    <option value="Instantly">Instantly</option>
                  </select>
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg text-on-surface">Límite diario</span>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={newMbLimit}
                    onChange={(e) => setNewMbLimit(e.target.value)}
                    className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md tabular-nums"
                  />
                </label>
              </div>
              <footer className="flex justify-end gap-gutter-sm pt-gutter-md border-t border-outline">
                <button
                  type="button"
                  onClick={() => setAddMailboxOpen(false)}
                  className="px-gutter-lg py-gutter-sm rounded border border-outline-strong bg-surface text-on-surface"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-gutter-lg py-gutter-sm rounded bg-primary text-on-primary"
                >
                  Añadir buzón
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
