import React, { useMemo, useState } from 'react';
import { PageHeader } from '../components/PageHeader';
import { useOutreach } from '../store/OutreachContext';
import { InboxCategory } from '../types/outreach';

interface InboxViewProps {
  onOpenMobileMenu: () => void;
}

const CATEGORIES: InboxCategory[] = [
  'Interesado',
  'Solicita precio',
  'Solicita información',
  'Quiere una demo',
  'Solicita reunión',
  'No interesado',
  'No es el momento',
  'Solicita baja',
];

export const InboxView: React.FC<InboxViewProps> = ({ onOpenMobileMenu }) => {
  const {
    state,
    selectedThreadId,
    setSelectedThreadId,
    markThreadRead,
    reclassifyThread,
    sendInboxReply,
    ensureLeadInCrm,
  } = useOutreach();

  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [replyText, setReplyText] = useState<string>('');

  const filteredThreads = useMemo(() => {
    if (categoryFilter === 'all') return state.inboxThreads;
    return state.inboxThreads.filter((t) => t.category === categoryFilter);
  }, [state.inboxThreads, categoryFilter]);

  const activeThread =
    filteredThreads.find((t) => t.id === selectedThreadId) ||
    filteredThreads[0] ||
    state.inboxThreads[0] ||
    null;

  const getCategoryStyle = (cat: InboxCategory) => {
    if (cat === 'Solicita precio' || cat === 'Interesado') {
      return 'bg-success-container text-on-success-container';
    }
    if (cat === 'Quiere una demo' || cat === 'Solicita reunión' || cat === 'Solicita información') {
      return 'bg-info-container text-on-info-container';
    }
    if (cat === 'Solicita baja' || cat === 'No interesado') {
      return 'bg-error-container text-on-error-container';
    }
    return 'bg-warning-container text-on-warning-container';
  };

  const handleSelectThread = (id: string) => {
    setSelectedThreadId(id);
    markThreadRead(id);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !replyText.trim()) return;
    sendInboxReply(activeThread.id, replyText);
    setReplyText('');
  };

  const handleMoveToCrm = () => {
    if (!activeThread) return;
    const stage =
      activeThread.category === 'Quiere una demo' || activeThread.category === 'Solicita reunión'
        ? 'Demo solicitada'
        : 'Respondió';
    ensureLeadInCrm({
      leadId: activeThread.leadId,
      company: activeThread.company,
      contactName: `${activeThread.contactName} · ${activeThread.nicheName}`,
      nicheName: activeThread.nicheName,
      stage,
      interestOrAction: `Bandeja: ${activeThread.category}`,
    });
  };

  return (
    <div className="flex-1 flex flex-col min-w-0">
      <PageHeader
        title="Bandeja de entrada unificada"
        badge="Datos de demostración"
        onOpenMobileMenu={onOpenMobileMenu}
        actions={
          <select
            aria-label="Filtrar por categoría"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="py-gutter-xs pl-3 pr-8 rounded border border-outline-strong bg-surface text-body-sm text-on-surface focus:border-primary focus:outline-none"
          >
            <option value="all">Todas las categorías</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        }
      />

      <main className="p-gutter-xl flex-1 grid grid-cols-1 lg:grid-cols-3 gap-gutter-lg max-w-7xl w-full mx-auto items-start">
        {/* Left: Conversations */}
        <section
          aria-label="Conversaciones"
          className="bg-surface border border-outline rounded-lg overflow-hidden divide-y divide-outline"
        >
          {filteredThreads.length === 0 ? (
            <div className="p-gutter-xl text-center">
              <p className="font-body text-body-sm text-on-surface-muted">
                No hay conversaciones en la categoría seleccionada.
              </p>
            </div>
          ) : (
            filteredThreads.map((thread) => {
              const isSelected = activeThread?.id === thread.id;
              const lastMsg = thread.messages[thread.messages.length - 1];
              return (
                <button
                  key={thread.id}
                  type="button"
                  onClick={() => handleSelectThread(thread.id)}
                  className={`w-full text-left p-gutter-lg flex flex-col gap-gutter-xs transition-colors duration-150 ${
                    isSelected ? 'bg-surface-subtle/70' : 'hover:bg-surface-subtle/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <span className="font-title text-title-md text-on-surface truncate">
                      {thread.company}
                    </span>
                    <span
                      className={`px-gutter-sm py-gutter-xs rounded-full shrink-0 ${getCategoryStyle(
                        thread.category
                      )}`}
                    >
                      <span className="font-label text-label-sm">{thread.category}</span>
                    </span>
                  </div>
                  <span className="font-body text-body-sm text-on-surface">
                    {thread.contactName} · {thread.nicheName}
                  </span>
                  <p className="font-body text-body-sm text-on-surface-muted truncate">
                    {lastMsg?.body || ''}
                  </p>
                </button>
              );
            })
          )}
        </section>

        {/* Right: Thread & Reply Composer */}
        {activeThread && (
          <section
            aria-label="Hilo de conversación"
            className="lg:col-span-2 bg-surface border border-outline rounded-lg p-gutter-xl flex flex-col gap-gutter-lg"
          >
            <header className="flex flex-wrap items-center justify-between gap-gutter-md pb-gutter-md border-b border-outline">
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-headline text-headline-md text-on-surface">
                  {activeThread.contactName} — {activeThread.company}
                </h2>
                <span className="font-mono text-mono-sm text-on-surface-muted">
                  {activeThread.contactEmail} ·{' '}
                  {activeThread.sequenceStopped
                    ? 'Seguimientos detenidos automáticamente'
                    : 'Secuencia activa'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <select
                  aria-label="Clasificar respuesta"
                  value={activeThread.category}
                  onChange={(e) =>
                    reclassifyThread(activeThread.id, e.target.value as InboxCategory)
                  }
                  className="py-gutter-xs pl-3 pr-8 rounded border border-outline-strong bg-surface text-body-sm text-on-surface focus:border-primary focus:outline-none"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleMoveToCrm}
                  className="px-gutter-md py-gutter-xs rounded border border-outline-strong bg-surface text-on-surface hover:bg-surface-subtle whitespace-nowrap"
                >
                  <span className="font-label text-label-lg">Mover en CRM</span>
                </button>
              </div>
            </header>

            <div className="flex flex-col gap-gutter-md">
              {activeThread.messages.map((msg) => (
                <article
                  key={msg.id}
                  className={`p-gutter-lg rounded-md border flex flex-col gap-gutter-xs ${
                    msg.isOutbound
                      ? 'bg-background border-outline'
                      : 'bg-surface border-outline-strong'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-lg text-on-surface">{msg.sender}</span>
                    <span className="font-label text-label-sm text-on-surface-muted">
                      {msg.label} · {msg.timestamp}
                    </span>
                  </div>
                  <p className="font-body text-body-md text-on-surface whitespace-pre-line">
                    {msg.body}
                  </p>
                </article>
              ))}
            </div>

            <form
              onSubmit={handleSend}
              className="pt-gutter-md border-t border-outline flex flex-col gap-gutter-sm"
            >
              <textarea
                rows={3}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Escribe tu respuesta real (requiere buzón conectado en Instantly o Google Workspace)..."
                className="w-full rounded border border-outline-strong bg-surface p-gutter-md text-body-md text-on-surface placeholder:text-on-surface-muted focus:border-primary focus:outline-none"
              />
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <span className="font-label text-label-sm text-on-surface-muted">
                  Al responder o marcar baja, la secuencia se detiene automáticamente.
                </span>
                <button
                  type="submit"
                  disabled={!replyText.trim()}
                  className="inline-flex items-center gap-gutter-sm bg-primary text-on-primary px-gutter-lg py-gutter-sm rounded border border-primary hover:opacity-90 disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    send
                  </span>
                  <span className="font-label text-label-lg">Enviar respuesta</span>
                </button>
              </div>
            </form>
          </section>
        )}
      </main>
    </div>
  );
};
