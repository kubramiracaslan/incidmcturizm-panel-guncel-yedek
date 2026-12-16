import type { ReactNode } from "react";

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: ReactNode;
}

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <div className="mb-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:flex-wrap sm:items-end">
      <div>
        <h1 className="text-headline-md font-headline-md font-semibold text-primary">
          {title}
        </h1>
        <span aria-hidden="true" className="mb-3 mt-2 block h-0.5 w-10 rounded-full bg-gold" />
        {description && (
          <p className="text-body-md font-body-md text-on-surface-variant">{description}</p>
        )}
      </div>
      {actions && <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">{actions}</div>}
    </div>
  );
}
