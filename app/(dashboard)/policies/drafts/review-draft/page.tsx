"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ColumnDef } from "@tanstack/react-table";
import {
  MoreHorizontal,
  ArrowUpDown,
  FileText,
  Calendar,
  Eye,
  ClipboardCheck,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Inbox,
  ThumbsUp,
  Copy,
  Check,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { PageContainer } from "@/components/layout";
import { DataTable } from "@/components/shared";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Badge } from "@/components/ui/badge";
import { usePolicyDraftsMyReviews } from "@/lib/queries/policy-drafts";
import { cn } from "@/lib/utils";

type ReviewQueueFilter =
  | "all"
  | "discrepancy"
  | "under_review"
  | "resubmitted"
  | "review_completed"
  | "new_submissions"
  | "approved";

const QUEUE_FILTER_COPY: Record<
  Exclude<ReviewQueueFilter, "all">,
  {
    banner: string;
    emptyTitle: string;
    emptyDescription: string;
    searchPlaceholder: string;
  }
> = {
  discrepancy: {
    banner:
      "Showing drafts with checklist discrepancies flagged for your resolution.",
    emptyTitle: "No discrepancies flagged",
    emptyDescription:
      "None of your assigned drafts currently have checklist discrepancies.",
    searchPlaceholder: "Search drafts with discrepancies...",
  },
  under_review: {
    banner: "Showing drafts currently under your active review.",
    emptyTitle: "No drafts under review",
    emptyDescription:
      "There are no assigned drafts currently under review.",
    searchPlaceholder: "Search under-review drafts...",
  },
  resubmitted: {
    banner:
      "Showing drafts that were revised and resubmitted for your review.",
    emptyTitle: "No resubmitted drafts",
    emptyDescription:
      "There are no resubmitted drafts assigned to you right now.",
    searchPlaceholder: "Search resubmitted drafts...",
  },
  review_completed: {
    banner: "Showing assigned drafts where your review is complete.",
    emptyTitle: "No completed reviews",
    emptyDescription:
      "There are no drafts marked as review done in your assignments.",
    searchPlaceholder: "Search completed reviews...",
  },
  new_submissions: {
    banner:
      "Showing newly submitted drafts assigned to you that have not yet been actively reviewed.",
    emptyTitle: "No new submissions",
    emptyDescription:
      "There are no newly submitted drafts assigned to you.",
    searchPlaceholder: "Search new submissions...",
  },
  approved: {
    banner:
      "Showing approved drafts from your assignments.",
    emptyTitle: "No approved drafts",
    emptyDescription:
      "There are no approved drafts in your assignments.",
    searchPlaceholder: "Search approved drafts...",
  },
};

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  submitted: {
    label: "Submitted",
    className: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800",
  },
  under_review: {
    label: "Under Review",
    className: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800",
  },
  review_completed: {
    label: "Review Completed",
    className: "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800",
  },
  psr_approved: {
    label: "PSR Approved",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
  },
  repository_registered: {
    label: "Registered in Repository",
    className: "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800",
  },
  resubmission_required: {
    label: "Revision Required",
    className: "bg-yellow-50 text-yellow-800 border-yellow-200 dark:bg-yellow-950/60 dark:text-yellow-300 dark:border-yellow-800",
  },
  resubmitted: {
    label: "Resubmitted",
    className: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800",
  },
};

function StatusBadge({ status, display }: { status: string; display?: string }) {
  const normalized = status ? status.toLowerCase().replace(/[\s-]+/g, "_") : "under_review";
  const cfg = STATUS_CONFIG[normalized] ?? {
    label: display || (status ? status.replace(/_/g, " ") : "Under Review"),
    className: "bg-muted text-muted-foreground border-border",
  };
  return (
    <Badge
      variant="outline"
      className={cn("text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full whitespace-nowrap", cfg.className)}
    >
      {display || cfg.label}
    </Badge>
  );
}

// ── Helper: Copiable Version Badge ─────────────────────────────────────────────
function CopiableVersionCell({ version }: { version?: string | null }) {
  const [copied, setCopied] = useState(false);
  const displayVersion = version || "—";

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!version) return;
    navigator.clipboard.writeText(version);
    setCopied(true);
    toast.success(`Copied "${version}" to clipboard`);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <TooltipProvider>
      <Tooltip delayDuration={150}>
        <TooltipTrigger asChild>
          <button
            type="button"
            onClick={handleCopy}
            disabled={!version}
            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-muted/60 hover:bg-muted font-mono text-[11px] font-bold text-foreground border border-border/60 transition-all duration-200 group cursor-pointer shadow-2xs hover:border-primary/40 active:scale-95 disabled:cursor-default"
          >
            <span>{displayVersion}</span>
            {version && (
              copied ? (
                <Check className="h-3 w-3 text-emerald-500" />
              ) : (
                <Copy className="h-3 w-3 text-muted-foreground group-hover:text-primary shrink-0 transition-colors opacity-70 group-hover:opacity-100" />
              )
            )}
          </button>
        </TooltipTrigger>
        <TooltipContent side="top" className="text-xs">
          {version ? "Click to copy version" : "No version assigned"}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

const statusOptions = [
  { value: "under_review", label: "Under Review" },
  { value: "review_completed", label: "Review Completed" },
  { value: "psr_approved", label: "PSR Approved" },
  { value: "repository_registered", label: "Registered in Repository" },
  { value: "resubmission_required", label: "Revision Requested" },
  { value: "resubmitted", label: "Resubmitted" },
];

export default function PolicyDraftsMyReviewsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialQueue = ((): ReviewQueueFilter => {
    const param = searchParams.get("status");
    if (param && ["under_review", "resubmitted", "review_completed", "new_submissions", "approved"].includes(param)) {
      return param as ReviewQueueFilter;
    }
    return "all";
  })();

  const [queueFilter, setQueueFilter] = useState<ReviewQueueFilter>(initialQueue);

  const { data: myReviewsResponse, isLoading, isFetching } = usePolicyDraftsMyReviews({
    limit: 100,
    ...(queueFilter !== "all" && queueFilter !== "discrepancy"
      ? { queue: queueFilter }
      : {}),
  });
  const [cachedStats, setCachedStats] = useState<any>(null);

  const policies = myReviewsResponse?.data || [];
  const hasDraftDiscrepancy = (policy: any) =>
    Boolean(
      policy?.discrepancyResolutionRequested ??
        policy?.discrepancy_resolution_requested ??
        policy?.hasDiscrepancies ??
        policy?.has_discrepancies,
    );
  const displayedPolicies = useMemo(() => {
    if (queueFilter === "discrepancy") {
      return policies.filter(hasDraftDiscrepancy);
    }
    return policies;
  }, [policies, queueFilter]);
  const discrepancyDraftsCount = useMemo(
    () => policies.filter(hasDraftDiscrepancy).length,
    [policies],
  );
  const draftStatistics = myReviewsResponse?.meta?.statistics;

  useEffect(() => {
    if (myReviewsResponse?.meta?.statistics) {
      setCachedStats(myReviewsResponse.meta.statistics);
    }
  }, [myReviewsResponse?.meta?.statistics]);

  const columns: ColumnDef<any>[] = [
    {
      accessorKey: "title",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="h-8 font-semibold hover:bg-transparent px-0 text-foreground"
        >
          Draft Document
          <ArrowUpDown className="ml-2 h-4 w-4 text-muted-foreground" />
        </Button>
      ),
      cell: ({ row }) => {
        const policy = row.original;
        const discRequested = Boolean(
          policy.discrepancyResolutionRequested ??
            policy.discrepancy_resolution_requested,
        );
        const discCount = Number(
          policy.discrepancyCount ?? policy.discrepancy_count ?? 0,
        );
        const hasDisc =
          discRequested ||
          Boolean(policy.hasDiscrepancies ?? policy.has_discrepancies) ||
          discCount > 0;
        return (
          <div className="py-2 min-w-[200px] max-w-[440px] space-y-1.5">
            <Link
              href={`/policies/drafts/review-draft/${policy.id}`}
              className="font-bold text-[14px] leading-snug text-foreground hover:text-primary transition-colors line-clamp-2"
              onClick={(e) => e.stopPropagation()}
            >
              {policy.title}
            </Link>
            {hasDisc && (
              <div>
                <Badge className="bg-amber-100 text-amber-800 border-amber-400 border text-[10px] font-bold">
                  <AlertTriangle className="mr-1 h-3 w-3 text-amber-600" />
                  {discRequested
                    ? `Discrepancy (${discCount || "Flagged"}) — Fix Required`
                    : `Discrepancy (${discCount})`}
                </Badge>
              </div>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: "versionNumber",
      header: () => <span className="font-semibold text-sm">Version</span>,
      cell: ({ row }) => {
        const version = row.getValue("versionNumber") as string;
        return <CopiableVersionCell version={version} />;
      },
    },
    {
      accessorKey: "docType",
      header: () => <span className="font-semibold text-sm">Type</span>,
      cell: ({ row }) => {
        const docType = row.original.docType;
        return (
          <span className="text-[13px] font-medium text-foreground">
            {docType?.name || "Strategy/Framework"}
          </span>
        );
      },
      filterFn: (row, id, value) => {
        if (!value) return true;
        return row.original.docType?.name === value;
      },
    },
    {
      accessorKey: "updatedAt",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="h-8 font-semibold hover:bg-transparent text-foreground"
        >
          Updated
          <ArrowUpDown className="ml-2 h-4 w-4 text-muted-foreground" />
        </Button>
      ),
      cell: ({ row }) => {
        const date = row.getValue("updatedAt") as string;
        return (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Calendar className="h-3.5 w-3.5" />
            <span>
              {date
                ? new Date(date).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })
                : "—"}
            </span>
          </div>
        );
      },
    },
    {
      accessorKey: "currentStatus",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="h-8 font-semibold hover:bg-transparent text-foreground"
        >
          Status
          <ArrowUpDown className="ml-2 h-4 w-4 text-muted-foreground" />
        </Button>
      ),
      cell: ({ row }) => {
        const status = row.original.currentStatus;
        const display = row.original.currentStatusDisplay;
        return <StatusBadge status={status} display={display} />;
      },
      filterFn: (row, id, value) => {
        if (!value) return true;
        return row.original.currentStatus === value;
      },
    },
    {
      id: "actions",
      cell: ({ row }) => {
        const policy = row.original;
        const needsDiscrepancyFix = Boolean(
          policy.discrepancyResolutionRequested ??
            policy.discrepancy_resolution_requested ??
            policy.hasDiscrepancies ??
            policy.has_discrepancies,
        );

        return (
          <div className="flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
            {needsDiscrepancyFix && (
              <Button
                size="sm"
                asChild
                className="h-7 px-2.5 text-[11px] font-bold bg-amber-600 hover:bg-amber-700 text-white rounded-lg"
              >
                <Link href={`/policies/drafts/review-draft/${policy.id}/review`}>
                  <AlertTriangle className="mr-1 h-3 w-3" />
                  Fix Discrepancy
                </Link>
              </Button>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="h-8 w-8 p-0 hover:bg-muted/80 rounded-full cursor-pointer"
                >
                  <span className="sr-only">Open menu</span>
                  <MoreHorizontal className="h-4 w-4 text-muted-foreground" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-[180px] p-1 shadow-xl border-muted-foreground/20"
              >
                <DropdownMenuLabel className="text-xs text-muted-foreground px-2 py-1.5 font-normal uppercase tracking-wider">
                  Review Actions
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-muted/50" />
                <DropdownMenuItem asChild>
                  <Link
                    href={`/policies/drafts/review-draft/${policy.id}`}
                    className="cursor-pointer flex items-center px-2 py-2 text-sm font-medium rounded-md focus:bg-primary/10 focus:text-primary"
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    View Details
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link
                    href={`/policies/drafts/review-draft/${policy.id}/review`}
                    className="cursor-pointer flex items-center px-2 py-2 text-sm font-medium rounded-md focus:bg-primary/10 focus:text-primary"
                  >
                    <ClipboardCheck className="h-4 w-4 mr-2" />
                    Evaluate Checklist
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        );
      },
    },
  ];

  const typeOptions = useMemo(() => {
    const uniqueTypes = new Set<string>();
    policies.forEach((p: any) => {
      if (p.docType?.name) {
        uniqueTypes.add(p.docType.name);
      }
    });
    return Array.from(uniqueTypes).map((t) => ({
      value: t,
      label: t,
    }));
  }, [policies]);

  const stats = useMemo(() => {
    const s = draftStatistics || cachedStats;
    if (s) {
      return {
        total: s.totalDrafts ?? policies.length,
        newSubmissions: s.newSubmissions ?? 0,
        underReview: s.underReview ?? 0,
        resubmitted: s.resubmitted ?? 0,
        reviewCompleted: s.reviewCompleted ?? 0,
        approved: s.approved ?? 0,
      };
    }
    return {
      total: policies.length,
      newSubmissions: policies.filter((p) => p.currentStatus === "submitted").length,
      underReview: policies.filter((p) => p.currentStatus === "under_review").length,
      resubmitted: policies.filter((p) => p.currentStatus === "resubmitted").length,
      reviewCompleted: policies.filter((p) => p.currentStatus === "review_completed").length,
      approved: policies.filter((p) =>
        ["psr_approved", "repository_registered"].includes(p.currentStatus),
      ).length,
    };
  }, [draftStatistics, cachedStats, policies]);

  const applyQueueFilter = (filter: ReviewQueueFilter) => {
    setQueueFilter((current) => (current === filter ? "all" : filter));
  };

  const activeFilterCopy =
    queueFilter === "all" ? null : QUEUE_FILTER_COPY[queueFilter];

  const statCards: Array<{
    key: ReviewQueueFilter;
    label: string;
    value: number;
    icon: React.ReactNode;
    iconBg: string;
    border: string;
    activeRing: string;
    sub: string;
  }> = [
    {
      key: "all",
      label: "Total Assigned",
      value: stats.total,
      icon: <FileText className="h-4 w-4 text-primary" />,
      iconBg: "bg-primary/10",
      border: "border-primary/10",
      activeRing: "ring-primary/50 border-primary/40",
      sub: "In your evaluation pool",
    },
    {
      key: "discrepancy",
      label: "Discrepancies",
      value: discrepancyDraftsCount,
      icon: <AlertTriangle className="h-4 w-4 text-amber-600" />,
      iconBg: "bg-amber-100",
      border: "border-amber-300/80 bg-amber-50/20",
      activeRing: "ring-amber-500/70 border-amber-400",
      sub: "Flagged for resolution",
    },
    {
      key: "under_review",
      label: "Under Review",
      value: stats.underReview,
      icon: <AlertCircle className="h-4 w-4 text-blue-500" />,
      iconBg: "bg-blue-100",
      border: "border-blue-100/50 bg-blue-50/10",
      activeRing: "ring-blue-500/60 border-blue-300",
      sub: "Active evaluation",
    },
    {
      key: "resubmitted",
      label: "Resubmitted Drafts",
      value: stats.resubmitted,
      icon: <RefreshCw className="h-4 w-4 text-purple-600" />,
      iconBg: "bg-purple-100",
      border: "border-purple-200/70 bg-purple-50/20",
      activeRing: "ring-purple-500/60 border-purple-300",
      sub: "Revised and sent back",
    },
    {
      key: "review_completed",
      label: "Review Done",
      value: stats.reviewCompleted,
      icon: <CheckCircle2 className="h-4 w-4 text-emerald-500" />,
      iconBg: "bg-emerald-100",
      border: "border-emerald-100/50 bg-emerald-50/10",
      activeRing: "ring-emerald-500/60 border-emerald-300",
      sub: "Completed assessments",
    },
    {
      key: "new_submissions",
      label: "New Submissions",
      value: stats.newSubmissions,
      icon: <Inbox className="h-4 w-4 text-violet-600" />,
      iconBg: "bg-violet-100",
      border: "border-violet-200/70 bg-violet-50/20",
      activeRing: "ring-violet-500/60 border-violet-300",
      sub: "Awaiting active review",
    },
    {
      key: "approved",
      label: "Approved",
      value: stats.approved,
      icon: <ThumbsUp className="h-4 w-4 text-green-500" />,
      iconBg: "bg-green-100",
      border: "border-green-100/50 bg-green-50/10",
      activeRing: "ring-green-500/60 border-green-300",
      sub: "Ready for repository",
    },
  ];

  return (
    <PageContainer
      title="Assigned Draft Reviews"
      description="Evaluate assigned institutional policy drafts, score quality checklists, and submit official feedback."
    >
      <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-7">
        {statCards.map(
          ({ key, label, value, icon, iconBg, border, activeRing, sub }) => {
            const isActive = queueFilter === key;

            return (
              <Card
                key={key}
                role="button"
                tabIndex={0}
                onClick={() => applyQueueFilter(key)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    applyQueueFilter(key);
                  }
                }}
                className={cn(
                  border,
                  "cursor-pointer transition-all hover:shadow-md",
                  isActive && cn("ring-2 shadow-md", activeRing),
                )}
              >
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    {label}
                  </CardTitle>
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full ${iconBg}`}
                  >
                    {icon}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {isLoading && !myReviewsResponse ? (
                      <Skeleton className="h-8 w-12" />
                    ) : (
                      value
                    )}
                  </div>
                  <p className="mt-1 text-[11px] font-medium text-muted-foreground">
                    {sub}
                  </p>
                </CardContent>
              </Card>
            );
          },
        )}
      </div>

      {discrepancyDraftsCount > 0 && queueFilter !== "discrepancy" && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-amber-400 bg-amber-50/70 px-4 py-3 dark:border-amber-600/70 dark:bg-amber-950/25">
          <div className="flex items-center gap-2.5 text-sm font-medium text-amber-950 dark:text-amber-100">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
            <span>
              <strong>{discrepancyDraftsCount}</strong> draft
              {discrepancyDraftsCount === 1 ? " has" : "s have"} checklist
              discrepancies flagged for resolution.
            </span>
          </div>
          <Button
            size="sm"
            onClick={() => setQueueFilter("discrepancy")}
            className="bg-amber-600 hover:bg-amber-700 text-white font-semibold h-8"
          >
            Show Discrepancies ({discrepancyDraftsCount})
          </Button>
        </div>
      )}

      {activeFilterCopy && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-primary/15 bg-muted/40 px-4 py-3">
          <p className="text-sm text-foreground">{activeFilterCopy.banner}</p>
          <Button
            variant="outline"
            size="sm"
            className="bg-background"
            onClick={() => setQueueFilter("all")}
          >
            Clear filter
          </Button>
        </div>
      )}

      <div className="mt-8 relative">
        {isFetching && (
          <div className="absolute top-3.5 right-3.5 z-10 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-background/90 backdrop-blur-xs border shadow-xs text-xs font-semibold text-primary pointer-events-none transition-all">
            <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            <span>Updating...</span>
          </div>
        )}

        {isLoading && !myReviewsResponse ? (
          <div className="rounded-xl border p-6 space-y-6 bg-card">
            <div className="flex items-center justify-between">
              <Skeleton className="h-9 w-[300px]" />
              <div className="flex gap-2">
                <Skeleton className="h-9 w-[100px]" />
                <Skeleton className="h-9 w-[100px]" />
              </div>
            </div>
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-14 w-full rounded-lg" />
              ))}
            </div>
          </div>
        ) : displayedPolicies.length > 0 ? (
          <DataTable
            columns={columns}
            data={displayedPolicies}
            searchKey="title"
            searchPlaceholder={
              activeFilterCopy?.searchPlaceholder ?? "Search draft documents..."
            }
            onRowClick={(policy) => router.push(`/policies/drafts/review-draft/${policy.id}`)}
            filterOptions={
              queueFilter === "all"
                ? [
                    {
                      key: "docType",
                      label: "Type",
                      options: typeOptions,
                    },
                    {
                      key: "currentStatus",
                      label: "Status",
                      options: statusOptions,
                    },
                  ]
                : [
                    {
                      key: "docType",
                      label: "Type",
                      options: typeOptions,
                    },
                  ]
            }
          />
        ) : (
          <Empty className="py-24 border-dashed">
            <EmptyMedia variant="icon">
              <FileText className="h-6 w-6" />
            </EmptyMedia>
            <EmptyHeader>
              <EmptyTitle>
                {activeFilterCopy?.emptyTitle ?? "No draft reviews found"}
              </EmptyTitle>
              <EmptyDescription>
                {activeFilterCopy?.emptyDescription ??
                  "You have not been assigned to review any policy drafts at this moment."}
              </EmptyDescription>
            </EmptyHeader>
            {queueFilter !== "all" && (
              <EmptyContent>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setQueueFilter("all")}
                >
                  Show all assigned reviews
                </Button>
              </EmptyContent>
            )}
          </Empty>
        )}
      </div>
    </PageContainer>
  );
}
