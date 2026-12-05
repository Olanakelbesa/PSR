"use client";

import { useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  FileText,
  Calendar,
  ClipboardCheck,
  CheckCircle2,
  Clock,
  ExternalLink,
  Download,
  AlertCircle,
  AlertTriangle,
  Copy,
  Check,
  Building2,
  Layers,
  RotateCcw,
  CheckSquare,
  FileCheck,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageContainer } from "@/components/layout";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { POLICY_TYPES } from "@/lib/constants";
import type { PolicyType } from "@/lib/types";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

import { DraftTabs } from "@/components/policies/drafts/draft-tabs";
import { ExpertReviewersSection } from "@/components/policies/drafts/expert-reviewers-section";
import { usePolicyDraftMyReviewDetail } from "@/lib/queries/policy-drafts";
import { resolveFileUrl } from "@/lib/utils/resolve-file-url";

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
  review_completed: {
    label: "Review Completed",
    className: "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800",
  },
  approved: {
    label: "Approved",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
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
      className={cn(
        "text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full text-center leading-tight break-words",
        cfg.className,
      )}
    >
      {display || cfg.label}
    </Badge>
  );
}

export default function ReviewDraftDetailPage() {
  const params = useParams();
  const draftId = (params as any)?.id;
  const { user } = useAuth();

  const { data: rawResponse, isLoading, isError, refetch } = usePolicyDraftMyReviewDetail(draftId);
  const rawDraft = rawResponse?.data;

  const [copiedRef, setCopiedRef] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");
  const [activeDocumentId, setActiveDocumentId] = useState<"draft" | "concept_note">("draft");

  const draft = useMemo(() => {
    if (!rawDraft) return null;

    const statusMap: Record<string, string> = {
      draft: "draft",
      submitted: "submitted",
      under_review: "under_review",
      review_completed: "review_completed",
      psr_approved: "psr_approved",
      repository_registered: "repository_registered",
      resubmission_required: "resubmission_required",
      resubmitted: "resubmitted",
    };

    const statusValue =
      typeof rawDraft.currentStatus === "string"
        ? rawDraft.currentStatus
        : rawDraft.currentStatus?.status ||
          rawDraft.current_status ||
          "draft";

    const normalizedStatus = String(statusValue).toLowerCase().replace(/[\s-]+/g, "_");
    const resolvedStatus = statusMap[normalizedStatus] || normalizedStatus || "under_review";

    const reviewsList: any[] = [];
    const expertFeedback = rawDraft.expertFeedback || rawDraft.expert_feedback || [];
    const currentUserId = user?.id != null ? String(user.id) : null;

    expertFeedback.forEach((vFeed: any, versionIndex: number) => {
      const version = vFeed.versionNumber || vFeed.version_number || "v1.0.0";
      const versionIsLatest = Boolean(vFeed.isLatest ?? vFeed.is_latest);
      const details = vFeed.feedbackDetail || vFeed.feedback_detail || [];

      details.forEach((det: any, index: number) => {
        const reviewerData = det.expertReviewer || det.expert_reviewer || {};
        const reviewerId = reviewerData?.id != null ? String(reviewerData.id) : null;
        const reviewerPosition = reviewerData?.position || reviewerData?.role || "Expert Evaluator";
        const reviewerNameRaw = reviewerData?.fullName || reviewerData?.full_name || "Assigned Reviewer";
        const isManagerEntry = reviewerPosition === "PSR Manager" || reviewerNameRaw.includes("PSR Manager");

        // Only the signed-in reviewer's own assessment
        if (isManagerEntry) return;
        if (currentUserId && reviewerId && reviewerId !== currentUserId) return;
        if (currentUserId && !reviewerId) return;

        const [firstName, ...rest] = reviewerNameRaw.split(" ");
        const lastName = rest.join(" ") || "";

        const checklist = (det.checklistBreakdown || det.checklist_breakdown || []).map((chk: any) => {
          const isPassed =
            chk.fulfillment === "yes" ||
            chk.isPassed === true ||
            chk.is_passed === true;
          const isPending =
            chk.fulfillment === "pending" ||
            ((chk.isPassed === null || chk.isPassed === undefined) &&
              chk.fulfillment == null &&
              chk.is_passed == null);

          return {
            category: chk.questionText || chk.question_text || "Criterion",
            passed: isPassed,
            pending: isPending,
            feedback: chk.reviewerNote || chk.reviewer_note || "",
            hasDiscrepancy: Boolean(chk.hasDiscrepancy ?? chk.has_discrepancy),
            psrResolution: chk.psrResolution ?? chk.psr_resolution ?? null,
          };
        });

        const answeredItems = checklist.filter((item: any) => !item.pending);
        const computedScore =
          answeredItems.length > 0
            ? Math.round(
                (answeredItems.filter((item: any) => item.passed).length /
                  answeredItems.length) *
                  100,
              )
            : null;

        reviewsList.push({
          id: String(det.id || `REV-${version}-${index}`),
          version: version,
          isLatestVersion: versionIsLatest,
          versionOrder: versionIndex,
          reviewer: {
            id: String(reviewerData?.id || `r-${index}`),
            firstName,
            lastName,
            position: reviewerPosition,
            institution: "PSR Council",
          },
          status:
            det.currentStatus === "graded" ||
            det.current_status === "graded" ||
            det.finalDecisionStatus === "completed" ||
            det.final_decision_status === "completed"
              ? "completed"
              : "pending",
          score: det.score ?? computedScore,
          comments: det.comment,
          createdAt: det.commentGivenAt || det.comment_given_at || new Date().toISOString(),
          checklist,
          isPSRManager: false,
        });
      });
    });

    const versions = rawDraft.versions || [];
    const versionHistory = versions.map((ver: any) => {
      const authorName = ver.createdByName || "Author";
      const [firstName, ...rest] = authorName.split(" ");
      const lastName = rest.join(" ") || "";

      return {
        version: ver.versionNumber || "v1.0.0",
        date: ver.createdAt || new Date().toISOString(),
        author: { firstName, lastName },
        description: ver.isResubmission
          ? "Revised resubmission following expert feedback."
          : "Initial draft document submission.",
        status: ver.isLatest ? "current" : "archived",
        size: "Document File",
        file: ver.file || "",
      };
    });

    const timeline = (rawDraft.timeline || []).map((t: any) => ({
      eventType: t.eventType,
      title: t.title,
      actor: t.actor || "Anonymous Submitter",
      actorPhoto: t.actorPhoto || null,
      timestamp: t.timestamp,
      version: t.version,
    }));

    const originalConceptNoteId =
      rawDraft.concept_note?.id ??
      rawDraft.conceptNote?.id ??
      rawDraft.currentStatus?.conceptId;
    const originalConceptLabel =
      rawDraft.currentStatus?.conceptId ||
      (originalConceptNoteId
        ? `CN-${String(originalConceptNoteId).padStart(4, "0")}`
        : "CN");

    return {
      id: String(rawDraft.id),
      draftIdCode: rawDraft.currentStatus?.conceptId ? `PD-${String(rawDraft.id).padStart(4, "0")}` : `PD-${rawDraft.id}`,
      title: rawDraft.title || "Policy Draft",
      versionNumber:
        rawDraft.currentStatus?.version ||
        rawDraft.versionNumber ||
        "v1.0.0",
      type: (rawDraft.docType?.name
        ? rawDraft.docType.name.toLowerCase()
        : "policy") as any,
      docTypeName: rawDraft.docTypeName || rawDraft.docType?.name || "Policy Draft",
      status: resolvedStatus as any,
      submissionDate:
        rawDraft.submittedBy?.submittedAt ||
        rawDraft.submissionDate ||
        new Date().toISOString(),
      lastUpdated: rawDraft.submittedBy?.lastUpdated || rawDraft.updatedAt || null,
      conceptNoteId: originalConceptNoteId,
      conceptNoteLabel: originalConceptLabel,
      conceptNoteTitle: rawDraft.conceptNote?.title || rawDraft.concept_note?.title || "",
      conceptNoteFile: rawDraft.conceptNote?.file || rawDraft.concept_note?.file || null,
      conceptNoteVersion: rawDraft.conceptNote?.version_number || rawDraft.concept_note?.versionNumber || "",
      executiveSummary:
        rawDraft.overview?.executiveSummary ||
        rawDraft.executiveSummary ||
        "No summary provided.",
      draftFile: {
        name:
          rawDraft.overview?.file?.split("/").pop() || "Draft_Document.pdf",
        size: "PDF Document",
      },
      url: rawDraft.overview?.file || "",
      versionHistory,
      reviews: reviewsList,
      timeline,
    };
  }, [rawDraft, user?.id]);

  const handleCopyReference = () => {
    if (!draft?.draftIdCode) return;
    navigator.clipboard.writeText(draft.draftIdCode);
    setCopiedRef(true);
    toast.success(`Copied "${draft.draftIdCode}" to clipboard`);
    setTimeout(() => setCopiedRef(false), 2000);
  };

  const handleJumpToConceptNoteDoc = (e?: React.MouseEvent) => {
    e?.preventDefault();
    setActiveTab("document");
    setActiveDocumentId("concept_note");
    toast.info("Switched to Approved Concept Note document");
    const el = document.getElementById("draft-document-viewer");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const myActiveReview = useMemo(() => {
    if (!draft || !draft.reviews || draft.reviews.length === 0) return null;
    return draft.reviews[0];
  }, [draft]);

  if (isLoading) {
    return (
      <PageContainer title="Loading Draft Details...">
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

  if (isError || !draft) {
    return (
      <PageContainer title="Error Loading Draft">
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-12 text-center">
          <AlertCircle className="h-10 w-10 text-destructive/60 mx-auto mb-3" />
          <p className="font-semibold text-destructive">Failed to load policy draft</p>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
            The assigned policy draft could not be retrieved from the server.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Button variant="outline" asChild size="sm">
              <Link href="/policies/drafts/review-draft">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Drafts
              </Link>
            </Button>
            <Button variant="default" size="sm" onClick={() => refetch()}>
              <RotateCcw className="mr-2 h-4 w-4" /> Try Again
            </Button>
          </div>
        </div>
      </PageContainer>
    );
  }

  const fileUrl = resolveFileUrl(draft.url);
  const reviewSummaryData = rawDraft?.reviewSummary ?? rawDraft?.review_summary;
  const hasDiscrepancyResolutionRequest = Boolean(
    reviewSummaryData?.discrepancyResolutionRequested ??
      reviewSummaryData?.discrepancy_resolution_requested,
  );
  const canEvaluateChecklist =
    ["under_review", "review_completed"].includes(draft.status) ||
    hasDiscrepancyResolutionRequest;

  return (
    <PageContainer
      title={
        <div className="space-y-2 min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground break-words leading-snug">
            {draft.title}
          </h1>
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <TooltipProvider>
              <Tooltip delayDuration={150}>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={handleCopyReference}
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-primary/10 hover:bg-primary/15 text-primary text-xs font-mono font-bold transition-all duration-200 border border-primary/20 shadow-2xs group cursor-pointer active:scale-95 shrink-0"
                  >
                    <span>{draft.draftIdCode}</span>
                    {copiedRef ? (
                      <Check className="h-3 w-3 text-emerald-500" />
                    ) : (
                      <Copy className="h-3 w-3 text-primary/70 group-hover:text-primary transition-colors" />
                    )}
                  </button>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="text-xs">
                  Click to copy Draft ID
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>

            <Badge variant="outline" className="font-mono text-xs font-bold bg-muted/40 border-border/60 shrink-0">
              {draft.versionNumber}
            </Badge>

            <div className="shrink-0">
              <StatusBadge status={draft.status} />
            </div>

            {draft.conceptNoteId && (
              <div className="inline-flex items-center gap-1 bg-muted/40 px-2 py-0.5 rounded-md border border-border/60 shrink-0 max-w-[280px]">
                <TooltipProvider>
                  <Tooltip delayDuration={150}>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        onClick={handleJumpToConceptNoteDoc}
                        className="text-[11px] font-medium text-muted-foreground hover:text-primary transition-colors truncate cursor-pointer flex items-center gap-1"
                      >
                        <FileCheck className="h-3 w-3 text-primary shrink-0" />
                        <span className="truncate">Source: {draft.conceptNoteLabel}</span>
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="bottom" className="text-xs">
                      View Approved Concept Note in Documents tab
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>

                <TooltipProvider>
                  <Tooltip delayDuration={150}>
                    <TooltipTrigger asChild>
                      <Link
                        href={`/policies/concept-notes/review-concept-note/${draft.conceptNoteId}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-muted-foreground hover:text-primary transition-colors p-0.5 rounded hover:bg-muted shrink-0"
                      >
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    </TooltipTrigger>
                    <TooltipContent side="bottom" className="text-xs">
                      Open Concept Note review page in new tab
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
            )}
          </div>
        </div>
      }
      description=""
      actions={
        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <Button variant="outline" size="sm" asChild className="shadow-2xs rounded-xl h-9 whitespace-nowrap shrink-0">
            <Link href="/policies/drafts/review-draft">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Drafts
            </Link>
          </Button>

          {canEvaluateChecklist && (() => {
            const rs = rawDraft?.reviewSummary ?? rawDraft?.review_summary;
            const discReq = Boolean(rs?.discrepancyResolutionRequested ?? rs?.discrepancy_resolution_requested);
            return (
              <Button
                asChild
                size="sm"
                className={cn(
                  "rounded-xl h-9 gap-1.5 shadow-xs font-semibold whitespace-nowrap shrink-0",
                  discReq && "bg-amber-600 hover:bg-amber-700 text-white",
                )}
              >
                <Link href={`/policies/drafts/review-draft/${draft.id}/review`}>
                  {discReq ? (
                    <AlertTriangle className="h-4 w-4" />
                  ) : (
                    <ClipboardCheck className="h-4 w-4" />
                  )}
                  <span>
                    {discReq ? "Resolve Discrepancies" : "Evaluate Checklist"}
                  </span>
                </Link>
              </Button>
            );
          })()}
        </div>
      }
    >
      {(() => {
        const rs = rawDraft?.reviewSummary ?? rawDraft?.review_summary;
        const discReq = Boolean(rs?.discrepancyResolutionRequested ?? rs?.discrepancy_resolution_requested);
        const discCount = Number(rs?.discrepancyCount ?? rs?.discrepancy_count ?? 0);
        const discNotes = rs?.discrepancyNotes ?? rs?.discrepancy_notes ?? "";
        if (!discReq) return null;
        return (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border-2 border-amber-400 bg-amber-50/80 p-4 dark:border-amber-600/70 dark:bg-amber-950/25">
            <div className="space-y-1">
              <p className="flex items-center gap-2 text-sm font-bold text-amber-950 dark:text-amber-100">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                Discrepancy Resolution Requested ({discCount || "Flagged"} Item
                {discCount === 1 ? "" : "s"})
              </p>
              <p className="text-xs text-amber-900/80 dark:text-amber-200/80">
                PSR flagged conflicting responses on this draft. Please review and update only the flagged checklist items.
              </p>
              {discNotes ? (
                <p className="text-xs text-foreground mt-1">
                  <span className="font-semibold">PSR Note: </span>
                  {discNotes}
                </p>
              ) : null}
            </div>
            {canEvaluateChecklist && (
              <Button
                asChild
                size="sm"
                className="bg-amber-600 hover:bg-amber-700 text-white font-semibold"
              >
                <Link href={`/policies/drafts/review-draft/${draft.id}/review`}>
                  <AlertTriangle className="mr-1.5 h-4 w-4" />
                  Resolve Flagged Discrepancies
                </Link>
              </Button>
            )}
          </div>
        );
      })()}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px] items-start">
        {/* ── Left Column: Modern Tabs System (Blind Review Protected) ────────── */}
        <div className="space-y-6 min-w-0">
          <DraftTabs
            draft={draft}
            isFeedbackVisible
            isReviewMode
            activeTab={activeTab}
            onTabChange={setActiveTab}
            activeDocumentId={activeDocumentId}
            onActiveDocumentChange={setActiveDocumentId}
          />
        </div>

        {/* ── Right Column: Sticky Sidebar ────────────────────────────────────── */}
        <aside className="space-y-6 xl:sticky xl:top-6">
          {/* My Review Assessment Card */}
          <Card className="shadow-xs border-border/60 overflow-hidden">
            <CardHeader className="py-3.5 px-5 border-b bg-muted/30 flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2 shrink-0">
                <CheckSquare className="h-3.5 w-3.5 text-primary" />
                My Review Assessment
              </CardTitle>
              <Badge
                variant="outline"
                className={cn(
                  "text-[10px] font-bold uppercase px-2 py-0.5",
                  myActiveReview?.status === "completed"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300"
                    : "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300",
                )}
              >
                {myActiveReview?.status === "completed" ? "Completed" : "In Progress"}
              </Badge>
            </CardHeader>
            <CardContent className="p-5 space-y-4">
              <div className="space-y-2 text-xs">
                {myActiveReview?.score != null ? (
                  <div className="flex items-center justify-between p-3 rounded-xl bg-muted/40 border border-border/50">
                    <span className="font-medium text-muted-foreground">Evaluation Score</span>
                    <span className="text-lg font-bold text-primary font-mono">{myActiveReview.score}%</span>
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-muted/30 border border-border/40 text-center">
                    <p className="text-muted-foreground">Checklist grading pending submission.</p>
                  </div>
                )}

                {myActiveReview?.checklist && (
                  <div className="pt-2 flex items-center justify-between text-muted-foreground">
                    <span>Criteria Evaluated</span>
                    <span className="font-semibold text-foreground">
                      {myActiveReview.checklist.filter((i: any) => !i.pending).length} / {myActiveReview.checklist.length}
                    </span>
                  </div>
                )}
              </div>

              {(() => {
                const rs = rawDraft?.reviewSummary ?? rawDraft?.review_summary;
                const discReq = Boolean(rs?.discrepancyResolutionRequested ?? rs?.discrepancy_resolution_requested);
                const discCount = Number(rs?.discrepancyCount ?? rs?.discrepancy_count ?? 0);
                return (
                  <>
                    {discReq && (
                      <div className="rounded-xl border border-amber-300 bg-amber-50/70 p-3 text-xs text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/25 dark:text-amber-100">
                        <p className="font-bold flex items-center gap-1.5">
                          <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                          {discCount || "Flagged"} Discrepanc{discCount === 1 ? "y" : "ies"}
                        </p>
                        <p className="mt-0.5 text-[11px] text-amber-900/80 dark:text-amber-200/80">
                          Only flagged items are unlocked for editing.
                        </p>
                      </div>
                    )}
                    {canEvaluateChecklist ? (
                      <Button
                        asChild
                        className={cn(
                          "w-full h-9 rounded-xl text-xs font-semibold gap-1.5 shadow-xs",
                          discReq && "bg-amber-600 hover:bg-amber-700 text-white",
                        )}
                      >
                        <Link href={`/policies/drafts/review-draft/${draft.id}/review`}>
                          {discReq ? (
                            <AlertTriangle className="h-4 w-4" />
                          ) : (
                            <ClipboardCheck className="h-4 w-4" />
                          )}
                          <span>
                            {discReq
                              ? "Fix Flagged Discrepancies"
                              : myActiveReview?.status === "completed"
                                ? "Update Evaluation"
                                : "Complete Review Checklist"}
                          </span>
                        </Link>
                      </Button>
                    ) : (
                      <p className="text-xs text-muted-foreground text-center">
                        Checklist evaluation is closed for this draft.
                      </p>
                    )}
                  </>
                );
              })()}
            </CardContent>
          </Card>

          {/* Draft Details Card */}
          <Card className="shadow-xs border-border/60 overflow-hidden">
            <CardHeader className="py-3.5 px-5 border-b bg-muted/30 flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2 shrink-0">
                <FileText className="h-3.5 w-3.5 text-primary" />
                Draft Details
              </CardTitle>
              <div className="shrink-0 max-w-[200px]">
                <StatusBadge status={draft.status} />
              </div>
            </CardHeader>
            <CardContent className="p-5 space-y-4">
              <div className="space-y-3 divide-y divide-border/40 text-xs">
                <div className="flex items-center justify-between pt-1">
                  <span className="text-muted-foreground font-medium">Draft ID</span>
                  <button
                    type="button"
                    onClick={handleCopyReference}
                    className="font-mono font-bold text-foreground bg-muted/60 hover:bg-muted px-2 py-0.5 rounded border border-border/50 transition-colors cursor-pointer"
                  >
                    {draft.draftIdCode}
                  </button>
                </div>

                <div className="flex items-center justify-between pt-2.5">
                  <span className="text-muted-foreground font-medium">Document Type</span>
                  <span className="font-semibold text-foreground">{draft.docTypeName}</span>
                </div>

                <div className="flex items-center justify-between pt-2.5">
                  <span className="text-muted-foreground font-medium">Version</span>
                  <Badge variant="secondary" className="font-mono text-[10px] font-bold">
                    {draft.versionNumber}
                  </Badge>
                </div>

                {draft.conceptNoteId && (
                  <div className="flex items-center justify-between pt-2.5">
                    <span className="text-muted-foreground font-medium">Original Concept</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleJumpToConceptNoteDoc}
                        className="font-bold text-primary hover:underline flex items-center gap-1 cursor-pointer"
                        title="View Approved Concept Note in Documents tab"
                      >
                        <span>{draft.conceptNoteLabel}</span>
                      </button>
                      <Link
                        href={`/policies/concept-notes/review-concept-note/${draft.conceptNoteId}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-muted-foreground hover:text-primary transition-colors p-0.5 rounded"
                        title="Open in new tab"
                      >
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>
                )}

                {draft.submissionDate && (
                  <div className="flex items-center justify-between pt-2.5">
                    <span className="text-muted-foreground font-medium flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-muted-foreground/70" />
                      Submitted
                    </span>
                    <span className="font-medium text-foreground">
                      {new Date(draft.submissionDate).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                )}

                {draft.lastUpdated && (
                  <div className="flex items-center justify-between pt-2.5">
                    <span className="text-muted-foreground font-medium flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-muted-foreground/70" />
                      Last Updated
                    </span>
                    <span className="font-medium text-foreground">
                      {new Date(draft.lastUpdated).toLocaleDateString("en-US", {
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
