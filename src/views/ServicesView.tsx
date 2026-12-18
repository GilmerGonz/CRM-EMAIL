import React, { useState } from 'react';
import { PageHeader } from '../components/PageHeader';
import { useOutreach } from '../store/OutreachContext';
import { ServiceOffer } from '../types/outreach';

interface ServicesViewProps {
  onOpenMobileMenu: () => void;
}

export const ServicesView: React.FC<ServicesViewProps> = ({ onOpenMobileMenu }) => {
  const { state, createService, updateService, duplicateService, deleteService } = useOutreach();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ServiceOffer | null>(null);
  const [codeLabel, setCodeLabel] = useState('');
  const [title, setTitle] = useState('');
  const [priceLabel, setPriceLabel] = useState('');
  const [bulletsText, setBulletsText] = useState('');

  const openCreate = () => {
    setEditing(null);
    setCodeLabel(`Oferta ${state.services.length + 1}`);
    setTitle('');
    setPriceLabel('Según diagnóstico');
    setBulletsText('');
    setModalOpen(true);
  };

  const openEdit = (srv: ServiceOffer) => {
    setEditing(srv);
    setCodeLabel(srv.codeLabel);
    setTitle(srv.title);
    setPriceLabel(srv.priceLabel);
    setBulletsText(srv.bullets.join('\n'));
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const bullets = bulletsText
      .split('\n')
      .map((b) => b.replace(/^[•\-*]\s*/, '').trim())
      .filter(Boolean);

    if (editing) {
      updateService({
        ...editing,
        codeLabel: codeLabel.trim() || editing.codeLabel,
        title: title.trim(),
        priceLabel: priceLabel.trim() || 'Según diagnóstico',
        bullets,
      });
    } else {
      createService({
        codeLabel: codeLabel.trim() || `Oferta ${state.services.length + 1}`,
        title: title.trim(),
        priceLabel: priceLabel.trim() || 'Según diagnóstico',
        bullets,
      });
    }
    setModalOpen(false);
  };

  return (
    <div className="flex-1 flex flex-col min-w-0">
      <PageHeader
        title="Servicios y ofertas de Cacique"
        onOpenMobileMenu={onOpenMobileMenu}
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary px-gutter-lg py-gutter-sm rounded border border-primary hover:opacity-90 transition-opacity duration-150 whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              add
            </span>
            <span className="font-label text-label-lg">Nueva oferta</span>
          </button>
        }
      />

      <main className="p-gutter-xl flex flex-col gap-gutter-xl max-w-7xl w-full mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-lg items-stretch">
          {state.services.map((srv) => (
            <article
              key={srv.id}
              className="bg-surface border border-outline rounded-lg p-gutter-xl flex flex-col justify-between gap-gutter-lg h-full"
            >
              <div className="flex flex-col gap-gutter-md">
                <header className="flex items-start justify-between gap-gutter-sm">
                  <div className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-on-surface-muted uppercase">
                      {srv.codeLabel}
                    </span>
                    <h2 className="font-headline text-headline-md text-on-surface">{srv.title}</h2>
                  </div>
                  <span className="px-gutter-sm py-gutter-xs rounded-full bg-surface-subtle text-on-surface border border-outline shrink-0">
                    <span className="font-label text-label-sm tabular-nums">{srv.priceLabel}</span>
                  </span>
                </header>
                <ul className="flex flex-col gap-gutter-xs text-body-sm text-on-surface-muted">
                  {srv.bullets.map((item, idx) => (
                    <li key={idx}>• {item}</li>
                  ))}
                </ul>
              </div>
              <footer className="pt-gutter-md border-t border-outline flex items-center justify-between gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => duplicateService(srv.id)}
                  className="px-gutter-md py-gutter-xs rounded border border-outline-strong bg-surface text-on-surface hover:bg-surface-subtle"
                >
                  <span className="font-label text-label-lg">Duplicar</span>
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(srv)}
                  className="px-gutter-md py-gutter-xs rounded bg-primary text-on-primary hover:opacity-90"
                >
                  <span className="font-label text-label-lg">Editar oferta</span>
                </button>
              </footer>
            </article>
          ))}
        </div>
      </main>

      {modalOpen && (
        <div className="fixed inset-0 z-40 bg-primary/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="bg-surface border border-outline rounded-xl max-w-lg w-full p-gutter-xl shadow-xl flex flex-col gap-gutter-lg"
          >
            <header className="flex items-center justify-between border-b border-outline pb-gutter-md">
              <h2 className="font-headline text-headline-md text-on-surface">
                {editing ? 'Editar oferta' : 'Nueva oferta comercial'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 rounded border border-outline flex items-center justify-center text-on-surface-muted hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  close
                </span>
              </button>
            </header>
            <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
              <div className="grid grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg text-on-surface">Etiqueta</span>
                  <input
                    type="text"
                    value={codeLabel}
                    onChange={(e) => setCodeLabel(e.target.value)}
                    className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md"
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg text-on-surface">Precio / Referencia</span>
                  <input
                    type="text"
                    value={priceLabel}
                    onChange={(e) => setPriceLabel(e.target.value)}
                    className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md"
                  />
                </label>
              </div>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-on-surface">Título de la oferta</span>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-on-surface">
                  Entregables (uno por línea)
                </span>
                <textarea
                  rows={5}
                  value={bulletsText}
                  onChange={(e) => setBulletsText(e.target.value)}
                  placeholder="Dominio propio y hosting durante 1 año..."
                  className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-sm"
                />
              </label>
              <footer className="flex items-center justify-between gap-gutter-sm pt-gutter-md border-t border-outline">
                {editing && state.services.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      deleteService(editing.id);
                      setModalOpen(false);
                    }}
                    className="px-gutter-md py-gutter-xs rounded border border-outline-strong bg-error-container text-on-error-container"
                  >
                    Eliminar
                  </button>
                ) : (
                  <span />
                )}
                <div className="flex items-center gap-gutter-sm">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-gutter-lg py-gutter-sm rounded border border-outline-strong bg-surface text-on-surface"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-gutter-lg py-gutter-sm rounded bg-primary text-on-primary"
                  >
                    Guardar oferta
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
