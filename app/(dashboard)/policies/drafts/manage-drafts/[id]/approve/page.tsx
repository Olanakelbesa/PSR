"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Send,
  Clock,
  FileText,
  MessageSquare,
  ClipboardCheck,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { formatDistanceToNow } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PageContainer } from "@/components/layout";
import { Skeleton } from "@/components/ui/skeleton";
import dynamic from "next/dynamic";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { resolveFileUrl } from "@/lib/utils/resolve-file-url";

const PdfViewerDialog = dynamic(
  () =>
    import("@/components/shared/pdf-viewer-dialog").then(
      (mod) => mod.PdfViewerDialog,
    ),
  { ssr: false },
);
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import {
  usePolicyDraftManage,
  useAssignPSRDecision,
  useRequestDiscrepancyResolution,
  useResolveDiscrepanciesAsPSR,
} from "@/lib/queries/policy-drafts";

const formatTimestamp = (timestampString?: string | null) => {
  if (!timestampString) return "—";
  const date = new Date(timestampString);
  if (Number.isNaN(date.getTime())) return "—";
  return formatDistanceToNow(date, { addSuffix: true });
};

const normalizeStatusKey = (status?: string | null) =>
  (status || "").toLowerCase().replace(/[\s-]+/g, "_");

const normalizeDecision = (status?: string | null) => {
  const norm = normalizeStatusKey(status);
  if (norm === "psr_approved" || norm === "approved") return "approve" as const;
  if (norm === "resubmission_required") return "request-changes" as const;
  if (norm === "revision_requested" || norm === "rejected") return "reject" as const;
  return null;
};

const getRecommendationBadge = (
  status?: string | null,
  opts?: { pendingWhenMissing?: boolean },
) => {
  const norm = normalizeStatusKey(status);
  if (!norm || norm === "pending" || norm === "draft" || norm === "unreviewed") {
    if (opts?.pendingWhenMissing) {
      return (
        <Badge className="bg-amber-100 text-amber-700 border-amber-200 border">
          <Clock className="mr-1 h-3 w-3" /> Pending
        </Badge>
      );
    }
    return (
      <Badge className="bg-slate-100 text-slate-700 border-slate-200 border">
        <ClipboardCheck className="mr-1 h-3 w-3" /> Unreviewed
      </Badge>
    );
  }
  if (norm === "psr_approved" || norm === "approved") {
    return (
      <Badge className="bg-primary/10 text-primary border-primary/20 border">
        <CheckCircle2 className="mr-1 h-3 w-3" /> Approved
      </Badge>
    );
  }
  if (norm === "completed") {
    return (
      <Badge className="bg-green-100 text-green-700 border-green-200 border">
        <CheckCircle2 className="mr-1 h-3 w-3" /> Completed
      </Badge>
    );
  }
  if (norm === "resubmission_required") {
    return (
      <Badge className="bg-yellow-500/10 text-yellow-700 border-yellow-500/20 border">
        <Clock className="mr-1 h-3 w-3" /> Resubmission Required
      </Badge>
    );
  }
  return (
    <Badge className="bg-red-500/10 text-red-700 border-red-500/20 border">
      <AlertCircle className="mr-1 h-3 w-3" /> Rejected
    </Badge>
  );
};

const getApprovalStatusBadge = (
  approvalDecision?: string | null,
  workflowStatus?: string | null,
) => {
  if (approvalDecision) {
    return getRecommendationBadge(approvalDecision);
  }

  const workflow = normalizeStatusKey(workflowStatus);
  if (
    workflow === "submitted" ||
    workflow === "under_review" ||
    workflow === "review_completed" ||
    workflow === "resubmitted"
  ) {
    return getRecommendationBadge("pending", { pendingWhenMissing: true });
  }

  return getRecommendationBadge("unreviewed");
};

const getStatusBadge = (status?: string | null) => {
  const norm = normalizeStatusKey(status) || "draft";
  const labelMap: Record<string, string> = {
    draft: "Draft",
    submitted: "Submitted",
    under_review: "Under Review",
    review_completed: "Review Completed",
    psr_approved: "PSR Approved",
    repository_registered: "Registered in Repository",
    resubmission_required: "Resubmission Required",
    resubmitted: "Resubmitted",
    unreviewed: "Unreviewed",
  };

  const classMap: Record<string, string> = {
    draft: "bg-slate-100 text-slate-600 border-slate-200",
    submitted: "bg-blue-100 text-blue-700 border-blue-200",
    under_review: "bg-amber-100 text-amber-700 border-amber-200",
    review_completed: "bg-indigo-100 text-indigo-700 border-indigo-200",
    psr_approved: "bg-green-100 text-green-700 border-green-200",
    repository_registered: "bg-teal-100 text-teal-700 border-teal-200",
    resubmission_required: "bg-yellow-100 text-yellow-700 border-yellow-200",
    resubmitted: "bg-purple-100 text-purple-700 border-purple-200",
    unreviewed: "bg-slate-100 text-slate-700 border-slate-200",
  };

  return (
    <Badge
      variant="outline"
      className={cn(
        "text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5",
        classMap[norm] ?? classMap.draft,
      )}
    >
      {labelMap[norm] ?? status ?? "Draft"}
    </Badge>
  );
};

export default function ApproveDraftPage() {
  const params = useParams();
  const router = useRouter();
  const draftId = (params as any)?.id;

  const {
    data: draft,
    isLoading,
    isError,
  } = usePolicyDraftManage(draftId);
  const approveMutation = useAssignPSRDecision();
  const requestDiscrepancyMutation = useRequestDiscrepancyResolution();
  const resolveAsPsrMutation = useResolveDiscrepanciesAsPSR();

  const [decision, setDecision] = useState<
    "approve" | "request-changes" | "reject" | null
  >(null);
  const [decisionNotes, setDecisionNotes] = useState("");
  const [showDialog, setShowDialog] = useState(false);
  const [showDiscrepancyDialog, setShowDiscrepancyDialog] = useState(false);
  const [discrepancyNotesInput, setDiscrepancyNotesInput] = useState("");
  const [showDiscrepanciesOnly, setShowDiscrepanciesOnly] = useState(false);
  const [showPsrResolveDialog, setShowPsrResolveDialog] = useState(false);
  const [psrResolutions, setPsrResolutions] = useState<
    Record<number, { is_passed: boolean | null; note: string }>
  >({});
  const [psrRationale, setPsrRationale] = useState("");
  const [viewerDocument, setViewerDocument] = useState<{
    url: string;
    title: string;
  } | null>(null);

  useEffect(() => {
    if (!draft) return;
    const feedbackList = draft.expertFeedback ?? draft.expert_feedback ?? [];
    const latestFeedback = feedbackList.find(
      (fb: any) => fb.isLatest ?? fb.is_latest,
    );
    const feedbackDetails =
      latestFeedback?.feedbackDetail ?? latestFeedback?.feedback_detail ?? [];
    const psrEntry = feedbackDetails.find(
      (d: any) =>
        (d.currentStatus ?? d.current_status) === "graded" &&
        (d.finalDecisionStatus ?? d.final_decision_status),
    );
    const existingDecision = normalizeDecision(
      psrEntry?.finalDecisionStatus ?? psrEntry?.final_decision_status,
    );
    setDecision(existingDecision);

    const rs = draft.reviewSummary ?? draft.review_summary;
    const hasDisc = Boolean(rs?.hasDiscrepancies ?? rs?.has_discrepancies);
    if (
      typeof window !== "undefined" &&
      window.location.search.includes("resolve=1") &&
      hasDisc
    ) {
      setShowPsrResolveDialog(true);
    }
  }, [draft]);

  const handleApprove = () => {
    if (hasDiscrepancies) {
      toast.error(
        "Approval is blocked while checklist discrepancies exist. Request reviewers to resolve them first.",
      );
      return;
    }
    setDecision("approve");
    setShowDialog(true);
  };

  const handleRequestDiscrepancyResolution = () => {
    requestDiscrepancyMutation.mutate(
      {
        draftId,
        psr_comments: discrepancyNotesInput,
      },
      {
        onSuccess: () => {
          toast.success(
            "Reviewers have been notified to resolve the flagged discrepancies.",
          );
          setShowDiscrepancyDialog(false);
          setDiscrepancyNotesInput("");
        },
        onError: (err: any) => {
          toast.error(
            err?.message || "Failed to request discrepancy resolution.",
          );
        },
      },
    );
  };

  const handleResolveAsPsr = () => {
    if (!psrRationale.trim()) {
      toast.error("Please provide a justification rationale for resolving discrepancies.");
      return;
    }

    const unresolvedItems = computedDiscrepancyItems.filter((item) =>
      discrepancyQuestionIdSet.has(item.questionId),
    );
    const missing = unresolvedItems.filter(
      (item) =>
        psrResolutions[item.questionId]?.is_passed === null ||
        psrResolutions[item.questionId]?.is_passed === undefined,
    );
    if (missing.length > 0) {
      toast.error("Please select Yes or No for every flagged discrepancy item.");
      return;
    }

    const payload = unresolvedItems.map((item) => ({
      checklist_item_id: item.questionId,
      is_passed: Boolean(psrResolutions[item.questionId]?.is_passed),
      note: psrResolutions[item.questionId]?.note || "",
    }));

    resolveAsPsrMutation.mutate(
      {
        draftId,
        resolutions: payload,
        rationale: psrRationale.trim(),
      },
      {
        onSuccess: () => {
          toast.success("Discrepancies resolved by PSR. You may now record your final decision.");
          setShowPsrResolveDialog(false);
          setPsrRationale("");
          setPsrResolutions({});
        },
        onError: (err: any) => {
          toast.error(err?.message || "Failed to resolve discrepancies.");
        },
      },
    );
  };

  const handleRequestChanges = () => {
    setDecision("request-changes");
    setShowDialog(true);
  };

  const handleReject = () => {
    setDecision("reject");
    setShowDialog(true);
  };

  const handleSubmitDecision = async () => {
    if (!decision) {
      toast.error("Please select a decision.");
      return;
    }

    const backendDecision =
      decision === "approve"
        ? "psr_approved"
        : decision === "request-changes"
          ? "resubmission_required"
          : "revision_requested";

    approveMutation.mutate(
      {
        draftId,
        psr_decision: backendDecision,
        psr_comments: decisionNotes,
      },
      {
        onSuccess: () => {
          const decisionText =
            decision === "approve"
              ? "Approved"
              : decision === "request-changes"
                ? "Resubmission requested"
                : "Rejected";
          toast.success(
            `Draft ${decisionText.toLowerCase()} successfully.`,
          );
          setShowDialog(false);
          router.push(`/policies/drafts/manage-drafts/${draftId}`);
        },
        onError: (err: any) => {
          const errMsg =
            err?.message || "Failed to submit decision. Please try again.";
          toast.error(errMsg);
        },
      },
    );
  };

  if (isLoading) {
    return (
      <PageContainer
        title="Approve Draft"
        description="Review expert assessments and make a final governance decision."
        actions={<Skeleton className="h-9 w-36 rounded-md" />}
      >
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          <div className="lg:col-span-4 space-y-6 sticky top-6">
            <Card className="shadow-sm border-primary/10 overflow-hidden">
              <CardHeader className="border-b bg-muted/30 pb-4 space-y-3">
                <Skeleton className="h-6 w-36" />
                <Skeleton className="h-4 w-full max-w-[260px]" />
              </CardHeader>
              <CardContent className="pt-6 space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border bg-muted/20 p-4 space-y-3">
                    <Skeleton className="h-3 w-24" />
                    <Skeleton className="h-6 w-28" />
                  </div>
                  <div className="rounded-xl border bg-muted/20 p-4 space-y-3">
                    <Skeleton className="h-3 w-28" />
                    <Skeleton className="h-6 w-24" />
                  </div>
                </div>
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} className="h-20 w-full rounded-xl" />
                ))}
              </CardContent>
            </Card>
          </div>
          <div className="lg:col-span-8 space-y-6">
            <Card className="shadow-sm border-primary/10">
              <CardHeader className="border-b bg-muted/30 pb-4">
                <Skeleton className="h-6 w-48" />
              </CardHeader>
              <CardContent className="pt-6 space-y-4">
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} className="h-32 w-full rounded-xl" />
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </PageContainer>
    );
  }

  if (isError || !draft) {
    return (
      <PageContainer
        title="Approve Draft"
        description="Review expert assessments and make a final governance decision."
      >
        <div className="flex flex-col items-center justify-center py-20 text-center border border-dashed rounded-xl">
          <AlertCircle className="h-8 w-8 text-muted-foreground/40 mb-2" />
          <p className="text-sm font-medium text-muted-foreground">
            Failed to load draft details.
          </p>
          <p className="text-xs text-muted-foreground/70 mt-0.5">
            The draft may not exist or you may lack access.
          </p>
          <div className="flex items-center gap-3 mt-4">
            <Button variant="outline" asChild>
              <Link href="/policies/drafts/manage-drafts">
                Go to Dashboard
              </Link>
            </Button>
            <Button onClick={() => window.location.reload()}>Retry</Button>
          </div>
        </div>
      </PageContainer>
    );
  }

  const rawExpertFeedbacks =
    draft.expertFeedback ?? draft.expert_feedback ?? [];

  const allFeedbacks =
    rawExpertFeedbacks.flatMap((versionFb: any) =>
      (versionFb.feedbackDetail ?? versionFb.feedback_detail ?? []).map(
        (detail: any) => {
          const reviewerObj =
            detail.expertReviewer ?? detail.expert_reviewer ?? null;
          return {
            ...detail,
            versionNumber:
              versionFb.versionNumber ?? versionFb.version_number,
            isLatestVersion: versionFb.isLatest ?? versionFb.is_latest,
            finalDecisionStatus:
              detail.finalDecisionStatus ?? detail.final_decision_status,
            commentGivenAt:
              detail.commentGivenAt ?? detail.comment_given_at,
            decisionMadeAt: detail.decisionMadeAt ?? detail.decision_made_at,
            reviewFile: detail.reviewFile ?? detail.review_file,
            checklistBreakdown:
              detail.checklistBreakdown ?? detail.checklist_breakdown ?? [],
            expertReviewer: reviewerObj
              ? {
                ...reviewerObj,
                fullName:
                  reviewerObj.fullName ?? reviewerObj.full_name,
                photoUrl:
                  reviewerObj.photoUrl ?? reviewerObj.photo_url,
              }
              : null,
          };
        },
      ),
    ) || [];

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

  const latestFeedbacks = allFeedbacks.filter(
    (detail: any) => detail.isLatestVersion !== false,
  );
  const assignedLatestReviews = (
    latestFeedbacks.length > 0 ? latestFeedbacks : allFeedbacks
  ).filter((detail: any) =>
    Boolean(detail.expertReviewer || detail.expert_reviewer),
  );

  const expertReviewsComplete =
    assignedLatestReviews.length > 0 &&
    assignedLatestReviews.every(isExpertReviewSubmitted);
  const hasReviewerFeedback = expertReviewsComplete;

  const currentStatus =
    draft.current_status?.status ??
    (draft as any).current_status?.status_name ??
    (draft as any).current_status ??
    "draft";
  const currentStatusLabel = getStatusBadge(currentStatus);

  const latestReviewFeedback = rawExpertFeedbacks.find(
    (fb: any) => fb.isLatest ?? fb.is_latest,
  );
  const psrEntry = (
    latestReviewFeedback?.feedbackDetail ??
    latestReviewFeedback?.feedback_detail ??
    []
  ).find(
    (d: any) =>
      (d.currentStatus ?? d.current_status) === "graded" &&
      (d.finalDecisionStatus ?? d.final_decision_status),
  );
  const approvalStatus =
    psrEntry?.finalDecisionStatus ?? psrEntry?.final_decision_status ?? null;
  const approvalStatusLabel = getApprovalStatusBadge(
    approvalStatus,
    currentStatus,
  );

  const reviewSummary = draft.reviewSummary ?? draft.review_summary;
  const conceptNote = draft.conceptNote ?? draft.concept_note;

  // Detect checklist discrepancies across reviewers on the latest version
  const discrepancyMap = new Map<
    number,
    {
      questionId: number;
      questionText: string;
      responses: Array<{
        reviewerName: string;
        fulfillment: "yes" | "no";
        note?: string | null;
      }>;
    }
  >();

  assignedLatestReviews.forEach((rev: any) => {
    const reviewerName =
      rev.expertReviewer?.fullName ??
      rev.expertReviewer?.full_name ??
      "Reviewer";
    (rev.checklistBreakdown ?? rev.checklist_breakdown ?? []).forEach((item: any) => {
      if (item.fulfillment !== "yes" && item.fulfillment !== "no") return;
      const qId = Number(item.questionId ?? item.question_id);
      if (Number.isNaN(qId)) return;
      const existing = discrepancyMap.get(qId);
      const entry = {
        reviewerName,
        fulfillment: item.fulfillment as "yes" | "no",
        note: item.reviewerNote ?? item.reviewer_note,
      };
      if (existing) {
        existing.responses.push(entry);
      } else {
        discrepancyMap.set(qId, {
          questionId: qId,
          questionText:
            item.questionText ?? item.question_text ?? `Question #${qId}`,
          responses: [entry],
        });
      }
    });
  });

  const psrResolutionsMap =
    reviewSummary?.discrepancyPsrResolutions ??
    reviewSummary?.discrepancy_psr_resolutions ??
    {};

  const computedDiscrepancyItems = Array.from(discrepancyMap.values()).filter(
    (entry) => {
      if (Object.prototype.hasOwnProperty.call(psrResolutionsMap, String(entry.questionId))) {
        return false;
      }
      const outcomes = new Set(entry.responses.map((r) => r.fulfillment));
      return outcomes.size > 1;
    },
  );

  const rawServerDiscrepancyIds =
    reviewSummary?.discrepancyQuestionIds ??
    reviewSummary?.discrepancy_question_ids;
  const serverDiscrepancyIds: number[] = Array.isArray(rawServerDiscrepancyIds)
    ? rawServerDiscrepancyIds.map(Number)
    : [];
  const discrepancyQuestionIdSet = new Set<number>([
    ...serverDiscrepancyIds,
    ...computedDiscrepancyItems.map((d) => d.questionId),
  ]);
  const hasDiscrepancies =
    Boolean(
      reviewSummary?.hasDiscrepancies ?? reviewSummary?.has_discrepancies,
    ) || computedDiscrepancyItems.length > 0;
  const discrepancyCount = Math.max(
    Number(
      reviewSummary?.discrepancyCount ?? reviewSummary?.discrepancy_count ?? 0,
    ),
    discrepancyQuestionIdSet.size,
  );
  const discrepancyResolutionRequested = Boolean(
    reviewSummary?.discrepancyResolutionRequested ??
    reviewSummary?.discrepancy_resolution_requested,
  );
  const discrepancyResolvedByPsr = Boolean(
    (reviewSummary?.discrepancyResolvedByPsr ??
      reviewSummary?.discrepancy_resolved_by_psr) &&
    !hasDiscrepancies,
  );

  return (
    <PageContainer
      title={draft.title || "Approve Draft"}
      description="Review expert assessments and make a final governance decision."
      actions={
        <Button variant="outline" asChild className="shadow-sm">
          <Link href={`/policies/drafts/manage-drafts/${draftId}`}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Details
          </Link>
        </Button>
      }
    >
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left Sidebar: Decision Actions */}
        <div className="lg:col-span-4 min-w-0 space-y-6 lg:sticky lg:top-6">
          {!hasReviewerFeedback ? (
            <Card className="shadow-sm border-yellow-200 bg-yellow-50/50">
              <CardHeader className="border-b bg-muted/30 pb-4">
                <CardTitle className="text-lg">Decision Locked</CardTitle>
                <CardDescription>
                  Approval decisions are available after assigned reviewers
                  submit their review.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="space-y-4 text-sm text-foreground/80">
                  <p>
                    This draft cannot be approved yet because no reviewer
                    assessments have been submitted.
                  </p>
                  <p>
                    Please assign an expert or wait for the review to complete
                    before making a final decision.
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="shadow-sm border-primary/10">
              <CardHeader className="border-b bg-muted/30 pb-4">
                <CardTitle className="text-lg">Your Decision</CardTitle>
                <CardDescription>
                  Make the final decision on this draft based on the
                  reviewer feedback
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="grid gap-3 sm:grid-cols-2 mb-6">
                  <div className="rounded-xl border bg-muted/20 p-4 space-y-2">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                      Current Status
                    </p>
                    <div>{currentStatusLabel}</div>
                  </div>
                  <div className="rounded-xl border bg-muted/20 p-4 space-y-2">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                      Approval Status
                    </p>
                    <div>{approvalStatusLabel}</div>
                  </div>
                </div>

                {reviewSummary && (
                  <div className="grid gap-3 sm:grid-cols-2 mb-6">
                    <div className="rounded-xl border bg-muted/20 p-4 space-y-2">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                        Avg Score
                      </p>
                      <p className="text-lg font-bold">
                        {(reviewSummary.averageScore ?? reviewSummary.average_score) != null
                          ? `${reviewSummary.averageScore ?? reviewSummary.average_score}%`
                          : "—"}
                      </p>
                    </div>
                    <div className="rounded-xl border bg-muted/20 p-4 space-y-2">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                        Review Status
                      </p>
                      <div>
                        {(reviewSummary.isComplete ?? reviewSummary.is_complete) ? (
                          <Badge className="bg-green-100 text-green-700 border-green-200 border">
                            <CheckCircle2 className="mr-1 h-3 w-3" /> Complete
                          </Badge>
                        ) : (
                          <Badge className="bg-amber-100 text-amber-700 border-amber-200 border">
                            <Clock className="mr-1 h-3 w-3" /> In Progress
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {discrepancyResolvedByPsr && (
                  <div className="mb-5 rounded-xl border border-emerald-300 bg-emerald-50/80 p-4 text-emerald-950 dark:border-emerald-700/60 dark:bg-emerald-950/30 dark:text-emerald-100">
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 mt-0.5" />
                      <div className="space-y-1">
                        <p className="text-sm font-semibold">
                          Discrepancies Resolved by PSR
                        </p>
                        {reviewSummary?.discrepancy_resolution_rationale ? (
                          <p className="text-xs leading-relaxed text-emerald-900/80 dark:text-emerald-200/80">
                            Rationale: {reviewSummary.discrepancy_resolution_rationale}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </div>
                )}

                {hasDiscrepancies && (
                  <div className="mb-5 rounded-xl border border-amber-300 bg-amber-50/80 p-4 text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-100">
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
                      <div className="space-y-1">
                        <p className="text-sm font-semibold">
                          Discrepancies Detected ({discrepancyCount})
                        </p>
                        <p className="text-xs leading-relaxed text-amber-900/80 dark:text-amber-200/80">
                          Reviewers gave conflicting Yes/No answers on{" "}
                          {discrepancyCount} checklist item
                          {discrepancyCount === 1 ? "" : "s"}. Approval is
                          blocked until reviewers resolve the flagged
                          discrepancies.
                        </p>
                        {discrepancyResolutionRequested && (
                          <Badge className="mt-1 bg-amber-200/80 text-amber-900 border-amber-300 border text-[10px]">
                            <Clock className="mr-1 h-3 w-3" /> Resolution
                            Requested — Awaiting Reviewers
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex flex-col gap-3">
                  <button
                    type="button"
                    disabled={hasDiscrepancies}
                    onClick={handleApprove}
                    className={cn(
                      "flex items-start text-left w-full p-4 rounded-xl border transition-all duration-200 group relative overflow-hidden",
                      hasDiscrepancies
                        ? "border-border bg-muted/40 opacity-60 cursor-not-allowed"
                        : decision === "approve"
                          ? "border-primary/50 bg-primary/10 shadow-sm ring-1 ring-primary/50 dark:bg-primary/10"
                          : "border-border hover:border-primary/50 hover:bg-muted/50",
                    )}
                  >
                    <div
                      className={cn(
                        "p-2 rounded-lg shrink-0 transition-colors duration-200",
                        hasDiscrepancies
                          ? "bg-muted text-muted-foreground"
                          : decision === "approve"
                            ? "bg-primary text-white"
                            : "bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary group-hover:bg-primary/20 dark:group-hover:bg-primary/30",
                      )}
                    >
                      <CheckCircle2 className="h-5 w-5" />
                    </div>
                    <div className="ml-3">
                      <span className="block text-sm font-semibold text-foreground">
                        Approve Draft
                      </span>
                      <span className="block text-xs text-muted-foreground mt-0.5">
                        {hasDiscrepancies
                          ? "Blocked until reviewer discrepancies are resolved."
                          : "Ready for repository registration."}
                      </span>
                    </div>
                  </button>

                  {hasDiscrepancies && (
                    <>
                      <button
                        type="button"
                        disabled={discrepancyResolutionRequested}
                        onClick={() => setShowDiscrepancyDialog(true)}
                        className={cn(
                          "flex items-start text-left w-full p-4 rounded-xl border transition-all duration-200",
                          discrepancyResolutionRequested
                            ? "border-amber-200 bg-amber-50/40 opacity-60 cursor-not-allowed dark:border-amber-800/40 dark:bg-amber-950/10"
                            : "border-amber-400 bg-amber-50/70 hover:bg-amber-100/70 cursor-pointer dark:border-amber-600/60 dark:bg-amber-950/20 dark:hover:bg-amber-950/40",
                        )}
                      >
                        <div className="p-2 rounded-lg shrink-0 bg-amber-500 text-white">
                          <AlertTriangle className="h-5 w-5" />
                        </div>
                        <div className="ml-3">
                          <span className="block text-sm font-semibold text-foreground">
                            {discrepancyResolutionRequested
                              ? "Resolution Requested — Waiting"
                              : "Request Reviewers to Fix Discrepancies"}
                          </span>
                          <span className="block text-xs text-muted-foreground mt-0.5">
                            {discrepancyResolutionRequested
                              ? `Waiting for reviewers to update the ${discrepancyCount} flagged item${discrepancyCount === 1 ? "" : "s"}.`
                              : `Notify reviewers to edit only the ${discrepancyCount} flagged item${discrepancyCount === 1 ? "" : "s"}.`}
                          </span>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowPsrResolveDialog(true)}
                        className="flex items-start text-left w-full p-4 rounded-xl border border-primary/40 bg-primary/5 hover:bg-primary/10 transition-all duration-200 cursor-pointer"
                      >
                        <div className="p-2 rounded-lg shrink-0 bg-primary text-primary-foreground">
                          <ClipboardCheck className="h-5 w-5" />
                        </div>
                        <div className="ml-3">
                          <span className="block text-sm font-semibold text-foreground">
                            Resolve Discrepancies as PSR
                          </span>
                          <span className="block text-xs text-muted-foreground mt-0.5">
                            Settle flagged items directly with a required justification note.
                          </span>
                        </div>
                      </button>
                    </>
                  )}

                  <button
                    onClick={handleRequestChanges}
                    className={cn(
                      "flex items-start text-left w-full p-4 rounded-xl border transition-all duration-200 group relative overflow-hidden",
                      decision === "request-changes"
                        ? "border-yellow-500 bg-yellow-50/80 shadow-sm ring-1 ring-yellow-500 dark:bg-yellow-500/10"
                        : "border-border hover:border-yellow-500/50 hover:bg-muted/50",
                    )}
                  >
                    <div
                      className={cn(
                        "p-2 rounded-lg shrink-0 transition-colors duration-200",
                        decision === "request-changes"
                          ? "bg-yellow-500 text-white"
                          : "bg-yellow-100 text-yellow-700 dark:bg-yellow-500/20 dark:text-yellow-400 group-hover:bg-yellow-200 dark:group-hover:bg-yellow-500/30",
                      )}
                    >
                      <Clock className="h-5 w-5" />
                    </div>
                    <div className="ml-3">
                      <span className="block text-sm font-semibold text-foreground">
                        Request Resubmission
                      </span>
                      <span className="block text-xs text-muted-foreground mt-0.5">
                        Needs revision before resubmission.
                      </span>
                    </div>
                  </button>

                  <button
                    onClick={handleReject}
                    className={cn(
                      "flex items-start text-left w-full p-4 rounded-xl border transition-all duration-200 group relative overflow-hidden",
                      decision === "reject"
                        ? "border-red-500 bg-red-50/80 shadow-sm ring-1 ring-red-500 dark:bg-red-500/10"
                        : "border-border hover:border-red-500/50 hover:bg-muted/50",
                    )}
                  >
                    <div
                      className={cn(
                        "p-2 rounded-lg shrink-0 transition-colors duration-200",
                        decision === "reject"
                          ? "bg-red-500 text-white"
                          : "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400 group-hover:bg-red-200 dark:group-hover:bg-red-500/30",
                      )}
                    >
                      <AlertCircle className="h-5 w-5" />
                    </div>
                    <div className="ml-3">
                      <span className="block text-sm font-semibold text-foreground">
                        Reject Draft
                      </span>
                      <span className="block text-xs text-muted-foreground mt-0.5">
                        Does not meet the criteria.
                      </span>
                    </div>
                  </button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Concept Note Quick Info */}
          {conceptNote && (
            <Card className="shadow-sm border-primary/10">
              <CardHeader className="border-b bg-muted/30 pb-4">
                <CardTitle className="text-lg flex items-center gap-2">
                  <FileText className="h-5 w-5 text-primary" />
                  Linked Concept Note
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="space-y-2">
                  <p className="text-sm font-semibold">
                    {conceptNote.title || `Concept Note #${conceptNote.id}`}
                  </p>
                  {conceptNote.executive_summary && (
                    <p className="text-xs text-muted-foreground line-clamp-3">
                      {conceptNote.executive_summary}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Main Content: Reviewer Assessments */}
        <div className="lg:col-span-8 min-w-0 space-y-6">
          {hasDiscrepancies && computedDiscrepancyItems.length > 0 && (
            <Card className="shadow-sm border-amber-300 bg-amber-50/40 dark:border-amber-700/60 dark:bg-amber-950/15">
              <CardHeader className="border-b border-amber-200/70 pb-4 dark:border-amber-800/50">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="text-lg flex items-center gap-2 text-amber-950 dark:text-amber-100">
                    <AlertTriangle className="h-5 w-5 text-amber-600" />
                    Checklist Discrepancies ({computedDiscrepancyItems.length})
                  </CardTitle>
                  <Badge className="bg-amber-100 text-amber-800 border-amber-300 border">
                    {discrepancyResolutionRequested
                      ? "Resolution Requested"
                      : "Action Required"}
                  </Badge>
                </div>
                <CardDescription className="text-amber-900/80 dark:text-amber-200/80">
                  Reviewers disagreed on the following checklist criteria. Request
                  reviewers to reconcile only these flagged items before
                  approving.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-5 space-y-4">
                {computedDiscrepancyItems.map((disc) => (
                  <div
                    key={disc.questionId}
                    className="rounded-xl border border-amber-200 bg-background p-4 space-y-3 dark:border-amber-800/50"
                  >
                    <p className="text-sm font-semibold text-foreground">
                      {disc.questionText}
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {disc.responses.map((resp, rIdx) => (
                        <div
                          key={rIdx}
                          className="rounded-lg border bg-muted/20 p-2.5 space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold truncate">
                              {resp.reviewerName}
                            </span>
                            <Badge
                              variant="outline"
                              className={cn(
                                "text-[10px] px-1.5 py-0",
                                resp.fulfillment === "yes"
                                  ? "bg-green-100 text-green-700 border-green-200"
                                  : "bg-red-100 text-red-700 border-red-200",
                              )}
                            >
                              {resp.fulfillment === "yes" ? "Yes" : "No"}
                            </Badge>
                          </div>
                          {resp.note ? (
                            <p className="text-xs text-muted-foreground italic">
                              "{resp.note}"
                            </p>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          <Card className="shadow-sm border-primary/10">
            <CardHeader className="border-b bg-muted/30 pb-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <FileText className="h-5 w-5 text-primary" />
                    Reviewer Assessments
                  </CardTitle>
                  <CardDescription>
                    Detailed feedback from assigned experts
                  </CardDescription>
                </div>
                {discrepancyResolvedByPsr && (
                  <div className="mb-5 rounded-xl border border-emerald-300 bg-emerald-50/80 p-4 text-emerald-950 dark:border-emerald-700/60 dark:bg-emerald-950/30 dark:text-emerald-100">
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 mt-0.5" />
                      <div className="space-y-1">
                        <p className="text-sm font-semibold">
                          Discrepancies Resolved by PSR
                        </p>
                        {reviewSummary?.discrepancy_resolution_rationale ? (
                          <p className="text-xs leading-relaxed text-emerald-900/80 dark:text-emerald-200/80">
                            Rationale: {reviewSummary.discrepancy_resolution_rationale}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </div>
                )}

                {hasDiscrepancies && (
                  <Button
                    type="button"
                    size="sm"
                    variant={showDiscrepanciesOnly ? "default" : "outline"}
                    onClick={() => setShowDiscrepanciesOnly((prev) => !prev)}
                    className={cn(
                      "h-8 text-xs font-semibold",
                      showDiscrepanciesOnly
                        ? "bg-amber-600 hover:bg-amber-700 text-white"
                        : "border-amber-400 text-amber-800 hover:bg-amber-50",
                    )}
                  >
                    <AlertTriangle className="mr-1.5 h-3.5 w-3.5" />
                    {showDiscrepanciesOnly
                      ? `Showing Discrepancies (${discrepancyCount})`
                      : `Filter Discrepancies (${discrepancyCount})`}
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="space-y-4 sm:space-y-6">
                {allFeedbacks.length > 0 ? (
                  allFeedbacks.map((review: any, idx: number) => {
                    const reviewerName =
                      review.expertReviewer?.full_name ?? "Anonymous Reviewer";
                    const reviewerEmail = review.expertReviewer?.email ?? "";
                    const reviewerPhoto = review.expertReviewer?.photo_url ?? "";
                    const displayReviewerName =
                      review.expertReviewer?.fullName ?? reviewerName;

                    return (
                      <div
                        key={idx}
                        className="group relative border rounded-xl p-4 sm:p-5 hover:border-primary/30 hover:bg-muted/5 transition-all duration-300"
                      >
                        <div className="flex flex-col gap-4">
                          {/* Header: Reviewer & Recommendation */}
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                            <div className="flex items-start gap-3 flex-1 min-w-0">
                              <Avatar className="h-10 w-10 shrink-0 border-2 border-background shadow-sm ring-1 ring-border/50">
                                {reviewerPhoto && (
                                  <AvatarImage
                                    src={reviewerPhoto}
                                    alt={displayReviewerName}
                                  />
                                )}
                                <AvatarFallback className="text-sm font-bold bg-primary/10 text-primary uppercase">
                                  {displayReviewerName
                                    .split(" ")
                                    .map((n: string) => n[0])
                                    .join("")
                                    .substring(0, 2)}
                                </AvatarFallback>
                              </Avatar>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <p className="font-black text-sm text-foreground break-words">
                                    {displayReviewerName}
                                  </p>
                                  <Badge
                                    variant="outline"
                                    className="text-[10px] scale-90 origin-left px-1.5 py-0"
                                  >
                                    {review.versionNumber}
                                  </Badge>
                                </div>
                                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-tight truncate">
                                  {reviewerEmail ||
                                    "Technical Committee Member"}
                                </p>
                              </div>
                            </div>

                            <div className="flex flex-row sm:flex-col items-center sm:items-end justify-between gap-1.5 shrink-0">
                              <div className="flex items-center gap-2">
                                {getRecommendationBadge(review.finalDecisionStatus, {
                                  pendingWhenMissing: true,
                                })}
                              </div>
                              <p className="text-[10px] text-muted-foreground font-medium">
                                {isExpertReviewSubmitted(review)
                                  ? formatTimestamp(
                                    review.decisionMadeAt ??
                                    review.commentGivenAt,
                                  )
                                  : "Awaiting review"}
                              </p>
                            </div>
                          </div>

                          {/* Feedback Section */}
                          <div className="relative pl-4 border-l-2 border-primary/10">
                            <MessageSquare className="absolute -left-2.25 top-0 h-4 w-4 text-primary/40 bg-background" />
                            <p className="text-sm text-foreground/80 leading-relaxed italic">
                              "{review.comment || "No comment provided."}"
                            </p>
                          </div>

                          {/* Checklist Breakdown */}
                          {(review.checklistBreakdown ?? review.checklist_breakdown)?.length > 0 && (
                            <div className="pt-3 mt-1 border-t border-border/50 space-y-2">
                              <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-2">
                                Checklist Breakdown
                              </p>
                              <div className="grid gap-2">
                                {(review.checklistBreakdown ?? review.checklist_breakdown)
                                  .filter((item: any) =>
                                    showDiscrepanciesOnly
                                      ? Boolean(
                                        item.hasDiscrepancy ??
                                        item.has_discrepancy,
                                      ) ||
                                      discrepancyQuestionIdSet.has(
                                        Number(
                                          item.questionId ?? item.question_id,
                                        ),
                                      )
                                      : true,
                                  )
                                  .map((item: any, bIdx: number) => {
                                    const itemHasDiscrepancy =
                                      Boolean(
                                        item.hasDiscrepancy ??
                                        item.has_discrepancy,
                                      ) ||
                                      discrepancyQuestionIdSet.has(
                                        Number(
                                          item.questionId ?? item.question_id,
                                        ),
                                      );
                                    return (
                                      <div
                                        key={bIdx}
                                        className={cn(
                                          "flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs p-2.5 rounded-lg",
                                          itemHasDiscrepancy
                                            ? "bg-amber-50/80 border-2 border-amber-500 dark:bg-amber-950/30 dark:border-amber-600"
                                            : "bg-muted/30",
                                        )}
                                      >
                                        <span className="min-w-0 flex-1 break-words leading-relaxed">
                                          {item.questionText ?? item.question_text}
                                        </span>
                                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                                          {itemHasDiscrepancy && (
                                            <Badge
                                              variant="outline"
                                              className="text-[9px] px-1.5 py-0 bg-amber-100 text-amber-800 border-amber-300"
                                            >
                                              <AlertTriangle className="mr-1 h-2.5 w-2.5" />
                                              Discrepancy
                                            </Badge>
                                          )}
                                          <Badge
                                            variant="outline"
                                            className={cn(
                                              "text-[9px] px-1.5 py-0",
                                              item.fulfillment === "yes"
                                                ? "bg-green-100 text-green-700 border-green-200"
                                                : item.fulfillment === "no"
                                                  ? "bg-red-100 text-red-700 border-red-200"
                                                  : "bg-slate-100 text-slate-600 border-slate-200",
                                            )}
                                          >
                                            {item.fulfillment === "yes"
                                              ? "Pass"
                                              : item.fulfillment === "no"
                                                ? "Fail"
                                                : "Pending"}
                                          </Badge>
                                        </div>
                                      </div>
                                    );
                                  },
                                  )}
                              </div>
                            </div>
                          )}

                          {/* Supporting Document */}
                          {review.review_file && (
                            <div className="pt-3 mt-1 border-t border-border/50 flex items-center justify-between bg-muted/20 p-3 rounded-lg">
                              <div className="flex items-center gap-2 overflow-hidden">
                                <FileText className="h-4 w-4 text-primary shrink-0" />
                                <span className="text-xs font-medium truncate max-w-[200px] sm:max-w-xs">
                                  {review.review_file.split("/").pop()}
                                </span>
                              </div>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-8 px-3 text-[11px] font-bold text-blue-700 hover:text-blue-800 hover:bg-blue-100/50 shrink-0 ml-2"
                                onClick={() =>
                                  setViewerDocument({
                                    url: resolveFileUrl(review.review_file) ?? "",
                                    title:
                                      review.review_file.split("/").pop() ||
                                      "Review Document",
                                  })
                                }
                              >
                                View File
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 text-center border border-dashed rounded-xl">
                    <ClipboardCheck className="h-8 w-8 text-muted-foreground/40 mb-2" />
                    <p className="text-sm font-medium text-muted-foreground">
                      Unreviewed
                    </p>
                    <p className="text-xs text-muted-foreground/70 mt-0.5">
                      Assessments will appear here once reviewers submit their
                      feedback.
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Decision Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="sm:max-w-[425px] p-0 overflow-hidden gap-0">
          <div
            className={cn(
              "p-6 pb-4 border-b",
              decision === "approve" &&
              "bg-primary/10 dark:bg-primary/10 border-primary/10 dark:border-primary/20",
              decision === "request-changes" &&
              "bg-yellow-50/50 dark:bg-yellow-500/10 border-yellow-100 dark:border-yellow-500/20",
              decision === "reject" &&
              "bg-red-50/50 dark:bg-red-500/10 border-red-100 dark:border-red-500/20",
            )}
          >
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-xl">
                {decision === "approve" && (
                  <CheckCircle2 className="h-5 w-5 text-primary" />
                )}
                {decision === "request-changes" && (
                  <Clock className="h-5 w-5 text-yellow-600" />
                )}
                {decision === "reject" && (
                  <AlertCircle className="h-5 w-5 text-red-600" />
                )}
                Confirm Decision
              </DialogTitle>
              <p className="pt-2 text-foreground/80 leading-relaxed text-sm">
                {decision === "approve" &&
                  "You are about to approve this draft. It will be ready for repository registration."}
                {decision === "request-changes" &&
                  "You are requesting further revisions. The author will be notified to update the draft."}
                {decision === "reject" &&
                  "You are rejecting this draft. It will be sent back for revision and the author will be notified."}
              </p>
            </DialogHeader>
          </div>

          <div className="p-6 space-y-4 bg-background">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-semibold text-foreground">
                  Feedback / Comments
                </label>
                <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold bg-muted px-2 py-0.5 rounded-full">
                  Optional
                </span>
              </div>
              <Textarea
                placeholder="Add any additional context or rationale for your decision..."
                value={decisionNotes}
                onChange={(e) => setDecisionNotes(e.target.value)}
                className="min-h-[120px] resize-none focus-visible:ring-primary/50 shadow-sm"
              />
            </div>
          </div>

          <DialogFooter className="p-4 border-t gap-2 sm:gap-0 bg-muted/10">
            <Button
              variant="ghost"
              onClick={() => setShowDialog(false)}
              className="hover:bg-muted/50 font-medium"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmitDecision}
              disabled={approveMutation.isPending}
              className={cn(
                "shadow-sm font-semibold",
                decision === "approve" &&
                "bg-primary hover:bg-primary/80 text-white",
                decision === "request-changes" &&
                "bg-yellow-600 hover:bg-yellow-700 text-white",
                decision === "reject" &&
                "bg-red-600 hover:bg-red-700 text-white",
              )}
            >
              {approveMutation.isPending ? (
                <div className="flex items-center gap-2">
                  <div className="h-4 w-4 rounded-full border-2 border-white/20 border-t-white animate-spin" />
                  Submitting...
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Send className="h-4 w-4" />
                  Confirm{" "}
                  {decision === "approve"
                    ? "Approval"
                    : decision === "reject"
                      ? "Rejection"
                      : "Resubmission"}
                </div>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Discrepancy Resolution Request Dialog */}
      <Dialog
        open={showDiscrepancyDialog}
        onOpenChange={setShowDiscrepancyDialog}
      >
        <DialogContent className="sm:max-w-[460px] p-0 overflow-hidden gap-0">
          <div className="p-6 pb-4 border-b bg-amber-50/60 dark:bg-amber-950/20 border-amber-200/70">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-lg">
                <AlertTriangle className="h-5 w-5 text-amber-600" />
                Request Discrepancy Resolution
              </DialogTitle>
              <p className="pt-2 text-foreground/80 leading-relaxed text-sm">
                Assigned reviewers will be notified to review and edit only the{" "}
                {discrepancyCount} flagged checklist item
                {discrepancyCount === 1 ? "" : "s"} where responses conflict.
              </p>
            </DialogHeader>
          </div>

          <div className="p-6 space-y-4 bg-background">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-semibold text-foreground">
                  Instructions for Reviewers
                </label>
                <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold bg-muted px-2 py-0.5 rounded-full">
                  Optional
                </span>
              </div>
              <Textarea
                placeholder="Explain what reviewers should re-check on the flagged items..."
                value={discrepancyNotesInput}
                onChange={(e) => setDiscrepancyNotesInput(e.target.value)}
                className="min-h-[110px] resize-none focus-visible:ring-amber-500/50 shadow-sm"
              />
            </div>
          </div>

          <DialogFooter className="p-4 border-t gap-2 sm:gap-0 bg-muted/10">
            <Button
              variant="ghost"
              onClick={() => setShowDiscrepancyDialog(false)}
              className="hover:bg-muted/50 font-medium"
            >
              Cancel
            </Button>
            <Button
              onClick={handleRequestDiscrepancyResolution}
              disabled={requestDiscrepancyMutation.isPending}
              className="bg-amber-600 hover:bg-amber-700 text-white shadow-sm font-semibold"
            >
              {requestDiscrepancyMutation.isPending
                ? "Sending Request..."
                : "Send Request to Reviewers"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Resolve Discrepancies as PSR Modal */}
      <Dialog
        open={showPsrResolveDialog}
        onOpenChange={setShowPsrResolveDialog}
      >
        <DialogContent className="w-[95vw] max-w-[640px] max-h-[85vh] flex flex-col p-0 overflow-hidden gap-0">
          <div className="p-6 pb-4 border-b bg-primary/5 border-primary/15">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-lg">
                <ClipboardCheck className="h-5 w-5 text-primary" />
                Resolve Discrepancies as PSR (Tie-Breaker)
              </DialogTitle>
              <DialogDescription className="pt-1.5 text-foreground/80 leading-relaxed text-xs">
                Original reviewer answers are preserved in the audit trail. Select
                PSR&apos;s final determination for each conflicting item and provide
                a mandatory justification rationale.
              </DialogDescription>
            </DialogHeader>
          </div>

          <div className="p-6 space-y-5 overflow-y-auto bg-background flex-1">
            {computedDiscrepancyItems
              .filter((item) => discrepancyQuestionIdSet.has(item.questionId))
              .map((disc) => {
                const currentChoice = psrResolutions[disc.questionId]?.is_passed;
                return (
                  <div
                    key={disc.questionId}
                    className="rounded-xl border border-amber-300 bg-amber-50/30 p-4 space-y-3 dark:border-amber-700/60 dark:bg-amber-950/15"
                  >
                    <p className="text-sm font-semibold text-foreground">
                      {disc.questionText}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {disc.responses.map((resp, idx) => (
                        <Badge
                          key={idx}
                          variant="outline"
                          className={cn(
                            "text-[11px] px-2 py-0.5",
                            resp.fulfillment === "yes"
                              ? "bg-green-50 text-green-700 border-green-200"
                              : "bg-red-50 text-red-700 border-red-200",
                          )}
                        >
                          {resp.reviewerName}:{" "}
                          {resp.fulfillment === "yes" ? "Yes" : "No"}
                        </Badge>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <span className="text-xs font-semibold text-muted-foreground mr-1">
                        PSR Decision:
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        variant={currentChoice === true ? "default" : "outline"}
                        onClick={() =>
                          setPsrResolutions((prev) => ({
                            ...prev,
                            [disc.questionId]: {
                              is_passed: true,
                              note: prev[disc.questionId]?.note || "",
                            },
                          }))
                        }
                        className={cn(
                          "h-7 text-xs",
                          currentChoice === true &&
                          "bg-emerald-600 hover:bg-emerald-700 text-white",
                        )}
                      >
                        Yes
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant={currentChoice === false ? "default" : "outline"}
                        onClick={() =>
                          setPsrResolutions((prev) => ({
                            ...prev,
                            [disc.questionId]: {
                              is_passed: false,
                              note: prev[disc.questionId]?.note || "",
                            },
                          }))
                        }
                        className={cn(
                          "h-7 text-xs",
                          currentChoice === false &&
                          "bg-red-600 hover:bg-red-700 text-white",
                        )}
                      >
                        No
                      </Button>
                    </div>
                  </div>
                );
              })}

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-semibold text-foreground">
                  Justification Rationale <span className="text-destructive">*</span>
                </label>
                <span className="text-[10px] text-destructive uppercase tracking-wider font-bold">
                  Required
                </span>
              </div>
              <Textarea
                placeholder="Explain why PSR is settling these discrepancies directly (recorded in the audit trail)..."
                value={psrRationale}
                onChange={(e) => setPsrRationale(e.target.value)}
                className="min-h-[100px] resize-none shadow-sm"
              />
            </div>
          </div>

          <DialogFooter className="p-4 border-t flex flex-col-reverse sm:flex-row sm:justify-end gap-2 bg-muted/10">
            <Button
              variant="ghost"
              onClick={() => setShowPsrResolveDialog(false)}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button
              onClick={handleResolveAsPsr}
              disabled={resolveAsPsrMutation.isPending}
              className="w-full sm:w-auto font-semibold"
            >
              {resolveAsPsrMutation.isPending
                ? "Saving Resolution..."
                : "Confirm PSR Resolution"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <PdfViewerDialog
        isOpen={!!viewerDocument}
        onOpenChange={(open) => !open && setViewerDocument(null)}
        url={viewerDocument?.url || ""}
        title={viewerDocument?.title}
      />
    </PageContainer>
  );
}
