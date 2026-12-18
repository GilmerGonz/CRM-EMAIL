import React, { useState } from 'react';
import { PageHeader } from '../components/PageHeader';
import { useOutreach } from '../store/OutreachContext';
import { EmailTemplate } from '../types/outreach';

interface SecondaryProps {
  onOpenMobileMenu: () => void;
}

export const SequencesView: React.FC<SecondaryProps> = ({ onOpenMobileMenu }) => {
  const { state, createSequence, setActiveRoute } = useOutreach();
  const [name, setName] = useState('');
  const [niche, setNiche] = useState(state.niches[0]?.name || 'Inmobiliarias');
  const [open, setOpen] = useState(false);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    createSequence({
      name: name.trim(),
      nicheName: niche,
      description: 'Secuencia de seguimiento personalizada en 3 pasos.',
      steps: state.sequences[0]?.steps || [],
    });
    setName('');
    setOpen(false);
  };

  return (
    <div className="flex-1 flex flex-col min-w-0">
      <PageHeader
        title="Secuencias de prospección"
        onOpenMobileMenu={onOpenMobileMenu}
        actions={
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-gutter-sm bg-primary text-on-primary px-gutter-lg py-gutter-sm rounded"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              add
            </span>
            <span className="font-label text-label-lg">Nueva secuencia</span>
          </button>
        }
      />
      <main className="p-gutter-xl flex flex-col gap-gutter-lg max-w-7xl w-full mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
          {state.sequences.map((seq) => (
            <article
              key={seq.id}
              className="bg-surface border border-outline rounded-lg p-gutter-xl flex flex-col justify-between gap-gutter-md"
            >
              <div className="flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-headline text-headline-md text-on-surface">{seq.name}</h2>
                  <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                    {seq.steps.length} pasos
                  </span>
                </div>
                <span className="font-label text-label-sm text-on-surface-muted">
                  Nicho sugerido: {seq.nicheName}
                </span>
                <p className="font-body text-body-sm text-on-surface-muted mt-1">
                  {seq.description}
                </p>
              </div>
              <div className="flex flex-col gap-gutter-xs pt-gutter-md border-t border-outline">
                {seq.steps.map((st) => (
                  <div key={st.id} className="flex items-center justify-between text-body-sm">
                    <span className="text-on-surface truncate">{st.label}</span>
                    <span className="font-mono text-mono-sm text-on-surface-muted shrink-0">
                      Día {st.dayOffset}
                    </span>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setActiveRoute('campaigns')}
                className="self-start px-gutter-md py-gutter-xs rounded border border-outline-strong bg-surface text-on-surface hover:bg-surface-subtle font-label text-label-lg"
              >
                Usar en campaña
              </button>
            </article>
          ))}
        </div>
      </main>

      {open && (
        <div className="fixed inset-0 z-40 bg-primary/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface border border-outline rounded-xl max-w-md w-full p-gutter-xl shadow-xl flex flex-col gap-gutter-lg">
            <h2 className="font-headline text-headline-md text-on-surface">Nueva secuencia</h2>
            <form onSubmit={handleCreate} className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-on-surface">Nombre</span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej. Constructoras · Portafolio 3 pasos"
                  className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-on-surface">Nicho</span>
                <select
                  value={niche}
                  onChange={(e) => setNiche(e.target.value)}
                  className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md"
                >
                  {state.niches.map((n) => (
                    <option key={n.id} value={n.name}>
                      {n.name}
                    </option>
                  ))}
                </select>
              </label>
              <footer className="flex justify-end gap-gutter-sm pt-gutter-md border-t border-outline">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-gutter-lg py-gutter-sm rounded border border-outline-strong bg-surface"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-gutter-lg py-gutter-sm rounded bg-primary text-on-primary"
                >
                  Crear secuencia
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export const TemplatesView: React.FC<SecondaryProps> = ({ onOpenMobileMenu }) => {
  const { state, createTemplate, updateTemplate, deleteTemplate } = useOutreach();
  const [editing, setEditing] = useState<EmailTemplate | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Primer contacto');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');

  const openNew = () => {
    setEditing(null);
    setName('');
    setCategory('Primer contacto');
    setSubject('');
    setBody('');
    setModalOpen(true);
  };

  const openEdit = (tpl: EmailTemplate) => {
    setEditing(tpl);
    setName(tpl.name);
    setCategory(tpl.category);
    setSubject(tpl.subject);
    setBody(tpl.body);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (editing) {
      updateTemplate({ ...editing, name, category, subject, body });
    } else {
      createTemplate({ name, category, subject, body });
    }
    setModalOpen(false);
  };

  return (
    <div className="flex-1 flex flex-col min-w-0">
      <PageHeader
        title="Plantillas de correo"
        onOpenMobileMenu={onOpenMobileMenu}
        actions={
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-gutter-sm bg-primary text-on-primary px-gutter-lg py-gutter-sm rounded"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              add
            </span>
            <span className="font-label text-label-lg">Nueva plantilla</span>
          </button>
        }
      />
      <main className="p-gutter-xl flex flex-col gap-gutter-lg max-w-7xl w-full mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
          {state.templates.map((tpl) => (
            <article
              key={tpl.id}
              className="bg-surface border border-outline rounded-lg p-gutter-xl flex flex-col justify-between gap-gutter-md"
            >
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-on-surface-muted uppercase">
                  {tpl.category}
                </span>
                <h2 className="font-title text-title-md text-on-surface">{tpl.name}</h2>
                <p className="font-body text-body-sm font-medium text-on-surface mt-1">
                  {tpl.subject}
                </p>
                <p className="font-body text-body-sm text-on-surface-muted line-clamp-4">
                  {tpl.body}
                </p>
              </div>
              <div className="flex items-center justify-between pt-gutter-md border-t border-outline">
                <button
                  type="button"
                  onClick={() => deleteTemplate(tpl.id)}
                  className="font-label text-label-sm text-on-surface-muted hover:text-error"
                >
                  Eliminar
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(tpl)}
                  className="px-gutter-md py-gutter-xs rounded border border-outline-strong bg-surface text-on-surface hover:bg-surface-subtle font-label text-label-lg"
                >
                  Editar
                </button>
              </div>
            </article>
          ))}
        </div>
      </main>

      {modalOpen && (
        <div className="fixed inset-0 z-40 bg-primary/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface border border-outline rounded-xl max-w-lg w-full p-gutter-xl shadow-xl flex flex-col gap-gutter-lg">
            <h2 className="font-headline text-headline-md text-on-surface">
              {editing ? 'Editar plantilla' : 'Nueva plantilla'}
            </h2>
            <form onSubmit={handleSave} className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-on-surface">Nombre</span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-on-surface">Asunto</span>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-on-surface">Cuerpo del email</span>
                <textarea
                  rows={5}
                  required
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-sm"
                />
              </label>
              <footer className="flex justify-end gap-gutter-sm pt-gutter-md border-t border-outline">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-gutter-lg py-gutter-sm rounded border border-outline-strong bg-surface"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-gutter-lg py-gutter-sm rounded bg-primary text-on-primary"
                >
                  Guardar plantilla
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export const AnalyticsView: React.FC<SecondaryProps> = ({ onOpenMobileMenu }) => {
  const { state } = useOutreach();
  const totalSent = state.campaigns.reduce((s, c) => s + c.totalSent, 0);
  const totalReplies = state.inboxThreads.length;
  const totalDeals = state.crmDeals.length;
  const pipelineUsd = state.crmDeals.reduce((s, d) => s + (d.valueUsd || 0), 0);

  return (
    <div className="flex-1 flex flex-col min-w-0">
      <PageHeader
        title="Analíticas operativas"
        badge="Métricas reales sin inflación"
        onOpenMobileMenu={onOpenMobileMenu}
      />
      <main className="p-gutter-xl flex flex-col gap-gutter-xl max-w-7xl w-full mx-auto">
        <section className="grid grid-cols-1 md:grid-cols-4 gap-gutter-lg">
          <article className="bg-surface border border-outline rounded-lg p-gutter-xl">
            <span className="font-label text-label-lg text-on-surface-muted">Correos enviados</span>
            <p className="font-display text-display-lg text-on-surface tabular-nums mt-2">
              {totalSent}
            </p>
          </article>
          <article className="bg-surface border border-outline rounded-lg p-gutter-xl">
            <span className="font-label text-label-lg text-on-surface-muted">
              Hilos en bandeja
            </span>
            <p className="font-display text-display-lg text-on-surface tabular-nums mt-2">
              {totalReplies}
            </p>
          </article>
          <article className="bg-surface border border-outline rounded-lg p-gutter-xl">
            <span className="font-label text-label-lg text-on-surface-muted">
              Tratos en pipeline
            </span>
            <p className="font-display text-display-lg text-on-surface tabular-nums mt-2">
              {totalDeals}
            </p>
          </article>
          <article className="bg-surface border border-outline rounded-lg p-gutter-xl">
            <span className="font-label text-label-lg text-on-surface-muted">
              Valor estimado CRM
            </span>
            <p className="font-display text-display-lg text-on-surface tabular-nums mt-2">
              ${pipelineUsd}
            </p>
          </article>
        </section>

        <section className="bg-surface border border-outline rounded-lg p-gutter-xl flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-md text-on-surface">
            Rendimiento por campaña
          </h2>
          <div className="overflow-x-auto border border-outline rounded">
            <table className="w-full text-left border-collapse">
              <thead className="bg-background border-b border-outline">
                <tr>
                  <th className="px-gutter-lg py-gutter-md font-label text-label-sm text-on-surface-muted uppercase">
                    Campaña
                  </th>
                  <th className="px-gutter-lg py-gutter-md font-label text-label-sm text-on-surface-muted uppercase">
                    Estado
                  </th>
                  <th className="px-gutter-lg py-gutter-md font-label text-label-sm text-on-surface-muted uppercase">
                    Destinatarios
                  </th>
                  <th className="px-gutter-lg py-gutter-md font-label text-label-sm text-on-surface-muted uppercase">
                    Enviados
                  </th>
                  <th className="px-gutter-lg py-gutter-md font-label text-label-sm text-on-surface-muted uppercase">
                    Límite/día
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline">
                {state.campaigns.map((c) => (
                  <tr key={c.id}>
                    <td className="px-gutter-lg py-gutter-md text-body-sm font-medium text-on-surface">
                      {c.name}
                    </td>
                    <td className="px-gutter-lg py-gutter-md text-body-sm text-on-surface-muted">
                      {c.status}
                    </td>
                    <td className="px-gutter-lg py-gutter-md text-body-sm tabular-nums">
                      {c.recipientIds.length}
                    </td>
                    <td className="px-gutter-lg py-gutter-md text-body-sm tabular-nums">
                      {c.totalSent}
                    </td>
                    <td className="px-gutter-lg py-gutter-md text-body-sm tabular-nums">
                      {c.schedule.dailyLimit}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
};

export const SettingsView: React.FC<SecondaryProps> = ({ onOpenMobileMenu }) => {
  const { state, updateIntegrations, resetDemoData } = useOutreach();
  const [workspaceName, setWorkspaceName] = useState(state.integrations.workspaceName);
  const [workspaceSubtitle, setWorkspaceSubtitle] = useState(state.integrations.workspaceSubtitle);
  const [bounceThreshold, setBounceThreshold] = useState(
    String(state.integrations.autoPauseBounceThreshold)
  );

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateIntegrations({
      workspaceName: workspaceName.trim() || 'Cacique Software',
      workspaceSubtitle: workspaceSubtitle.trim() || 'Operación comercial',
      autoPauseBounceThreshold: Math.max(1, Number(bounceThreshold) || 5),
    });
  };

  return (
    <div className="flex-1 flex flex-col min-w-0">
      <PageHeader title="Ajustes del espacio de trabajo" onOpenMobileMenu={onOpenMobileMenu} />
      <main className="p-gutter-xl flex flex-col gap-gutter-xl max-w-3xl w-full mx-auto">
        <form
          onSubmit={handleSave}
          className="bg-surface border border-outline rounded-lg p-gutter-xl flex flex-col gap-gutter-lg"
        >
          <h2 className="font-headline text-headline-md text-on-surface">
            Identidad y reglas de seguridad
          </h2>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-lg text-on-surface">Nombre del espacio</span>
            <input
              type="text"
              value={workspaceName}
              onChange={(e) => setWorkspaceName(e.target.value)}
              className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md"
            />
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-lg text-on-surface">Subtítulo</span>
            <input
              type="text"
              value={workspaceSubtitle}
              onChange={(e) => setWorkspaceSubtitle(e.target.value)}
              className="rounded border border-outline-strong bg-surface px-3 py-2 text-body-md"
            />
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-lg text-on-surface">
              Umbral de pausa automática por rebotes (%)
            </span>
            <input
              type="number"
              min={1}
              max={20}
              value={bounceThreshold}
              onChange={(e) => setBounceThreshold(e.target.value)}
              className="w-32 rounded border border-outline-strong bg-surface px-3 py-2 text-body-md tabular-nums"
            />
          </label>
          <div className="flex items-center justify-between pt-gutter-md border-t border-outline">
            <button
              type="button"
              onClick={resetDemoData}
              className="px-gutter-md py-gutter-xs rounded border border-outline-strong bg-surface text-on-surface hover:bg-surface-subtle font-label text-label-lg"
            >
              Restaurar datos demo
            </button>
            <button
              type="submit"
              className="px-gutter-lg py-gutter-sm rounded bg-primary text-on-primary font-label text-label-lg"
            >
              Guardar ajustes
            </button>
          </div>
        </form>
      </main>
    </div>
  );
};
