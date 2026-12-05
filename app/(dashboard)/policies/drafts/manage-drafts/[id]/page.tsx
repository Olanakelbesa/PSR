"use client";

import { useState, useMemo } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  FileText,
  Calendar,
  CheckCircle2,
  Clock,
  Users,
  AlertTriangle,
  MessageSquare,
  Loader2,
  Send,
  Copy,
  Check,
  Building2,
  Layers,
  Download,
  AlertCircle,
  ExternalLink,
  ShieldCheck,
  RotateCcw,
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
import { cn } from "@/lib/utils";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { DraftTabs } from "@/components/policies/drafts/draft-tabs";
import { ExpertReviewersSection } from "@/components/policies/drafts/expert-reviewers-section";
import {
  usePolicyDraftManage,
  useAssignPSRDecision,
  useRequestDiscrepancyResolution,
  useSendToRepository,
} from "@/lib/queries/policy-drafts";
import { useCurrentUser } from "@/hooks/useCurrentUser";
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
  const normalized = status ? status.toLowerCase().replace(/[\s-]+/g, "_") : "submitted";
  const cfg = STATUS_CONFIG[normalized] ?? {
    label: display || (status ? status.replace(/_/g, " ") : "Submitted"),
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

export default function ManageDraftDetailPage() {
  const params = useParams();
  const draftId = (params as any)?.id;

  const { data: rawDraft, isLoading, isError, refetch } = usePolicyDraftManage(draftId);
  const decisionMutation = useAssignPSRDecision();
  const requestDiscrepancyMutation = useRequestDiscrepancyResolution();
  const sendToRepoMutation = useSendToRepository();

  const [copiedRef, setCopiedRef] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");
  const [isApproveModalOpen, setIsApproveModalOpen] = useState(false);
  const [decision, setDecision] = useState<"psr_approved" | "resubmission_required">("psr_approved");
  const [comments, setComments] = useState("");

  const [isSendToRepoModalOpen, setIsSendToRepoModalOpen] = useState(false);
  const [repoComments, setRepoComments] = useState("");

  const draft = useMemo(() => {
    if (!rawDraft) return null;

    // 1. Basic status mapping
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
        : rawDraft.currentStatus?.status || rawDraft.current_status || "draft";

    const normalizedStatus = String(statusValue).toLowerCase().replace(/[\s-]+/g, "_");
    const resolvedStatus = statusMap[normalizedStatus] || normalizedStatus || "under_review";

    // 2. Map expert reviews from expertFeedback
    const reviewsList: any[] = [];
    const expertFeedback = rawDraft.expertFeedback || rawDraft.expert_feedback || [];

    expertFeedback.forEach((vFeed: any, versionIndex: number) => {
      const version = vFeed.versionNumber || vFeed.version_number || "v1.0.0";
      const versionIsLatest = Boolean(vFeed.isLatest ?? vFeed.is_latest);
      const details = vFeed.feedbackDetail || vFeed.feedback_detail || [];

      details.forEach((det: any, index: number) => {
        const reviewerData = det.expertReviewer || det.expert_reviewer || {};
        let reviewerName = reviewerData?.fullName || reviewerData?.full_name || "Anonymous Reviewer";
        const reviewerPosition = reviewerData?.position || "Expert Evaluator";
        const isManagerEntry = reviewerPosition === "PSR Manager" || reviewerName.includes("(PSR Manager)");

        if (isManagerEntry) {
          reviewerName = reviewerName.replace(" (PSR Manager)", "");
        }

        const [firstName, ...rest] = reviewerName.split(" ");
        const lastName = rest.join(" ") || (isManagerEntry ? "PSR Manager" : "Reviewer");

        const checklistItems = det.checklistBreakdown || det.checklist_breakdown || [];
        const checklist = checklistItems.map((chk: any) => {
          const isPassed = chk.fulfillment === "yes" || chk.isPassed === true || chk.is_passed === true;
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
                (answeredItems.filter((item: any) => item.passed).length / answeredItems.length) * 100,
              )
            : null;

        reviewsList.push({
          id: String(det.id || `REV-${version}-${index}`),
          version: version,
          isLatestVersion: versionIsLatest,
          versionOrder: versionIndex,
          reviewer: {
            id: String(reviewerData?.id || `r-${index}`),
            firstName: firstName,
            lastName: lastName,
            fullName: reviewerName,
            position: reviewerPosition,
            institution: isManagerEntry ? "PSR Management" : "PSR Council",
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
          decision: (() => {
            const rawDecision = det.finalDecisionStatus || det.final_decision_status || null;
            if (rawDecision === "approved") return "psr_approved";
            if (rawDecision === "rejected") return "resubmission_required";
            return rawDecision;
          })(),
          createdAt: det.commentGivenAt || det.comment_given_at || new Date().toISOString(),
          checklist: checklist,
          isPSRManager: isManagerEntry,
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

    // 4. Map timeline
    const timeline = (rawDraft.timeline || []).map((t: any) => ({
      eventType: t.eventType,
      title: t.title,
      actor: t.actor,
      actorPhoto: t.actorPhoto,
      timestamp: t.timestamp,
      version: t.version,
    }));

    const originalConceptNoteId =
      rawDraft.concept_note?.id ?? rawDraft.conceptNote?.id ?? rawDraft.currentStatus?.conceptId;
    const originalConceptLabel =
      rawDraft.currentStatus?.conceptId ||
      (originalConceptNoteId ? `CN-${String(originalConceptNoteId).padStart(4, "0")}` : "CN");

    return {
      id: String(rawDraft.id),
      draftIdCode: rawDraft.currentStatus?.conceptId ? `PD-${String(rawDraft.id).padStart(4, "0")}` : `PD-${rawDraft.id}`,
      title: rawDraft.title || "Policy Draft",
      versionNumber: rawDraft.currentStatus?.version || rawDraft.versionNumber || "v1.0.0",
      type: (rawDraft.docType?.name ? rawDraft.docType.name.toLowerCase() : "policy") as any,
      docTypeName: rawDraft.docTypeName || rawDraft.docType?.name || "Policy Draft",
      organizationName: rawDraft.organizationName || rawDraft.organization?.name || "Ministry of Health",
      unitName: rawDraft.unit?.name || rawDraft.unitName || "",
      status: resolvedStatus as any,
      submissionDate: rawDraft.submittedBy?.submittedAt || rawDraft.submissionDate || new Date().toISOString(),
      lastUpdated: rawDraft.submittedBy?.lastUpdated || rawDraft.updatedAt || null,
      submittedBy: {
        fullName: rawDraft.submittedBy?.fullName || "Proposer User",
        email: rawDraft.submittedBy?.email || "",
        photoUrl: rawDraft.submittedBy?.photoUrl || null,
        role: "Proposer",
      },
      submittedById: rawDraft.submittedBy?.id ?? null,
      conceptNoteId: originalConceptNoteId,
      conceptNoteLabel: originalConceptLabel,
      conceptNoteTitle: rawDraft.conceptNote?.title || rawDraft.concept_note?.title || "",
      conceptNoteFile: rawDraft.conceptNote?.file || rawDraft.concept_note?.file || null,
      conceptNoteVersion: rawDraft.conceptNote?.version_number || rawDraft.concept_note?.versionNumber || "",
      executiveSummary: rawDraft.overview?.executiveSummary || rawDraft.executiveSummary || "No summary provided.",
      draftFile: {
        name: rawDraft.overview?.file?.split("/").pop() || "Draft_Document.pdf",
        size: "PDF Document",
      },
      url: rawDraft.overview?.file || "",
      versionHistory: versionHistory,
      reviews: reviewsList,
      timeline: timeline,
    };
  }, [rawDraft]);

  const latestVersionNumber = useMemo(() => {
    if (!draft) return null;

    const latestFromHeader = draft.versionNumber;
    if (latestFromHeader) return String(latestFromHeader);

    const latestFromHistory = draft.versionHistory?.find((item: any) => item.status === "current")?.version;
    return latestFromHistory ? String(latestFromHistory) : null;
  }, [draft]);

  const { hasPermission } = useCurrentUser();

  const latestVersionReviews = useMemo(() => {
    if (!draft) return [];

    const reviews = Array.isArray(draft.reviews) ? draft.reviews : [];

    // 1) Prefer explicit backend latest marker
    const markedLatest = reviews.filter((rev: any) => rev.isLatestVersion === true);
    if (markedLatest.length > 0) return markedLatest;

    // 2) Fallback to version label match
    if (latestVersionNumber) {
      const normalizedLatestVersion = String(latestVersionNumber).toLowerCase();
      const matchedByVersion = reviews.filter(
        (rev: any) => String(rev.version || "").toLowerCase() === normalizedLatestVersion,
      );
      if (matchedByVersion.length > 0) return matchedByVersion;
    }

    // 3) Final fallback: first expertFeedback block
    const withOrder = reviews.filter((rev: any) => typeof rev.versionOrder === "number");
    if (withOrder.length > 0) {
      const minOrder = Math.min(...withOrder.map((rev: any) => rev.versionOrder));
      return withOrder.filter((rev: any) => rev.versionOrder === minOrder);
    }

    return [];
  }, [draft, latestVersionNumber]);

  const currentPsrDecision = useMemo(() => {
    if (!draft) return null;

    const managerReviews = (draft.reviews || []).filter((rev: any) => rev.isPSRManager);
    if (managerReviews.length === 0) return null;

    return [...managerReviews].sort((a: any, b: any) => {
      if (a.isLatestVersion && !b.isLatestVersion) return -1;
      if (!a.isLatestVersion && b.isLatestVersion) return 1;
      if (typeof a.versionOrder === "number" && typeof b.versionOrder === "number") {
        return a.versionOrder - b.versionOrder;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    })[0];
  }, [draft]);

  const handleCopyReference = () => {
    if (!draft?.draftIdCode) return;
    navigator.clipboard.writeText(draft.draftIdCode);
    setCopiedRef(true);
    toast.success(`Copied "${draft.draftIdCode}" to clipboard`);
    setTimeout(() => setCopiedRef(false), 2000);
  };

  const reviewSummary = (rawDraft as any)?.review_summary ?? (rawDraft as any)?.reviewSummary ?? null;
  const hasDiscrepancies = Boolean(
    reviewSummary?.has_discrepancies ?? reviewSummary?.hasDiscrepancies,
  );
  const discrepancyCount = Number(
    reviewSummary?.discrepancy_count ?? reviewSummary?.discrepancyCount ?? 0,
  );
  const discrepancyResolutionRequested = Boolean(
    reviewSummary?.discrepancy_resolution_requested ??
      reviewSummary?.discrepancyResolutionRequested,
  );

  const handleOpenDecisionModal = () => {
    if (currentPsrDecision) {
      setDecision(
        currentPsrDecision.decision === "resubmission_required"
          ? "resubmission_required"
          : hasDiscrepancies
            ? "resubmission_required"
            : "psr_approved",
      );
      setComments(currentPsrDecision.comments || "");
    } else {
      setDecision(hasDiscrepancies ? "resubmission_required" : "psr_approved");
      setComments("");
    }
    setIsApproveModalOpen(true);
  };

  const getPsrDecisionLabel = (decisionValue: string | null) => {
    if (decisionValue === "psr_approved") return "Approved";
    if (decisionValue === "resubmission_required") return "Revision Requested";
    return "Pending Decision";
  };

  const getPsrDecisionBadgeClass = (decisionValue: string | null) => {
    return decisionValue === "psr_approved"
      ? "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300"
      : decisionValue === "resubmission_required"
      ? "bg-orange-100 text-orange-700 border-orange-200 dark:bg-orange-950/40 dark:text-orange-300"
      : "bg-muted text-muted-foreground border-muted/20";
  };

  const BYPASS_ALLOWED_STATUSES = ["submitted", "under_review", "resubmitted", "review_completed"];

  const canSendToRepository = useMemo(() => {
    if (!draft) return false;
    return (
      BYPASS_ALLOWED_STATUSES.includes(draft.status) ||
      BYPASS_ALLOWED_STATUSES.some((s) =>
        typeof rawDraft?.currentStatus === "string"
          ? rawDraft.currentStatus === s
          : rawDraft?.currentStatus?.status === s,
      )
    );
  }, [draft, rawDraft]);

  const handleSendToRepository = async () => {
    try {
      await sendToRepoMutation.mutateAsync({
        draftId: draftId,
        comments: repoComments,
      });
      toast.success("Policy draft sent to repository successfully!");
      setIsSendToRepoModalOpen(false);
      setRepoComments("");
    } catch (error: any) {
      const errors = error.errors;
      let errorMessage = "Failed to send to repository. Please try again.";
      if (errors) {
        if (errors.non_field_errors) {
          errorMessage = Array.isArray(errors.non_field_errors)
            ? errors.non_field_errors[0]
            : errors.non_field_errors;
        } else if (typeof errors === "object") {
          const firstKey = Object.keys(errors)[0];
          if (firstKey) {
            const fieldError = errors[firstKey];
            errorMessage = Array.isArray(fieldError) ? fieldError[0] : fieldError;
          }
        }
      } else if (error.message) {
        errorMessage = error.message;
      }
      toast.error(errorMessage);
    }
  };

  const handleRequestDiscrepancyResolution = async () => {
    try {
      await requestDiscrepancyMutation.mutateAsync({
        draftId: draftId,
        psr_comments: comments,
      });
      toast.success("Reviewers have been notified to resolve the flagged discrepancies.");
      setIsApproveModalOpen(false);
      setComments("");
    } catch (error: any) {
      toast.error(error?.message || "Failed to request discrepancy resolution.");
    }
  };

  const handleSaveDecision = async () => {
    if (decision === "psr_approved" && hasDiscrepancies) {
      toast.error(
        "Approval is blocked while checklist discrepancies exist. Request reviewers to resolve them first.",
      );
      return;
    }

    try {
      await decisionMutation.mutateAsync({
        draftId: draftId,
        psr_decision: decision,
        psr_comments: comments,
      });
      toast.success(
        decision === "psr_approved"
          ? "Policy draft successfully approved!"
          : "Revision request successfully recorded.",
      );
      setIsApproveModalOpen(false);
      setComments("");
    } catch (error: any) {
      const errors = error.errors;
      let errorMessage = "Failed to submit decision. Please try again.";

      if (errors) {
        if (errors.review) {
          errorMessage = Array.isArray(errors.review) ? errors.review[0] : errors.review;
        } else if (typeof errors === "object") {
          const firstKey = Object.keys(errors)[0];
          if (firstKey) {
            const fieldError = errors[firstKey];
            errorMessage = Array.isArray(fieldError) ? fieldError[0] : fieldError;
          }
        }
      } else if (error.message) {
        errorMessage = error.message;
      }

      toast.error(errorMessage);
    }
  };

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
            The requested policy draft could not be retrieved from the server.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Button variant="outline" asChild size="sm">
              <Link href="/policies/drafts/manage-drafts">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Manage Drafts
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
  const hasAssignedReviewers = latestVersionReviews.some((rev: any) => !rev.isPSRManager);
  const canRecordDecision = hasAssignedReviewers || Boolean(currentPsrDecision);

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

            {hasDiscrepancies && (
              <button
                type="button"
                onClick={() => {
                  setActiveTab("feedback");
                  document.getElementById("manage-draft-tabs")?.scrollIntoView({
                    behavior: "smooth",
                    block: "start",
                  });
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-400 bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900 hover:bg-amber-200/80 transition-colors cursor-pointer shrink-0"
              >
                <AlertTriangle className="h-3 w-3 text-amber-600" />
                <span>
                  {discrepancyCount} Discrepanc{discrepancyCount === 1 ? "y" : "ies"}
                </span>
              </button>
            )}

            {draft.conceptNoteId && (
              <Link
                href={`/policies/concept-notes/manage-concept-notes/${draft.conceptNoteId}`}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-primary bg-muted/40 px-2 py-0.5 rounded-md border border-border/60 transition-colors shrink-0 max-w-[280px] truncate"
              >
                <span className="truncate">Source: {draft.conceptNoteLabel}</span>
                <ExternalLink className="h-3 w-3 shrink-0" />
              </Link>
            )}
          </div>
        </div>
      }
      description=""
      actions={
        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <Button variant="outline" size="sm" asChild className="shadow-2xs rounded-xl h-9 whitespace-nowrap shrink-0">
            <Link href="/policies/drafts/manage-drafts">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Link>
          </Button>

          {hasPermission("policy_development.assign_reviewer") && (
            <Button size="sm" asChild className="rounded-xl h-9 gap-1.5 shadow-xs whitespace-nowrap shrink-0">
              <Link href={`/policies/drafts/manage-drafts/${draft.id}/assign`}>
                <Users className="h-4 w-4" />
                <span>{hasAssignedReviewers ? "Change Reviewers" : "Assign Reviewers"}</span>
              </Link>
            </Button>
          )}

          {canRecordDecision && (
            <Button
              size="sm"
              className="rounded-xl h-9 gap-1.5 shadow-xs font-semibold whitespace-nowrap shrink-0"
              onClick={handleOpenDecisionModal}
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Decision</span>
            </Button>
          )}

          {hasPermission("policy_development.psr_decision") && canSendToRepository && (
            <Button
              size="sm"
              variant="outline"
              disabled={hasDiscrepancies}
              title={
                hasDiscrepancies
                  ? "Blocked while checklist discrepancies exist between reviewers"
                  : undefined
              }
              className="rounded-xl h-9 gap-1.5 shadow-xs font-semibold border-emerald-500/40 text-emerald-700 hover:bg-emerald-50 hover:border-emerald-500 whitespace-nowrap shrink-0 disabled:opacity-50"
              onClick={() => setIsSendToRepoModalOpen(true)}
            >
              <Send className="h-4 w-4" />
              <span>Send to Repository</span>
            </Button>
          )}
        </div>
      }
    >
      {hasDiscrepancies && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border-2 border-amber-400 bg-amber-50/80 p-4 dark:border-amber-600/70 dark:bg-amber-950/25">
          <div className="space-y-1">
            <p className="flex items-center gap-2 text-sm font-bold text-amber-950 dark:text-amber-100">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              Checklist Discrepancies Detected ({discrepancyCount})
            </p>
            <p className="text-xs text-amber-900/80 dark:text-amber-200/80">
              {discrepancyResolutionRequested
                ? "Resolution already requested — waiting for reviewers to update the flagged items."
                : "Reviewers disagreed on checklist items. Approval is blocked until discrepancies are resolved."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setActiveTab("feedback");
                document.getElementById("manage-draft-tabs")?.scrollIntoView({
                  behavior: "smooth",
                  block: "start",
                });
              }}
              className="border-amber-400 bg-background text-amber-900 hover:bg-amber-100/70 font-semibold h-8"
            >
              <AlertTriangle className="mr-1.5 h-3.5 w-3.5 text-amber-600" />
              View in Expert Feedback
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={discrepancyResolutionRequested}
              onClick={handleOpenDecisionModal}
              className="bg-amber-600 hover:bg-amber-700 text-white font-semibold h-8 disabled:opacity-60"
            >
              {discrepancyResolutionRequested
                ? "Resolution Requested"
                : "Request Reviewers to Fix"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              asChild
              className="border-primary/40 bg-background text-primary hover:bg-primary/10 font-semibold h-8"
            >
              <Link href={`/policies/drafts/manage-drafts/${draft.id}/approve?resolve=1`}>
                Resolve as PSR
              </Link>
            </Button>
          </div>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px] items-start">
        {/* ── Left Column: Modern Tabs System ─────────────────────────────────── */}
        <div id="manage-draft-tabs" className="space-y-6 min-w-0">
          <DraftTabs
            draft={draft}
            activeTab={activeTab}
            onTabChange={setActiveTab}
          />
        </div>

        {/* ── Right Column: Sticky Sidebar ────────────────────────────────────── */}
        <aside className="space-y-6 xl:sticky xl:top-6">
          {/* PSR Decision Card */}
          <Card className="shadow-xs border-border/60 overflow-hidden">
            <CardHeader className="py-3.5 px-5 border-b bg-muted/30 flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2 shrink-0">
                <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                PSR Decision
              </CardTitle>
              {currentPsrDecision && (
                <div className="shrink-0 max-w-[180px]">
                  <Badge
                    className={cn(
                      "font-mono text-[10px] font-bold px-2 py-0.5",
                      getPsrDecisionBadgeClass(currentPsrDecision.decision),
                    )}
                  >
                    {getPsrDecisionLabel(currentPsrDecision.decision)}
                  </Badge>
                </div>
              )}
            </CardHeader>
            <CardContent className="p-5 space-y-3.5">
              {currentPsrDecision ? (
                <div className="space-y-3 text-xs">
                  <div className="space-y-1">
                    <p className="font-bold text-foreground">PSR Response Notes</p>
                    <p className="text-muted-foreground leading-relaxed">
                      {currentPsrDecision.comments || "No comments provided."}
                    </p>
                  </div>
                  {currentPsrDecision.createdAt && (
                    <p className="text-[11px] text-muted-foreground flex items-center gap-1 pt-1 border-t border-border/40">
                      <Calendar className="h-3 w-3 text-muted-foreground/70" />
                      Recorded on {new Date(currentPsrDecision.createdAt).toLocaleDateString()}
                    </p>
                  )}
                  {canRecordDecision && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full h-8 text-xs font-semibold rounded-lg mt-2"
                      onClick={handleOpenDecisionModal}
                    >
                      <CheckCircle2 className="mr-1.5 h-3.5 w-3.5 text-primary" />
                      Update Decision
                    </Button>
                  )}
                </div>
              ) : (
                <div className="text-center py-4 space-y-2">
                  <p className="text-xs text-muted-foreground">
                    No PSR decision recorded yet.
                  </p>
                  {canRecordDecision && (
                    <Button
                      size="sm"
                      className="h-8 text-xs font-semibold rounded-lg w-full"
                      onClick={handleOpenDecisionModal}
                    >
                      <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                      Record Decision
                    </Button>
                  )}
                </div>
              )}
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
                    <Link
                      href={`/policies/concept-notes/manage-concept-notes/${draft.conceptNoteId}`}
                      className="font-bold text-primary hover:underline flex items-center gap-1"
                    >
                      <span>{draft.conceptNoteLabel}</span>
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>
                )}

                <div className="flex items-start justify-between pt-2.5 gap-2">
                  <span className="text-muted-foreground font-medium flex items-center gap-1.5 shrink-0">
                    <Building2 className="h-3.5 w-3.5 text-muted-foreground/70" />
                    Organization
                  </span>
                  <span className="font-semibold text-foreground text-right truncate max-w-[170px]" title={draft.organizationName}>
                    {draft.organizationName}
                  </span>
                </div>

                {draft.unitName && (
                  <div className="flex items-start justify-between pt-2.5 gap-2">
                    <span className="text-muted-foreground font-medium flex items-center gap-1.5 shrink-0">
                      <Layers className="h-3.5 w-3.5 text-muted-foreground/70" />
                      Unit / Dept
                    </span>
                    <span className="font-semibold text-foreground text-right truncate max-w-[170px]" title={draft.unitName}>
                      {draft.unitName}
                    </span>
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

          {/* Expert Reviewers Section */}
          <ExpertReviewersSection reviews={draft.reviews} totalCount={draft.reviews.length} />
        </aside>
      </div>

      {/* Decision Dialog */}
      <Dialog open={isApproveModalOpen} onOpenChange={setIsApproveModalOpen}>
        <DialogContent className="w-[95vw] max-w-[540px] border-primary/10 rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-foreground">Record PSR Decision</DialogTitle>
            <DialogDescription>
              Record the final governance or institutional decision for this policy draft.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5 py-2">
            {hasDiscrepancies && (
              <div className="rounded-xl border border-amber-300 bg-amber-50/80 p-3.5 text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-100">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-xs font-bold">
                      Checklist Discrepancies Detected ({discrepancyCount})
                    </p>
                    <p className="text-[11px] leading-relaxed text-amber-900/80 dark:text-amber-200/80">
                      Reviewers disagreed on {discrepancyCount} checklist item
                      {discrepancyCount === 1 ? "" : "s"}. Approval is blocked until
                      reviewers resolve the flagged discrepancies.
                    </p>
                    {discrepancyResolutionRequested && (
                      <p className="text-[11px] font-semibold text-amber-800 dark:text-amber-200">
                        Resolution already requested — waiting for reviewers.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                disabled={hasDiscrepancies}
                onClick={() => setDecision("psr_approved")}
                className={cn(
                  "flex flex-col items-center justify-center p-4 rounded-xl border-2 transition-all gap-2 text-center",
                  hasDiscrepancies
                    ? "border-border/40 bg-muted/40 text-muted-foreground opacity-60 cursor-not-allowed"
                    : decision === "psr_approved"
                      ? "border-primary bg-primary/5 text-primary shadow-xs font-bold cursor-pointer"
                      : "border-border/60 hover:border-primary/30 bg-background text-muted-foreground cursor-pointer",
                )}
              >
                <span className="text-sm">Approve Draft</span>
                <span className="text-[10px] leading-tight font-normal">
                  {hasDiscrepancies ? "Blocked by discrepancies" : "Ready for repository"}
                </span>
              </button>

              <button
                type="button"
                disabled={discrepancyResolutionRequested}
                onClick={() => setDecision("resubmission_required")}
                className={cn(
                  "flex flex-col items-center justify-center p-4 rounded-xl border-2 transition-all gap-2 text-center",
                  discrepancyResolutionRequested
                    ? "border-border/40 bg-muted/40 text-muted-foreground opacity-60 cursor-not-allowed"
                    : decision === "resubmission_required"
                      ? "border-orange-500 bg-orange-50/30 text-orange-900 dark:text-orange-300 shadow-xs font-bold cursor-pointer"
                      : "border-border/60 hover:border-orange-300 bg-background text-muted-foreground cursor-pointer",
                )}
              >
                <span className="text-sm">Request Revision</span>
                <span className="text-[10px] leading-tight font-normal">Proposer needs to update</span>
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="comments" className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <MessageSquare className="h-3.5 w-3.5 text-primary" />
                  {hasDiscrepancies && !discrepancyResolutionRequested
                    ? "Notes / Instructions for Reviewers (Optional)"
                    : "Comments & Review Notes"}
                </label>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Optional
                </span>
              </div>
              <Textarea
                id="comments"
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder={
                  hasDiscrepancies && !discrepancyResolutionRequested
                    ? "Optional: Add guidance for reviewers on what to re-check for the flagged discrepancies, or feedback for revision..."
                    : "Provide detailed feedback supporting your policy decision..."
                }
                className="min-h-[120px] focus-visible:ring-primary border-border/60 rounded-xl text-xs leading-relaxed"
              />
            </div>
          </div>

          <DialogFooter className="flex flex-col-reverse sm:flex-row sm:flex-wrap sm:justify-end gap-2">
            <Button
              variant="ghost"
              onClick={() => {
                setIsApproveModalOpen(false);
                setComments("");
              }}
              className="rounded-xl h-9 w-full sm:w-auto"
            >
              Cancel
            </Button>
            {hasDiscrepancies && (
              <Button
                type="button"
                variant="outline"
                onClick={handleRequestDiscrepancyResolution}
                disabled={
                  requestDiscrepancyMutation.isPending ||
                  discrepancyResolutionRequested
                }
                className="rounded-xl h-9 w-full sm:w-auto border-amber-400 bg-amber-50 text-amber-900 hover:bg-amber-100 font-semibold disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {requestDiscrepancyMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Sending...
                  </>
                ) : discrepancyResolutionRequested ? (
                  <>
                    <Clock className="mr-1.5 h-4 w-4 text-amber-600" />
                    Resolution Requested
                  </>
                ) : (
                  <>
                    <AlertTriangle className="mr-1.5 h-4 w-4 text-amber-600" />
                    Request Fix Discrepancies
                  </>
                )}
              </Button>
            )}
            <Button
              onClick={handleSaveDecision}
              disabled={
                decisionMutation.isPending ||
                (decision === "psr_approved" && hasDiscrepancies) ||
                discrepancyResolutionRequested
              }
              className={cn(
                "font-semibold text-white rounded-xl h-9 w-full sm:w-auto",
                decision === "psr_approved" ? "bg-primary hover:bg-primary/90" : "bg-orange-600 hover:bg-orange-700",
              )}
            >
              {decisionMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...
                </>
              ) : (
                "Save Decision"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Send to Repository Dialog */}
      <Dialog open={isSendToRepoModalOpen} onOpenChange={setIsSendToRepoModalOpen}>
        <DialogContent className="sm:max-w-[480px] border-emerald-500/20 rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-foreground flex items-center gap-2">
              <Send className="h-5 w-5 text-emerald-600" />
              Send to Repository
            </DialogTitle>
            <DialogDescription className="text-xs">
              This will <span className="font-semibold text-foreground">bypass reviewer assignment</span> and directly approve this draft for the policy repository.
            </DialogDescription>
          </DialogHeader>

          <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/60 p-3.5">
            <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
            <p className="text-xs text-amber-800 leading-relaxed">
              Use this option only when expert review is not required or when authorized to bypass the standard review process. This action will be logged in the audit trail.
            </p>
          </div>

          <div className="space-y-2">
            <label htmlFor="repo-comments" className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <MessageSquare className="h-3.5 w-3.5 text-emerald-600" />
              Justification / Comments <span className="font-normal text-muted-foreground">(optional)</span>
            </label>
            <Textarea
              id="repo-comments"
              value={repoComments}
              onChange={(e) => setRepoComments(e.target.value)}
              placeholder="Provide a reason for bypassing the reviewer process..."
              className="min-h-[100px] focus-visible:ring-emerald-500 border-border/60 rounded-xl text-xs leading-relaxed"
            />
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="ghost"
              onClick={() => {
                setIsSendToRepoModalOpen(false);
                setRepoComments("");
              }}
              className="rounded-xl h-9"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSendToRepository}
              disabled={sendToRepoMutation.isPending}
              className="font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl h-9"
            >
              {sendToRepoMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Sending...
                </>
              ) : (
                <>
                  <Send className="mr-2 h-4 w-4" /> Confirm & Send
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}
