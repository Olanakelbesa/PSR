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
  Globe,
  History,
  Layers,
  Lock,
  RefreshCw,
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
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  mapPolicyRepositoryDetail,
  usePolicyRepositoryDetail,
  useRepositoryApplication,
  useWithdrawRepositoryApplication,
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

export default function MyRepositoryApplicationDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params?.id ?? "";

  const { data: res, isLoading, isError } = useRepositoryApplication(id);
  const app = res?.data ?? null;

  const registeredPolicyId = app?.registeredPolicy ?? null;
  const { data: policyRes } = usePolicyRepositoryDetail(registeredPolicyId);
  const policy = policyRes?.data ? mapPolicyRepositoryDetail(policyRes.data) : null;

  const withdrawMutation = useWithdrawRepositoryApplication();
  const [showWithdrawDialog, setShowWithdrawDialog] = useState(false);

  const handleWithdraw = async () => {
    if (!app) return;
    try {
      await withdrawMutation.mutateAsync(app.id);
      toast.success("Repository application withdrawn.");
      setShowWithdrawDialog(false);
      router.push("/policies/repository/applications");
    } catch (err: any) {
      toast.error(err?.message || "Failed to withdraw application.");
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
            <Link href="/policies/repository/applications">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to My Applications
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
      description="View your repository application metadata, submitted document, and PSR review status."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" asChild className="rounded-xl h-9">
            <Link href="/policies/repository/applications">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Applications
            </Link>
          </Button>
          <Button variant="outline" size="sm" asChild className="rounded-xl h-9">
            <Link href={`/policies/drafts/my-drafts/${app.sourceDraft}`}>
              <ExternalLink className="mr-2 h-4 w-4" />
              View Source Draft
            </Link>
          </Button>
          {app.status === "rejected" && (
            <Button size="sm" asChild className="rounded-xl h-9">
              <Link href={`/policies/repository/applications/${app.id}/resubmit`}>
                <RefreshCw className="mr-2 h-4 w-4" />
                Resubmit Application
              </Link>
            </Button>
          )}
          {app.registeredPolicy && (
            <Button size="sm" asChild className="rounded-xl h-9">
              <Link href={`/policies/repository/${app.registeredPolicy}`}>
                <ShieldCheck className="mr-2 h-4 w-4" />
                Browse in Repository
              </Link>
            </Button>
          )}
        </div>
      }
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] items-start">
        {/* Left Column: Tabbed Application View */}
        <div className="min-w-0">
          <ApplicationDetailTabs
            application={app}
            hasDocument={Boolean(fileUrl)}
            resubmitHref={`/policies/repository/applications/${app.id}/resubmit`}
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
                          : "No additional notes were provided."}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {policy && (
                  <Card className="border-border/60 shadow-xs">
                    <CardHeader className="border-b bg-muted/20 flex flex-row items-center gap-2">
                      <History className="h-4 w-4 text-primary" />
                      <div>
                        <CardTitle className="text-base">
                          Registered Policy Versions
                        </CardTitle>
                        <CardDescription>
                          Published versions for this policy in the repository.
                        </CardDescription>
                      </div>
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
                                  "rounded-xl border p-4 space-y-2",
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
                                </div>
                                {ver.summaryOfChanges && (
                                  <p className="text-xs text-muted-foreground">
                                    {ver.summaryOfChanges}
                                  </p>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="text-xs text-muted-foreground">
                          No registered version history recorded yet.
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
                    Current policy file submitted with this repository application.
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

        {/* Right Column: PSR Review Status & Publication Summary */}
        <aside className="space-y-6 lg:sticky lg:top-6">
          <Card className="border-border/60 shadow-xs">
            <CardHeader className="border-b bg-muted/20">
              <CardTitle className="text-base">PSR Review Status</CardTitle>
              <CardDescription>
                {app.status === "pending" || app.status === "resubmitted"
                  ? "Your application is awaiting PSR review."
                  : "Review decision recorded for your application."}
              </CardDescription>
            </CardHeader>

            <CardContent className="pt-5 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Status</span>
                <StatusBadge status={app.status} />
              </div>

              {app.latestVersionNumber && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Version</span>
                  <span className="font-mono text-xs font-semibold">
                    {app.latestVersionNumber} (#{app.submissionCount ?? 1})
                  </span>
                </div>
              )}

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
                    : app.status === "pending" || app.status === "resubmitted"
                      ? "No review comments yet."
                      : "No comments provided."}
                </div>
              </div>

              {app.status === "rejected" && (
                <>
                  <Separator />
                  <Button
                    size="sm"
                    asChild
                    className="w-full justify-center h-9 text-xs font-semibold rounded-xl gap-1.5"
                  >
                    <Link
                      href={`/policies/repository/applications/${app.id}/resubmit`}
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Revise & Resubmit Application
                    </Link>
                  </Button>
                </>
              )}

              {(app.status === "pending" || app.status === "resubmitted") && (
                <>
                  <Separator />
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full justify-center h-9 text-xs font-semibold rounded-xl gap-1.5 border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                    onClick={() => setShowWithdrawDialog(true)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Withdraw Application
                  </Button>
                </>
              )}
            </CardContent>
          </Card>

          {policy && (
            <Card className="border-border/60 shadow-xs">
              <CardHeader className="border-b bg-muted/20 flex flex-row items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">Registry Status</CardTitle>
                  <CardDescription className="text-xs">
                    Current repository publication details.
                  </CardDescription>
                </div>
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
              </CardContent>
            </Card>
          )}
        </aside>
      </div>

      <ConfirmDialog
        open={showWithdrawDialog}
        onOpenChange={setShowWithdrawDialog}
        title="Withdraw Repository Application"
        description={`Are you sure you want to withdraw your repository application for "${app.draftTitle}"?`}
        confirmLabel="Withdraw"
        variant="danger"
        loading={withdrawMutation.isPending}
        onConfirm={handleWithdraw}
      />
    </PageContainer>
  );
}
