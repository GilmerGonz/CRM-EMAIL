import React, { useState } from 'react';
import { PageHeader } from '../components/PageHeader';
import { useOutreach } from '../store/OutreachContext';
import { SuppressionEntry } from '../types/outreach';

interface DeliverabilityViewProps {
  onOpenMobileMenu: () => void;
}

export const DeliverabilityView: React.FC<DeliverabilityViewProps> = ({ onOpenMobileMenu }) => {
  const { state, verifyMailboxDns, addSuppression, removeSuppression } = useOutreach();

  const [suppModalOpen, setSuppModalOpen] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newReason, setNewReason] = useState<SuppressionEntry['reason']>('Manual');
  const [newOrigin, setNewOrigin] = useState('Exclusión manual');

  const handleAddSuppression = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail.trim() || !newEmail.includes('@')) return;
    addSuppression({
      email: newEmail.trim(),
      reason: newReason,
      origin: newOrigin.trim() || 'Manual',
    });
    setNewEmail('');
    setSuppModalOpen(false);
  };

  const renderDnsBadge = (status: 'Sin verificar' | 'Válido' | 'Error') => {
    const cls =
      status === 'Válido'
        ? 'bg-success-container text-on-success-container'
        : status === 'Error'
        ? 'bg-error-container text-on-error-container'
        : 'bg-warning-container text-on-warning-container';
    return (
      <span className={`px-gutter-sm py-gutter-xs rounded-full ${cls}`}>
        <span className="font-label text-label-sm">{status}</span>
      </span>
    );
  };

  return (
    <div className="flex-1 flex flex-col min-w-0">
      <PageHeader
        title="Entregabilidad y supresión global"
        badge={`Pausa automática si rebotes > ${state.integrations.autoPauseBounceThreshold}%`}
        onOpenMobileMenu={onOpenMobileMenu}
      />

      <main className="p-gutter-xl flex flex-col gap-gutter-xl max-w-7xl w-full mx-auto">
        {/* DNS / Domain Authentication */}
        <section className="bg-surface border border-outline rounded-lg p-gutter-xl flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-md text-on-surface">
            Autenticación de dominios y buzones
          </h2>
          <p className="font-body text-body-sm text-on-surface-muted">
            Estado real según verificación DNS y proveedor conectado. No se muestran verificaciones
            positivas simuladas.
          </p>
          <div className="overflow-x-auto border border-outline rounded">
            <table className="w-full text-left border-collapse">
              <thead className="bg-background border-b border-outline">
                <tr>
                  <th className="px-gutter-lg py-gutter-md">
                    <span className="font-label text-label-sm text-on-surface-muted uppercase">
                      Buzón / Dominio
                    </span>
                  </th>
                  <th className="px-gutter-lg py-gutter-md">
                    <span className="font-label text-label-sm text-on-surface-muted uppercase">
                      SPF
                    </span>
                  </th>
                  <th className="px-gutter-lg py-gutter-md">
                    <span className="font-label text-label-sm text-on-surface-muted uppercase">
                      DKIM
                    </span>
                  </th>
                  <th className="px-gutter-lg py-gutter-md">
                    <span className="font-label text-label-sm text-on-surface-muted uppercase">
                      DMARC
                    </span>
                  </th>
                  <th className="px-gutter-lg py-gutter-md">
                    <span className="font-label text-label-sm text-on-surface-muted uppercase">
                      Rebotes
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
                    <td className="px-gutter-lg py-gutter-md">{renderDnsBadge(mb.spf)}</td>
                    <td className="px-gutter-lg py-gutter-md">{renderDnsBadge(mb.dkim)}</td>
                    <td className="px-gutter-lg py-gutter-md">{renderDnsBadge(mb.dmarc)}</td>
                    <td className="px-gutter-lg py-gutter-md">
                      <span className="font-body text-body-sm text-on-surface tabular-nums">
                        {mb.bounceRate.toFixed(1)}%
                      </span>
                    </td>
                    <td className="px-gutter-lg py-gutter-md text-right">
                      <button
                        type="button"
                        onClick={() => verifyMailboxDns(mb.id)}
                        className="px-gutter-md py-gutter-xs rounded border border-outline-strong bg-surface text-on-surface hover:bg-surface-subtle font-label text-label-sm"
                      >
                        Verificar DNS
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Global Suppression List */}
        <section className="bg-surface border border-outline rounded-lg p-gutter-xl flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-title text-title-md text-on-surface">
                Lista global de supresión ({state.suppressionList.length})
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted">
                Bloqueo automático en todas las campañas futuras para bajas, rebotes y contactos
                excluidos.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSuppModalOpen(true)}
              className="px-gutter-md py-gutter-xs rounded border border-outline-strong bg-surface text-on-surface hover:bg-surface-subtle whitespace-nowrap"
            >
              <span className="font-label text-label-lg">Añadir a supresión</span>
            </button>
          </div>
          <div className="overflow-x-auto border border-outline rounded">
            <table className="w-full text-left border-collapse">
              <thead className="bg-background border-b border-outline">
                <tr>
                  <th className="px-gutter-lg py-gutter-md">
                    <span className="font-label text-label-sm text-on-surface-muted uppercase">
                      Email
                    </span>
                  </th>
                  <th className="px-gutter-lg py-gutter-md">
                    <span className="font-label text-label-sm text-on-surface-muted uppercase">
                      Motivo
                    </span>
                  </th>
                  <th className="px-gutter-lg py-gutter-md">
                    <span className="font-label text-label-sm text-on-surface-muted uppercase">
                      Origen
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
                {state.suppressionList.map((entry) => (
                  <tr key={entry.id}>
                    <td className="px-gutter-lg py-gutter-md">
                      <span className="font-mono text-mono-sm text-on-surface">{entry.email}</span>
                    </td>
                    <td className="px-gutter-lg py-gutter-md">
                      <span className="px-gutter-sm py-gutter-xs rounded-full bg-error-container text-on-error-container">
                        <span className="font-label text-label-sm">{entry.reason}</span>
                      </span>
                    </td>
                    <td className="px-gutter-lg py-gutter-md">
                      <span className="font-body text-body-sm text-on-surface-muted">
                        {entry.origin}
                      </span>
                    </td>
                    <td className="px-gutter-lg py-gutter-md text-right">
                      <button
                        type="button"
                        onClick={() => removeSuppression(entry.id)}
                        className="font-label text-label-sm text-on-surface-muted hover:text-on-surface"
                      >
                        Quitar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {suppModalOpen && (
        <div className="fixed inset-0 z-40 bg-primary/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="bg-surface border border-outline rounded-xl max-w-md w-full p-gutter-xl shadow-xl flex flex-col gap-gutter-lg"
          >
            <header className="flex items-center justify-between border-b border-outline pb-gutter-md">
              <h2 className="font-headline text-headline-md text-on-surface">
                Añadir email a supresión global
              </h2>
              <button
                type="button"
                onClick={() => setSuppModalOpen(false)}
                className="w-8 h-8 rounded border border-outline flex items-center justify-center text-on-surface-muted hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  close
                </span>
              </button>
            </header>
            <form onSubmit={handleAddSuppression} className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-on-surface">Correo electrónico</span>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="contacto@empresa.example"
                  className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md font-mono"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-on-surface">Motivo</span>
                <select
                  value={newReason}
                  onChange={(e) => setNewReason(e.target.value as SuppressionEntry['reason'])}
                  className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md"
                >
                  <option value="Manual">Manual</option>
                  <option value="Solicita baja">Solicita baja</option>
                  <option value="Rebote duro">Rebote duro</option>
                  <option value="Queja spam">Queja spam</option>
                </select>
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-on-surface">Origen</span>
                <input
                  type="text"
                  value={newOrigin}
                  onChange={(e) => setNewOrigin(e.target.value)}
                  className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md"
                />
              </label>
              <footer className="flex justify-end gap-gutter-sm pt-gutter-md border-t border-outline">
                <button
                  type="button"
                  onClick={() => setSuppModalOpen(false)}
                  className="px-gutter-lg py-gutter-sm rounded border border-outline-strong bg-surface text-on-surface"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-gutter-lg py-gutter-sm rounded bg-primary text-on-primary"
                >
                  Bloquear email
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
