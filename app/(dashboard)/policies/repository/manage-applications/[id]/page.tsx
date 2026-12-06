"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileText,
  GitBranch,
  Globe,
  History,
  Layers,
  Loader2,
  Lock,
  Pencil,
  Plus,
  RotateCcw,
  ShieldCheck,
  Tag,
  Trash2,
  User,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { PageContainer } from "@/components/layout";
import { ApplicationDetailTabs } from "@/components/policies/repository/application-detail-tabs";
import { PublishVersionDialog } from "@/components/policies/repository/publish-version-dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { PdfViewer } from "@/components/shared/pdf-viewer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { PERMISSIONS } from "@/lib/permissions";
import {
  mapPolicyRepositoryDetail,
  useDeleteRegisteredPolicy,
  usePolicyRepositoryDetail,
  useRepositoryApplication,
  useRevertPolicyVersion,
  useReviewRepositoryApplication,
  useTogglePolicyPublishStatus,
  useTogglePolicyVersionVisibility,
} from "@/lib/queries/policy-repository";
import { cn } from "@/lib/utils";
import { extractFileName, resolveFileUrl } from "@/lib/utils/resolve-file-url";

function StatusBadge({ status }: { status: string }) {
  if (status === "approved") {
    return (
      <Badge
        variant="outline"
        className="border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
      >
        <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
        Approved
      </Badge>
    );
  }
  if (status === "rejected") {
    return (
      <Badge
        variant="outline"
        className="border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/50 dark:text-red-300"
      >
        <XCircle className="mr-1.5 h-3.5 w-3.5" />
        Rejected
      </Badge>
    );
  }
  if (status === "resubmitted") {
    return (
      <Badge
        variant="outline"
        className="border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300"
      >
        <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
        Resubmitted · Pending Review
      </Badge>
    );
  }
  return (
    <Badge
      variant="outline"
      className="border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
    >
      <Clock className="mr-1.5 h-3.5 w-3.5" />
      Pending PSR Review
    </Badge>
  );
}

function formatVersionBadge(version?: string | null) {
  if (!version) return "v1.0";
  return version.startsWith("v") ? version : `v${version}`;
}

export default function RepositoryApplicationDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params?.id ?? "";

  const { hasAny } = useCurrentUser();
  const canEditRegistry = hasAny([
    PERMISSIONS.POLICY_CHANGE_REPOSITORY,
    PERMISSIONS.POLICY_ADD_REPOSITORY,
  ]);
  const canDeleteRegistry = hasAny([PERMISSIONS.POLICY_DELETE_REPOSITORY]);
  const canPublishVersion = hasAny([
    PERMISSIONS.POLICY_ADD_REPOSITORY,
    PERMISSIONS.POLICY_CHANGE_REPOSITORY,
    PERMISSIONS.POLICY_ADD_REPOSITORY_VERSION,
    PERMISSIONS.POLICY_CHANGE_REPOSITORY_VERSION,
    PERMISSIONS.POLICY_PSR_DECISION,
  ]);

  const { data: res, isLoading, isError, refetch } = useRepositoryApplication(id);
  const app = res?.data ?? null;

  const registeredPolicyId = app?.registeredPolicy ?? null;
  const { data: policyRes, refetch: refetchPolicy } =
    usePolicyRepositoryDetail(registeredPolicyId);
  const policy = policyRes?.data ? mapPolicyRepositoryDetail(policyRes.data) : null;

  const reviewMutation = useReviewRepositoryApplication();
  const deleteMutation = useDeleteRegisteredPolicy();
  const revertMutation = useRevertPolicyVersion(registeredPolicyId ?? "");
  const togglePublishMutation = useTogglePolicyPublishStatus(
    registeredPolicyId ?? "",
  );
  const toggleVisibilityMutation = useTogglePolicyVersionVisibility(
    registeredPolicyId ?? "",
  );

  const [reviewComments, setReviewComments] = useState("");
  const [publishImmediately, setPublishImmediately] = useState(true);
  const [isEditingDecision, setIsEditingDecision] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showPublishVersionDialog, setShowPublishVersionDialog] = useState(false);
  const [revertTargetVersion, setRevertTargetVersion] = useState<any | null>(null);

  const handleDecision = async (decision: "approved" | "rejected") => {
    if (!app) return;
    if (decision === "rejected" && !reviewComments.trim()) {
      toast.error("Please provide review comments explaining the rejection.");
      return;
    }

    const wasEditing = isEditingDecision;
    try {
      await reviewMutation.mutateAsync({
        id: app.id,
        decision,
        reviewComments: reviewComments.trim(),
        publishImmediately,
      });
      toast.success(
        decision === "approved"
          ? wasEditing
            ? "Approval updated."
            : "Application approved and policy registered in the repository."
          : wasEditing
            ? "Application decision updated to rejected."
            : "Repository application rejected.",
      );
      setIsEditingDecision(false);
      await refetch();
      if (registeredPolicyId) {
        void refetchPolicy();
      }
      if (!wasEditing) {
        router.push("/policies/repository/manage-applications");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to submit decision.");
    }
  };

  const handleDeletePolicy = async () => {
    if (!policy) return;
    try {
      await deleteMutation.mutateAsync(policy.id);
      toast.success("Registered policy deleted. Source draft reactivated.");
      setShowDeleteDialog(false);
      router.push("/policies/repository/manage-applications");
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete policy.");
    }
  };

  const handleRevertVersion = async () => {
    if (!revertTargetVersion?.id) return;
    try {
      await revertMutation.mutateAsync(revertTargetVersion.id);
      toast.success(
        `Successfully restored Version ${formatVersionBadge(revertTargetVersion.version)} as the active policy!`,
      );
      setRevertTargetVersion(null);
      void refetchPolicy();
    } catch (err: any) {
      toast.error(err?.message || "Failed to restore policy version.");
    }
  };

  if (isLoading) {
    return (
      <PageContainer
        title="Repository Application"
        description="Loading application details..."
      >
        <div className="space-y-6">
          <Skeleton className="h-32 w-full rounded-xl" />
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
            <Skeleton className="h-96 w-full rounded-xl" />
            <Skeleton className="h-80 w-full rounded-xl" />
          </div>
        </div>
      </PageContainer>
    );
  }

  if (isError || !app) {
    return (
      <PageContainer
        title="Application Not Found"
        description="The requested repository application could not be loaded."
        actions={
          <Button variant="outline" size="sm" asChild className="rounded-xl">
            <Link href="/policies/repository/manage-applications">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Queue
            </Link>
          </Button>
        }
      >
        <Card className="border-destructive/30 bg-destructive/5">
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            Unable to load this repository application. It may have been withdrawn or you may lack permission.
          </CardContent>
        </Card>
      </PageContainer>
    );
  }

  const rawFileUrl = app.policyDocumentSource || app.draftFile;
  const fileUrl = rawFileUrl ? resolveFileUrl(rawFileUrl) ?? rawFileUrl : null;
  const fileName = fileUrl ? extractFileName(fileUrl) : null;
  const isPdf = Boolean(fileUrl && fileUrl.toLowerCase().split("?")[0].endsWith(".pdf"));

  return (
    <PageContainer
      title={app.draftTitle}
      description="Review repository application metadata, approve or update decisions, and manage published versions."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" asChild className="rounded-xl h-9">
            <Link href="/policies/repository/manage-applications">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Applications
            </Link>
          </Button>
          <Button variant="outline" size="sm" asChild className="rounded-xl h-9">
            <Link href={`/policies/drafts/manage-drafts/${app.sourceDraft}`}>
              <ExternalLink className="mr-2 h-4 w-4" />
              View Source Draft
            </Link>
          </Button>
          {policy && canEditRegistry && (
            <Button variant="outline" size="sm" asChild className="rounded-xl h-9">
              <Link href={`/policies/repository/${policy.id}/edit`}>
                <Pencil className="mr-2 h-4 w-4" />
                Edit Registry
              </Link>
            </Button>
          )}
          {policy && canPublishVersion && (
            <Button
              size="sm"
              className="rounded-xl h-9"
              onClick={() => setShowPublishVersionDialog(true)}
            >
              <GitBranch className="mr-2 h-4 w-4" />
              Publish New Version
            </Button>
          )}
          {app.registeredPolicy && (
            <Button variant="outline" size="sm" asChild className="rounded-xl h-9">
              <Link href={`/policies/repository/${app.registeredPolicy}`}>
                <ShieldCheck className="mr-2 h-4 w-4" />
                Browse View
              </Link>
            </Button>
          )}
        </div>
      }
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] items-start">
        {/* Left Column: Tabbed Application Metadata, Document, Versions, Timeline & Audit Trail */}
        <div className="min-w-0">
          <ApplicationDetailTabs
            application={app}
            hasDocument={Boolean(fileUrl)}
            overviewContent={
              <div className="space-y-6">
                <Card className="border-border/60 shadow-xs">
                  <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b bg-muted/20">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-mono text-muted-foreground">
                          Application #{app.id}
                        </span>
                        {app.latestVersionNumber && (
                          <Badge variant="outline" className="font-mono text-[11px]">
                            {app.latestVersionNumber}
                          </Badge>
                        )}
                        <StatusBadge status={app.status} />
                      </div>
                      <CardTitle className="text-lg break-words">
                        {app.draftTitle}
                      </CardTitle>
                      <CardDescription>
                        Submitted on {new Date(app.createdAt).toLocaleString()}
                      </CardDescription>
                    </div>
                  </CardHeader>

                  <CardContent className="pt-6 space-y-6">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="rounded-lg border p-3.5 space-y-1">
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <User className="h-3.5 w-3.5" />
                          Applicant
                        </div>
                        <p className="text-sm font-medium">{app.submittedByName}</p>
                        <p className="text-xs text-muted-foreground break-all">
                          {app.submittedByEmail}
                        </p>
                      </div>

                      <div className="rounded-lg border p-3.5 space-y-1">
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Building2 className="h-3.5 w-3.5" />
                          Organization & Document Type
                        </div>
                        <p className="text-sm font-medium">
                          {app.draftOrganization || "—"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {app.draftDocType || "Policy Document"} ·{" "}
                          {policy?.versionCode || app.draftVersionNumber || "v1.0"}
                        </p>
                      </div>

                      <div className="rounded-lg border p-3.5 space-y-1">
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Tag className="h-3.5 w-3.5" />
                          Issue Type & Classification
                        </div>
                        <p className="text-sm font-medium">{app.issueTypeName}</p>
                        <p className="text-xs text-muted-foreground">
                          {app.classificationName}
                        </p>
                      </div>

                      <div className="rounded-lg border p-3.5 space-y-1">
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          {app.accessLevel === "restricted" ? (
                            <Lock className="h-3.5 w-3.5" />
                          ) : (
                            <Globe className="h-3.5 w-3.5" />
                          )}
                          Access Level
                        </div>
                        <p className="text-sm font-medium capitalize">
                          {app.accessLevel}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {app.accessLevel === "public"
                            ? "Visible in public policy repository"
                            : "Restricted to authorized users"}
                        </p>
                      </div>
                    </div>

                    <Separator />

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div className="rounded-lg bg-muted/30 p-3 space-y-1">
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Calendar className="h-3.5 w-3.5" />
                          Approval Date
                        </div>
                        <p className="text-sm font-medium">{app.approvalDate}</p>
                      </div>
                      <div className="rounded-lg bg-muted/30 p-3 space-y-1">
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Calendar className="h-3.5 w-3.5" />
                          Effective Date
                        </div>
                        <p className="text-sm font-medium">{app.effectiveDate}</p>
                      </div>
                      <div className="rounded-lg bg-muted/30 p-3 space-y-1">
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Calendar className="h-3.5 w-3.5" />
                          Next Review Date
                        </div>
                        <p className="text-sm font-medium">{app.nextReviewDate}</p>
                      </div>
                    </div>

                    <Separator />

                    <div className="space-y-2">
                      <h3 className="text-sm font-semibold flex items-center gap-2">
                        <Layers className="h-4 w-4 text-primary" />
                        Applicant Notes
                      </h3>
                      <div className="rounded-lg border bg-muted/20 p-3.5 text-sm text-muted-foreground whitespace-pre-wrap">
                        {app.applicantNotes?.trim()
                          ? app.applicantNotes
                          : "No additional notes were provided by the applicant."}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Version History & Visibility Management (when registered) */}
                {policy && (
                  <Card className="border-border/60 shadow-xs">
                    <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b bg-muted/20">
                      <div className="flex items-center gap-2">
                        <History className="h-4 w-4 text-primary" />
                        <div>
                          <CardTitle className="text-base">
                            Version History & Visibility
                          </CardTitle>
                          <CardDescription>
                            Publish new editions, control search visibility, or restore an earlier version.
                          </CardDescription>
                        </div>
                      </div>
                      {canPublishVersion && (
                        <Button
                          size="sm"
                          onClick={() => setShowPublishVersionDialog(true)}
                          className="h-8 text-xs font-semibold rounded-lg gap-1.5 shrink-0"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Publish New Version
                        </Button>
                      )}
                    </CardHeader>
                    <CardContent className="pt-5">
                      {policy.versionHistory && policy.versionHistory.length > 0 ? (
                        <div className="space-y-3">
                          {policy.versionHistory.map((ver: any, idx: number) => {
                            const isCurrent =
                              ver.isCurrent !== undefined
                                ? Boolean(ver.isCurrent)
                                : ver.status === "current" || idx === 0;
                            return (
                              <div
                                key={ver.id ?? idx}
                                className={cn(
                                  "rounded-xl border p-4 space-y-3",
                                  isCurrent
                                    ? "border-primary/40 bg-primary/5"
                                    : "bg-muted/10",
                                )}
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <Badge
                                      variant={isCurrent ? "default" : "secondary"}
                                    >
                                      {formatVersionBadge(ver.version)}
                                    </Badge>
                                    {isCurrent && (
                                      <Badge
                                        variant="outline"
                                        className="border-emerald-300 bg-emerald-50 text-emerald-700 text-[10px]"
                                      >
                                        Active Version
                                      </Badge>
                                    )}
                                    {ver.effectiveDate && (
                                      <span className="text-xs text-muted-foreground">
                                        Effective: {ver.effectiveDate}
                                      </span>
                                    )}
                                  </div>

                                  {ver.id && (
                                    <div className="flex items-center gap-2">
                                      <Badge
                                        variant="outline"
                                        className={cn(
                                          "text-[10px] font-semibold",
                                          ver.isSearchable
                                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                            : "border-slate-200 bg-slate-100 text-slate-600",
                                        )}
                                      >
                                        {ver.isSearchable
                                          ? "Visible in Search"
                                          : "Hidden in Search"}
                                      </Badge>
                                      {canPublishVersion && (
                                        <Switch
                                          checked={Boolean(ver.isSearchable)}
                                          disabled={toggleVisibilityMutation.isPending}
                                          onCheckedChange={(checked) => {
                                            toggleVisibilityMutation.mutate(
                                              { versionId: ver.id, isSearchable: checked },
                                              {
                                                onSuccess: () => {
                                                  toast.success(
                                                    checked
                                                      ? `Version ${formatVersionBadge(ver.version)} is now visible in search.`
                                                      : `Version ${formatVersionBadge(ver.version)} is now hidden from search.`,
                                                  );
                                                  void refetchPolicy();
                                                },
                                                onError: (err: any) => {
                                                  toast.error(
                                                    err?.message ||
                                                      "Failed to update version visibility.",
                                                  );
                                                },
                                              },
                                            );
                                          }}
                                        />
                                      )}
                                    </div>
                                  )}
                                </div>

                                {ver.summaryOfChanges && (
                                  <p className="text-xs text-muted-foreground">
                                    {ver.summaryOfChanges}
                                  </p>
                                )}

                                {!isCurrent && canPublishVersion && ver.id && (
                                  <div className="pt-1 flex justify-end">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className="h-7 text-xs gap-1.5 border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                                      onClick={() => setRevertTargetVersion(ver)}
                                    >
                                      <RotateCcw className="h-3 w-3" />
                                      Restore this Version
                                    </Button>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="text-xs text-muted-foreground">
                          No version history recorded yet.
                        </p>
                      )}
                    </CardContent>
                  </Card>
                )}
              </div>
            }
            documentContent={
              <Card className="border-border/60 shadow-xs">
                <CardHeader className="border-b bg-muted/20">
                  <CardTitle className="text-base flex items-center gap-2">
                    <FileText className="h-4 w-4 text-primary" />
                    Policy Document
                  </CardTitle>
                  <CardDescription>
                    Policy document attached to the latest submission of this application.
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-5">
                  {fileUrl ? (
                    <div className="space-y-3">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-lg border p-3.5 bg-muted/20">
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">
                            {fileName || "Approved Policy Document"}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {app.policyDocumentSource
                              ? "Uploaded with this repository application"
                              : "Inherited from the PSR-approved policy draft"}
                          </p>
                        </div>
                        <Button variant="outline" size="sm" asChild className="shrink-0">
                          <a href={fileUrl} target="_blank" rel="noopener noreferrer">
                            <Download className="mr-1.5 h-4 w-4" />
                            Open / Download
                          </a>
                        </Button>
                      </div>
                      {isPdf && (
                        <PdfViewer
                          url={fileUrl}
                          title={fileName || "Policy Document Preview"}
                          className="h-[520px]"
                        />
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      No document file attached.
                    </p>
                  )}
                </CardContent>
              </Card>
            }
          />
        </div>

        {/* Right Column: PSR Review Decision & Registry Publication Controls */}
        <aside className="space-y-6 lg:sticky lg:top-6">
          <Card className="border-border/60 shadow-xs">
            <CardHeader className="border-b bg-muted/20">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <CardTitle className="text-base">PSR Review Decision</CardTitle>
                  <CardDescription>
                    {app.status === "pending" ||
                    app.status === "resubmitted" ||
                    isEditingDecision
                      ? "Approve to register this policy in the official repository, or reject with feedback."
                      : "Review decision recorded for this application."}
                  </CardDescription>
                </div>
                {app.status !== "pending" &&
                  app.status !== "resubmitted" &&
                  !isEditingDecision && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 shrink-0 text-xs"
                    onClick={() => {
                      setReviewComments(app.reviewComments || "");
                      setIsEditingDecision(true);
                    }}
                  >
                    <Pencil className="mr-1.5 h-3.5 w-3.5" />
                    Edit
                  </Button>
                )}
              </div>
            </CardHeader>

            <CardContent className="pt-5 space-y-4">
              {app.status === "pending" ||
              app.status === "resubmitted" ||
              isEditingDecision ? (
                <>
                  {app.status === "resubmitted" && app.reviewComments?.trim() && (
                    <div className="rounded-lg border border-blue-200 bg-blue-50/70 dark:border-blue-900/50 dark:bg-blue-950/20 p-3 text-xs space-y-1">
                      <p className="font-semibold text-blue-900 dark:text-blue-200">
                        Previous Rejection Feedback
                      </p>
                      <p className="text-blue-800/90 dark:text-blue-300/90 whitespace-pre-wrap">
                        {app.reviewComments}
                      </p>
                    </div>
                  )}
                  <div className="space-y-2">
                    <Label htmlFor="review-comments">
                      Review Comments{" "}
                      <span className="text-xs text-muted-foreground">
                        (required if rejecting)
                      </span>
                    </Label>
                    <Textarea
                      id="review-comments"
                      placeholder="Add approval notes or reasons for rejection..."
                      value={reviewComments}
                      onChange={(e) => setReviewComments(e.target.value)}
                      className="min-h-[120px] resize-y"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-3 rounded-lg border bg-muted/20 p-3">
                    <div className="space-y-0.5">
                      <Label
                        htmlFor="publish-immediately"
                        className="text-xs font-semibold cursor-pointer"
                      >
                        Publish immediately upon approval
                      </Label>
                      <p className="text-[11px] text-muted-foreground">
                        Make this policy visible in the Policy Repository right away.
                      </p>
                    </div>
                    <Switch
                      id="publish-immediately"
                      checked={publishImmediately}
                      onCheckedChange={setPublishImmediately}
                    />
                  </div>

                  <div className="flex flex-col gap-2 pt-1">
                    <Button
                      className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
                      disabled={reviewMutation.isPending}
                      onClick={() => handleDecision("approved")}
                    >
                      {reviewMutation.isPending ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="mr-2 h-4 w-4" />
                      )}
                      {app.status === "approved"
                        ? "Update Approval"
                        : "Approve & Register Policy"}
                    </Button>
                    <Button
                      variant="destructive"
                      className="w-full"
                      disabled={reviewMutation.isPending}
                      onClick={() => handleDecision("rejected")}
                    >
                      {reviewMutation.isPending ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <XCircle className="mr-2 h-4 w-4" />
                      )}
                      {app.status === "approved"
                        ? "Revoke & Reject Application"
                        : "Reject Application"}
                    </Button>
                    {isEditingDecision && (
                      <Button
                        type="button"
                        variant="ghost"
                        className="w-full"
                        disabled={reviewMutation.isPending}
                        onClick={() => setIsEditingDecision(false)}
                      >
                        Cancel
                      </Button>
                    )}
                  </div>
                </>
              ) : (
                <div className="space-y-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Status</span>
                    <StatusBadge status={app.status} />
                  </div>
                  {app.reviewedByName && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-muted-foreground">Reviewed By</span>
                      <span className="font-medium text-right">
                        {app.reviewedByName}
                      </span>
                    </div>
                  )}
                  {app.reviewedAt && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-muted-foreground">Reviewed At</span>
                      <span className="text-xs">
                        {new Date(app.reviewedAt).toLocaleString()}
                      </span>
                    </div>
                  )}
                  {app.registeredPolicySerial && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-muted-foreground">Serial Number</span>
                      <span className="font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                        {app.registeredPolicySerial}
                      </span>
                    </div>
                  )}
                  <Separator />
                  <div className="space-y-1">
                    <span className="text-xs font-medium text-muted-foreground">
                      Review Comments
                    </span>
                    <div className="rounded-lg border bg-muted/20 p-3 text-xs text-foreground whitespace-pre-wrap">
                      {app.reviewComments?.trim()
                        ? app.reviewComments
                        : "No comments provided."}
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Registry & Publication Controls (when registered) */}
          {policy && (
            <Card className="border-border/60 shadow-xs">
              <CardHeader className="border-b bg-muted/20 flex flex-row items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">Publication Control</CardTitle>
                  <CardDescription className="text-xs">
                    Manage live visibility in the repository.
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    variant="outline"
                    className={cn(
                      "text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full",
                      policy.publishStatus
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-amber-200 bg-amber-50 text-amber-700",
                    )}
                  >
                    {policy.publishStatus ? "Published" : "Unpublished"}
                  </Badge>
                  {canPublishVersion && (
                    <Switch
                      checked={Boolean(policy.publishStatus)}
                      disabled={togglePublishMutation.isPending}
                      onCheckedChange={(checked) => {
                        togglePublishMutation.mutate(
                          { publishStatus: checked },
                          {
                            onSuccess: () => {
                              toast.success(
                                checked
                                  ? "Policy document is now published and live in the official registry."
                                  : "Policy document has been unpublished from the public registry.",
                              );
                              void refetchPolicy();
                            },
                            onError: (err: any) => {
                              toast.error(
                                err?.message ||
                                  "Failed to update policy publication status.",
                              );
                            },
                          },
                        );
                      }}
                    />
                  )}
                </div>
              </CardHeader>
              <CardContent className="pt-4 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Serial Number</span>
                  <span className="font-mono font-semibold">
                    {policy.serialNumber}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Active Version</span>
                  <span className="font-mono font-semibold">
                    {formatVersionBadge(policy.versionCode)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Operational Period</span>
                  <span className="font-medium">
                    {policy.operationalPeriod || "—"}
                  </span>
                </div>
                {canDeleteRegistry && (
                  <>
                    <Separator />
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full justify-center h-9 text-xs font-semibold rounded-xl gap-1.5 border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                      onClick={() => setShowDeleteDialog(true)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete Policy Entry
                    </Button>
                  </>
                )}
              </CardContent>
            </Card>
          )}
        </aside>
      </div>

      {policy && (
        <>
          <ConfirmDialog
            open={showDeleteDialog}
            onOpenChange={setShowDeleteDialog}
            title="Delete registered policy"
            description={`Are you sure you want to delete "${policy.title}"? The source draft will be reactivated and can be re-registered.`}
            confirmLabel="Delete"
            variant="danger"
            loading={deleteMutation.isPending}
            onConfirm={handleDeletePolicy}
          />

          <PublishVersionDialog
            open={showPublishVersionDialog}
            onOpenChange={setShowPublishVersionDialog}
            policyId={policy.id}
            currentVersionCode={policy.versionCode}
            currentSerialNumber={policy.serialNumber}
            policyTitle={policy.title}
          />

          <ConfirmDialog
            open={Boolean(revertTargetVersion)}
            onOpenChange={(open) => !open && setRevertTargetVersion(null)}
            title="Restore Policy Version"
            description={`Are you sure you want to restore Version ${formatVersionBadge(revertTargetVersion?.version)} as the active official policy?`}
            confirmLabel="Restore Version"
            loading={revertMutation.isPending}
            onConfirm={handleRevertVersion}
          />
        </>
      )}
    </PageContainer>
  );
}
