import React from "react";

interface PageContainerProps {
  title?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export function PageContainer({
  title,
  description,
  actions,
  children,
}: PageContainerProps) {
  const hasHeader = title || description || actions;
  return (
    <div className="flex flex-col gap-6 p-4 sm:p-6 w-full max-w-full">
      {hasHeader && (
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 flex-1">
            {typeof title === "string" ? (
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground break-words leading-snug">
                {title}
              </h1>
            ) : (
              title
            )}
            {description && (
              <div className="text-sm text-muted-foreground mt-1">{description}</div>
            )}
          </div>
          {actions && (
            <div className="flex items-center gap-2 shrink-0 flex-wrap lg:pt-0.5">
              {actions}
            </div>
          )}
        </div>
      )}
      {children}
    </div>
  );
}
