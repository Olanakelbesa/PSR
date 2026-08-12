"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Globe,
  Lock,
  Shield,
  Download,
  ExternalLink,
  Loader2,
  MessageSquare,
  Pencil,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { PageContainer } from "@/components/layout";
import { cn } from "@/lib/utils";
import { downloadRemoteFile, extractFileName } from "@/lib/utils/resolve-file-url";
import { tokenStorage } from "@/lib/axios";

import { DraftTabs } from "@/components/policies/drafts/draft-tabs";
import {
  mapPolicyRepositoryDetail,
  usePolicyRepositoryDetail,
  useRecordPolicyDownload,
  useDeleteRegisteredPolicy,
} from "@/lib/queries/policy-repository";
import { ConfirmDialog } from "@/components/shared";
import { PERMISSIONS } from "@/lib/permissions";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import {
  getDocumentFeedbacks,
  DocumentFeedbackItem,
} from "@/api/services/document-feedback.service";

const ACCESS_CONFIG: Record<
  string,
  { icon: typeof Globe; label: string; className: string }
> = {
  public: {
    icon: Globe,
    label: "Public",
    className: "border-green-200 bg-green-50 text-green-700 dark:border-green-800 dark:bg-green-950/40 dark:text-green-300",
  },
  restricted: {
    icon: Lock,
    label: "Restricted",
    className: "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
  },
  confidential: {
    icon: Shield,
    label: "Confidential",
    className: "border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300",
  },
};

function formatDisplayDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return iso;
  }
}

export default function RegisteredPolicyDetailPage() {
  const router = useRouter();
  const params = useParams();
  const rawId = params?.id;
  const id = Array.isArray(rawId) ? rawId[0] : rawId ?? "";

  const { data: rawData, isLoading, isError, error } = usePolicyRepositoryDetail(id);
  const recordDownload = useRecordPolicyDownload();
  const deleteMutation = useDeleteRegisteredPolicy();
  const { user } = useCurrentUser();

  const canDelete = Boolean(user?.permissions?.includes(PERMISSIONS.POLICY_DELETE));

  const [isDownloading, setIsDownloading] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  // Reader Feedbacks State
  const [feedbacks, setFeedbacks] = useState<DocumentFeedbackItem[]>([]);
  const [loadingFeedbacks, setLoadingFeedbacks] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoadingFeedbacks(true);
    getDocumentFeedbacks({ document_id: String(id), document_source: "policy_repository" })
      .then((res) => setFeedbacks(res))
      .catch((err) => console.error("Failed to load policy feedback:", err))
      .finally(() => setLoadingFeedbacks(false));
  }, [id]);

  const policy = useMemo(() => {
    if (!rawData) return null;
    return mapPolicyRepositoryDetail(rawData);
  }, [rawData]);

  const handleDownload = useCallback(async () => {
    if (!policy) return;
    const targetUrl = policy.draftFile || policy.documentUrl;
    if (!targetUrl) {
      toast.error("No document file available for download.");
      return;
    }

    setIsDownloading(true);
    try {
      if (id) {
        try {
          await recordDownload.mutateAsync(id);
        } catch {
          // ignore tracking errors
        }
      }

      await downloadRemoteFile(targetUrl, extractFileName(targetUrl), {
        token: tokenStorage.get(),
      });
      toast.success("Document download started.");
    } catch {
      toast.error("Failed to download document.");
    } finally {
      setIsDownloading(false);
    }
  }, [policy, id, recordDownload]);

  const handleDelete = useCallback(async () => {
    if (!id) return;
    try {
      await deleteMutation.mutateAsync(id);
      toast.success("Policy deleted successfully.");
      router.push("/policies/repository");
    } catch {
      toast.error("Failed to delete policy.");
    }
  }, [id, deleteMutation, router]);

  if (isLoading) {
    return (
      <PageContainer title="Loading policy details…">
        <div className="space-y-6">
          <div className="h-48 animate-pulse rounded-xl bg-muted" />
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 h-96 animate-pulse rounded-xl bg-muted" />
            <div className="h-96 animate-pulse rounded-xl bg-muted" />
          </div>
        </div>
      </PageContainer>
    );
  }

  if (isError || !policy) {
    return (
      <PageContainer title="Policy not found">
        <div className="rounded-xl border border-dashed p-12 text-center">
          <Lock className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
          <h2 className="text-lg font-bold">Document not accessible</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {(error as Error)?.message ??
              "This policy does not exist or you do not have permission to view it."}
          </p>
          <Button variant="outline" size="sm" asChild className="mt-4">
            <Link href="/policies/repository">Back to registry</Link>
          </Button>
        </div>
      </PageContainer>
    );
  }

  const accessCfg =
    ACCESS_CONFIG[policy.accessLevel] ?? ACCESS_CONFIG.public;
  const AccessIcon = accessCfg.icon;
  const hasDocument = Boolean(policy.draftFile || policy.documentUrl);

  return (
    <PageContainer
      title={policy.title}
      description={`${policy.serialNumber || policy.versionCode} · ${policy.type}`}
      actions={
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            asChild
            className="border-primary/20 shadow-sm hover:bg-primary/5"
          >
            <Link href="/policies/repository">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to registry
            </Link>
          </Button>
          {hasDocument && (
            <Button
              size="sm"
              disabled={isDownloading}
              onClick={() => void handleDownload()}
            >
              {isDownloading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Download className="mr-2 h-4 w-4" />
              )}
              Download
            </Button>
          )}
          {canDelete && (
            <Button
              size="sm"
              variant="outline"
              className="border-red-200 text-red-600 shadow-sm hover:bg-red-50 hover:text-red-700"
              onClick={() => setShowDeleteDialog(true)}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Delete
            </Button>
          )}
        </div>
      }
    >
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-6">
          <DraftTabs draft={policy} mode="repository" />

          {/* Reader Feedback Card */}
          <Card className="border border-border/80 shadow-xs">
            <CardHeader className="border-b bg-muted/30 pb-3 flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <MessageSquare className="h-4.5 w-4.5 text-primary" />
                Public Reader Feedback & Comments ({feedbacks.length})
              </CardTitle>
              <Badge variant="outline" className="text-[10px] font-semibold">
                Public Reader Feedback
              </Badge>
            </CardHeader>
            <CardContent className="p-6">
              {loadingFeedbacks ? (
                <div className="py-8 text-center text-xs text-muted-foreground flex items-center justify-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  Loading reader feedback...
                </div>
              ) : feedbacks.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground border border-dashed rounded-xl p-4">
                  No public reader feedback submitted for this policy document yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {feedbacks.map((fb) => (
                    <div key={fb.id} className="p-4 rounded-2xl border border-border/50 bg-card/70 space-y-2 shadow-2xs hover:border-border transition-all text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <Avatar className="h-7 w-7 border border-border/50 shrink-0">
                            <AvatarFallback className="bg-primary/10 text-primary text-[10px] font-semibold">
                              {(fb.organization_name || fb.organizationName || "O").slice(0, 2).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <span className="text-xs font-semibold text-foreground leading-none block">
                              {fb.organization_name || fb.organizationName}
                            </span>
                            <p className="text-[11px] text-muted-foreground/80 mt-0.5">
                              <span className="font-medium text-foreground/70">Purpose: </span>
                              {fb.usage_purpose || fb.usagePurpose}
                            </p>
                          </div>
                        </div>
                        <span className="text-[10px] text-muted-foreground/70 font-mono shrink-0">
                          {fb.submitted_at ? new Date(fb.submitted_at).toLocaleDateString() : ""}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-foreground/85 leading-relaxed font-normal pt-1.5 border-t border-border/30">
                        {fb.feedback}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <aside className="space-y-6 text-sm lg:sticky lg:top-20">
          <Card className="border-primary/20 shadow-sm">
            <CardHeader className="border-b bg-primary/5 pb-3 text-left">
              <CardTitle className="text-sm font-semibold uppercase tracking-wider text-primary">
                Publication status
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
              <div className="flex items-center justify-between">
                <span className="font-medium text-muted-foreground">
                  Status
                </span>
                <Badge
                  className={cn(
                    "text-[10px] font-bold uppercase",
                    policy.publishStatus
                      ? "border-green-200 bg-green-100 text-green-700 hover:bg-green-100"
                      : "border-amber-200 bg-amber-100 text-amber-700 hover:bg-amber-100",
                  )}
                >
                  {policy.publishStatusLabel}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-medium text-muted-foreground">
                  Access level
                </span>
                <Badge
                  variant="outline"
                  className={cn(
                    "flex items-center gap-1 text-[10px] font-bold uppercase",
                    accessCfg.className,
                  )}
                >
                  <AccessIcon className="h-3 w-3" />
                  {policy.accessLevelLabel}
                </Badge>
              </div>
              <Separator />
              <div className="space-y-2 text-xs font-medium text-muted-foreground">
                <div className="flex justify-between">
                  <span>Effective</span>
                  <span className="font-semibold text-foreground">
                    {formatDisplayDate(policy.effectiveDate)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Next review</span>
                  <span className="font-semibold text-amber-600">
                    {formatDisplayDate(policy.nextReviewDate)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Period</span>
                  <span className="font-semibold text-foreground">
                    {policy.operationalPeriod || "—"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Downloads</span>
                  <span className="font-semibold tabular-nums text-foreground">
                    {policy.downloadCount ?? 0}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-primary/10 shadow-sm">
            <CardHeader className="border-b bg-muted/30 pb-3 text-left">
              <CardTitle className="text-sm font-semibold">
                Quick actions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 pt-3">
              <Button
                variant="ghost"
                size="sm"
                className="h-9 w-full justify-start text-sm"
                asChild
              >
                <Link href={`/policies/repository/${policy.id}/edit`}>
                  <Pencil className="mr-2 h-4 w-4 text-muted-foreground" />
                  Edit registry entry
                </Link>
              </Button>
              {hasDocument ? (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-9 w-full justify-start text-sm"
                  disabled={isDownloading}
                  onClick={() => void handleDownload()}
                >
                  {isDownloading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin text-muted-foreground" />
                  ) : (
                    <Download className="mr-2 h-4 w-4 text-muted-foreground" />
                  )}
                  Download document
                </Button>
              ) : (
                <p className="px-2 py-1 text-xs text-muted-foreground">
                  No document file attached.
                </p>
              )}
              {policy.sourceDraft && (
                <div className="flex items-start gap-2 px-2 py-1 text-xs text-muted-foreground">
                  <ExternalLink className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    Source draft:{" "}
                    <span className="font-medium text-foreground">
                      {policy.sourceDraft}
                    </span>
                  </span>
                </div>
              )}
            </CardContent>
          </Card>
        </aside>
      </div>

      <ConfirmDialog
        open={showDeleteDialog}
        onOpenChange={setShowDeleteDialog}
        title="Delete Registered Policy"
        description={`Are you sure you want to delete "${policy.title}"? This action cannot be undone.`}
        confirmText="Delete"
        destructive
        isPending={deleteMutation.isPending}
        onConfirm={handleDelete}
      />
    </PageContainer>
  );
}
