import React, { useEffect, useMemo, useState } from 'react';
import { CsvImportModal } from '../components/CsvImportModal';
import { PageHeader } from '../components/PageHeader';
import { useOutreach } from '../store/OutreachContext';
import { EmailVerificationStatus, Lead } from '../types/outreach';

interface LeadsViewProps {
  onOpenMobileMenu: () => void;
}

const PAGE_SIZE = 10;

export const LeadsView: React.FC<LeadsViewProps> = ({ onOpenMobileMenu }) => {
  const {
    state,
    leadsFilterNiche,
    setLeadsFilterNiche,
    openCsvModalOnLeads,
    setOpenCsvModalOnLeads,
    selectedLeadIds,
    toggleLeadSelection,
    setLeadSelectionBatch,
    clearLeadSelection,
    createCampaignFromSelection,
    addLeadsToList,
    addSuppression,
    removeSuppression,
    notify,
  } = useOutreach();

  const [activeTab, setActiveTab] = useState<'all' | 'lists' | 'suppression'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeListId, setActiveListId] = useState<string>('all');
  const [page, setPage] = useState(1);
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [listModalOpen, setListModalOpen] = useState(false);
  const [targetListId, setTargetListId] = useState<string>(state.leadLists[0]?.id || '');
  const [newListName, setNewListName] = useState('');
  const [detailLead, setDetailLead] = useState<Lead | null>(null);

  useEffect(() => {
    if (openCsvModalOnLeads) {
      setCsvModalOpen(true);
      setOpenCsvModalOnLeads(false);
    }
  }, [openCsvModalOnLeads, setOpenCsvModalOnLeads]);

  useEffect(() => {
    setPage(1);
  }, [searchQuery, leadsFilterNiche, activeTab, activeListId]);

  const uniqueNiches = useMemo(() => {
    const set = new Set<string>();
    state.niches.forEach((n) => set.add(n.name));
    state.leads.forEach((l) => set.add(l.niche));
    return Array.from(set);
  }, [state.niches, state.leads]);

  const filteredLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.leads.filter((lead) => {
      if (activeTab === 'suppression' && lead.verificationStatus !== 'suppressed') return false;
      if (activeTab === 'lists' && activeListId !== 'all' && !lead.listIds.includes(activeListId)) {
        return false;
      }
      if (leadsFilterNiche !== 'all' && lead.niche !== leadsFilterNiche) return false;
      if (!q) return true;
      return (
        lead.company.toLowerCase().includes(q) ||
        lead.firstName.toLowerCase().includes(q) ||
        lead.lastName.toLowerCase().includes(q) ||
        lead.email.toLowerCase().includes(q) ||
        lead.city.toLowerCase().includes(q)
      );
    });
  }, [state.leads, activeTab, activeListId, leadsFilterNiche, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredLeads.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginatedLeads = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredLeads.slice(start, start + PAGE_SIZE);
  }, [filteredLeads, currentPage]);

  const selectedSet = useMemo(() => new Set(selectedLeadIds), [selectedLeadIds]);

  const allVisibleSelected =
    paginatedLeads.length > 0 && paginatedLeads.every((l) => selectedSet.has(l.id));

  const handleToggleAllVisible = (checked: boolean) => {
    setLeadSelectionBatch(
      paginatedLeads.map((l) => l.id),
      checked
    );
  };

  const handleSelectAllFiltered = () => {
    setLeadSelectionBatch(
      filteredLeads.map((l) => l.id),
      true
    );
    notify(`${filteredLeads.length} leads filtrados seleccionados.`, 'success');
  };

  const handleExportSelection = () => {
    const picked = state.leads.filter((l) => selectedSet.has(l.id));
    if (picked.length === 0) return;
    const header = 'empresa,nombre,apellido,cargo,email,verificacion,nicho,avatar,ciudad,pais';
    const rows = picked.map((l) =>
      [
        l.company,
        l.firstName,
        l.lastName,
        l.role,
        l.email,
        l.verificationStatus,
        l.niche,
        l.avatar,
        l.city,
        l.country,
      ]
        .map((val) => `"${String(val).replace(/"/g, '""')}"`)
        .join(',')
    );
    const csvContent = [header, ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cacique-leads-seleccion-${picked.length}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    notify(`Exportados ${picked.length} contactos en CSV.`, 'success');
  };

  const handleConfirmAddToList = (e: React.FormEvent) => {
    e.preventDefault();
    if (newListName.trim()) {
      addLeadsToList(selectedLeadIds, { newListName });
    } else if (targetListId) {
      addLeadsToList(selectedLeadIds, { listId: targetListId });
    }
    setNewListName('');
    setListModalOpen(false);
  };

  const renderVerificationBadge = (status: EmailVerificationStatus) => {
    if (status === 'valid') {
      return (
        <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container">
          <span className="w-1.5 h-1.5 rounded-full bg-success" aria-hidden="true" />
          <span className="font-label text-label-sm">Válido (MX)</span>
        </span>
      );
    }
    if (status === 'role-based') {
      return (
        <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-warning-container text-on-warning-container">
          <span className="w-1.5 h-1.5 rounded-full bg-warning" aria-hidden="true" />
          <span className="font-label text-label-sm">Role-based</span>
        </span>
      );
    }
    if (status === 'catch-all') {
      return (
        <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-warning-container text-on-warning-container">
          <span className="w-1.5 h-1.5 rounded-full bg-warning" aria-hidden="true" />
          <span className="font-label text-label-sm">Catch-all</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-error-container text-on-error-container">
        <span className="w-1.5 h-1.5 rounded-full bg-error" aria-hidden="true" />
        <span className="font-label text-label-sm">En supresión</span>
      </span>
    );
  };

  return (
    <div className="flex-1 flex flex-col min-w-0">
      <PageHeader
        title="Leads"
        badge="Datos de demostración"
        onOpenMobileMenu={onOpenMobileMenu}
        actions={
          <>
            <button
              type="button"
              onClick={() => setCsvModalOpen(true)}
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

      <main className="p-gutter-xl pb-28 flex flex-col gap-gutter-lg max-w-7xl w-full mx-auto">
        {/* Tabs & Filters */}
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <div
              role="tablist"
              aria-label="Vistas de leads"
              className="inline-flex items-center p-gutter-xs bg-surface-subtle rounded border border-outline gap-gutter-xs"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'all'}
                onClick={() => setActiveTab('all')}
                className={`px-gutter-md py-gutter-xs rounded-sm transition-colors whitespace-nowrap ${
                  activeTab === 'all'
                    ? 'bg-surface text-on-surface shadow-xs'
                    : 'text-on-surface-muted hover:text-on-surface'
                }`}
              >
                <span className="font-label text-label-lg">Todos los leads</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'lists'}
                onClick={() => setActiveTab('lists')}
                className={`px-gutter-md py-gutter-xs rounded-sm transition-colors whitespace-nowrap ${
                  activeTab === 'lists'
                    ? 'bg-surface text-on-surface shadow-xs'
                    : 'text-on-surface-muted hover:text-on-surface'
                }`}
              >
                <span className="font-label text-label-lg">Listas ({state.leadLists.length})</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'suppression'}
                onClick={() => setActiveTab('suppression')}
                className={`px-gutter-md py-gutter-xs rounded-sm transition-colors whitespace-nowrap ${
                  activeTab === 'suppression'
                    ? 'bg-surface text-on-surface shadow-xs'
                    : 'text-on-surface-muted hover:text-on-surface'
                }`}
              >
                <span className="font-label text-label-lg">
                  Supresión ({state.suppressionList.length})
                </span>
              </button>
            </div>

            {activeTab === 'lists' && (
              <select
                aria-label="Filtrar por lista"
                value={activeListId}
                onChange={(e) => setActiveListId(e.target.value)}
                className="py-gutter-xs pl-3 pr-8 rounded border border-outline-strong bg-surface text-body-sm text-on-surface"
              >
                <option value="all">Todas las listas</option>
                {state.leadLists.map((list) => (
                  <option key={list.id} value={list.id}>
                    {list.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            <div className="relative">
              <span
                className="material-symbols-outlined text-[18px] text-on-surface-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              >
                search
              </span>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar empresa, contacto o email..."
                className="pl-9 pr-3 py-gutter-xs rounded border border-outline-strong bg-surface text-body-sm text-on-surface placeholder:text-on-surface-muted focus:border-primary focus:outline-none w-64"
              />
            </div>

            <select
              aria-label="Filtrar por nicho"
              value={leadsFilterNiche}
              onChange={(e) => setLeadsFilterNiche(e.target.value)}
              className="py-gutter-xs pl-3 pr-8 rounded border border-outline-strong bg-surface text-body-sm text-on-surface focus:border-primary focus:outline-none"
            >
              <option value="all">Todos los nichos</option>
              {uniqueNiches.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleSelectAllFiltered}
              className="inline-flex items-center justify-center gap-gutter-xs bg-surface text-on-surface px-gutter-md py-gutter-xs rounded border border-outline-strong hover:bg-surface-subtle transition-colors duration-150 whitespace-nowrap shrink-0"
            >
              <span className="font-label text-label-lg">Seleccionar filtrados</span>
            </button>
          </div>
        </div>

        {/* Selectable Table */}
        <div className="bg-surface border border-outline rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-background border-b border-outline">
                <tr>
                  <th scope="col" className="w-10 px-gutter-lg py-gutter-md">
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={(e) => handleToggleAllVisible(e.target.checked)}
                      aria-label="Seleccionar todos los contactos visibles"
                      className="rounded-sm border-outline-strong text-primary focus:ring-primary"
                    />
                  </th>
                  <th scope="col" className="px-gutter-lg py-gutter-md">
                    <span className="font-label text-label-sm text-on-surface-muted uppercase tracking-wider">
                      Empresa
                    </span>
                  </th>
                  <th scope="col" className="px-gutter-lg py-gutter-md">
                    <span className="font-label text-label-sm text-on-surface-muted uppercase tracking-wider">
                      Contacto y cargo
                    </span>
                  </th>
                  <th scope="col" className="px-gutter-lg py-gutter-md">
                    <span className="font-label text-label-sm text-on-surface-muted uppercase tracking-wider">
                      Email y verificación
                    </span>
                  </th>
                  <th scope="col" className="px-gutter-lg py-gutter-md">
                    <span className="font-label text-label-sm text-on-surface-muted uppercase tracking-wider">
                      Nicho / Avatar
                    </span>
                  </th>
                  <th scope="col" className="px-gutter-lg py-gutter-md">
                    <span className="font-label text-label-sm text-on-surface-muted uppercase tracking-wider">
                      Ubicación
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline">
                {paginatedLeads.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-gutter-xl py-12 text-center">
                      <div className="flex flex-col items-center gap-gutter-sm">
                        <span className="font-title text-title-md text-on-surface">
                          No hay leads que coincidan con el filtro actual
                        </span>
                        <p className="font-body text-body-sm text-on-surface-muted">
                          Prueba limpiando la búsqueda o importa un archivo CSV con nuevos contactos.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setSearchQuery('');
                            setLeadsFilterNiche('all');
                            setActiveTab('all');
                          }}
                          className="mt-1 px-gutter-md py-gutter-xs rounded border border-outline-strong bg-surface text-on-surface hover:bg-surface-subtle"
                        >
                          <span className="font-label text-label-lg">Restablecer filtros</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedLeads.map((lead) => {
                    const isSelected = selectedSet.has(lead.id);
                    return (
                      <tr
                        key={lead.id}
                        aria-selected={isSelected}
                        className={`transition-colors duration-150 ${
                          isSelected
                            ? 'bg-surface-subtle/60 hover:bg-surface-subtle'
                            : 'hover:bg-surface-subtle/40'
                        }`}
                      >
                        <td className="px-gutter-lg py-gutter-md">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleLeadSelection(lead.id)}
                            aria-label={`Seleccionar ${lead.company}`}
                            className="rounded-sm border-outline-strong text-primary focus:ring-primary"
                          />
                        </td>
                        <td className="px-gutter-lg py-gutter-md">
                          <button
                            type="button"
                            onClick={() => setDetailLead(lead)}
                            className="flex flex-col text-left hover:underline"
                          >
                            <span className="font-body text-body-md font-medium text-on-surface">
                              {lead.company}
                            </span>
                            <span className="font-label text-label-sm text-on-surface-muted">
                              {lead.domain}
                            </span>
                          </button>
                        </td>
                        <td className="px-gutter-lg py-gutter-md">
                          <div className="flex flex-col">
                            <span className="font-body text-body-sm text-on-surface">
                              {lead.firstName} {lead.lastName}
                            </span>
                            <span className="font-label text-label-sm text-on-surface-muted">
                              {lead.role}
                            </span>
                          </div>
                        </td>
                        <td className="px-gutter-lg py-gutter-md">
                          <div className="flex flex-col gap-gutter-xs items-start">
                            <span className="font-mono text-mono-sm text-on-surface">
                              {lead.email}
                            </span>
                            {renderVerificationBadge(lead.verificationStatus)}
                          </div>
                        </td>
                        <td className="px-gutter-lg py-gutter-md">
                          <div className="flex flex-col">
                            <span className="font-body text-body-sm text-on-surface">
                              {lead.niche}
                            </span>
                            <span className="font-label text-label-sm text-on-surface-muted">
                              {lead.avatar}
                            </span>
                          </div>
                        </td>
                        <td className="px-gutter-lg py-gutter-md">
                          <span className="font-body text-body-sm text-on-surface-muted whitespace-nowrap">
                            {lead.city}, {lead.country}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="px-gutter-lg py-gutter-md bg-background border-t border-outline flex flex-wrap items-center justify-between gap-gutter-sm">
            <span className="font-body text-body-sm text-on-surface-muted tabular-nums">
              Mostrando {paginatedLeads.length} de {filteredLeads.length} leads · Página{' '}
              {currentPage} de {totalPages} · La selección se conserva entre páginas y filtros
            </span>
            <div className="flex items-center gap-gutter-xs">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-gutter-md py-gutter-xs rounded border border-outline bg-surface text-on-surface hover:bg-surface-subtle disabled:opacity-40"
              >
                <span className="font-label text-label-lg">Anterior</span>
              </button>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-gutter-md py-gutter-xs rounded border border-outline bg-surface text-on-surface hover:bg-surface-subtle disabled:opacity-40"
              >
                <span className="font-label text-label-lg">Siguiente</span>
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Floating Multi-Select Action Bar */}
      {selectedLeadIds.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-30 bg-primary text-on-primary rounded-full px-gutter-xl py-gutter-md shadow-lg flex flex-wrap items-center justify-center gap-gutter-md max-w-[95vw]">
          <span className="font-label text-label-lg tabular-nums whitespace-nowrap">
            {selectedLeadIds.length === 1
              ? '1 contacto seleccionado'
              : `${selectedLeadIds.length} contactos seleccionados`}
          </span>
          <div className="hidden sm:block h-4 w-px bg-on-primary/20" aria-hidden="true" />
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <button
              type="button"
              onClick={() => createCampaignFromSelection(selectedLeadIds)}
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-surface text-on-surface hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                campaign
              </span>
              <span className="font-label text-label-lg">Crear campaña</span>
            </button>
            <button
              type="button"
              onClick={() => setListModalOpen(true)}
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-on-primary/10 text-on-primary hover:bg-on-primary/20 transition-colors whitespace-nowrap"
            >
              <span className="font-label text-label-lg">Añadir a lista</span>
            </button>
            <button
              type="button"
              onClick={handleExportSelection}
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-on-primary/10 text-on-primary hover:bg-on-primary/20 transition-colors whitespace-nowrap"
            >
              <span className="font-label text-label-lg">Exportar selección</span>
            </button>
            <button
              type="button"
              onClick={clearLeadSelection}
              className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full text-on-primary/80 hover:text-on-primary transition-colors whitespace-nowrap"
            >
              <span className="font-label text-label-lg">Quitar selección</span>
            </button>
          </div>
        </div>
      )}

      {/* Add to List Modal */}
      {listModalOpen && (
        <div className="fixed inset-0 z-40 bg-primary/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="addListTitle"
            className="bg-surface border border-outline rounded-xl max-w-md w-full p-gutter-xl shadow-xl flex flex-col gap-gutter-lg"
          >
            <header className="flex items-center justify-between border-b border-outline pb-gutter-md">
              <h2 id="addListTitle" className="font-headline text-headline-md text-on-surface">
                Añadir {selectedLeadIds.length} contactos a lista
              </h2>
              <button
                type="button"
                onClick={() => setListModalOpen(false)}
                className="w-8 h-8 rounded border border-outline flex items-center justify-center text-on-surface-muted hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  close
                </span>
              </button>
            </header>
            <form onSubmit={handleConfirmAddToList} className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-on-surface">
                  Seleccionar lista existente
                </span>
                <select
                  value={targetListId}
                  onChange={(e) => setTargetListId(e.target.value)}
                  className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md text-on-surface"
                >
                  {state.leadLists.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-on-surface">
                  O crear una lista nueva (opcional)
                </span>
                <input
                  type="text"
                  value={newListName}
                  onChange={(e) => setNewListName(e.target.value)}
                  placeholder="Ej. Constructoras Monterrey Q1"
                  className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md text-on-surface"
                />
              </label>
              <footer className="flex justify-end gap-gutter-sm pt-gutter-md border-t border-outline">
                <button
                  type="button"
                  onClick={() => setListModalOpen(false)}
                  className="px-gutter-lg py-gutter-sm rounded border border-outline-strong bg-surface text-on-surface"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-gutter-lg py-gutter-sm rounded bg-primary text-on-primary"
                >
                  Guardar en lista
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}

      {/* Lead Detail Modal */}
      {detailLead && (
        <div className="fixed inset-0 z-40 bg-primary/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="bg-surface border border-outline rounded-xl max-w-lg w-full p-gutter-xl shadow-xl flex flex-col gap-gutter-lg"
          >
            <header className="flex items-start justify-between border-b border-outline pb-gutter-md">
              <div>
                <h2 className="font-headline text-headline-md text-on-surface">
                  {detailLead.company}
                </h2>
                <p className="font-mono text-mono-sm text-on-surface-muted">{detailLead.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setDetailLead(null)}
                className="w-8 h-8 rounded border border-outline flex items-center justify-center text-on-surface-muted hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  close
                </span>
              </button>
            </header>
            <div className="grid grid-cols-2 gap-gutter-md text-body-sm">
              <div>
                <span className="block font-label text-label-sm text-on-surface-muted">
                  Contacto
                </span>
                <span className="text-on-surface">
                  {detailLead.firstName} {detailLead.lastName}
                </span>
              </div>
              <div>
                <span className="block font-label text-label-sm text-on-surface-muted">Cargo</span>
                <span className="text-on-surface">{detailLead.role}</span>
              </div>
              <div>
                <span className="block font-label text-label-sm text-on-surface-muted">
                  Nicho / Avatar
                </span>
                <span className="text-on-surface">
                  {detailLead.niche} · {detailLead.avatar}
                </span>
              </div>
              <div>
                <span className="block font-label text-label-sm text-on-surface-muted">
                  Ubicación
                </span>
                <span className="text-on-surface">
                  {detailLead.city}, {detailLead.country}
                </span>
              </div>
            </div>
            <footer className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-md border-t border-outline">
              {detailLead.verificationStatus === 'suppressed' ? (
                <button
                  type="button"
                  onClick={() => {
                    const entry = state.suppressionList.find(
                      (s) => s.email.toLowerCase() === detailLead.email.toLowerCase()
                    );
                    if (entry) removeSuppression(entry.id);
                    setDetailLead(null);
                  }}
                  className="px-gutter-md py-gutter-xs rounded border border-outline-strong bg-surface text-on-surface hover:bg-surface-subtle"
                >
                  Quitar de supresión
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    addSuppression({
                      email: detailLead.email,
                      reason: 'Manual',
                      origin: 'Ficha de lead',
                    });
                    setDetailLead(null);
                  }}
                  className="px-gutter-md py-gutter-xs rounded border border-outline-strong bg-error-container text-on-error-container"
                >
                  Añadir a supresión
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  createCampaignFromSelection([detailLead.id]);
                  setDetailLead(null);
                }}
                className="px-gutter-lg py-gutter-sm rounded bg-primary text-on-primary"
              >
                Usar en campaña
              </button>
            </footer>
          </div>
        </div>
      )}

      <CsvImportModal open={csvModalOpen} onClose={() => setCsvModalOpen(false)} />
    </div>
  );
};
