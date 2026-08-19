"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  Download,
  ClipboardCheck,
  Check,
  Copy,
  FileText,
  Clock,
  AlertCircle,
  Building2,
  Layers,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageContainer } from "@/components/layout";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ConceptNoteTabs } from "@/components/policies/concept-notes/concept-note-tabs";
import { useMyReviewDetail } from "@/lib/queries/concept-notes";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { resolveFileUrl } from "@/lib/utils/resolve-file-url";

const PSR_DECIDED_STATUSES = [
  "policy_draft_ready",
  "revision_required",
  "not_accepted",
  "rejected",
];

// ── Status badge ──────────────────────────────────────────────────────────────
const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  draft: {
    label: "Draft",
    className: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-900/60 dark:text-slate-300 dark:border-slate-800",
  },
  submitted: {
    label: "Submitted",
    className: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800",
  },
  under_review: {
    label: "Under Review",
    className: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800",
  },
  accepted: {
    label: "Accepted",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
  },
  partially_accepted: {
    label: "Partially Accepted",
    className: "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800",
  },
  not_accepted: {
    label: "Not Accepted",
    className: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800",
  },
  revision_required: {
    label: "Revision Required",
    className: "bg-yellow-50 text-yellow-800 border-yellow-200 dark:bg-yellow-950/60 dark:text-yellow-300 dark:border-yellow-800",
  },
  resubmitted: {
    label: "Resubmitted",
    className: "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800",
  },
  policy_draft_ready: {
    label: "Policy Draft Ready",
    className: "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800",
  },
};

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] ?? {
    label: status,
    className: "bg-muted text-muted-foreground border-border",
  };
  return (
    <Badge
      variant="outline"
      className={cn("text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full", cfg.className)}
    >
      {cfg.label}
    </Badge>
  );
}

export default function ConceptNoteDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { backendToken } = useAuth();
  const id = params.id as string;
  const [copiedRef, setCopiedRef] = useState(false);

  const { data: note, isLoading, isError, refetch } = useMyReviewDetail(id, backendToken);

  if (isLoading) {
    return (
      <PageContainer title="Loading Concept Note...">
        <div className="space-y-6">
          <Skeleton className="h-28 rounded-2xl" />
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
            <Skeleton className="h-[600px] rounded-2xl" />
            <Skeleton className="h-[500px] rounded-2xl" />
          </div>
        </div>
      </PageContainer>
    );
  }

  if (isError || !note) {
    return (
      <PageContainer title="Error Loading Concept Note">
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-12 text-center">
          <AlertCircle className="h-10 w-10 text-destructive/60 mx-auto mb-3" />
          <p className="font-semibold text-destructive">
            Failed to load concept note details
          </p>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
            There was a problem retrieving the details for this assigned review.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Button variant="outline" asChild size="sm">
              <Link href="/policies/concept-notes/review-concept-note">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Reviews
              </Link>
            </Button>
            <Button variant="default" size="sm" onClick={() => refetch()}>
              Retry
            </Button>
          </div>
        </div>
      </PageContainer>
    );
  }

  const currentStatusKey = String(note.currentStatus?.status ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

  const conceptId = note.currentStatus?.conceptId || `CN-${id}`;
  const versionNumber =
    note.currentStatus?.version ||
    note.versions?.find((v: any) => v.isLatest)?.versionNumber ||
    "v1.0.0";
  const docTypeName = note.docType?.name || note.documentType?.name || "Standard Policy";
  const categoryName = note.documentCategory || "new";
  const orgName = note.organization?.name || "Not Specified";
  const unitName = note.unit?.name || "Not Specified";
  const submittedAt = note.submittedBy?.submittedAt;
  const lastUpdated = note.submittedBy?.lastUpdated;
  const fileUrl = resolveFileUrl(note.overview?.file);

  const canReview = !PSR_DECIDED_STATUSES.includes(currentStatusKey);

  const handleCopyReference = () => {
    if (!conceptId) return;
    navigator.clipboard.writeText(conceptId);
    setCopiedRef(true);
    toast.success(`Copied "${conceptId}" to clipboard`);
    setTimeout(() => setCopiedRef(false), 2000);
  };

  return (
    <PageContainer
      title={
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground line-clamp-2">
              {note.title}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <TooltipProvider>
              <Tooltip delayDuration={150}>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={handleCopyReference}
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-primary/10 hover:bg-primary/15 text-primary text-xs font-mono font-bold transition-all duration-200 border border-primary/20 shadow-2xs group cursor-pointer active:scale-95"
                  >
                    <span>{conceptId}</span>
                    {copiedRef ? (
                      <Check className="h-3 w-3 text-emerald-500" />
                    ) : (
                      <Copy className="h-3 w-3 text-primary/70 group-hover:text-primary transition-colors" />
                    )}
                  </button>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="text-xs">
                  Click to copy reference ID
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>

            <Badge variant="outline" className="font-mono text-xs font-bold bg-muted/40 border-border/60">
              {versionNumber}
            </Badge>

            <StatusBadge status={currentStatusKey} />

            {categoryName && (
              <Badge
                variant="outline"
                className={cn(
                  "text-[10px] capitalize font-bold px-2 py-0.5",
                  categoryName === "revision"
                    ? "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300"
                    : "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300",
                )}
              >
                {categoryName}
              </Badge>
            )}
          </div>
        </div>
      }
      description=""
      actions={
        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="outline" size="sm" asChild className="shadow-2xs rounded-xl h-9">
            <Link href="/policies/concept-notes/review-concept-note">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to List
            </Link>
          </Button>

          {canReview && (
            <Button size="sm" asChild className="rounded-xl h-9 gap-1.5 shadow-xs bg-primary hover:bg-primary/90 text-primary-foreground">
              <Link href={`/policies/concept-notes/review-concept-note/${id}/review`}>
                <ClipboardCheck className="h-4 w-4" />
                <span>Review Document</span>
              </Link>
            </Button>
          )}
        </div>
      }
    >
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px] items-start">
        {/* ── Left Column: Modern Tabs System ─────────────────────────────────── */}
        <div className="space-y-6 min-w-0">
          <ConceptNoteTabs note={note} isReviewMode={true} />
        </div>

        {/* ── Right Column: Sticky Sidebar ────────────────────────────────────── */}
        <aside className="space-y-6 xl:sticky xl:top-6">
          {/* Concept Note Details Card */}
          <Card className="shadow-xs border-border/60 overflow-hidden">
            <CardHeader className="py-3.5 px-5 border-b bg-muted/30 flex flex-row items-center justify-between">
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <FileText className="h-3.5 w-3.5 text-primary" />
                Concept Note Details
              </CardTitle>
              <StatusBadge status={currentStatusKey} />
            </CardHeader>
            <CardContent className="p-5 space-y-4">
              <div className="space-y-3 divide-y divide-border/40 text-xs">
                <div className="flex items-center justify-between pt-1">
                  <span className="text-muted-foreground font-medium">Concept ID</span>
                  <button
                    type="button"
                    onClick={handleCopyReference}
                    className="font-mono font-bold text-foreground bg-muted/60 hover:bg-muted px-2 py-0.5 rounded border border-border/50 transition-colors cursor-pointer"
                  >
                    {conceptId}
                  </button>
                </div>

                <div className="flex items-center justify-between pt-2.5">
                  <span className="text-muted-foreground font-medium">Document Type</span>
                  <span className="font-semibold text-foreground">{docTypeName}</span>
                </div>

                <div className="flex items-center justify-between pt-2.5">
                  <span className="text-muted-foreground font-medium">Category</span>
                  <Badge variant="outline" className="capitalize text-[10px] font-bold">
                    {categoryName}
                  </Badge>
                </div>

                <div className="flex items-center justify-between pt-2.5">
                  <span className="text-muted-foreground font-medium">Version</span>
                  <Badge variant="secondary" className="font-mono text-[10px] font-bold">
                    {versionNumber}
                  </Badge>
                </div>

                <div className="flex items-start justify-between pt-2.5 gap-2">
                  <span className="text-muted-foreground font-medium flex items-center gap-1.5 shrink-0">
                    <Building2 className="h-3.5 w-3.5 text-muted-foreground/70" />
                    Organization
                  </span>
                  <span className="font-semibold text-foreground text-right truncate max-w-[170px]" title={orgName}>
                    {orgName}
                  </span>
                </div>

                <div className="flex items-start justify-between pt-2.5 gap-2">
                  <span className="text-muted-foreground font-medium flex items-center gap-1.5 shrink-0">
                    <Layers className="h-3.5 w-3.5 text-muted-foreground/70" />
                    Unit / Department
                  </span>
                  <span className="font-semibold text-foreground text-right truncate max-w-[170px]" title={unitName}>
                    {unitName}
                  </span>
                </div>

                {submittedAt && (
                  <div className="flex items-center justify-between pt-2.5">
                    <span className="text-muted-foreground font-medium flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-muted-foreground/70" />
                      Submitted
                    </span>
                    <span className="font-medium text-foreground">
                      {new Date(submittedAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                )}

                {lastUpdated && (
                  <div className="flex items-center justify-between pt-2.5">
                    <span className="text-muted-foreground font-medium flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-muted-foreground/70" />
                      Last Updated
                    </span>
                    <span className="font-medium text-foreground">
                      {new Date(lastUpdated).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                )}
              </div>

              {fileUrl && (
                <div className="pt-2 border-t border-border/40">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full justify-start h-9 text-xs font-semibold rounded-xl"
                    asChild
                  >
                    <a href={fileUrl} download target="_blank" rel="noopener noreferrer">
                      <Download className="mr-2 h-4 w-4 text-muted-foreground" />
                      Download Document
                    </a>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </aside>
      </div>
    </PageContainer>
  );
}
