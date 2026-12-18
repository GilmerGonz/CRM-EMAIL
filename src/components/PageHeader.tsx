import React from 'react';

interface PageHeaderProps {
  title: string;
  badge?: string;
  onOpenMobileMenu: () => void;
  actions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  badge,
  onOpenMobileMenu,
  actions,
}) => {
  return (
    <header className="sticky top-0 z-20 bg-surface/85 backdrop-blur-md border-b border-outline px-4 sm:px-gutter-xl py-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
      <div className="flex items-center gap-gutter-md min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Abrir navegación"
          className="lg:hidden w-9 h-9 rounded border border-outline-strong bg-surface flex items-center justify-center text-on-surface shrink-0"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            menu
          </span>
        </button>
        <h1 className="font-headline text-headline-md text-on-surface truncate">{title}</h1>
        {badge && (
          <span
            role="status"
            className="hidden sm:inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-surface-subtle text-on-surface border border-outline shrink-0"
          >
            <span className="font-label text-label-sm whitespace-nowrap">{badge}</span>
          </span>
        )}
      </div>
      {actions && <div className="flex items-center gap-gutter-sm shrink-0">{actions}</div>}
    </header>
  );
};
