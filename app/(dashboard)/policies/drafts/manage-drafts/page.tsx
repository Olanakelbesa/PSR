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
  Users,
  CheckCircle2,
  Eye,
  FileEdit,
  AlertCircle,
  AlertTriangle,
  RefreshCw,
  Inbox,
  Copy,
  Check,
  User,
  Mail,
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { PageContainer } from "@/components/layout";
import { DataTable } from "@/components/shared";
import { usePolicyDraftsManage } from "@/lib/queries/policy-drafts";
import { useCurrentUser } from "@/hooks/useCurrentUser";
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
import { cn } from "@/lib/utils";
import { resolveFileUrl } from "@/lib/utils/resolve-file-url";

type ManageStatusFilter =
  | "all"
  | "discrepancy"
  | "new_submissions"
  | "under_review"
  | "review_completed"
  | "resubmitted"
  | "approved";

const QUEUE_FILTER_COPY: Record<
  Exclude<ManageStatusFilter, "all">,
  { banner: string; emptyTitle: string; emptyDescription: string; searchPlaceholder: string }
> = {
  discrepancy: {
    banner: "Showing drafts where expert reviewers have conflicting checklist responses.",
    emptyTitle: "No drafts with discrepancies",
    emptyDescription: "None of the policy drafts currently have reviewer checklist discrepancies.",
    searchPlaceholder: "Search drafts with discrepancies...",
  },
  new_submissions: {
    banner: "Showing newly submitted drafts that need PSR review and expert assignment.",
    emptyTitle: "No new submissions",
    emptyDescription: "There are no newly submitted drafts waiting for expert assignment right now.",
    searchPlaceholder: "Search new submissions...",
  },
  review_completed: {
    banner: "Showing drafts where expert reviews are complete and a PSR decision is pending.",
    emptyTitle: "No drafts awaiting decision",
    emptyDescription: "There are no drafts waiting for a PSR decision right now.",
    searchPlaceholder: "Search drafts awaiting decision...",
  },
  under_review: {
    banner: "Showing drafts currently under expert review.",
    emptyTitle: "No drafts under review",
    emptyDescription: "There are no drafts assigned to experts right now.",
    searchPlaceholder: "Search under-review drafts...",
  },
  resubmitted: {
    banner: "Showing drafts that were revised and resubmitted for review.",
    emptyTitle: "No resubmitted drafts",
    emptyDescription: "There are no resubmitted drafts waiting in the queue.",
    searchPlaceholder: "Search resubmitted drafts...",
  },
  approved: {
    banner: "Showing approved drafts that are ready for repository registration.",
    emptyTitle: "No approved drafts",
    emptyDescription: "There are no approved drafts in this queue.",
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
  const normalized = status ? status.toLowerCase().replace(/[\s-]+/g, "_") : "submitted";
  const cfg = STATUS_CONFIG[normalized] ?? {
    label: display || (status ? status.replace(/_/g, " ") : "Submitted"),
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

// ── Reviewer Avatar Styling Helpers ────────────────────────────────────────────
const avatarStyles = [
  "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/60 dark:text-blue-300 dark:border-blue-800",
  "bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-900/60 dark:text-purple-300 dark:border-purple-800",
  "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/60 dark:text-emerald-300 dark:border-emerald-800",
  "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/60 dark:text-amber-300 dark:border-amber-800",
  "bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-900/60 dark:text-rose-300 dark:border-rose-800",
];

function getInitials(name?: string) {
  if (!name) return "R";
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return parts[0].slice(0, 2).toUpperCase();
}

// ── Helper: Assigned Reviewers Cell ────────────────────────────────────────────
function AssignedReviewersCell({ draft }: { draft: any }) {
  const reviewers = draft.assignedReviewers || draft.assigned_reviewers || [];
  const count = draft.assignedReviewersCount ?? draft.assigned_reviewers_count ?? reviewers.length;
  const displayReviewers = reviewers.slice(0, 3);

  if (count === 0) {
    return (
      <Badge variant="outline" className="text-[11px] font-normal text-muted-foreground">
        0 reviewers
      </Badge>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <div className="flex -space-x-2 overflow-hidden py-1">
        {displayReviewers.map((rev: any, idx: number) => {
          const revName = rev.fullName || rev.full_name || `Reviewer ${idx + 1}`;
          const initials = getInitials(revName);
          const resolvedAvatar = resolveFileUrl(rev.photoUrl || rev.photo_url) || undefined;
          const colorStyle = avatarStyles[idx % avatarStyles.length];

          return (
            <TooltipProvider key={rev.id || idx}>
              <Tooltip delayDuration={150}>
                <TooltipTrigger asChild>
                  <Avatar className="h-7 w-7 border-2 border-background ring-1 ring-border shrink-0 shadow-2xs cursor-pointer hover:z-10 transition-transform hover:scale-110">
                    {resolvedAvatar ? (
                      <AvatarImage src={resolvedAvatar} alt={revName} />
                    ) : null}
                    <AvatarFallback
                      className={cn(
                        "text-[10px] font-bold flex items-center justify-center size-full",
                        colorStyle,
                      )}
                    >
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                </TooltipTrigger>
                <TooltipContent
                  side="top"
                  className="p-3.5 max-w-[270px] z-50 bg-popover text-popover-foreground border border-border shadow-xl rounded-xl"
                >
                  <div className="flex items-start gap-3">
                    <Avatar className="h-10 w-10 shrink-0 border-2 border-border/60 shadow-xs">
                      {resolvedAvatar ? (
                        <AvatarImage src={resolvedAvatar} alt={revName} />
                      ) : null}
                      <AvatarFallback
                        className={cn(
                          "text-xs font-bold flex items-center justify-center size-full",
                          colorStyle,
                        )}
                      >
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="space-y-1 min-w-0 flex-1">
                      <p className="font-bold text-xs text-foreground truncate">
                        {revName}
                      </p>
                      <Badge
                        variant="secondary"
                        className="text-[10px] py-0.5 px-2 font-medium bg-primary/10 text-primary border-0 block w-fit truncate"
                      >
                        {rev.role || "Expert Reviewer"}
                      </Badge>
                      {rev.email && (
                        <p className="text-[11px] text-muted-foreground flex items-center gap-1.5 pt-1 truncate">
                          <Mail className="h-3.5 w-3.5 shrink-0 text-muted-foreground/80" />
                          <span className="truncate">{rev.email}</span>
                        </p>
                      )}
                      {(rev.status || rev.isCompleted !== undefined || rev.is_completed !== undefined) && (
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-[10px] capitalize font-bold px-2 py-0.5 mt-1 border block w-fit",
                            (rev.isCompleted || rev.is_completed || rev.status === "graded")
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300"
                              : "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300",
                          )}
                        >
                          {rev.status ? rev.status.replace(/_/g, " ") : (rev.isCompleted || rev.is_completed) ? "Completed" : "Pending"}
                        </Badge>
                      )}
                    </div>
                  </div>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          );
        })}
      </div>
      <Badge
        variant="secondary"
        className="text-[11px] font-medium px-2 py-0.5 whitespace-nowrap"
      >
        {count} {count === 1 ? "reviewer" : "reviewers"}
      </Badge>
    </div>
  );
}

// ── Helper: Review Progress Cell ───────────────────────────────────────────────
function ReviewProgressCell({ draft }: { draft: any }) {
  const assigned = draft.assignedReviewersCount ?? draft.assigned_reviewers_count ?? (draft.assignedReviewers?.length || draft.assigned_reviewers?.length || 0);
  const completed = draft.reviewsCompletedCount ?? draft.reviews_completed_count ?? 
    (draft.assignedReviewers?.filter((r: any) => r.isCompleted || r.is_completed || r.status === "graded").length || 0);
  const pct = assigned > 0 ? Math.round((completed / assigned) * 100) : 0;
  const list = draft.assignedReviewers || draft.assigned_reviewers || [];

  const progressContent = (
    <div
      className="space-y-1.5 min-w-[130px] cursor-pointer py-1 group/progress"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground group-hover/progress:text-foreground transition-colors">
          {completed}/{assigned}
        </span>
        <span className="text-[10px] font-bold text-foreground">{pct}%</span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden ring-1 ring-border/30">
        <div
          className={cn(
            "h-full rounded-full transition-all duration-500",
            pct === 100
              ? "bg-green-500"
              : pct > 0
                ? "bg-amber-400"
                : "bg-muted-foreground/30",
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="text-[10px] text-muted-foreground group-hover/progress:text-foreground/80 transition-colors">
        {assigned === 0
          ? "No reviewers"
          : pct === 100
            ? "All reviewed"
            : `${completed} of ${assigned} reviewed`}
      </p>
    </div>
  );

  if (list.length === 0) {
    return progressContent;
  }

  return (
    <TooltipProvider>
      <Tooltip delayDuration={100}>
        <TooltipTrigger asChild>
          {progressContent}
        </TooltipTrigger>
        <TooltipContent
          side="top"
          className="p-3.5 min-w-[270px] max-w-[320px] z-50 bg-popover text-popover-foreground border border-border shadow-xl rounded-xl space-y-2.5"
        >
          <div className="flex items-center justify-between border-b pb-2">
            <p className="text-xs font-bold text-foreground">Review Progress</p>
            <Badge
              variant="outline"
              className={cn(
                "text-[10px] font-bold",
                pct === 100
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300"
                  : "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300",
              )}
            >
              {completed}/{assigned} Completed
            </Badge>
          </div>
          <div className="space-y-2 max-h-[220px] overflow-y-auto">
            {list.map((rev: any, idx: number) => (
              <div key={rev.id || idx} className="flex items-center justify-between text-xs gap-2">
                <div className="flex items-center gap-1.5 min-w-0 flex-1">
                  <User className="h-3 w-3 text-muted-foreground shrink-0" />
                  <span className="truncate font-medium">{rev.fullName || rev.full_name || `Reviewer ${idx + 1}`}</span>
                </div>
                <Badge
                  variant="outline"
                  className={cn(
                    "text-[9px] capitalize shrink-0 font-semibold px-1.5 py-0",
                    (rev.isCompleted || rev.is_completed || rev.status === "graded")
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300"
                      : "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400",
                  )}
                >
                  {rev.status ? rev.status.replace(/_/g, " ") : (rev.isCompleted || rev.is_completed) ? "Completed" : "Pending"}
                </Badge>
              </div>
            ))}
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

const statusOptions = [
  { value: "submitted", label: "Submitted" },
  { value: "under_review", label: "Under Review" },
  { value: "review_completed", label: "Review Completed" },
  { value: "psr_approved", label: "PSR Approved" },
  { value: "repository_registered", label: "Registered in Repository" },
  { value: "resubmission_required", label: "Revision Requested" },
  { value: "resubmitted", label: "Resubmitted" },
];

export default function ManagePolicyDraftsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialStatus = ((): ManageStatusFilter => {
    const param = searchParams.get("status");
    if (param && ["new_submissions", "draft", "under_review", "resubmitted", "approved"].includes(param)) {
      return param as ManageStatusFilter;
    }
    return "all";
  })();

  const [statusFilter, setStatusFilter] = useState<ManageStatusFilter>(initialStatus);

  const { data: manageResponse, isLoading, isFetching } = usePolicyDraftsManage({
    limit: 100,
    ...(statusFilter !== "all" && statusFilter !== "discrepancy"
      ? { queue: statusFilter }
      : {}),
  });
  const [cachedStats, setCachedStats] = useState<any>(null);

  const policies = manageResponse?.data || [];
  const hasDraftDiscrepancy = (policy: any) =>
    Boolean(
      policy?.hasDiscrepancies ??
        policy?.has_discrepancies ??
        policy?.discrepancyResolutionRequested ??
        policy?.discrepancy_resolution_requested,
    );
  const displayedPolicies = useMemo(() => {
    if (statusFilter === "discrepancy") {
      return policies.filter(hasDraftDiscrepancy);
    }
    return policies;
  }, [policies, statusFilter]);
  const discrepancyDraftsCount = useMemo(
    () => policies.filter(hasDraftDiscrepancy).length,
    [policies],
  );
  const draftStatistics = manageResponse?.meta?.statistics;
  const { hasPermission } = useCurrentUser();

  useEffect(() => {
    if (manageResponse?.meta?.statistics) {
      setCachedStats(manageResponse.meta.statistics);
    }
  }, [manageResponse?.meta?.statistics]);

  const columns: ColumnDef<any>[] = [
    {
      accessorKey: "title",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="h-8 font-semibold hover:bg-transparent px-0"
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
          <div className="py-2 min-w-[180px] max-w-[360px] space-y-1.5">
            <Link
              href={`/policies/drafts/manage-drafts/${policy.id}`}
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
                    ? `Discrepancy (${discCount || "Flagged"}) — Requested`
                    : `Discrepancy (${discCount}) — Action Needed`}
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
        const versionNumber = row.getValue("versionNumber") as string;
        return <CopiableVersionCell version={versionNumber} />;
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
        return value === row.original.docType?.name;
      },
    },
    {
      id: "assignedReviewers",
      header: () => <span className="font-semibold text-sm">Assigned Reviewers</span>,
      cell: ({ row }) => <AssignedReviewersCell draft={row.original} />,
    },
    {
      id: "reviewProgress",
      header: () => <span className="font-semibold text-sm">Review Progress</span>,
      cell: ({ row }) => <ReviewProgressCell draft={row.original} />,
    },
    {
      accessorKey: "submittedBy",
      header: () => <span className="font-semibold text-sm">Submitted By</span>,
      cell: ({ row }) => {
        const submitter = row.original.submittedBy;
        if (!submitter) {
          return <span className="text-muted-foreground text-[12px] font-medium italic">Anonymous</span>;
        }
        return (
          <div className="flex items-center gap-2.5">
            <Avatar className="h-8 w-8 border shadow-2xs shrink-0 ring-1 ring-border/50">
              <AvatarImage src={resolveFileUrl(submitter.photoUrl) ?? undefined} />
              <AvatarFallback className="text-[10px] font-bold bg-primary/10 text-primary">
                {submitter.fullName?.split(" ").map((n: string) => n[0]).join("") || "U"}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col overflow-hidden max-w-[140px]">
              <span className="text-xs font-semibold text-foreground truncate">{submitter.fullName}</span>
              <span className="text-[10px] text-muted-foreground truncate">{row.original.organization?.name || submitter.email}</span>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "updatedAt",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="h-8 font-semibold hover:bg-transparent"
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
      accessorKey: "status",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="h-8 font-semibold hover:bg-transparent"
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
        return value === row.original.currentStatus;
      },
    },
    {
      id: "actions",
      cell: ({ row }) => {
        const policy = row.original;
        const discRequested = Boolean(
          policy.discrepancyResolutionRequested ??
            policy.discrepancy_resolution_requested,
        );
        const hasDisc =
          discRequested ||
          Boolean(policy.hasDiscrepancies ?? policy.has_discrepancies);

        return (
          <div className="flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
            {hasDisc && (
              <Button
                size="sm"
                asChild
                variant={discRequested ? "outline" : "default"}
                className={cn(
                  "h-7 px-2.5 text-[11px] font-bold rounded-lg",
                  discRequested
                    ? "border-amber-400 text-amber-800 bg-amber-50 hover:bg-amber-100"
                    : "bg-amber-600 hover:bg-amber-700 text-white",
                )}
              >
                <Link href={`/policies/drafts/manage-drafts/${policy.id}/approve`}>
                  <AlertTriangle className="mr-1 h-3 w-3" />
                  {discRequested ? "Waiting Reviewers" : "Fix Discrepancies"}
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
                  Draft Actions
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-muted/50" />
                <DropdownMenuItem asChild>
                  <Link
                    href={`/policies/drafts/manage-drafts/${policy.id}`}
                    className="cursor-pointer flex items-center px-2 py-2 text-sm font-medium rounded-md focus:bg-primary/10 focus:text-primary"
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    View Details
                  </Link>
                </DropdownMenuItem>
                {hasPermission("policy_development.assign_reviewer") && (
                  <DropdownMenuItem asChild>
                    <Link
                      href={`/policies/drafts/manage-drafts/${policy.id}/assign`}
                      className="cursor-pointer flex items-center px-2 py-2 text-sm font-medium rounded-md focus:bg-primary/10 focus:text-primary"
                    >
                      <Users className="h-4 w-4 mr-2" />
                      Assign Reviewers
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem asChild>
                  <Link
                    href={`/policies/drafts/manage-drafts/${policy.id}/approve`}
                    className="cursor-pointer flex items-center px-2 py-2 text-sm font-medium rounded-md focus:bg-primary/10 focus:text-primary"
                  >
                    <CheckCircle2 className="h-4 w-4 mr-2" />
                    Approve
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
        reviewCompleted: s.reviewCompleted ?? 0,
        resubmitted: s.resubmitted ?? 0,
        approved: s.approved ?? 0,
      };
    }
    return {
      total: policies.length,
      newSubmissions: policies.filter((p) => p.currentStatus === "submitted").length,
      underReview: policies.filter((p) => p.currentStatus === "under_review").length,
      reviewCompleted: policies.filter((p) => p.currentStatus === "review_completed").length,
      resubmitted: policies.filter((p) => p.currentStatus === "resubmitted").length,
      approved: policies.filter((p) =>
        ["psr_approved", "repository_registered"].includes(p.currentStatus),
      ).length,
    };
  }, [draftStatistics, cachedStats, policies]);

  const applyStatusFilter = (filter: ManageStatusFilter) => {
    setStatusFilter((current) => (current === filter ? "all" : filter));
  };

  const activeFilterCopy =
    statusFilter === "all" ? null : QUEUE_FILTER_COPY[statusFilter];

  const statCards: Array<{
    key: ManageStatusFilter;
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
      label: "Total Drafts",
      value: stats.total,
      icon: <FileEdit className="h-4 w-4 text-primary" />,
      iconBg: "bg-primary/10",
      border: "border-primary/10",
      activeRing: "ring-primary/50 border-primary/40",
      sub: "In development pipeline",
    },
    {
      key: "discrepancy",
      label: "Discrepancies",
      value: discrepancyDraftsCount,
      icon: <AlertTriangle className="h-4 w-4 text-amber-600" />,
      iconBg: "bg-amber-100",
      border: "border-amber-300/80 bg-amber-50/20",
      activeRing: "ring-amber-500/70 border-amber-400",
      sub: "Conflicting reviewer answers",
    },
    {
      key: "new_submissions",
      label: "New Submissions",
      value: stats.newSubmissions,
      icon: <Inbox className="h-4 w-4 text-violet-600" />,
      iconBg: "bg-violet-100",
      border: "border-violet-200/70 bg-violet-50/20",
      activeRing: "ring-violet-500/60 border-violet-300",
      sub: "Awaiting reviewer assignment",
    },
    {
      key: "under_review",
      label: "Under Review",
      value: stats.underReview,
      icon: <AlertCircle className="h-4 w-4 text-blue-500" />,
      iconBg: "bg-blue-100",
      border: "border-blue-100/50 bg-blue-50/10",
      activeRing: "ring-blue-500/60 border-blue-300",
      sub: "Assigned to reviewers",
    },
    {
      key: "review_completed",
      label: "Awaiting Decision",
      value: stats.reviewCompleted,
      icon: <CheckCircle2 className="h-4 w-4 text-emerald-500" />,
      iconBg: "bg-emerald-100",
      border: "border-emerald-100/50 bg-emerald-50/10",
      activeRing: "ring-emerald-500/60 border-emerald-300",
      sub: "Reviews done, decision pending",
    },
    {
      key: "resubmitted",
      label: "Resubmitted Draft",
      value: stats.resubmitted,
      icon: <RefreshCw className="h-4 w-4 text-purple-600" />,
      iconBg: "bg-purple-100",
      border: "border-purple-200/70 bg-purple-50/20",
      activeRing: "ring-purple-500/60 border-purple-300",
      sub: "Revised and resubmitted",
    },
    {
      key: "approved",
      label: "PSR Approved",
      value: stats.approved,
      icon: <CheckCircle2 className="h-4 w-4 text-green-500" />,
      iconBg: "bg-green-100",
      border: "border-green-100/50 bg-green-50/10",
      activeRing: "ring-green-500/60 border-green-300",
      sub: "Ready for repository",
    },
  ];

  return (
    <PageContainer
      title="Manage Policy Drafts"
      description="Manage comprehensive policy drafts, assign expert reviewers, and monitor checklist scoring."
    >
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-7">
        {statCards.map(
          ({ key, label, value, icon, iconBg, border, activeRing, sub }) => {
            const isActive = statusFilter === key;

            return (
              <Card
                key={key}
                role="button"
                tabIndex={0}
                onClick={() => applyStatusFilter(key)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    applyStatusFilter(key);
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
                    {isLoading && !manageResponse ? (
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

      {discrepancyDraftsCount > 0 && statusFilter !== "discrepancy" && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-amber-400 bg-amber-50/70 px-4 py-3 dark:border-amber-600/70 dark:bg-amber-950/25">
          <div className="flex items-center gap-2.5 text-sm font-medium text-amber-950 dark:text-amber-100">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
            <span>
              <strong>{discrepancyDraftsCount}</strong> draft
              {discrepancyDraftsCount === 1 ? " has" : "s have"} checklist
              discrepancies between reviewers. Approval is blocked until
              resolved.
            </span>
          </div>
          <Button
            size="sm"
            onClick={() => setStatusFilter("discrepancy")}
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
            onClick={() => setStatusFilter("all")}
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

        {isLoading && !manageResponse ? (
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
              activeFilterCopy?.searchPlaceholder ?? "Search policy drafts..."
            }
            onRowClick={(policy) =>
              router.push(`/policies/drafts/manage-drafts/${policy.id}`)
            }
            filterOptions={
              statusFilter === "all"
                ? [
                    {
                      key: "docType",
                      label: "Type",
                      options: typeOptions,
                    },
                    {
                      key: "status",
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
              <FileEdit className="h-6 w-6" />
            </EmptyMedia>
            <EmptyHeader>
              <EmptyTitle>
                {activeFilterCopy?.emptyTitle ?? "No drafts found"}
              </EmptyTitle>
              <EmptyDescription>
                {activeFilterCopy?.emptyDescription ??
                  "There are no policy drafts in the development pipeline."}
              </EmptyDescription>
            </EmptyHeader>
            {statusFilter !== "all" && (
              <EmptyContent>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setStatusFilter("all")}
                >
                  Show all drafts
                </Button>
              </EmptyContent>
            )}
          </Empty>
        )}
      </div>
    </PageContainer>
  );
}
