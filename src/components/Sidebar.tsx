import React from 'react';
import { useOutreach } from '../store/OutreachContext';
import { NavRoute } from '../types/outreach';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  id: NavRoute;
  label: string;
  icon: string;
  badge?: number;
  highlightBadge?: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, onCloseMobile }) => {
  const { state, activeRoute, setActiveRoute } = useOutreach();

  const unreadCount = state.inboxThreads.filter((t) => t.unread).length;
  const leadsCount = state.leads.length;

  const groups: { title: string; items: NavItem[] }[] = [
    {
      title: 'General',
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: 'space_dashboard' },
        { id: 'leads', label: 'Leads', icon: 'group', badge: leadsCount },
        { id: 'niches', label: 'Nichos y avatares', icon: 'category' },
        { id: 'campaigns', label: 'Campañas', icon: 'campaign' },
        {
          id: 'inbox',
          label: 'Bandeja de entrada',
          icon: 'inbox',
          badge: unreadCount,
          highlightBadge: unreadCount > 0,
        },
      ],
    },
    {
      title: 'Comercial',
      items: [
        { id: 'services', label: 'Servicios y ofertas', icon: 'inventory_2' },
        { id: 'sequences', label: 'Secuencias', icon: 'account_tree' },
        { id: 'templates', label: 'Plantillas', icon: 'drafts' },
        { id: 'crm', label: 'CRM', icon: 'view_kanban' },
      ],
    },
    {
      title: 'Análisis',
      items: [
        { id: 'analytics', label: 'Analíticas', icon: 'monitoring' },
        { id: 'deliverability', label: 'Entregabilidad', icon: 'verified_user' },
      ],
    },
    {
      title: 'Configuración',
      items: [
        { id: 'mailboxes', label: 'Buzones', icon: 'mail' },
        { id: 'integrations', label: 'Integraciones', icon: 'extension' },
        { id: 'settings', label: 'Ajustes', icon: 'settings' },
      ],
    },
  ];

  const handleSelect = (route: NavRoute) => {
    setActiveRoute(route);
    onCloseMobile();
  };

  const sidebarContent = (
    <aside className="w-64 shrink-0 bg-surface border-r border-outline min-h-screen flex flex-col justify-between">
      <div className="p-gutter-lg flex flex-col gap-gutter-xl">
        {/* Brand */}
        <div className="flex items-center justify-between px-gutter-sm py-gutter-xs">
          <button
            type="button"
            onClick={() => handleSelect('dashboard')}
            className="flex items-center gap-gutter-sm text-left focus-visible:outline-2 focus-visible:outline-primary rounded"
          >
            <div className="w-7 h-7 rounded bg-primary text-on-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                bolt
              </span>
            </div>
            <div className="flex flex-col">
              <span className="font-title text-title-md text-on-surface leading-none whitespace-nowrap">
                Cacique Outreach
              </span>
              <span className="font-label text-label-sm text-on-surface-muted whitespace-nowrap">
                Prospección B2B
              </span>
            </div>
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Cerrar menú"
            className="lg:hidden w-8 h-8 rounded border border-outline flex items-center justify-center text-on-surface-muted hover:text-on-surface"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        {/* Navigation Groups */}
        <nav aria-label="Navegación principal" className="flex flex-col gap-gutter-lg">
          {groups.map((group) => (
            <div key={group.title} className="flex flex-col gap-gutter-xs">
              <span className="px-gutter-sm font-label text-label-sm text-on-surface-muted uppercase tracking-wider">
                {group.title}
              </span>
              {group.items.map((item) => {
                const isActive = activeRoute === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full flex items-center justify-between px-gutter-sm py-gutter-sm rounded transition-colors duration-150 text-left ${
                      isActive
                        ? 'bg-surface-subtle text-on-surface font-medium'
                        : 'text-on-surface-muted hover:bg-surface-subtle/60 hover:text-on-surface'
                    }`}
                  >
                    <span className="flex items-center gap-gutter-sm min-w-0">
                      <span
                        className="material-symbols-outlined text-[18px] shrink-0"
                        aria-hidden="true"
                      >
                        {item.icon}
                      </span>
                      <span className="font-label text-label-lg truncate whitespace-nowrap">
                        {item.label}
                      </span>
                    </span>
                    {typeof item.badge === 'number' && (
                      <span
                        className={`font-label text-label-sm tabular-nums shrink-0 ${
                          item.highlightBadge
                            ? 'px-1.5 py-0.5 rounded-full bg-primary text-on-primary'
                            : item.id === 'inbox'
                            ? 'px-1.5 py-0.5 rounded-full bg-surface-subtle text-on-surface'
                            : isActive
                            ? 'text-on-surface'
                            : 'text-on-surface-muted'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
      </div>

      {/* Workspace Footer */}
      <div className="p-gutter-lg border-t border-outline flex items-center gap-gutter-sm">
        <div className="w-8 h-8 rounded-full bg-surface-subtle border border-outline flex items-center justify-center shrink-0">
          <span className="font-label text-label-sm text-on-surface">
            {state.integrations.workspaceName
              .split(' ')
              .map((w) => w[0])
              .join('')
              .slice(0, 2)
              .toUpperCase()}
          </span>
        </div>
        <div className="flex flex-col min-w-0">
          <span className="font-label text-label-lg text-on-surface truncate">
            {state.integrations.workspaceName}
          </span>
          <span className="font-label text-label-sm text-on-surface-muted truncate">
            {state.integrations.workspaceSubtitle}
          </span>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <div className="hidden lg:block shrink-0">{sidebarContent}</div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-primary/40 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 max-h-screen overflow-y-auto">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
