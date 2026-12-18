import React, { useState } from 'react';
import { PageHeader } from '../components/PageHeader';
import { useOutreach } from '../store/OutreachContext';
import { CrmDeal, CrmStage } from '../types/outreach';

interface CrmViewProps {
  onOpenMobileMenu: () => void;
}

const STAGES: CrmStage[] = [
  'Lead nuevo',
  'Respondió',
  'Demo solicitada',
  'Cotización enviada',
  'Cerrado',
];

export const CrmView: React.FC<CrmViewProps> = ({ onOpenMobileMenu }) => {
  const { state, moveCrmDeal, createCrmDeal, updateCrmDeal, deleteCrmDeal } = useOutreach();

  const [draggedDealId, setDraggedDealId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<CrmStage | null>(null);
  const [editingDeal, setEditingDeal] = useState<CrmDeal | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  // Create form
  const [newCompany, setNewCompany] = useState('');
  const [newContact, setNewContact] = useState('');
  const [newNiche, setNewNiche] = useState('Inmobiliarias');
  const [newStage, setNewStage] = useState<CrmStage>('Lead nuevo');
  const [newInterest, setNewInterest] = useState('Interés: Página web 180 USD');
  const [newValue, setNewValue] = useState<string>('180');

  const handleDrop = (stage: CrmStage) => {
    if (draggedDealId) {
      moveCrmDeal(draggedDealId, stage);
    }
    setDraggedDealId(null);
    setDragOverStage(null);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCompany.trim()) return;
    createCrmDeal({
      company: newCompany.trim(),
      contactName: `${newContact.trim() || 'Contacto'} · ${newNiche}`,
      nicheName: newNiche,
      stage: newStage,
      interestOrAction: newInterest.trim(),
      valueUsd: Number(newValue) || undefined,
    });
    setNewCompany('');
    setNewContact('');
    setCreateOpen(false);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDeal) return;
    updateCrmDeal(editingDeal);
    setEditingDeal(null);
  };

  return (
    <div className="flex-1 flex flex-col min-w-0">
      <PageHeader
        title="CRM · Pipeline comercial"
        badge="Arrastra tarjetas entre etapas · Datos demo"
        onOpenMobileMenu={onOpenMobileMenu}
        actions={
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary px-gutter-lg py-gutter-sm rounded border border-primary hover:opacity-90 transition-opacity duration-150 whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              add
            </span>
            <span className="font-label text-label-lg">Nuevo trato</span>
          </button>
        }
      />

      <main className="p-gutter-xl overflow-x-auto flex-1">
        <div className="flex gap-gutter-md min-w-max items-start">
          {STAGES.map((stage) => {
            const deals = state.crmDeals.filter((d) => d.stage === stage);
            const isOver = dragOverStage === stage;

            return (
              <section
                key={stage}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverStage(stage);
                }}
                onDragLeave={() => setDragOverStage(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  handleDrop(stage);
                }}
                className={`w-72 border rounded-lg p-gutter-md flex flex-col gap-gutter-md transition-colors ${
                  isOver
                    ? 'bg-surface-subtle border-primary'
                    : 'bg-surface-subtle/60 border-outline'
                }`}
              >
                <header className="flex items-center justify-between px-gutter-xs">
                  <span className="font-title text-title-md text-on-surface">{stage}</span>
                  <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                    {deals.length}
                  </span>
                </header>

                <div className="flex flex-col gap-gutter-sm min-h-[140px]">
                  {deals.map((deal) => (
                    <article
                      key={deal.id}
                      draggable
                      onDragStart={() => setDraggedDealId(deal.id)}
                      onDragEnd={() => {
                        setDraggedDealId(null);
                        setDragOverStage(null);
                      }}
                      onClick={() => setEditingDeal(deal)}
                      className="bg-surface border border-outline rounded p-gutter-md flex flex-col gap-gutter-xs cursor-grab hover:border-outline-strong transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-title text-title-md text-on-surface">
                          {deal.company}
                        </span>
                        {deal.valueUsd ? (
                          <span className="font-mono text-mono-sm text-on-surface-muted tabular-nums shrink-0">
                            ${deal.valueUsd}
                          </span>
                        ) : null}
                      </div>
                      <span className="font-body text-body-sm text-on-surface-muted">
                        {deal.contactName}
                      </span>
                      <span className="font-label text-label-sm text-on-surface">
                        {deal.interestOrAction}
                      </span>
                    </article>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </main>

      {/* Create Deal Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-40 bg-primary/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="bg-surface border border-outline rounded-xl max-w-lg w-full p-gutter-xl shadow-xl flex flex-col gap-gutter-lg"
          >
            <header className="flex items-center justify-between border-b border-outline pb-gutter-md">
              <h2 className="font-headline text-headline-md text-on-surface">
                Nueva oportunidad en CRM
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="w-8 h-8 rounded border border-outline flex items-center justify-center text-on-surface-muted hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  close
                </span>
              </button>
            </header>
            <form onSubmit={handleCreateSubmit} className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-on-surface">Empresa</span>
                <input
                  type="text"
                  required
                  value={newCompany}
                  onChange={(e) => setNewCompany(e.target.value)}
                  placeholder="Ej. Clínica Dental Valle"
                  className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md"
                />
              </label>
              <div className="grid grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg text-on-surface">Contacto</span>
                  <input
                    type="text"
                    value={newContact}
                    onChange={(e) => setNewContact(e.target.value)}
                    placeholder="Ej. Dra. Lucía Paredes"
                    className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md"
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg text-on-surface">Nicho</span>
                  <select
                    value={newNiche}
                    onChange={(e) => setNewNiche(e.target.value)}
                    className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md"
                  >
                    {state.niches.map((n) => (
                      <option key={n.id} value={n.name}>
                        {n.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="grid grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg text-on-surface">Etapa</span>
                  <select
                    value={newStage}
                    onChange={(e) => setNewStage(e.target.value as CrmStage)}
                    className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md"
                  >
                    {STAGES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg text-on-surface">Valor est. (USD)</span>
                  <input
                    type="number"
                    min={0}
                    value={newValue}
                    onChange={(e) => setNewValue(e.target.value)}
                    className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md tabular-nums"
                  />
                </label>
              </div>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-on-surface">
                  Interés o próxima acción
                </span>
                <input
                  type="text"
                  value={newInterest}
                  onChange={(e) => setNewInterest(e.target.value)}
                  className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md"
                />
              </label>
              <footer className="flex justify-end gap-gutter-sm pt-gutter-md border-t border-outline">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-gutter-lg py-gutter-sm rounded border border-outline-strong bg-surface text-on-surface"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-gutter-lg py-gutter-sm rounded bg-primary text-on-primary"
                >
                  Crear trato
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}

      {/* Edit Deal Modal */}
      {editingDeal && (
        <div className="fixed inset-0 z-40 bg-primary/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="bg-surface border border-outline rounded-xl max-w-lg w-full p-gutter-xl shadow-xl flex flex-col gap-gutter-lg"
          >
            <header className="flex items-center justify-between border-b border-outline pb-gutter-md">
              <h2 className="font-headline text-headline-md text-on-surface">
                {editingDeal.company}
              </h2>
              <button
                type="button"
                onClick={() => setEditingDeal(null)}
                className="w-8 h-8 rounded border border-outline flex items-center justify-center text-on-surface-muted hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  close
                </span>
              </button>
            </header>
            <form onSubmit={handleSaveEdit} className="flex flex-col gap-gutter-md">
              <div className="grid grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg text-on-surface">Etapa</span>
                  <select
                    value={editingDeal.stage}
                    onChange={(e) =>
                      setEditingDeal({ ...editingDeal, stage: e.target.value as CrmStage })
                    }
                    className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md"
                  >
                    {STAGES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg text-on-surface">Valor (USD)</span>
                  <input
                    type="number"
                    min={0}
                    value={editingDeal.valueUsd || 0}
                    onChange={(e) =>
                      setEditingDeal({
                        ...editingDeal,
                        valueUsd: Number(e.target.value) || 0,
                      })
                    }
                    className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md tabular-nums"
                  />
                </label>
              </div>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-on-surface">
                  Interés / Próxima acción
                </span>
                <input
                  type="text"
                  value={editingDeal.interestOrAction}
                  onChange={(e) =>
                    setEditingDeal({ ...editingDeal, interestOrAction: e.target.value })
                  }
                  className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-on-surface">Notas internas</span>
                <textarea
                  rows={3}
                  value={editingDeal.notes || ''}
                  onChange={(e) => setEditingDeal({ ...editingDeal, notes: e.target.value })}
                  className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md"
                />
              </label>
              <footer className="flex items-center justify-between gap-gutter-sm pt-gutter-md border-t border-outline">
                <button
                  type="button"
                  onClick={() => {
                    deleteCrmDeal(editingDeal.id);
                    setEditingDeal(null);
                  }}
                  className="px-gutter-md py-gutter-xs rounded border border-outline-strong bg-error-container text-on-error-container"
                >
                  Eliminar
                </button>
                <div className="flex items-center gap-gutter-sm">
                  <button
                    type="button"
                    onClick={() => setEditingDeal(null)}
                    className="px-gutter-lg py-gutter-sm rounded border border-outline-strong bg-surface text-on-surface"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-gutter-lg py-gutter-sm rounded bg-primary text-on-primary"
                  >
                    Guardar cambios
                  </button>
                </div>
              </footer>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
