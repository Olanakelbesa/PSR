"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Award,
  BookOpen,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  EyeOff,
  FileCode2,
  FileText,
  FolderOpen,
  Globe,
  Layers,
  Link2,
  Loader2,
  Lock,
  Maximize2,
  MessageSquare,
  Paperclip,
  Pencil,
  Shield,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
  TrendingUp,
  User,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";

import { DetailLayout, PageContainer } from "@/components/layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { PdfViewer } from "@/components/shared/pdf-viewer";
import { WordViewer } from "@/components/shared/word-viewer";
import { PdfViewerDialog } from "@/components/shared/pdf-viewer-dialog";
import { ConfirmDialog } from "@/components/shared";
import { cn } from "@/lib/utils";
import {
  downloadRemoteFile,
  extractFileName,
  openRemoteFile,
  resolveFileUrl,
} from "@/lib/utils/resolve-file-url";
import { getConceptNoteAttachmentKind } from "@/lib/utils/concept-note-attachments";
import { tokenStorage } from "@/lib/axios";
import {
  mapPolicyRepositoryDetail,
  usePolicyRepositoryDetail,
  useRecordPolicyDownload,
  useDeleteRegisteredPolicy,
  type PolicyRepositoryViewModel,
} from "@/lib/queries/policy-repository";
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
    className:
      "border-emerald-200/80 bg-emerald-500/10 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300",
  },
  restricted: {
    icon: Lock,
    label: "Restricted",
    className:
      "border-amber-200/80 bg-amber-500/10 text-amber-700 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
  },
  confidential: {
    icon: Shield,
    label: "Confidential",
    className:
      "border-rose-200/80 bg-rose-500/10 text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300",
  },
};

function formatDisplayDate(iso?: string | null): string {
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

function formatVersionBadge(versionCode?: string | null): string {
  if (!versionCode) return "v1.0";
  const match = versionCode.match(/_V?([0-9]+(?:\.[0-9]+)?)$/i);
  if (match) {
    return `v${match[1]}`;
  }
  if (versionCode.toLowerCase().startsWith("v")) {
    return versionCode;
  }
  if (/^[0-9]+(\.[0-9]+)?$/.test(versionCode)) {
    return `v${versionCode}`;
  }
  return versionCode;
}

function formatExecutiveSummaryParagraphs(text?: string | null): string[] {
  if (!text) return [];
  // Normalize Windows / Mac line endings
  const clean = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  // Split on double line breaks (true paragraphs)
  const rawParagraphs = clean.split(/\n{2,}/);
  return rawParagraphs
    .map((para) => para.replace(/\n+/g, " ").trim())
    .filter(Boolean);
}

function getInitials(name?: string | null): string {
  if (!name) return "U";
  const parts = name.trim().split(" ");
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

function EmbeddedViewer({ url, title }: { url: string; title: string }) {
  if (!url) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed py-16 text-center bg-card">
        <FileText className="mb-3 h-10 w-10 text-muted-foreground/40" />
        <p className="font-medium text-muted-foreground text-sm">
          No document file attached for preview
        </p>
      </div>
    );
  }

  const resolvedUrl = resolveFileUrl(url) || url;
  const kind = getConceptNoteAttachmentKind(resolvedUrl);

  if (kind === "pdf") {
    return (
      <div className="overflow-hidden rounded-2xl border border-primary/20 shadow-xs bg-card">
        <PdfViewer url={resolvedUrl} title={title} className="h-[650px] w-full" />
      </div>
    );
  }

  if (kind === "word") {
    return (
      <div className="overflow-hidden rounded-2xl border border-primary/20 bg-[#ededed] dark:bg-muted/30 shadow-xs">
        <WordViewer url={resolvedUrl} title={title} className="h-[650px] w-full" />
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border bg-card p-12 text-center shadow-xs">
      <FileText className="h-10 w-10 text-primary" />
      <div>
        <p className="font-semibold text-foreground text-sm">{title}</p>
        <p className="text-xs text-muted-foreground mt-1">
          This document format cannot be embedded directly in the browser preview.
        </p>
      </div>
      <div className="flex gap-2">
        <Button asChild variant="outline" size="sm">
          <a href={resolvedUrl} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="mr-2 h-4 w-4" /> Open File
          </a>
        </Button>
        <Button asChild size="sm">
          <a href={resolvedUrl} download>
            <Download className="mr-2 h-4 w-4" /> Download
          </a>
        </Button>
      </div>
    </div>
  );
}

function LoadingState() {
  return (
    <PageContainer
      title="Policy Repository"
      description="Loading registered policy document details..."
    >
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <Skeleton className="h-40 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl" />
          <Skeleton className="h-48 rounded-2xl" />
        </div>
        <div className="space-y-6">
          <Skeleton className="h-56 rounded-2xl" />
          <Skeleton className="h-52 rounded-2xl" />
        </div>
      </div>
    </PageContainer>
  );
}

function NotFoundState() {
  return (
    <PageContainer title="Policy Not Found">
      <div className="py-16 text-center">
        <BookOpen className="mx-auto mb-4 h-12 w-12 text-slate-300 dark:text-slate-600" />
        <h3 className="text-base font-bold text-foreground">
          Policy Document Not Found
        </h3>
        <p className="mt-1 text-xs text-muted-foreground">
          The requested policy record does not exist or has been archived.
        </p>
        <Button asChild className="mt-6">
          <Link href="/policies/repository">Back to Repository</Link>
        </Button>
      </div>
    </PageContainer>
  );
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
  const [openingFile, setOpeningFile] = useState(false);
  const [copiedRef, setCopiedRef] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  // Full-screen Dialog Preview State
  const [previewDialogOpen, setPreviewDialogOpen] = useState(false);

  // Reader Feedbacks State
  const [feedbacks, setFeedbacks] = useState<DocumentFeedbackItem[]>([]);
  const [loadingFeedbacks, setLoadingFeedbacks] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoadingFeedbacks(true);
    getDocumentFeedbacks({
      document_id: String(id),
      document_source: "policy_repository",
    })
      .then((res) => setFeedbacks(res))
      .catch((err) => console.error("Failed to load policy feedback:", err))
      .finally(() => setLoadingFeedbacks(false));
  }, [id]);

  const policy = useMemo(() => {
    if (!rawData) return null;
    return mapPolicyRepositoryDetail(rawData);
  }, [rawData]);

  const referenceNumber = useMemo(() => {
    if (!policy) return "";
    return (
      policy.serialNumber ||
      policy.versionCode ||
      `MOH-POL-${policy.id}`
    );
  }, [policy]);

  const handleCopyRef = useCallback((refText: string) => {
    if (!refText) return;
    navigator.clipboard.writeText(refText);
    setCopiedRef(true);
    toast.success("Policy serial / reference copied to clipboard!");
    setTimeout(() => setCopiedRef(false), 2000);
  }, []);

  const handleOpenFile = useCallback(async (filePath?: string | null) => {
    if (!filePath) {
      toast.error("No document file available.");
      return;
    }

    setOpeningFile(true);
    try {
      await openRemoteFile(filePath, { token: tokenStorage.get() });
    } catch {
      toast.error("Failed to open file in browser.");
    } finally {
      setOpeningFile(false);
    }
  }, []);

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
    return <LoadingState />;
  }

  if (isError || !policy) {
    return <NotFoundState />;
  }

  const accessCfg = ACCESS_CONFIG[policy.accessLevel] ?? ACCESS_CONFIG.public;
  const AccessIcon = accessCfg.icon;
  const documentFileUrl = policy.draftFile || policy.documentUrl;
  const hasDocument = Boolean(documentFileUrl);

  return (
    <DetailLayout
      title={policy.title}
      description={
        <div className="flex flex-wrap items-center gap-2 mt-1">
          <span className="text-xs font-semibold text-muted-foreground">
            Reference:
          </span>
          <button
            type="button"
            onClick={() => handleCopyRef(referenceNumber)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-muted/60 hover:bg-muted font-mono text-xs font-bold text-foreground border border-border/60 transition-all duration-200 group cursor-pointer shadow-2xs hover:border-primary/40 active:scale-95"
            title="Click to copy reference number"
          >
            <span>{referenceNumber}</span>
            {copiedRef ? (
              <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary shrink-0 transition-colors" />
            )}
          </button>

          {/* Access Level Badge */}
          <Badge
            variant="outline"
            className={cn(
              "text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full gap-1",
              accessCfg.className,
            )}
          >
            <AccessIcon className="h-3 w-3 shrink-0" />
            {policy.accessLevelLabel}
          </Badge>

          {/* Document Type Badge */}
          <Badge
            variant="outline"
            className="bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-200/80 dark:border-indigo-800 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full gap-1"
          >
            <FileText className="h-3 w-3 text-indigo-500 shrink-0" />
            {policy.type}
          </Badge>

          {/* Publication Status Badge */}
          {policy.publishStatus ? (
            <Badge
              variant="outline"
              className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-300 text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 gap-1"
            >
              <Globe className="h-3 w-3 text-emerald-600" />
              Published in Repo
            </Badge>
          ) : (
            <Badge
              variant="outline"
              className="bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border-amber-300 text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 gap-1"
            >
              <EyeOff className="h-3 w-3 text-amber-600" />
              Unpublished / Draft
            </Badge>
          )}

          {/* Version Badge */}
          <Badge
            variant="secondary"
            className="bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 border border-border/50"
          >
            {formatVersionBadge(policy.versionCode)}
          </Badge>

          {/* Download Count Badge */}
          <Badge
            variant="secondary"
            className="bg-primary/10 text-primary text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 border border-primary/20"
          >
            {policy.downloadCount ?? 0} Downloads
          </Badge>
        </div>
      }
      actions={
        <div className="flex items-center gap-2">
          <Button asChild size="sm" className="bg-primary text-white shadow-xs">
            <Link href={`/policies/repository/${policy.id}/edit`}>
              <Pencil className="mr-2 h-4 w-4" />
              Edit Registry Entry
            </Link>
          </Button>

          {hasDocument && (
            <Button
              size="sm"
              variant="outline"
              disabled={isDownloading}
              onClick={() => void handleDownload()}
              className="border-primary/20 shadow-xs hover:bg-primary/5 font-semibold text-xs"
            >
              {isDownloading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Download className="mr-2 h-4 w-4 text-primary" />
              )}
              Download Document
            </Button>
          )}

          {canDelete && (
            <Button
              size="sm"
              variant="outline"
              className="border-red-200 text-red-600 shadow-xs hover:bg-red-50 hover:text-red-700"
              onClick={() => setShowDeleteDialog(true)}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Delete
            </Button>
          )}

          <Button asChild variant="outline" size="sm" className="shadow-xs">
            <Link href="/policies/repository">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Registry
            </Link>
          </Button>
        </div>
      }
      sidebar={
        <>
          {/* Policy Specifications Card */}
          <Card className="border border-muted-foreground/15 shadow-sm">
            <CardHeader className="border-b bg-slate-50/80 dark:bg-slate-900/40 pb-3">
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                Registry Specifications
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-5 space-y-4 text-sm">
              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-muted-foreground font-medium text-xs">
                  Serial Number
                </span>
                <span className="font-mono font-bold text-slate-800 dark:text-slate-200 text-xs">
                  {policy.serialNumber || referenceNumber}
                </span>
              </div>

              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-muted-foreground font-medium text-xs">
                  Publication Status
                </span>
                <Badge
                  className={cn(
                    "text-[10px] font-bold uppercase shadow-none",
                    policy.publishStatus
                      ? "bg-emerald-500/10 text-emerald-600 border-emerald-300 dark:text-emerald-400"
                      : "bg-amber-500/10 text-amber-600 border-amber-300",
                  )}
                  variant="outline"
                >
                  {policy.publishStatusLabel}
                </Badge>
              </div>

              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-muted-foreground font-medium text-xs">
                  Access Level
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

              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-muted-foreground font-medium text-xs">
                  Document Type
                </span>
                <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs">
                  {policy.type}
                </span>
              </div>

              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-muted-foreground font-medium text-xs">
                  Version
                </span>
                <div className="flex items-center gap-1.5">
                  <Badge
                    variant="secondary"
                    className="bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 font-bold text-[10px] px-2.5"
                  >
                    {formatVersionBadge(policy.versionCode)}
                  </Badge>
                  {policy.versionCode && policy.versionCode !== formatVersionBadge(policy.versionCode) && (
                    <span className="font-mono text-[10px] text-muted-foreground">
                      ({policy.versionCode})
                    </span>
                  )}
                </div>
              </div>

              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-muted-foreground font-medium text-xs">
                  Total Downloads
                </span>
                <span className="font-bold tabular-nums text-primary text-xs">
                  {policy.downloadCount ?? 0}
                </span>
              </div>

              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-muted-foreground font-medium text-xs">
                  Effective Date
                </span>
                <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs">
                  {formatDisplayDate(policy.effectiveDate)}
                </span>
              </div>

              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-muted-foreground font-medium text-xs">
                  Next Review Date
                </span>
                <span className="font-bold text-amber-600 dark:text-amber-400 text-xs">
                  {formatDisplayDate(policy.nextReviewDate)}
                </span>
              </div>

              <div className="flex justify-between items-center py-2">
                <span className="text-muted-foreground font-medium text-xs">
                  Operational Period
                </span>
                <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs">
                  {policy.operationalPeriod || "—"}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Quick Document Download Card */}
          <Card className="border border-primary/20 bg-primary/5 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-bold flex items-center gap-2 text-primary">
                <Download className="h-4 w-4" />
                Quick Document Download
              </CardTitle>
              <CardDescription className="text-xs">
                Download the official registered policy document.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-2 space-y-2">
              {hasDocument ? (
                <Button
                  type="button"
                  className="w-full shadow-xs gap-2 font-bold text-xs uppercase tracking-wider"
                  disabled={isDownloading}
                  onClick={() => void handleDownload()}
                >
                  {isDownloading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4" />
                  )}
                  Download Official Document
                </Button>
              ) : (
                <Button
                  type="button"
                  disabled
                  className="w-full shadow-xs gap-2 font-bold text-xs uppercase tracking-wider"
                >
                  No Document Available
                </Button>
              )}
            </CardContent>
          </Card>
        </>
      }
    >
      {/* Main Content Tabs */}
      <Tabs defaultValue="preview" className="w-full">
        <TabsList className="w-full flex flex-wrap sm:flex-nowrap justify-start h-auto sm:h-11 bg-muted/60 p-1 border border-border/50 rounded-xl gap-1 overflow-x-auto">
          <TabsTrigger
            value="preview"
            className="gap-2 text-xs font-semibold px-3 sm:px-4 py-2 sm:py-0 rounded-lg shrink-0"
          >
            <FolderOpen className="h-3.5 w-3.5" />
            Document Preview
          </TabsTrigger>
          <TabsTrigger
            value="overview"
            className="gap-2 text-xs font-semibold px-3 sm:px-4 py-2 sm:py-0 rounded-lg shrink-0"
          >
            <FileText className="h-3.5 w-3.5" />
            Executive Summary & Scope
          </TabsTrigger>
          <TabsTrigger
            value="feedback"
            className="gap-2 text-xs font-semibold px-3 sm:px-4 py-2 sm:py-0 rounded-lg shrink-0"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Public Feedback
            {feedbacks.length > 0 && (
              <Badge
                variant="secondary"
                className="ml-1 text-[9px] px-1.5 py-0 font-bold"
              >
                {feedbacks.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger
            value="versions"
            className="gap-2 text-xs font-semibold px-3 sm:px-4 py-2 sm:py-0 rounded-lg shrink-0"
          >
            <Clock className="h-3.5 w-3.5" />
            Version History
          </TabsTrigger>
        </TabsList>

        {/* ── Tab 1: Document Preview ────────────────────────────────────────── */}
        <TabsContent value="preview" className="pt-5 space-y-6">
          <Card className="border border-muted-foreground/15 shadow-sm overflow-hidden">
            <CardHeader className="pb-3 border-b bg-slate-50/70 dark:bg-slate-900/40">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base font-bold text-slate-800 dark:text-slate-200">
                    <FileText className="h-5 w-5 text-primary" />
                    Interactive Document Reader
                  </CardTitle>
                  <CardDescription className="text-xs">
                    View official registered document, policies, frameworks, or guidelines.
                  </CardDescription>
                </div>
                {hasDocument && (
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setPreviewDialogOpen(true)}
                      className="h-8 gap-1.5 text-xs font-semibold rounded-lg shadow-2xs"
                    >
                      <Maximize2 className="h-3.5 w-3.5 text-primary" />
                      Fullscreen
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={openingFile}
                      onClick={() => void handleOpenFile(documentFileUrl)}
                      className="h-8 gap-1.5 text-xs font-semibold rounded-lg shadow-2xs"
                    >
                      {openingFile ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <ExternalLink className="h-3.5 w-3.5 text-primary" />
                      )}
                      Open in New Tab
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      disabled={isDownloading}
                      onClick={() => void handleDownload()}
                      className="h-8 gap-1.5 text-xs font-bold rounded-lg shadow-2xs bg-primary text-white"
                    >
                      {isDownloading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Download className="h-3.5 w-3.5" />
                      )}
                      Download
                    </Button>
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent className="p-4 sm:p-6">
              <EmbeddedViewer
                url={documentFileUrl || ""}
                title={policy.documentFileName || policy.title}
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Tab 2: Executive Summary & Scope ──────────────────────────────── */}
        <TabsContent value="overview" className="pt-5 space-y-6">
          <Card className="border border-muted-foreground/15 shadow-sm">
            <CardHeader className="pb-3 border-b bg-slate-50/50 dark:bg-slate-900/30">
              <CardTitle className="text-base font-bold flex items-center gap-2 text-foreground">
                <FileText className="h-4.5 w-4.5 text-primary" />
                Policy Overview & Executive Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6 space-y-6 p-6 md:p-8">
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-2">
                  <Tag className="h-3.5 w-3.5" />
                  Executive Summary
                </h4>
                <div className="rounded-xl border border-border/50 bg-slate-50/50 dark:bg-slate-900/20 p-5 sm:p-6 text-sm leading-relaxed text-slate-700 dark:text-slate-300 w-full max-w-none overflow-hidden space-y-4">
                  {policy.executiveSummary ? (
                    policy.executiveSummary.includes("<") &&
                    policy.executiveSummary.includes(">") ? (
                      <div
                        className="prose prose-sm dark:prose-invert max-w-none w-full text-slate-700 dark:text-slate-300 leading-relaxed"
                        dangerouslySetInnerHTML={{
                          __html: policy.executiveSummary,
                        }}
                      />
                    ) : (
                      formatExecutiveSummaryParagraphs(policy.executiveSummary).map(
                        (para, idx) => (
                          <p
                            key={idx}
                            className="leading-relaxed text-sm text-slate-700 dark:text-slate-300 w-full break-words text-justify sm:text-left"
                          >
                            {para}
                          </p>
                        ),
                      )
                    )
                  ) : (
                    <p className="text-muted-foreground text-xs italic">
                      No executive summary provided.
                    </p>
                  )}
                </div>
              </div>

              {/* Classification & Thematic Alignment Section */}
              <div className="space-y-4 border-t pt-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  {policy.issueTypeName && (
                    <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 p-4 space-y-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                        <Tag className="h-3.5 w-3.5 text-primary" />
                        Issue Type
                      </p>
                      <div className="flex items-center gap-2 pt-1">
                        <Badge
                          variant="outline"
                          className="bg-primary/10 text-primary border-primary/20 font-bold text-xs"
                        >
                          {policy.issueTypeAcronym || "ISSUE"}
                        </Badge>
                        <span className="text-xs font-bold text-foreground">
                          {policy.issueTypeName}
                        </span>
                      </div>
                    </div>
                  )}

                  {policy.classificationName && (
                    <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 p-4 space-y-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                        <FileCode2 className="h-3.5 w-3.5 text-primary" />
                        Classification
                      </p>
                      <div className="flex items-center gap-2 pt-1">
                        {policy.classificationCode && (
                          <code className="rounded bg-muted px-2 py-0.5 text-[11px] font-mono font-extrabold text-primary">
                            {policy.classificationCode}
                          </code>
                        )}
                        <span className="text-xs font-bold text-foreground">
                          {policy.classificationName}
                        </span>
                      </div>
                    </div>
                  )}

                  {policy.thematicAreas && policy.thematicAreas.length > 0 && (
                    <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 p-4 space-y-2 sm:col-span-2">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 text-primary" />
                        Target Thematic Areas ({policy.thematicAreas.length})
                      </p>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {policy.thematicAreas.map((area, idx) => (
                          <Badge
                            key={idx}
                            variant="outline"
                            className="bg-primary/10 text-primary border-primary/20 font-semibold text-xs px-2.5 py-0.5"
                          >
                            {area}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Policy Milestones Timeline */}
              {policy.timeline && policy.timeline.length > 0 && (
                <div className="space-y-4 border-t pt-5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-2">
                    <Clock className="h-3.5 w-3.5" />
                    Policy Milestones Timeline
                  </h4>
                  <div className="grid gap-3 sm:grid-cols-3">
                    {policy.timeline.map((item, idx) => (
                      <div
                        key={idx}
                        className="p-4 rounded-xl border border-border/60 bg-card shadow-2xs space-y-1"
                      >
                        <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="h-4 w-4" />
                          <span>{item.label}</span>
                        </div>
                        <p className="text-xs text-muted-foreground font-medium">
                          {formatDisplayDate(item.date)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Tab 3: Public Reader Feedback ─────────────────────────────────── */}
        <TabsContent value="feedback" className="pt-5 space-y-6">
          <Card className="border border-muted-foreground/15 shadow-sm">
            <CardHeader className="pb-3 border-b bg-slate-50/50 dark:bg-slate-900/30 flex flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <MessageSquare className="h-4.5 w-4.5 text-primary" />
                  Public Reader Feedback ({feedbacks.length})
                </CardTitle>
                <CardDescription className="text-xs">
                  Public reviews and feedback comments submitted for this policy document.
                </CardDescription>
              </div>
              <Badge variant="outline" className="text-[10px] font-semibold">
                Public Reader Submissions
              </Badge>
            </CardHeader>
            <CardContent className="p-6 md:p-8">
              {loadingFeedbacks ? (
                <div className="py-12 text-center text-xs text-muted-foreground flex items-center justify-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  Loading feedback records...
                </div>
              ) : feedbacks.length === 0 ? (
                <div className="py-12 text-center text-xs text-muted-foreground border border-dashed rounded-2xl p-6">
                  <MessageSquare className="mx-auto mb-2 h-8 w-8 text-muted-foreground/40" />
                  No public feedback submitted for this policy document yet.
                </div>
              ) : (
                <div className="space-y-4">
                  {feedbacks.map((fb) => (
                    <div
                      key={fb.id}
                      className="p-5 rounded-2xl border border-border/60 bg-card space-y-3 shadow-2xs hover:border-primary/30 transition-all text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8 border border-primary/20">
                            <AvatarFallback className="bg-primary/10 text-primary font-bold text-xs">
                              {getInitials(fb.full_name || fb.reviewer_name)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-bold text-slate-900 dark:text-slate-100 text-xs">
                              {fb.full_name || fb.reviewer_name || "Public Reader"}
                            </p>
                            {fb.email && (
                              <p className="text-[11px] text-muted-foreground">
                                {fb.email}
                              </p>
                            )}
                          </div>
                        </div>
                        <span className="text-[11px] text-muted-foreground font-medium">
                          {formatDisplayDate(fb.created_at)}
                        </span>
                      </div>

                      {fb.rating && (
                        <div className="flex items-center gap-1">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <span
                              key={i}
                              className={cn(
                                "text-sm",
                                i < fb.rating!
                                  ? "text-amber-500"
                                  : "text-muted-foreground/30",
                              )}
                            >
                              ★
                            </span>
                          ))}
                          <span className="ml-1 text-[11px] font-bold text-muted-foreground">
                            ({fb.rating}/5)
                          </span>
                        </div>
                      )}

                      <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                        {fb.comments || fb.feedback || fb.message}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Tab 4: Version History ────────────────────────────────────────── */}
        <TabsContent value="versions" className="pt-5 space-y-6">
          <Card className="border border-muted-foreground/15 shadow-sm">
            <CardHeader className="pb-3 border-b bg-slate-50/50 dark:bg-slate-900/30">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <Clock className="h-4.5 w-4.5 text-primary" />
                Version History & Registry Revisions
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 md:p-8">
              <div className="relative border-l border-primary/20 pl-6 space-y-6 ml-3">
                <div className="relative">
                  <div className="absolute -left-[31px] top-1 h-3.5 w-3.5 rounded-full bg-primary ring-4 ring-primary/10" />
                  <div className="p-4 rounded-xl border border-border/60 bg-card space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Badge className="bg-primary text-white font-bold text-[10px]">
                          Current Version ({formatVersionBadge(policy.versionCode)})
                        </Badge>
                        {policy.versionCode && policy.versionCode !== formatVersionBadge(policy.versionCode) && (
                          <span className="font-mono text-[10px] text-muted-foreground">
                            {policy.versionCode}
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {formatDisplayDate(policy.effectiveDate)}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-foreground">
                      {policy.title}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Officially registered and archived in the Ministry Policy Repository.
                    </p>
                  </div>
                </div>

                {policy.versionHistory &&
                  policy.versionHistory.map((ver, idx) => (
                    <div key={idx} className="relative">
                      <div className="absolute -left-[31px] top-1 h-3.5 w-3.5 rounded-full bg-muted border-2 border-primary/40" />
                      <div className="p-4 rounded-xl border border-border/60 bg-card space-y-2">
                        <div className="flex items-center justify-between">
                          <Badge variant="secondary" className="font-semibold text-[10px]">
                            v{ver.version}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {formatDisplayDate(ver.date)}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {ver.description || "Revision update."}
                        </p>
                      </div>
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Full-screen PDF Preview Dialog */}
      {hasDocument && (
        <PdfViewerDialog
          url={resolveFileUrl(documentFileUrl) || documentFileUrl || ""}
          title={policy.documentFileName || policy.title}
          open={previewDialogOpen}
          onOpenChange={setPreviewDialogOpen}
        />
      )}

      {/* Delete Confirmation Dialog */}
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
    </DetailLayout>
  );
}
