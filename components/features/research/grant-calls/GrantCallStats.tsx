"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { FileText, CheckCircle2, Clock, Ban } from "lucide-react";
import { cn } from "@/lib/utils";

export type GrantCallFilterType = "all" | "open" | "closing_soon" | "closed";

interface GrantCallStatsProps {
  stats: {
    total: number;
    open: number;
    closingSoon: number;
    closed: number;
  };
  currentFilter: GrantCallFilterType;
  onFilterChange: (filter: GrantCallFilterType) => void;
  isLoading?: boolean;
}

export function GrantCallStats({
  stats,
  currentFilter,
  onFilterChange,
  isLoading = false,
}: GrantCallStatsProps) {
  const statCards = [
    {
      key: "all" as const,
      label: "All Opportunities",
      description: "Active & archived calls",
      value: stats.total,
      icon: FileText,
      color: "text-primary",
      bg: "bg-primary/10",
      activeBorder: "border-primary ring-2 ring-primary/20",
    },
    {
      key: "open" as const,
      label: "Open for Application",
      description: "Accepting proposals now",
      value: stats.open,
      icon: CheckCircle2,
      color: "text-emerald-600 dark:text-emerald-400",
      bg: "bg-emerald-500/10",
      activeBorder: "border-emerald-500 ring-2 ring-emerald-500/20",
    },
    {
      key: "closing_soon" as const,
      label: "Closing Soon",
      description: "Deadline in ≤ 14 days",
      value: stats.closingSoon,
      icon: Clock,
      color: "text-amber-600 dark:text-amber-400",
      bg: "bg-amber-500/10",
      activeBorder: "border-amber-500 ring-2 ring-amber-500/20",
    },
    {
      key: "closed" as const,
      label: "Closed Calls",
      description: "Past deadline",
      value: stats.closed,
      icon: Ban,
      color: "text-slate-600 dark:text-slate-400",
      bg: "bg-slate-500/10",
      activeBorder: "border-slate-500 ring-2 ring-slate-500/20",
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
      {statCards.map((item) => {
        const Icon = item.icon;
        const isActive = currentFilter === item.key;

        return (
          <Card
            key={item.key}
            role="button"
            tabIndex={0}
            onClick={() => onFilterChange(item.key)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onFilterChange(item.key);
              }
            }}
            className={cn(
              "cursor-pointer border bg-card transition-shadow duration-150 hover:shadow-md rounded-xl contain-paint",
              isActive ? item.activeBorder : "border-border/70",
            )}
          >
            <CardContent className="p-4 flex items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <p className="text-xs font-semibold text-muted-foreground truncate">
                  {item.label}
                </p>
                <div className="text-2xl font-bold tracking-tight text-foreground">
                  {isLoading ? (
                    <Skeleton className="h-8 w-12" />
                  ) : (
                    item.value
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground/80 hidden sm:block truncate">
                  {item.description}
                </p>
              </div>

              <div className={cn("p-2.5 rounded-xl shrink-0", item.bg)}>
                <Icon className={cn("w-5 h-5", item.color)} />
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
