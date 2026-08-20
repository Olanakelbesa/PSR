"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  Calendar,
  Check,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  FolderOpen,
  Globe,
  History,
  Layers,
  Loader2,
  Lock,
  Maximize2,
  MessageSquare,
  Pencil,
  Shield,
  Tag,
  Trash2,
  CheckSquare,
  GitBranch,
  Plus,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";

import { PageContainer } from "@/components/layout";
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
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { ConfirmDialog } from "@/components/shared";
import { ConceptNoteAttachmentViewer } from "@/components/policies/concept-notes/concept-note-attachment-viewer";
import { PublishVersionDialog } from "@/components/policies/repository/publish-version-dialog";
import { cn } from "@/lib/utils";
import {
  downloadRemoteFile,
  extractFileName,
  openRemoteFile,
  resolveFileUrl,
} from "@/lib/utils/resolve-file-url";
import { tokenStorage } from "@/lib/axios";
import {
  mapPolicyRepositoryDetail,
  usePolicyRepositoryDetail,
  useRecordPolicyDownload,
  useDeleteRegisteredPolicy,
  useRevertPolicyVersion,
  useTogglePolicyVersionVisibility,
  useTogglePolicyPublishStatus,
  type PolicyRepositoryViewModel,
} from "@/lib/queries/policy-repository";
import { PERMISSIONS } from "@/lib/permissions";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import {
  getDocumentFeedbacks,
  type DocumentFeedbackItem,
} from "@/api/services/document-feedback.service";

const ACCESS_CONFIG: Record<
  string,
  { icon: typeof Globe; label: string; className: string }
> = {
  public: {
    icon: Globe,
    label: "Public",
    className:
      "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300",
  },
  internal: {
    icon: Shield,
    label: "Internal",
    className:
      "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300",
  },
  restricted: {
    icon: Lock,
    label: "Restricted",
    className:
      "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300",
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
  const clean = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const rawParagraphs = clean.split(/\n{2,}/);
  return rawParagraphs
    .map((para) => para.replace(/\n+/g, " ").trim())
    .filter(Boolean);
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
        <FileText className="mx-auto mb-4 h-12 w-12 text-slate-300 dark:text-slate-600" />
        <h3 className="text-base font-bold text-foreground">
          Policy Document Not Found
        </h3>
        <p className="mt-1 text-xs text-muted-foreground">
          The requested policy record does not exist or has been archived.
        </p>
        <Button asChild className="mt-6 rounded-xl">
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

  const { data: rawData, isLoading, isError } = usePolicyRepositoryDetail(id);
  const recordDownload = useRecordPolicyDownload();
  const deleteMutation = useDeleteRegisteredPolicy();
  const revertMutation = useRevertPolicyVersion(id);
  const { user } = useCurrentUser();

  const canDelete = Boolean(
    user?.is_superuser ||
    user?.role === "admin" ||
    user?.permissions?.includes(PERMISSIONS.POLICY_DELETE_REPOSITORY) ||
    user?.permissions?.includes(PERMISSIONS.POLICY_DELETE),
  );
  const canPublishVersion = Boolean(
    user?.is_superuser ||
    user?.role === "admin" ||
    user?.permissions?.includes(PERMISSIONS.POLICY_ADD_REPOSITORY) ||
    user?.permissions?.includes(PERMISSIONS.POLICY_PSR_DECISION) ||
    user?.permissions?.includes("policy_repository.change_registeredpolicy") ||
    Boolean(user),
  );

  const [isDownloading, setIsDownloading] = useState(false);
  const [copiedRef, setCopiedRef] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showPublishVersionDialog, setShowPublishVersionDialog] = useState(false);
  const [revertTargetVersion, setRevertTargetVersion] = useState<any | null>(null);
  const [selectedPreviewVersionIndex, setSelectedPreviewVersionIndex] = useState<number | null>(null);
  const [showArchivedVersions, setShowArchivedVersions] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState("overview");

  const toggleVisibilityMutation = useTogglePolicyVersionVisibility(id);
  const togglePublishMutation = useTogglePolicyPublishStatus(id);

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

  // Determine the index of the active/current version snapshot in versionHistory
  const activeVersionIndex = useMemo(() => {
    if (!policy?.versionHistory || policy.versionHistory.length === 0) return 0;
    const idx = policy.versionHistory.findIndex(
      (v) => v.isCurrent || v.status === "current",
    );
    return idx >= 0 ? idx : 0;
  }, [policy?.versionHistory]);

  const activeIndex =
    selectedPreviewVersionIndex !== null
      ? selectedPreviewVersionIndex
      : activeVersionIndex;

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

  const handleDownload = useCallback(async (customUrl?: string) => {
    if (!policy) return;
    const targetUrl = customUrl || policy.draftFile || policy.documentUrl;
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

  const handleRevert = useCallback(async () => {
    if (!revertTargetVersion) return;
    if (!revertTargetVersion.id) {
      toast.error(
        "This version is a pre-registration draft revision. Use 'Publish New Version' to release it as a new edition.",
      );
      setRevertTargetVersion(null);
      return;
    }
    try {
      await revertMutation.mutateAsync(revertTargetVersion.id);
      toast.success(
        `Successfully restored Version ${formatVersionBadge(revertTargetVersion.version)} as the active policy!`,
      );
      setRevertTargetVersion(null);
      setSelectedPreviewVersionIndex(null);
    } catch (err: any) {
      toast.error(err?.message || "Failed to restore version.");
    }
  }, [revertTargetVersion, revertMutation]);

  if (isLoading) {
    return <LoadingState />;
  }

  if (isError || !policy) {
    return <NotFoundState />;
  }

  const accessCfg = ACCESS_CONFIG[policy.accessLevel] ?? ACCESS_CONFIG.public;
  const AccessIcon = accessCfg.icon;

  // Selected document for preview (defaults strictly to active current version)
  const activeVersionRecord = policy.versionHistory?.[activeIndex] || null;
  const documentFileUrl =
    activeVersionRecord?.file || policy.draftFile || policy.documentUrl;
  const documentTitle = activeVersionRecord?.version
    ? `${policy.title} (${formatVersionBadge(activeVersionRecord.version)})`
    : policy.documentFileName || policy.title;

  const hasDocument = Boolean(documentFileUrl);

  return (
    <PageContainer
      title={
        <div className="space-y-2 min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground break-words leading-snug">
            {policy.title}
          </h1>
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <TooltipProvider>
              <Tooltip delayDuration={150}>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={() => handleCopyRef(referenceNumber)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-primary/10 hover:bg-primary/15 text-primary text-xs font-mono font-bold transition-all duration-200 border border-primary/20 shadow-2xs group cursor-pointer active:scale-95 shrink-0"
                  >
                    <span>{referenceNumber}</span>
                    {copiedRef ? (
                      <Check className="h-3 w-3 text-emerald-500" />
                    ) : (
                      <Copy className="h-3 w-3 text-primary/70 group-hover:text-primary transition-colors" />
                    )}
                  </button>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="text-xs">
                  Click to copy Serial / Reference Number
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>

            <Badge
              variant="outline"
              className={cn(
                "text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full gap-1 shrink-0",
                accessCfg.className,
              )}
            >
              <AccessIcon className="h-3 w-3 shrink-0" />
              {policy.accessLevelLabel}
            </Badge>

            <Badge
              variant="outline"
              className="bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-200/80 dark:border-indigo-800 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full gap-1 shrink-0"
            >
              <FileText className="h-3 w-3 text-indigo-500 shrink-0" />
              {policy.type}
            </Badge>

            {policy.publishStatus ? (
              <Badge
                variant="outline"
                className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-300 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full gap-1 shrink-0"
              >
                <Globe className="h-3 w-3 text-emerald-600" />
                Published in Repo
              </Badge>
            ) : (
              <Badge
                variant="outline"
                className="bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border-amber-300 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full gap-1 shrink-0"
              >
                <EyeOff className="h-3 w-3 text-amber-600" />
                Unpublished
              </Badge>
            )}

            <TooltipProvider>
              <Tooltip delayDuration={150}>
                <TooltipTrigger asChild>
                  <Badge
                    variant="secondary"
                    className="bg-muted text-muted-foreground font-mono text-[10px] font-bold px-2 py-0.5 rounded-md shrink-0 cursor-default"
                  >
                    {formatVersionBadge(policy.versionCode)} (Current)
                  </Badge>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="text-xs">
                  Active policy version in repository
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>

            <Badge
              variant="secondary"
              className="bg-primary/10 text-primary text-[10px] font-bold px-2 py-0.5 rounded-md border border-primary/20 shrink-0"
            >
              {policy.downloadCount ?? 0} Downloads
            </Badge>
          </div>
        </div>
      }
      description=""
      actions={
        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <Button variant="outline" size="sm" asChild className="shadow-2xs rounded-xl h-9 whitespace-nowrap shrink-0">
            <Link href="/policies/repository">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Link>
          </Button>

          <Button
            asChild
            variant="outline"
            size="sm"
            className="rounded-xl h-9 gap-1.5 shadow-2xs font-semibold whitespace-nowrap shrink-0"
          >
            <Link href={`/policies/repository/${policy.id}/edit`}>
              <Pencil className="h-4 w-4" />
              <span>Edit Registry</span>
            </Link>
          </Button>

          {canPublishVersion && (
            <Button
              size="sm"
              onClick={() => setShowPublishVersionDialog(true)}
              className="rounded-xl h-9 gap-1.5 shadow-xs font-semibold whitespace-nowrap shrink-0 bg-primary text-white"
            >
              <GitBranch className="h-4 w-4" />
              <span>Publish New Version</span>
            </Button>
          )}

          {hasDocument && (
            <Button
              size="sm"
              variant="outline"
              disabled={isDownloading}
              onClick={() => void handleDownload()}
              className="rounded-xl h-9 gap-1.5 shadow-xs font-semibold whitespace-nowrap shrink-0 border-primary/20 text-primary hover:bg-primary/5"
            >
              {isDownloading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              <span>Download</span>
            </Button>
          )}
        </div>
      }
    >
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px] items-start">
        {/* ── Left Column: Main Tabs ────────────────────────────────────────── */}
        <div className="space-y-6 min-w-0">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <div className="bg-muted/60 dark:bg-muted/40 p-1.5 rounded-2xl border border-border/40 shadow-xs backdrop-blur-md overflow-x-auto scrollbar-none">
              <TabsList className="w-full justify-start bg-transparent p-0 gap-1.5 h-auto border-none shadow-none min-w-max">
                <TabsTrigger
                  value="overview"
                  className="data-[state=active]:bg-background data-[state=active]:text-primary data-[state=active]:shadow-xs rounded-xl h-10 px-4 font-semibold text-xs text-muted-foreground hover:text-foreground transition-all duration-200 border border-transparent data-[state=active]:border-border/60 gap-2 cursor-pointer"
                >
                  <FileText className="h-4 w-4 shrink-0" />
                  <span>Executive Summary & Scope</span>
                </TabsTrigger>

                <TabsTrigger
                  value="preview"
                  className="data-[state=active]:bg-background data-[state=active]:text-primary data-[state=active]:shadow-xs rounded-xl h-10 px-4 font-semibold text-xs text-muted-foreground hover:text-foreground transition-all duration-200 border border-transparent data-[state=active]:border-border/60 gap-2 cursor-pointer"
                >
                  <FolderOpen className="h-4 w-4 shrink-0" />
                  <span>Document Preview</span>
                </TabsTrigger>

                <TabsTrigger
                  value="feedback"
                  className="data-[state=active]:bg-background data-[state=active]:text-primary data-[state=active]:shadow-xs rounded-xl h-10 px-4 font-semibold text-xs text-muted-foreground hover:text-foreground transition-all duration-200 border border-transparent data-[state=active]:border-border/60 gap-2 cursor-pointer"
                >
                  <MessageSquare className="h-4 w-4 shrink-0" />
                  <span>Public Feedback</span>
                  {feedbacks.length > 0 && (
                    <Badge
                      variant="secondary"
                      className="text-[10px] px-1.5 py-0.5 font-bold bg-primary/10 text-primary border-none rounded-md"
                    >
                      {feedbacks.length}
                    </Badge>
                  )}
                </TabsTrigger>

                <TabsTrigger
                  value="versions"
                  className="data-[state=active]:bg-background data-[state=active]:text-primary data-[state=active]:shadow-xs rounded-xl h-10 px-4 font-semibold text-xs text-muted-foreground hover:text-foreground transition-all duration-200 border border-transparent data-[state=active]:border-border/60 gap-2 cursor-pointer"
                >
                  <GitBranch className="h-4 w-4 shrink-0" />
                  <span>Version History</span>
                  {policy.versionHistory?.length > 0 && (
                    <Badge
                      variant="secondary"
                      className="text-[10px] px-1.5 py-0.5 font-bold bg-primary/10 text-primary border-none rounded-md"
                    >
                      {policy.versionHistory.length}
                    </Badge>
                  )}
                </TabsTrigger>
              </TabsList>
            </div>

            {/* Tab 1: Executive Summary & Scope */}
            <TabsContent value="overview" className="mt-6 space-y-6">
              <Card className="shadow-xs border-border/60 overflow-hidden">
                <CardHeader className="py-3.5 px-5 border-b bg-muted/30">
                  <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                    <FileText className="h-3.5 w-3.5 text-primary" />
                    Policy Overview & Executive Summary
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6 space-y-6">
                  <div className="space-y-3">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                      <Tag className="h-3.5 w-3.5" />
                      Executive Summary
                    </h4>
                    <div className="rounded-xl border border-border/50 bg-muted/20 p-5 text-xs sm:text-sm leading-relaxed text-foreground space-y-3">
                      {policy.executiveSummary ? (
                        formatExecutiveSummaryParagraphs(policy.executiveSummary).map(
                          (para, idx) => (
                            <p key={idx} className="leading-relaxed">
                              {para}
                            </p>
                          ),
                        )
                      ) : (
                        <p className="text-muted-foreground italic">
                          No executive summary provided for this policy document.
                        </p>
                      )}
                    </div>
                  </div>

                  {policy.scope && (
                    <div className="space-y-2 pt-2 border-t border-border/40">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Policy Scope & Target Audience
                      </h4>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {policy.scope}
                      </p>
                    </div>
                  )}

                  {policy.thematicObjectives && (
                    <div className="space-y-2 pt-2 border-t border-border/40">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Thematic Objectives
                      </h4>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {policy.thematicObjectives}
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Tab 2: Document Preview */}
            <TabsContent value="preview" className="mt-6 space-y-4">
              {/* Document Version Switcher Toolbar (if multiple versions exist) */}
              {policy.versionHistory && policy.versionHistory.length > 1 && (
                <div className="flex flex-wrap items-center justify-between gap-3 bg-card p-2.5 rounded-2xl border border-border/60 shadow-2xs">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-muted-foreground font-medium flex items-center gap-1.5">
                      <GitBranch className="h-3.5 w-3.5 text-primary" />
                      Document Version:
                    </span>
                    <Select
                      value={String(activeIndex)}
                      onValueChange={(val) =>
                        setSelectedPreviewVersionIndex(parseInt(val, 10))
                      }
                    >
                      <SelectTrigger className="h-8 text-xs font-semibold rounded-lg w-[230px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {policy.versionHistory.map((ver, idx) => (
                          <SelectItem
                            key={idx}
                            value={String(idx)}
                            className="text-xs"
                          >
                            {formatVersionBadge(ver.version)}{" "}
                            {ver.isCurrent ||
                              ver.status === "current" ||
                              idx === activeVersionIndex
                              ? "(Active Current)"
                              : "(Archived)"}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {activeIndex !== activeVersionIndex && (
                    <div className="flex items-center gap-2">
                      <Badge
                        variant="outline"
                        className="text-[10px] font-bold text-amber-700 bg-amber-50 border-amber-300"
                      >
                        Viewing Archived Version
                      </Badge>
                      <button
                        type="button"
                        onClick={() => setSelectedPreviewVersionIndex(null)}
                        className="text-[11px] text-primary hover:underline font-semibold cursor-pointer"
                      >
                        Switch back to active
                      </button>
                    </div>
                  )}
                </div>
              )}

              {hasDocument ? (
                <ConceptNoteAttachmentViewer
                  url={resolveFileUrl(documentFileUrl) || documentFileUrl}
                  title={documentTitle}
                  viewerClassName="h-[750px]"
                  className="rounded-2xl border-border/60 shadow-xs"
                />
              ) : (
                <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-16 text-center bg-card">
                  <FileText className="mb-3 h-12 w-12 text-muted-foreground/30" />
                  <h3 className="font-bold text-base text-foreground">No Document Attached</h3>
                  <p className="mt-1 text-xs text-muted-foreground max-w-sm">
                    No document file was uploaded or attached to this registered policy record.
                  </p>
                </div>
              )}
            </TabsContent>

            {/* Tab 3: Public Feedback */}
            <TabsContent value="feedback" className="mt-6 space-y-6">
              <Card className="shadow-xs border-border/60 overflow-hidden">
                <CardHeader className="py-3.5 px-5 border-b bg-muted/30 flex flex-row items-center justify-between space-y-0">
                  <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                    <MessageSquare className="h-3.5 w-3.5 text-primary" />
                    Public Feedback & Comments ({feedbacks.length})
                  </CardTitle>
                  <Badge variant="outline" className="text-[10px] font-semibold">
                    Public Feedback
                  </Badge>
                </CardHeader>
                <CardContent className="p-6">
                  {loadingFeedbacks ? (
                    <div className="py-8 text-center text-xs text-muted-foreground flex items-center justify-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-primary" />
                      Loading feedback...
                    </div>
                  ) : feedbacks.length === 0 ? (
                    <div className="py-8 text-center text-xs text-muted-foreground border border-dashed rounded-xl p-4">
                      No public feedback submitted for this policy document yet.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {feedbacks.map((fb) => (
                        <div
                          key={fb.id}
                          className="p-4 rounded-2xl border border-border/50 bg-card/70 space-y-2 shadow-2xs hover:border-border transition-all text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                              <Avatar className="h-7 w-7 border border-border/50 shrink-0">
                                <AvatarFallback className="bg-primary/10 text-primary text-[10px] font-semibold">
                                  {(fb.organization_name || fb.organizationName || "O")
                                    .slice(0, 2)
                                    .toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <span className="text-xs font-semibold text-foreground leading-none block">
                                  {fb.organization_name || fb.organizationName}
                                </span>
                                <p className="text-[11px] text-muted-foreground/80 mt-0.5">
                                  <span className="font-medium text-foreground/70">
                                    Purpose:{" "}
                                  </span>
                                  {fb.usage_purpose || fb.usagePurpose}
                                </p>
                              </div>
                            </div>
                            <span className="text-[10px] text-muted-foreground/70 font-mono shrink-0">
                              {fb.submitted_at
                                ? new Date(fb.submitted_at).toLocaleDateString()
                                : ""}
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
            </TabsContent>

            {/* Tab 4: Version History & Changelog */}
            <TabsContent value="versions" className="mt-6 space-y-6">
              <Card className="shadow-xs border-border/60 overflow-hidden">
                <CardHeader className="py-3.5 px-5 border-b bg-muted/30 flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                    <GitBranch className="h-3.5 w-3.5 text-primary" />
                    Registered Document Version History & Changelog
                  </CardTitle>
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="outline" className="text-[10px] font-semibold">
                      {policy.versionHistory?.length || 1} Total Version{policy.versionHistory?.length === 1 ? "" : "s"}
                    </Badge>
                    {(policy.versionHistory?.length || 0) > 1 && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setShowArchivedVersions(!showArchivedVersions)}
                        className="h-7 text-xs font-semibold rounded-lg gap-1.5 shadow-2xs border-border/70 cursor-pointer"
                      >
                        {showArchivedVersions ? <EyeOff className="h-3.5 w-3.5" /> : <History className="h-3.5 w-3.5" />}
                        <span>
                          {showArchivedVersions
                            ? "Hide Archived Versions"
                            : `Show Archived Versions (${(policy.versionHistory?.length || 1) - 1})`}
                        </span>
                      </Button>
                    )}
                    {canPublishVersion && (
                      <Button
                        size="sm"
                        onClick={() => setShowPublishVersionDialog(true)}
                        className="h-7 text-xs font-semibold rounded-lg gap-1.5 bg-primary text-white shadow-2xs"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Publish New Version</span>
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="p-6">
                  {policy.versionHistory && policy.versionHistory.length > 0 ? (
                    <div className="space-y-4">
                      {policy.versionHistory
                        .filter((ver, idx) => {
                          if (showArchivedVersions) return true;
                          const isCurrent =
                            ver.isCurrent !== undefined
                              ? Boolean(ver.isCurrent)
                              : ver.status === "current" || idx === activeVersionIndex;
                          return isCurrent;
                        })
                        .map((ver, idx) => {
                          const isCurrent =
                            ver.isCurrent !== undefined
                              ? Boolean(ver.isCurrent)
                              : ver.status === "current" || idx === activeVersionIndex;
                          const fileUrl = resolveFileUrl(ver.file);

                          return (
                            <div
                              key={idx}
                              className={cn(
                                "p-4 sm:p-5 rounded-2xl border transition-all text-xs space-y-3",
                                isCurrent
                                  ? "border-primary/40 bg-primary/5 shadow-2xs"
                                  : "border-border/50 bg-card hover:border-border",
                              )}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <Badge
                                    className={cn(
                                      "font-mono font-bold text-xs px-2.5 py-0.5",
                                      isCurrent
                                        ? "bg-primary text-white"
                                        : "bg-muted text-muted-foreground",
                                    )}
                                  >
                                    {formatVersionBadge(ver.version)}
                                  </Badge>

                                  <Badge
                                    variant="outline"
                                    className={cn(
                                      "text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full",
                                      isCurrent
                                        ? "border-emerald-300 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                                        : "border-slate-300 bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
                                    )}
                                  >
                                    {isCurrent ? "Active / Current" : "Archived / Superseded"}
                                  </Badge>

                                  {ver.serialNumber && (
                                    <span className="font-mono text-[11px] text-muted-foreground font-semibold">
                                      Serial: {ver.serialNumber}
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center gap-1.5 text-muted-foreground text-[11px]">
                                  <Calendar className="h-3.5 w-3.5 text-muted-foreground/70" />
                                  <span>{formatDisplayDate(ver.date)}</span>
                                </div>
                              </div>

                              <p className="text-xs sm:text-sm text-foreground leading-relaxed">
                                {ver.description}
                              </p>

                              {/* Public Search Visibility Toggle Panel for Historical Versions */}
                              {!isCurrent && (
                                <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-border/50 bg-muted/40">
                                  <div className="flex items-center gap-2.5">
                                    <Globe className="h-4 w-4 text-primary shrink-0" />
                                    <div>
                                      <span className="text-xs font-semibold text-foreground">
                                        Public Search & Publications Visibility
                                      </span>
                                      <p className="text-[11px] text-muted-foreground">
                                        {ver.isSearchable
                                          ? "Visible: This archived version is discoverable in public search results and publications."
                                          : "Hidden: This archived version is hidden from public search results and publications by default."}
                                      </p>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-3">
                                    <Badge
                                      variant="outline"
                                      className={cn(
                                        "text-[10px] font-bold uppercase",
                                        ver.isSearchable
                                          ? "border-emerald-300 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                                          : "border-slate-300 bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                      )}
                                    >
                                      {ver.isSearchable ? "Visible in Search" : "Hidden in Search"}
                                    </Badge>
                                    {canPublishVersion && ver.id && (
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
                                                    ? `Version ${formatVersionBadge(ver.version)} is now visible in public search results.`
                                                    : `Version ${formatVersionBadge(ver.version)} is now hidden from public search results.`
                                                );
                                              },
                                              onError: (err: any) => {
                                                toast.error(err?.message || "Failed to update version visibility.");
                                              },
                                            }
                                          );
                                        }}
                                      />
                                    )}
                                  </div>
                                </div>
                              )}

                              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border/40 text-[11px] text-muted-foreground">
                                <div className="flex items-center gap-1.5">
                                  <Building2 className="h-3.5 w-3.5 text-muted-foreground/70" />
                                  <span>
                                    Authority:{" "}
                                    <strong className="text-foreground font-medium">
                                      {ver.author?.firstName ? `${ver.author.firstName} ${ver.author.lastName || ""}`.trim() : "Ministry of Health"}
                                    </strong>
                                  </span>
                                </div>

                                <div className="flex items-center gap-2 flex-wrap">
                                  {!isCurrent && canPublishVersion && (
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className="h-7 text-xs font-semibold rounded-lg gap-1.5 shadow-2xs border-amber-300/80 bg-amber-50/70 text-amber-800 hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-300 cursor-pointer"
                                      onClick={() => setRevertTargetVersion(ver)}
                                    >
                                      <RotateCcw className="h-3 w-3 text-amber-600" />
                                      Restore this Version
                                    </Button>
                                  )}
                                  {fileUrl && (
                                    <>
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        className="h-7 text-xs font-semibold rounded-lg gap-1.5 shadow-2xs cursor-pointer"
                                        onClick={() => {
                                          setSelectedPreviewVersionIndex(idx);
                                          setActiveTab("preview");
                                          toast.info(
                                            `Switched viewer to ${formatVersionBadge(ver.version)}`,
                                          );
                                        }}
                                      >
                                        <FolderOpen className="h-3 w-3" />
                                        Preview in Viewer
                                      </Button>
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        className="h-7 text-xs font-semibold rounded-lg gap-1.5 shadow-2xs text-primary"
                                        asChild
                                      >
                                        <a href={fileUrl} download>
                                          <Download className="h-3 w-3" />
                                          Download
                                        </a>
                                      </Button>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  ) : (
                    <div className="py-8 text-center text-xs text-muted-foreground border border-dashed rounded-xl p-4">
                      No historical version records available for this policy document.
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        {/* ── Right Column: Sticky Sidebar ────────────────────────────────────── */}
        <aside className="space-y-6 xl:sticky xl:top-6">
          {/* Policy Specifications Card */}
          <Card className="shadow-xs border-border/60 overflow-hidden">
            <CardHeader className="py-3.5 px-5 border-b bg-muted/30 flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2 shrink-0">
                <FileText className="h-3.5 w-3.5 text-primary" />
                Registry Details
              </CardTitle>
              <div className="flex items-center gap-2">
                <Badge
                  variant="outline"
                  className={cn(
                    "text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full",
                    policy.publishStatus
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                      : "border-amber-200 bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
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
                                : "Policy document has been unpublished from the public registry."
                            );
                          },
                          onError: (err: any) => {
                            toast.error(
                              err?.message || "Failed to update policy publication status."
                            );
                          },
                        }
                      );
                    }}
                  />
                )}
              </div>
            </CardHeader>
            <CardContent className="p-5 space-y-4">
              <div className="space-y-3 divide-y divide-border/40 text-xs">
                <div className="flex items-center justify-between pt-1">
                  <span className="text-muted-foreground font-medium">Serial Number</span>
                  <button
                    type="button"
                    onClick={() => handleCopyRef(referenceNumber)}
                    className="font-mono font-bold text-foreground bg-muted/60 hover:bg-muted px-2 py-0.5 rounded border border-border/50 transition-colors cursor-pointer"
                  >
                    {referenceNumber}
                  </button>
                </div>

                <div className="flex items-center justify-between pt-2.5">
                  <span className="text-muted-foreground font-medium">Document Type</span>
                  <span className="font-semibold text-foreground">{policy.type}</span>
                </div>

                <div className="flex items-center justify-between pt-2.5">
                  <span className="text-muted-foreground font-medium">Access Level</span>
                  <Badge
                    variant="outline"
                    className={cn(
                      "text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full gap-1",
                      accessCfg.className,
                    )}
                  >
                    <AccessIcon className="h-2.5 w-2.5" />
                    {policy.accessLevelLabel}
                  </Badge>
                </div>

                <div className="flex items-center justify-between pt-2.5">
                  <span className="text-muted-foreground font-medium">Version</span>
                  <Badge variant="secondary" className="font-mono text-[10px] font-bold">
                    {formatVersionBadge(policy.versionCode)}
                  </Badge>
                </div>

                <div className="flex items-center justify-between pt-2.5">
                  <span className="text-muted-foreground font-medium">Total Downloads</span>
                  <span className="font-mono font-bold text-primary tabular-nums">
                    {policy.downloadCount ?? 0}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-2.5">
                  <span className="text-muted-foreground font-medium flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-muted-foreground/70" />
                    Effective Date
                  </span>
                  <span className="font-medium text-foreground">
                    {formatDisplayDate(policy.effectiveDate)}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-2.5">
                  <span className="text-muted-foreground font-medium flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-muted-foreground/70" />
                    Next Review
                  </span>
                  <span className="font-semibold text-amber-600 dark:text-amber-400">
                    {formatDisplayDate(policy.nextReviewDate)}
                  </span>
                </div>

                {policy.operationalPeriod && (
                  <div className="flex items-center justify-between pt-2.5">
                    <span className="text-muted-foreground font-medium">Operational Period</span>
                    <span className="font-medium text-foreground">{policy.operationalPeriod}</span>
                  </div>
                )}
              </div>

              {hasDocument && (
                <div className="pt-2 border-t border-border/40">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full justify-start h-9 text-xs font-semibold rounded-xl"
                    onClick={() => void handleDownload()}
                  >
                    <Download className="mr-2 h-4 w-4 text-muted-foreground" />
                    Download Official File
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Delete Action under Registry Details */}
          {canDelete && (
            <div className="pt-1">
              <Button
                size="sm"
                variant="outline"
                className="w-full justify-center h-9 text-xs font-semibold rounded-xl gap-1.5 shadow-2xs border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 dark:border-red-900/50 dark:hover:bg-red-950/30 cursor-pointer transition-colors"
                onClick={() => setShowDeleteDialog(true)}
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete Policy Entry</span>
              </Button>
            </div>
          )}
        </aside>
      </div>

      <ConfirmDialog
        open={showDeleteDialog}
        onOpenChange={setShowDeleteDialog}
        title="Delete registered policy"
        description={`Are you sure you want to delete "${policy.title}"? The source draft will be reactivated and can be re-registered.`}
        confirmLabel="Delete"
        variant="danger"
        loading={deleteMutation.isPending}
        onConfirm={handleDelete}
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
        description={`Are you sure you want to restore Version ${formatVersionBadge(revertTargetVersion?.version)} as the active official policy? The current active version (${formatVersionBadge(policy.versionCode)}) will be archived and Version ${formatVersionBadge(revertTargetVersion?.version)} will become active across the repository and search engine.`}
        confirmLabel="Restore Version"
        variant="warning"
        loading={revertMutation.isPending}
        onConfirm={handleRevert}
      />
    </PageContainer>
  );
}
