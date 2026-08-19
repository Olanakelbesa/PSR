"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  User,
  Users,
  UserPlus,
  Calendar,
  Download,
  CheckCircle2,
  Check,
  Copy,
  FileText,
  GitBranch,
  RefreshCw,
  AlertCircle,
  Building2,
  Layers,
  Clock,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { PageContainer } from "@/components/layout";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ConceptNoteTabs } from "@/components/policies/concept-notes/concept-note-tabs";
import { useManageConceptNoteDetail } from "@/lib/queries/concept-notes";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { resolveFileUrl } from "@/lib/utils/resolve-file-url";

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

export default function ManageConceptNoteDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { backendToken } = useAuth();
  const id = params.id as string;
  const [copiedRef, setCopiedRef] = useState(false);

  const {
    data: note,
    isLoading,
    isError,
    refetch,
  } = useManageConceptNoteDetail(id, backendToken);

  // ── Loading skeleton ────────────────────────────────────────────────────────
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

  // ── Error state ─────────────────────────────────────────────────────────────
  if (isError || !note) {
    return (
      <PageContainer title="Concept Note Error">
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-12 text-center">
          <AlertCircle className="h-10 w-10 text-destructive/60 mx-auto mb-3" />
          <p className="font-semibold text-destructive">
            Failed to load concept note
          </p>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
            The requested concept note could not be retrieved from the server.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Button variant="outline" asChild size="sm">
              <Link href="/policies/concept-notes/manage-concept-notes">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to List
              </Link>
            </Button>
            <Button variant="default" size="sm" onClick={() => refetch()}>
              <RefreshCw className="mr-2 h-4 w-4" /> Try Again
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

  const isExpertReviewSubmitted = (detail: any) => {
    const finalStatus = String(
      detail.finalDecisionStatus ?? detail.final_decision_status ?? "",
    )
      .trim()
      .toLowerCase()
      .replace(/[\s-]+/g, "_");

    return Boolean(
      finalStatus &&
        finalStatus !== "pending" &&
        finalStatus !== "draft" &&
        finalStatus !== "unreviewed",
    );
  };

  const latestFeedback =
    note.expertFeedback?.find((fb: any) => fb.isLatest) ??
    note.expertFeedback?.[note.expertFeedback.length - 1];

  const assignedReviews = (latestFeedback?.feedbackDetail ?? []).filter(
    (detail: any) =>
      Boolean(
        detail.expertReviewer || detail.reviewer || detail.expert_reviewer,
      ),
  );

  const expertReviewsComplete =
    assignedReviews.length > 0 &&
    assignedReviews.every(isExpertReviewSubmitted);

  const canShowApproveButton =
    expertReviewsComplete &&
    [
      "under_review",
      "accepted",
      "partially_accepted",
      "not_accepted",
      "resubmitted",
    ].includes(currentStatusKey);

  const isFinalized =
    currentStatusKey === "policy_draft_ready" ||
    currentStatusKey === "revision_required" ||
    currentStatusKey === "not_accepted";

  const shouldHideAssignButton = canShowApproveButton || isFinalized;

  const handleCopyReference = () => {
    if (!conceptId) return;
    navigator.clipboard.writeText(conceptId);
    setCopiedRef(true);
    toast.success(`Copied "${conceptId}" to clipboard`);
    setTimeout(() => setCopiedRef(false), 2000);
  };

  const author = note.submittedBy;
  const authorInitials = author?.fullName
    ? author.fullName
        .split(" ")
        .map((n: string) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "AU";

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
            <Link href="/policies/concept-notes/manage-concept-notes">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to List
            </Link>
          </Button>

          {!shouldHideAssignButton && (
            <Button size="sm" asChild className="rounded-xl h-9 gap-1.5 shadow-xs">
              <Link href={`/policies/concept-notes/manage-concept-notes/${id}/assign`}>
                <User className="h-4 w-4" />
                <span>Assign Expert</span>
              </Link>
            </Button>
          )}

          {canShowApproveButton && (
            <Button
              size="sm"
              asChild
              className="rounded-xl h-9 gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
            >
              <Link href={`/policies/concept-notes/manage-concept-notes/${id}/approve`}>
                <CheckCircle2 className="h-4 w-4" />
                <span>Review & Approve</span>
              </Link>
            </Button>
          )}
        </div>
      }
    >
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px] items-start">
        {/* ── Left Column: Modern Tabs System ─────────────────────────────────── */}
        <div className="space-y-6 min-w-0">
          <ConceptNoteTabs note={note} isReviewMode={false} />
        </div>

        {/* ── Right Column: Sticky Sidebar ────────────────────────────────────── */}
        <aside className="space-y-6 xl:sticky xl:top-6">
          {/* Concept Details Card */}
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
            </CardContent>
          </Card>

          {/* Submitted By / Author Profile Card */}
          {author && (
            <Card className="shadow-xs border-border/60 overflow-hidden">
              <CardHeader className="py-3.5 px-5 border-b bg-muted/30">
                <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                  <UserCheck className="h-3.5 w-3.5 text-primary" />
                  Submitted By
                </CardTitle>
              </CardHeader>
              <CardContent className="p-5">
                <div className="flex items-center gap-3.5">
                  <Avatar className="h-11 w-11 border-2 border-background shadow-xs shrink-0 ring-1 ring-border/50">
                    <AvatarImage
                      src={resolveFileUrl(author.photoUrl) ?? undefined}
                      alt={author.fullName}
                    />
                    <AvatarFallback className="bg-primary/10 text-primary font-bold text-xs">
                      {authorInitials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="text-sm font-bold text-foreground truncate">
                      {author.fullName}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {author.email}
                    </p>
                    {orgName && (
                      <p className="text-[11px] text-muted-foreground/80 truncate pt-0.5">
                        {orgName}
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Assigned Reviewers & Review Status Card */}
          <Card className="shadow-xs border-border/60 overflow-hidden">
            <CardHeader className="py-3.5 px-5 border-b bg-muted/30 flex flex-row items-center justify-between">
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <Users className="h-3.5 w-3.5 text-primary" />
                Assigned Reviewers
              </CardTitle>
              {assignedReviews.length > 0 && (
                <Badge
                  variant="outline"
                  className={cn(
                    "text-[10px] font-bold px-2 py-0.5",
                    expertReviewsComplete
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300"
                      : "bg-muted/60 text-muted-foreground border-border/60",
                  )}
                >
                  {assignedReviews.filter(isExpertReviewSubmitted).length}/{assignedReviews.length} Reviewed
                </Badge>
              )}
            </CardHeader>
            <CardContent className="p-4">
              {assignedReviews.length > 0 ? (
                <div className="space-y-2.5">
                  {assignedReviews.map((detail: any, idx: number) => {
                    const reviewer = detail.expertReviewer || detail.reviewer;
                    const reviewerName = reviewer?.fullName || reviewer?.name || `Reviewer ${idx + 1}`;
                    const reviewerEmail = reviewer?.email || "";
                    const reviewerPhoto = reviewer?.photoUrl || reviewer?.avatarUrl;
                    const decisionStatus = (detail.finalDecisionStatus || detail.decision || "pending")
                      .toLowerCase()
                      .replace(/[\s-]+/g, "_");
                    const isCompleted = isExpertReviewSubmitted(detail);
                    const initials = reviewerName
                      .split(" ")
                      .map((n: string) => n[0])
                      .join("")
                      .toUpperCase()
                      .slice(0, 2);

                    return (
                      <div
                        key={reviewer?.id || idx}
                        className="flex items-start gap-3 p-3 rounded-xl bg-card border border-border/50 shadow-2xs hover:bg-muted/20 transition-colors"
                      >
                        <Avatar className="h-9 w-9 border shadow-2xs shrink-0 ring-1 ring-border/40 mt-0.5">
                          {reviewerPhoto && (
                            <AvatarImage src={resolveFileUrl(reviewerPhoto) ?? undefined} alt={reviewerName} />
                          )}
                          <AvatarFallback className="bg-primary/10 text-primary font-bold text-xs">
                            {initials}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center justify-between gap-1.5">
                            <p className="text-xs font-bold text-foreground truncate">
                              {reviewerName}
                            </p>
                            <Badge
                              variant="outline"
                              className={cn(
                                "text-[9px] font-bold uppercase tracking-wider px-1.5 py-0 shrink-0",
                                isCompleted
                                  ? decisionStatus === "accepted" || decisionStatus === "approve"
                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300"
                                    : decisionStatus === "not_accepted" || decisionStatus === "reject"
                                      ? "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300"
                                      : "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/40 dark:text-orange-300"
                                  : "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300",
                              )}
                            >
                              {isCompleted ? decisionStatus.replace(/_/g, " ") : "Pending"}
                            </Badge>
                          </div>
                          {reviewerEmail && (
                            <p className="text-[11px] text-muted-foreground truncate">
                              {reviewerEmail}
                            </p>
                          )}
                          {detail.decisionMadeAt && (
                            <p className="text-[10px] text-muted-foreground/80 flex items-center gap-1 pt-0.5">
                              <Clock className="h-3 w-3" />
                              {new Date(detail.decisionMadeAt).toLocaleDateString("en-US", {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              })}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-4 text-center rounded-xl border border-dashed bg-muted/20 space-y-2">
                  <Users className="h-6 w-6 text-muted-foreground/40 mx-auto" />
                  <p className="text-xs font-semibold text-foreground">No Reviewers Assigned</p>
                  <p className="text-[11px] text-muted-foreground">
                    No expert reviewers are assigned to evaluate this concept note yet.
                  </p>
                  {!shouldHideAssignButton && (
                    <Button size="sm" asChild className="mt-2 h-8 text-xs font-semibold rounded-xl gap-1.5 w-full shadow-2xs">
                      <Link href={`/policies/concept-notes/manage-concept-notes/${id}/assign`}>
                        <UserPlus className="h-3.5 w-3.5" />
                        <span>Assign Expert</span>
                      </Link>
                    </Button>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </aside>
      </div>
    </PageContainer>
  );
}
