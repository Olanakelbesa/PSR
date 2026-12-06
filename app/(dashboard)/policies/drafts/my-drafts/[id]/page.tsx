"use client";

import { useState, useMemo } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { usePolicyDraft } from "@/lib/queries/policy-drafts";
import {
  ArrowLeft,
  FileText,
  User,
  Calendar,
  Clock,
  Edit,
  RefreshCw,
  Copy,
  Check,
  Building2,
  Layers,
  Download,
  AlertCircle,
  ShieldCheck,
  FileEdit,
  ExternalLink,
  UserCheck,
  Library,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import { POLICY_TYPES } from "@/lib/constants";
import type { PolicyType } from "@/lib/types";
import { cn } from "@/lib/utils";

import { DraftTabs } from "@/components/policies/drafts/draft-tabs";
import { ExpertReviewersSection } from "@/components/policies/drafts/expert-reviewers-section";
import { useAuth } from "@/hooks";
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

function StatusBadge({ status }: { status: string }) {
  const normalized = status ? status.toLowerCase().replace(/[\s-]+/g, "_") : "draft";
  const cfg = STATUS_CONFIG[normalized] ?? {
    label: status ? status.replace(/_/g, " ") : "Draft",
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
      {cfg.label}
    </Badge>
  );
}

export default function DraftDetailPage() {
  const params = useParams();
  const draftId = (params as any)?.id;
  const { data: rawDraft, isLoading, isError, refetch } = usePolicyDraft(draftId);
  const [copiedRef, setCopiedRef] = useState(false);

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

    expertFeedback.forEach((vFeed: any) => {
      const version = vFeed.versionNumber || vFeed.version_number || "v1.0.0";
      const details = vFeed.feedbackDetail || vFeed.feedback_detail || [];

      details.forEach((det: any, index: number) => {
        const reviewerData = det.expertReviewer || det.expert_reviewer || {};
        const reviewerPosition = reviewerData?.position || "Expert Evaluator";
        const reviewerNameRaw = reviewerData?.fullName || reviewerData?.full_name || "Anonymous Reviewer";
        const isManagerEntry = reviewerPosition === "PSR Manager" || reviewerNameRaw.includes("PSR Manager");

        // Keep expert reviewers anonymous for draft owners
        const reviewerName = isManagerEntry ? "PSR Manager" : "Anonymous Reviewer";
        const [firstName, ...rest] = reviewerName.split(" ");
        const lastName = rest.join(" ") || "Reviewer";

        const checklist = (det.checklistBreakdown || det.checklist_breakdown || []).map((chk: any) => {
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
          createdAt: det.commentGivenAt || det.comment_given_at || new Date().toISOString(),
          checklist: checklist,
          isPSRManager: isManagerEntry,
          decision: (() => {
            const rawDecision = det.finalDecisionStatus || det.final_decision_status || null;
            if (rawDecision === "approved") return "psr_approved";
            if (rawDecision === "rejected") return "resubmission_required";
            return rawDecision;
          })(),
        });
      });
    });

    // 3. Map version history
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
      isRegisteredInRepository: Boolean(rawDraft.isRegisteredInRepository),
      registeredPolicyId: rawDraft.registeredPolicyId ?? null,
      hasActiveRepositoryApplication: Boolean(rawDraft.hasActiveRepositoryApplication),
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

  const { user } = useAuth();
  const isOwner = Boolean(
    user && draft && draft.submittedById && String(user.id) === String(draft.submittedById),
  );

  const handleCopyReference = () => {
    if (!draft?.draftIdCode) return;
    navigator.clipboard.writeText(draft.draftIdCode);
    setCopiedRef(true);
    toast.success(`Copied "${draft.draftIdCode}" to clipboard`);
    setTimeout(() => setCopiedRef(false), 2000);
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
              <Link href="/policies/drafts/my-drafts">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Drafts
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

  const fileUrl = resolveFileUrl(draft.url);
  const authorInitials = draft.submittedBy?.fullName
    ? draft.submittedBy.fullName
        .split(" ")
        .map((n: string) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "AU";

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
              <Link
                href={`/policies/concept-notes/my-concept-note/${draft.conceptNoteId}`}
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
            <Link href="/policies/drafts/my-drafts">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Drafts
            </Link>
          </Button>

          <Button size="sm" asChild className="rounded-xl h-9 gap-1.5 shadow-xs whitespace-nowrap shrink-0">
            <Link href={`/policies/drafts/my-drafts/${draft.id}/edit`}>
              <Edit className="h-4 w-4" />
              <span>Edit Draft</span>
            </Link>
          </Button>

          {draft.status === "resubmission_required" && isOwner && (
            <Button asChild size="sm" className="rounded-xl h-9 gap-1.5 shadow-xs bg-amber-600 hover:bg-amber-700 text-white whitespace-nowrap shrink-0">
              <Link href={`/policies/drafts/my-drafts/${draft.id}/edit`}>
                <RefreshCw className="h-4 w-4" />
                <span>Resubmit Draft</span>
              </Link>
            </Button>
          )}

          {(draft.status === "psr_approved" || draft.status === "approved") &&
            isOwner &&
            !draft.isRegisteredInRepository &&
            !draft.hasActiveRepositoryApplication && (
              <Button asChild size="sm" className="rounded-xl h-9 gap-1.5 shadow-xs bg-emerald-600 hover:bg-emerald-700 text-white whitespace-nowrap shrink-0">
                <Link href={`/policies/repository/applications/create?draftId=${draft.id}`}>
                  <Library className="h-4 w-4" />
                  <span>Apply for Repository</span>
                </Link>
              </Button>
            )}

          {draft.isRegisteredInRepository && draft.registeredPolicyId && (
            <Button asChild variant="outline" size="sm" className="rounded-xl h-9 gap-1.5 shadow-2xs whitespace-nowrap shrink-0">
              <Link href={`/policies/repository/${draft.registeredPolicyId}`}>
                <Library className="h-4 w-4" />
                <span>View in Repository</span>
              </Link>
            </Button>
          )}
        </div>
      }
    >
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px] items-start">
        {/* ── Left Column: Modern Tabs System ─────────────────────────────────── */}
        <div className="space-y-6 min-w-0">
          <DraftTabs draft={draft} />
        </div>

        {/* ── Right Column: Sticky Sidebar ────────────────────────────────────── */}
        <aside className="space-y-6 xl:sticky xl:top-6">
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
                      href={`/policies/concept-notes/my-concept-note/${draft.conceptNoteId}`}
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
    </PageContainer>
  );
}
