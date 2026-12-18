import React, { useState } from 'react';
import { PageHeader } from '../components/PageHeader';
import { useOutreach } from '../store/OutreachContext';
import { Niche } from '../types/outreach';

interface NichesViewProps {
  onOpenMobileMenu: () => void;
}

export const NichesView: React.FC<NichesViewProps> = ({ onOpenMobileMenu }) => {
  const {
    state,
    setActiveRoute,
    setLeadsFilterNiche,
    createNiche,
    updateNiche,
    addAvatarToNiche,
  } = useOutreach();

  const [selectedNicheId, setSelectedNicheId] = useState<string>(state.niches[0]?.id || '');
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [avatarOpen, setAvatarOpen] = useState(false);

  // Create form
  const [newName, setNewName] = useState('');
  const [newCountry, setNewCountry] = useState('');
  const [newCity, setNewCity] = useState('');
  const [newServices, setNewServices] = useState('');

  // Edit form
  const [editForm, setEditForm] = useState<Niche | null>(null);

  // Avatar form
  const [avatarName, setAvatarName] = useState('');
  const [avatarNeeds, setAvatarNeeds] = useState('');
  const [avatarOffer, setAvatarOffer] = useState('Oferta: Web 180 USD');

  const selectedNiche =
    state.niches.find((n) => n.id === selectedNicheId) || state.niches[0] || null;

  const getNicheLeadCount = (nicheName: string, fallback: number) => {
    const count = state.leads.filter(
      (l) => l.niche.toLowerCase() === nicheName.toLowerCase()
    ).length;
    return count > 0 ? count : fallback;
  };

  const handleCreateNiche = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const regionStr = [newCountry.trim(), newCity.trim()].filter(Boolean).join(' · ');
    const created = createNiche({
      name: newName,
      region: regionStr,
      servicesLabel: newServices,
    });
    setSelectedNicheId(created.id);
    setNewName('');
    setNewCountry('');
    setNewCity('');
    setNewServices('');
    setCreateOpen(false);
  };

  const handleOpenEdit = () => {
    if (!selectedNiche) return;
    setEditForm({ ...selectedNiche });
    setEditOpen(true);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editForm) return;
    updateNiche(editForm);
    setEditOpen(false);
  };

  const handleCreateAvatar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedNiche || !avatarName.trim()) return;
    addAvatarToNiche(selectedNiche.id, {
      name: avatarName.trim(),
      leadsCount: 0,
      needs:
        avatarNeeds.trim() ||
        'Necesidades potenciales: captación digital y seguimiento comercial.',
      offerLabel: avatarOffer.trim() || 'Oferta: Web 180 USD',
    });
    setAvatarName('');
    setAvatarNeeds('');
    setAvatarOpen(false);
  };

  return (
    <div className="flex-1 flex flex-col min-w-0">
      <PageHeader
        title="Nichos y avatares"
        badge="100% dinámico · Datos de demostración"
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
            <span className="font-label text-label-lg">Crear nicho</span>
          </button>
        }
      />

      <main className="p-gutter-xl flex flex-col gap-gutter-xl max-w-7xl w-full mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-lg items-start">
          {/* Left: Dynamic Niches */}
          <section
            aria-label="Lista de nichos"
            className="bg-surface border border-outline rounded-lg p-gutter-lg flex flex-col gap-gutter-md"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-title text-title-md text-on-surface">Sectores configurados</h2>
              <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                {state.niches.filter((n) => n.status === 'Activo').length} activos
              </span>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              {state.niches.map((niche) => {
                const isSelected = selectedNiche?.id === niche.id;
                const leadCount = getNicheLeadCount(niche.name, niche.leadsCount);
                return (
                  <button
                    key={niche.id}
                    type="button"
                    onClick={() => setSelectedNicheId(niche.id)}
                    className={`text-left p-gutter-md rounded border flex flex-col gap-gutter-xs transition-colors duration-150 ${
                      isSelected
                        ? 'border-primary bg-surface-subtle/70'
                        : 'border-outline hover:border-outline-strong'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-title text-title-md text-on-surface">{niche.name}</span>
                      <span
                        className={`px-gutter-sm py-gutter-xs rounded-full shrink-0 ${
                          niche.status === 'Activo'
                            ? 'bg-success-container text-on-success-container'
                            : 'bg-surface-subtle text-on-surface-muted'
                        }`}
                      >
                        <span className="font-label text-label-sm">{niche.status}</span>
                      </span>
                    </div>
                    <span className="font-body text-body-sm text-on-surface-muted">
                      {niche.region} · {niche.avatars.length}{' '}
                      {niche.avatars.length === 1 ? 'avatar' : 'avatares'} · {leadCount} leads
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Right: Niche Detail + ICP Avatars */}
          {selectedNiche && (
            <section
              aria-label="Detalle del nicho y avatares"
              className="lg:col-span-2 flex flex-col gap-gutter-lg"
            >
              <article className="bg-surface border border-outline rounded-lg p-gutter-xl flex flex-col gap-gutter-md">
                <div className="flex flex-wrap items-start justify-between gap-gutter-md">
                  <div className="flex flex-col gap-gutter-xs">
                    <h2 className="font-headline text-headline-md text-on-surface">
                      {selectedNiche.name}
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      {selectedNiche.description}
                    </p>
                  </div>
                  <div className="flex items-center gap-gutter-xs">
                    <button
                      type="button"
                      onClick={handleOpenEdit}
                      className="px-gutter-md py-gutter-xs rounded border border-outline-strong bg-surface text-on-surface hover:bg-surface-subtle whitespace-nowrap"
                    >
                      <span className="font-label text-label-lg">Editar nicho</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md pt-gutter-md border-t border-outline">
                  <div>
                    <span className="block font-label text-label-sm text-on-surface-muted">
                      País / Región
                    </span>
                    <span className="font-body text-body-sm text-on-surface">
                      {selectedNiche.region}
                    </span>
                  </div>
                  <div>
                    <span className="block font-label text-label-sm text-on-surface-muted">
                      Hipótesis a investigar
                    </span>
                    <span className="font-body text-body-sm text-on-surface">
                      {selectedNiche.hypothesis}
                    </span>
                  </div>
                  <div>
                    <span className="block font-label text-label-sm text-on-surface-muted">
                      Servicios de Cacique
                    </span>
                    <span className="font-body text-body-sm text-on-surface">
                      {selectedNiche.servicesLabel}
                    </span>
                  </div>
                </div>
              </article>

              {/* Avatars (ICP) */}
              <div className="bg-surface border border-outline rounded-lg p-gutter-xl flex flex-col gap-gutter-md">
                <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                  <div className="flex flex-col gap-gutter-xs">
                    <h3 className="font-title text-title-md text-on-surface">
                      Avatares / ICP asociados
                    </h3>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      Reutilizables en múltiples campañas de correo frío.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAvatarOpen(true)}
                    className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded border border-outline-strong bg-surface text-on-surface hover:bg-surface-subtle whitespace-nowrap"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      add
                    </span>
                    <span className="font-label text-label-lg">Nuevo avatar</span>
                  </button>
                </div>

                {selectedNiche.avatars.length === 0 ? (
                  <div className="p-gutter-lg rounded border border-outline bg-background text-center">
                    <p className="font-body text-body-sm text-on-surface-muted">
                      Aún no hay avatares configurados para este sector. Crea el primero arriba.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                    {selectedNiche.avatars.map((av) => (
                      <article
                        key={av.id}
                        className="border border-outline rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-sm"
                      >
                        <div className="flex flex-col gap-gutter-sm">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-title text-title-md text-on-surface">
                              {av.name}
                            </span>
                            <span className="font-label text-label-sm text-on-surface-muted tabular-nums shrink-0">
                              {av.leadsCount} leads
                            </span>
                          </div>
                          <p className="font-body text-body-sm text-on-surface-muted">{av.needs}</p>
                        </div>
                        <div className="pt-gutter-sm border-t border-outline flex items-center justify-between">
                          <span className="font-label text-label-sm text-on-surface-muted">
                            {av.offerLabel}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setLeadsFilterNiche(selectedNiche.name);
                              setActiveRoute('leads');
                            }}
                            className="font-label text-label-lg text-on-surface hover:underline"
                          >
                            Ver leads
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}
        </div>
      </main>

      {/* Modal: Create Niche */}
      {createOpen && (
        <div className="fixed inset-0 z-40 bg-primary/40 backdrop-blur-sm flex items-center justify-center p-4 sm:p-gutter-xl">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="nicheModalTitle"
            className="bg-surface border border-outline rounded-xl max-w-xl w-full p-gutter-xl shadow-xl flex flex-col gap-gutter-lg"
          >
            <header className="flex items-center justify-between border-b border-outline pb-gutter-md">
              <h2 id="nicheModalTitle" className="font-headline text-headline-md text-on-surface">
                Crear nuevo nicho
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label="Cerrar modal"
                className="w-8 h-8 rounded border border-outline flex items-center justify-center text-on-surface-muted hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  close
                </span>
              </button>
            </header>
            <form onSubmit={handleCreateNiche} className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-on-surface">Nombre del nicho</span>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Ej. Estudios contables, Empresas de logística, Restaurantes..."
                  className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md text-on-surface focus:border-primary focus:outline-none"
                />
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg text-on-surface">País (opcional)</span>
                  <input
                    type="text"
                    value={newCountry}
                    onChange={(e) => setNewCountry(e.target.value)}
                    placeholder="Ej. México"
                    className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md text-on-surface focus:border-primary focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg text-on-surface">
                    Región o ciudad (opcional)
                  </span>
                  <input
                    type="text"
                    value={newCity}
                    onChange={(e) => setNewCity(e.target.value)}
                    placeholder="Ej. Guadalajara"
                    className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md text-on-surface focus:border-primary focus:outline-none"
                  />
                </label>
              </div>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-on-surface">
                  Servicios de Cacique relevantes
                </span>
                <input
                  type="text"
                  value={newServices}
                  onChange={(e) => setNewServices(e.target.value)}
                  placeholder="Ej. Página web profesional, Automatización WhatsApp"
                  className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md text-on-surface focus:border-primary focus:outline-none"
                />
              </label>
              <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-md border-t border-outline">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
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

      {/* Modal: Edit Niche */}
      {editOpen && editForm && (
        <div className="fixed inset-0 z-40 bg-primary/40 backdrop-blur-sm flex items-center justify-center p-4 sm:p-gutter-xl">
          <div
            role="dialog"
            aria-modal="true"
            className="bg-surface border border-outline rounded-xl max-w-xl w-full p-gutter-xl shadow-xl flex flex-col gap-gutter-lg"
          >
            <header className="flex items-center justify-between border-b border-outline pb-gutter-md">
              <h2 className="font-headline text-headline-md text-on-surface">Editar nicho</h2>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="w-8 h-8 rounded border border-outline flex items-center justify-center text-on-surface-muted hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  close
                </span>
              </button>
            </header>
            <form onSubmit={handleSaveEdit} className="flex flex-col gap-gutter-md">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg text-on-surface">Nombre</span>
                  <input
                    type="text"
                    required
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md text-on-surface"
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg text-on-surface">Estado</span>
                  <select
                    value={editForm.status}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        status: e.target.value as Niche['status'],
                      })
                    }
                    className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md text-on-surface"
                  >
                    <option value="Activo">Activo</option>
                    <option value="Pausado">Pausado</option>
                    <option value="Archivado">Archivado</option>
                  </select>
                </label>
              </div>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-on-surface">País / Región</span>
                <input
                  type="text"
                  value={editForm.region}
                  onChange={(e) => setEditForm({ ...editForm, region: e.target.value })}
                  className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md text-on-surface"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-on-surface">
                  Hipótesis a investigar
                </span>
                <input
                  type="text"
                  value={editForm.hypothesis}
                  onChange={(e) => setEditForm({ ...editForm, hypothesis: e.target.value })}
                  className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md text-on-surface"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-on-surface">
                  Servicios de Cacique
                </span>
                <input
                  type="text"
                  value={editForm.servicesLabel}
                  onChange={(e) => setEditForm({ ...editForm, servicesLabel: e.target.value })}
                  className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md text-on-surface"
                />
              </label>
              <footer className="flex justify-end gap-gutter-sm pt-gutter-md border-t border-outline">
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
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
              </footer>
            </form>
          </div>
        </div>
      )}

      {/* Modal: New Avatar */}
      {avatarOpen && selectedNiche && (
        <div className="fixed inset-0 z-40 bg-primary/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="bg-surface border border-outline rounded-xl max-w-lg w-full p-gutter-xl shadow-xl flex flex-col gap-gutter-lg"
          >
            <header className="flex items-center justify-between border-b border-outline pb-gutter-md">
              <h2 className="font-headline text-headline-md text-on-surface">
                Nuevo avatar en {selectedNiche.name}
              </h2>
              <button
                type="button"
                onClick={() => setAvatarOpen(false)}
                className="w-8 h-8 rounded border border-outline flex items-center justify-center text-on-surface-muted hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  close
                </span>
              </button>
            </header>
            <form onSubmit={handleCreateAvatar} className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-on-surface">Nombre del avatar / ICP</span>
                <input
                  type="text"
                  required
                  value={avatarName}
                  onChange={(e) => setAvatarName(e.target.value)}
                  placeholder="Ej. Broker independiente (2–5 asesores)"
                  className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md text-on-surface"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-on-surface">
                  Necesidades potenciales
                </span>
                <textarea
                  rows={3}
                  value={avatarNeeds}
                  onChange={(e) => setAvatarNeeds(e.target.value)}
                  placeholder="Describe el dolor principal y la solución..."
                  className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md text-on-surface"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-on-surface">Oferta sugerida</span>
                <input
                  type="text"
                  value={avatarOffer}
                  onChange={(e) => setAvatarOffer(e.target.value)}
                  className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md text-on-surface"
                />
              </label>
              <footer className="flex justify-end gap-gutter-sm pt-gutter-md border-t border-outline">
                <button
                  type="button"
                  onClick={() => setAvatarOpen(false)}
                  className="px-gutter-lg py-gutter-sm rounded border border-outline-strong bg-surface text-on-surface"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-gutter-lg py-gutter-sm rounded bg-primary text-on-primary"
                >
                  Añadir avatar
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
