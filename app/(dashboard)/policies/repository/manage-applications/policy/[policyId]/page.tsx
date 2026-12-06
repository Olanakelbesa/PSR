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
  Lock,
  Paperclip,
  Pencil,
  Plus,
  RotateCcw,
  ShieldCheck,
  Tag,
  Trash2,
  User,
} from "lucide-react";
import { toast } from "sonner";

import { PageContainer } from "@/components/layout";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { PERMISSIONS } from "@/lib/permissions";
import {
  mapPolicyRepositoryDetail,
  type PolicyRepositoryViewModel,
  useDeleteRegisteredPolicy,
  usePolicyRepositoryDetail,
  useRevertPolicyVersion,
  useTogglePolicyPublishStatus,
  useTogglePolicyVersionVisibility,
} from "@/lib/queries/policy-repository";
import { cn } from "@/lib/utils";
import { extractFileName, resolveFileUrl } from "@/lib/utils/resolve-file-url";

type PolicyVersionItem = PolicyRepositoryViewModel["versionHistory"][number];

function formatVersionBadge(version?: string | null) {
  if (!version) return "v1.0";
  return version.startsWith("v") || version.startsWith("V")
    ? version
    : `v${version}`;
}

function formatDate(value?: string | null) {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function ManageRegisteredPolicyDetailPage() {
  const params = useParams<{ policyId: string }>();
  const router = useRouter();
  const policyId = params?.policyId ?? "";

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

  const {
    data: policyRes,
    isLoading,
    isError,
    refetch: refetchPolicy,
  } = usePolicyRepositoryDetail(policyId);
  const policy = policyRes?.data ? mapPolicyRepositoryDetail(policyRes.data) : null;

  const deleteMutation = useDeleteRegisteredPolicy();
  const revertMutation = useRevertPolicyVersion(policyId);
  const togglePublishMutation = useTogglePolicyPublishStatus(policyId);
  const toggleVisibilityMutation = useTogglePolicyVersionVisibility(policyId);

  const [activeTab, setActiveTab] = useState("overview");
  const [selectedPreviewVersionIndex, setSelectedPreviewVersionIndex] = useState<
    number | null
  >(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showPublishVersionDialog, setShowPublishVersionDialog] = useState(false);
  const [revertTargetVersion, setRevertTargetVersion] =
    useState<PolicyVersionItem | null>(null);

  const handleDeletePolicy = async () => {
    if (!policy) return;
    try {
      await deleteMutation.mutateAsync(policy.id);
      toast.success("Registered policy deleted. Source draft reactivated.");
      setShowDeleteDialog(false);
      router.push("/policies/repository/manage-applications?tab=registered");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to delete policy.";
      toast.error(msg);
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
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to restore policy version.";
      toast.error(msg);
    }
  };

  if (isLoading) {
    return (
      <PageContainer
        title="Manage Registered Policy"
        description="Loading registered policy..."
      >
        <div className="space-y-6">
          <Skeleton className="h-12 w-full max-w-xl rounded-2xl" />
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
            <Skeleton className="h-[460px] w-full rounded-xl" />
            <Skeleton className="h-80 w-full rounded-xl" />
          </div>
        </div>
      </PageContainer>
    );
  }

  if (isError || !policy) {
    return (
      <PageContainer
        title="Policy Not Found"
        description="The requested registered policy could not be loaded."
        actions={
          <Button variant="outline" size="sm" asChild className="rounded-xl">
            <Link href="/policies/repository/manage-applications?tab=registered">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Manage Repository
            </Link>
          </Button>
        }
      >
        <Card className="border-destructive/30 bg-destructive/5">
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            Unable to load this registered policy.
          </CardContent>
        </Card>
      </PageContainer>
    );
  }

  const versionList = policy.versionHistory ?? [];
  const activeVersionIndex = Math.max(
    0,
    versionList.findIndex((ver) => ver.isCurrent || ver.status === "current"),
  );
  const selectedIndex =
    selectedPreviewVersionIndex !== null &&
    selectedPreviewVersionIndex >= 0 &&
    selectedPreviewVersionIndex < versionList.length
      ? selectedPreviewVersionIndex
      : activeVersionIndex;
  const selectedVersion = versionList[selectedIndex] ?? null;

  const rawFileUrl =
    selectedVersion?.file || policy.draftFile || policy.documentUrl;
  const fileUrl = rawFileUrl ? resolveFileUrl(rawFileUrl) ?? rawFileUrl : null;
  const fileName = fileUrl ? extractFileName(fileUrl) : null;
  const isPdf = Boolean(
    fileUrl && fileUrl.toLowerCase().split("?")[0].endsWith(".pdf"),
  );

  const tabItems = [
    { value: "overview", label: "Overview", icon: FileText },
    {
      value: "document",
      label: "Document",
      icon: Paperclip,
      badge: fileUrl ? 1 : undefined,
    },
    {
      value: "versions",
      label: "Versions & Visibility",
      icon: History,
      badge: versionList.length > 0 ? versionList.length : undefined,
    },
    {
      value: "timeline",
      label: "Timeline",
      icon: Clock,
      badge: policy.timeline.length > 0 ? policy.timeline.length : undefined,
    },
  ];

  return (
    <PageContainer
      title={policy.title}
      description="Manage registry metadata, publication status, versions, and document visibility."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" asChild className="rounded-xl h-9">
            <Link href="/policies/repository/manage-applications?tab=registered">
              <ArrowLeft className="mr-2 h-4 w-4" />
              <span className="hidden sm:inline">Back to Manage Repository</span>
              <span className="sm:hidden">Back</span>
            </Link>
          </Button>
          {canEditRegistry && (
            <Button variant="outline" size="sm" asChild className="rounded-xl h-9">
              <Link href={`/policies/repository/${policy.id}/edit`}>
                <Pencil className="mr-2 h-4 w-4" />
                Edit Registry
              </Link>
            </Button>
          )}
          {canPublishVersion && (
            <Button
              size="sm"
              className="rounded-xl h-9"
              onClick={() => setShowPublishVersionDialog(true)}
            >
              <GitBranch className="mr-2 h-4 w-4" />
              Publish New Version
            </Button>
          )}
          <Button variant="outline" size="sm" asChild className="rounded-xl h-9">
            <Link href={`/policies/repository/${policy.id}`}>
              <ShieldCheck className="mr-2 h-4 w-4" />
              Browse View
            </Link>
          </Button>
        </div>
      }
    >
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px] items-start">
        {/* Left Column: Responsive Tabbed Content */}
        <div className="min-w-0 space-y-6">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <div className="bg-muted/60 dark:bg-muted/40 p-1.5 rounded-2xl border border-border/40 shadow-2xs overflow-x-auto scrollbar-none">
              <TabsList className="w-full justify-start bg-transparent p-0 gap-1.5 h-auto border-none shadow-none min-w-max">
                {tabItems.map((tab) => (
                  <TabsTrigger
                    key={tab.value}
                    value={tab.value}
                    className="data-[state=active]:bg-background data-[state=active]:text-primary data-[state=active]:shadow-2xs rounded-xl h-10 px-4 font-semibold text-xs text-muted-foreground hover:text-foreground transition-all duration-200 border border-transparent data-[state=active]:border-border/60 gap-2 cursor-pointer"
                  >
                    <tab.icon className="h-4 w-4 shrink-0" />
                    <span>{tab.label}</span>
                    {tab.badge !== undefined && tab.badge > 0 && (
                      <Badge
                        variant="secondary"
                        className="text-[10px] px-1.5 py-0.5 font-bold bg-primary/10 text-primary border-none rounded-md"
                      >
                        {tab.badge}
                      </Badge>
                    )}
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>

            {/* Tab 1: Overview */}
            <TabsContent value="overview" className="mt-6 space-y-6">
              <Card className="border-border/60 shadow-xs">
                <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b bg-muted/20">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono text-muted-foreground">
                        {policy.serialNumber || `Policy #${policy.id}`}
                      </span>
                      <Badge variant="secondary">
                        {formatVersionBadge(policy.versionCode)}
                      </Badge>
                      <Badge
                        variant="outline"
                        className={cn(
                          policy.publishStatus
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                            : "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
                        )}
                      >
                        {policy.publishStatus ? "Published" : "Unpublished"}
                      </Badge>
                    </div>
                    <CardTitle className="text-lg break-words">
                      {policy.title}
                    </CardTitle>
                    <CardDescription>
                      {policy.type || "Policy Document"} ·{" "}
                      {policy.organization || "—"}
                    </CardDescription>
                  </div>
                </CardHeader>

                <CardContent className="pt-6 space-y-6">
                  {policy.executiveSummary && (
                    <div className="space-y-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Executive Summary
                      </h3>
                      <p className="text-sm text-foreground/90 leading-relaxed whitespace-pre-wrap rounded-lg border bg-muted/15 p-3.5">
                        {policy.executiveSummary}
                      </p>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="rounded-lg border p-3.5 space-y-1">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Building2 className="h-3.5 w-3.5 shrink-0" />
                        Organization & Document Type
                      </div>
                      <p className="text-sm font-medium">
                        {policy.organization || "—"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {policy.type || "Policy Document"}
                      </p>
                    </div>

                    <div className="rounded-lg border p-3.5 space-y-1">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        {policy.accessLevel === "restricted" ? (
                          <Lock className="h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <Globe className="h-3.5 w-3.5 shrink-0" />
                        )}
                        Access Level
                      </div>
                      <p className="text-sm font-medium capitalize">
                        {policy.accessLevelLabel || policy.accessLevel}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {policy.accessLevel === "public"
                          ? "Visible in public policy repository"
                          : "Restricted to authorized users"}
                      </p>
                    </div>

                    <div className="rounded-lg border p-3.5 space-y-1 sm:col-span-2">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Tag className="h-3.5 w-3.5 shrink-0" />
                        Issue Type & Classification
                      </div>
                      <p className="text-sm font-medium">
                        {policy.issueTypeName || "—"} ·{" "}
                        {policy.classificationName || "—"}
                      </p>
                    </div>
                  </div>

                  {policy.thematicAreas.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Thematic Areas
                      </h3>
                      <div className="flex flex-wrap gap-1.5">
                        {policy.thematicAreas.map((area) => (
                          <Badge key={area} variant="secondary" className="text-xs">
                            {area}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  <Separator />

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-lg bg-muted/30 p-3 space-y-1">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Calendar className="h-3.5 w-3.5 shrink-0" />
                        Approval Date
                      </div>
                      <p className="text-sm font-medium">
                        {formatDate(policy.approvalDate)}
                      </p>
                    </div>
                    <div className="rounded-lg bg-muted/30 p-3 space-y-1">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Calendar className="h-3.5 w-3.5 shrink-0" />
                        Effective Date
                      </div>
                      <p className="text-sm font-medium">
                        {formatDate(policy.effectiveDate)}
                      </p>
                    </div>
                    <div className="rounded-lg bg-muted/30 p-3 space-y-1">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Calendar className="h-3.5 w-3.5 shrink-0" />
                        Next Review Date
                      </div>
                      <p className="text-sm font-medium">
                        {formatDate(policy.nextReviewDate)}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Tab 2: Document */}
            <TabsContent value="document" className="mt-6 space-y-4">
              {versionList.length > 1 && (
                <div className="flex flex-wrap items-center justify-between gap-3 bg-card p-3 rounded-2xl border border-border/60 shadow-2xs">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-muted-foreground font-medium flex items-center gap-1.5">
                      <GitBranch className="h-3.5 w-3.5 text-primary" />
                      Document Version:
                    </span>
                    <Select
                      value={String(selectedIndex)}
                      onValueChange={(val) =>
                        setSelectedPreviewVersionIndex(parseInt(val, 10))
                      }
                    >
                      <SelectTrigger className="h-8 text-xs font-semibold rounded-lg w-full sm:w-[240px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {versionList.map((ver, idx) => (
                          <SelectItem
                            key={ver.id ?? `${ver.version}-${idx}`}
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

                  {selectedIndex !== activeVersionIndex && (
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
                        Switch to active
                      </button>
                    </div>
                  )}
                </div>
              )}

              <Card className="border-border/60 shadow-xs">
                <CardHeader className="border-b bg-muted/20">
                  <CardTitle className="text-base flex items-center gap-2">
                    <FileText className="h-4 w-4 text-primary" />
                    Policy Document
                  </CardTitle>
                  <CardDescription>
                    Official document file associated with{" "}
                    {selectedVersion
                      ? formatVersionBadge(selectedVersion.version)
                      : formatVersionBadge(policy.versionCode)}
                    .
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-5">
                  {fileUrl ? (
                    <div className="space-y-3">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-lg border p-3.5 bg-muted/20">
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">
                            {fileName || "Registered Policy Document"}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Serial {policy.serialNumber || `#${policy.id}`}
                          </p>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          asChild
                          className="shrink-0"
                        >
                          <a
                            href={fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <Download className="mr-1.5 h-4 w-4" />
                            Open / Download
                          </a>
                        </Button>
                      </div>
                      {isPdf && (
                        <PdfViewer
                          url={fileUrl}
                          title={fileName || "Policy Document Preview"}
                          className="h-[460px] sm:h-[620px] lg:h-[680px]"
                        />
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed p-12 text-center">
                      <FileText className="mb-2 h-10 w-10 text-muted-foreground/30" />
                      <p className="text-sm font-medium text-foreground">
                        No Document Attached
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        No document file is attached to this policy version.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Tab 3: Versions & Search Visibility */}
            <TabsContent value="versions" className="mt-6 space-y-6">
              <Card className="border-border/60 shadow-xs">
                <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b bg-muted/20">
                  <div className="flex items-center gap-2">
                    <History className="h-4 w-4 text-primary shrink-0" />
                    <div>
                      <CardTitle className="text-base">
                        Version History & Search Visibility
                      </CardTitle>
                      <CardDescription>
                        Publish new editions, control public search indexing, or restore an earlier version.
                      </CardDescription>
                    </div>
                  </div>
                  {canPublishVersion && (
                    <Button
                      size="sm"
                      onClick={() => setShowPublishVersionDialog(true)}
                      className="h-8 text-xs font-semibold rounded-lg gap-1.5 shrink-0 self-start sm:self-auto"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Publish New Version
                    </Button>
                  )}
                </CardHeader>
                <CardContent className="pt-5">
                  {versionList.length > 0 ? (
                    <div className="space-y-3">
                      {versionList.map((ver, idx) => {
                        const isCurrent =
                          ver.isCurrent !== undefined
                            ? Boolean(ver.isCurrent)
                            : ver.status === "current" || idx === 0;
                        const verFileUrl = ver.file
                          ? resolveFileUrl(ver.file) ?? ver.file
                          : null;
                        const authorDisplay = `${ver.author.firstName} ${ver.author.lastName}`.trim();

                        return (
                          <div
                            key={ver.id ?? `${ver.version}-${idx}`}
                            className={cn(
                              "rounded-xl border p-4 space-y-3",
                              isCurrent
                                ? "border-primary/40 bg-primary/5"
                                : "bg-muted/10",
                            )}
                          >
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge variant={isCurrent ? "default" : "secondary"}>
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
                                {ver.date && (
                                  <span className="text-xs text-muted-foreground">
                                    Effective: {formatDate(ver.date)}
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
                                        if (!ver.id) return;
                                        toggleVisibilityMutation.mutate(
                                          {
                                            versionId: ver.id,
                                            isSearchable: checked,
                                          },
                                          {
                                            onSuccess: () => {
                                              toast.success(
                                                checked
                                                  ? `Version ${formatVersionBadge(ver.version)} is now visible in search.`
                                                  : `Version ${formatVersionBadge(ver.version)} is now hidden from search.`,
                                              );
                                              void refetchPolicy();
                                            },
                                            onError: (err: unknown) => {
                                              const msg =
                                                err instanceof Error
                                                  ? err.message
                                                  : "Failed to update version visibility.";
                                              toast.error(msg);
                                            },
                                          },
                                        );
                                      }}
                                    />
                                  )}
                                </div>
                              )}
                            </div>

                            {ver.description && (
                              <p className="text-xs text-muted-foreground leading-relaxed">
                                {ver.description}
                              </p>
                            )}

                            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                              {authorDisplay && (
                                <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                                  <User className="h-3.5 w-3.5" />
                                  {authorDisplay}
                                </span>
                              )}

                              <div className="flex flex-wrap items-center gap-2 ml-auto">
                                {verFileUrl && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    asChild
                                    className="h-7 text-xs gap-1"
                                  >
                                    <a
                                      href={verFileUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                    >
                                      <ExternalLink className="h-3 w-3" />
                                      Open File
                                    </a>
                                  </Button>
                                )}
                                {!isCurrent && canPublishVersion && ver.id && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-7 text-xs gap-1.5 border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                                    onClick={() => setRevertTargetVersion(ver)}
                                  >
                                    <RotateCcw className="h-3 w-3" />
                                    Restore Version
                                  </Button>
                                )}
                              </div>
                            </div>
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
            </TabsContent>

            {/* Tab 4: Timeline */}
            <TabsContent value="timeline" className="mt-6 space-y-6">
              <Card className="border-border/60 shadow-xs">
                <CardHeader className="border-b bg-muted/20 pb-4">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Clock className="h-4 w-4 text-primary" />
                    Policy Lifecycle Timeline
                  </CardTitle>
                  <CardDescription>
                    Key approval, operational, and scheduled review dates for this policy.
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-6">
                  {policy.timeline.length === 0 ? (
                    <p className="text-sm text-muted-foreground py-6 text-center">
                      No lifecycle dates recorded for this policy yet.
                    </p>
                  ) : (
                    <div className="relative">
                      {policy.timeline.map((event, idx) => (
                        <div
                          key={`${event.label}-${idx}`}
                          className="flex gap-4 pb-6 last:pb-0"
                        >
                          <div className="flex flex-col items-center">
                            <div
                              className={cn(
                                "h-8 w-8 rounded-full border-2 flex items-center justify-center shrink-0 z-10",
                                event.status === "done"
                                  ? "bg-primary border-primary text-primary-foreground"
                                  : "bg-amber-50 border-amber-200 text-amber-600 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-300",
                              )}
                            >
                              {event.status === "done" ? (
                                <CheckCircle2 className="h-4 w-4" />
                              ) : (
                                <Clock className="h-4 w-4" />
                              )}
                            </div>
                            {idx < policy.timeline.length - 1 && (
                              <div className="w-0.5 flex-1 mt-1.5 bg-border" />
                            )}
                          </div>
                          <div className="pt-0.5 space-y-1">
                            <p
                              className={cn(
                                "text-sm font-semibold",
                                event.status === "upcoming" &&
                                  "text-amber-700 dark:text-amber-300",
                              )}
                            >
                              {event.label}
                            </p>
                            <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                              <Calendar className="h-3 w-3" />
                              {formatDate(event.date)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        {/* Right Sticky Control Sidebar */}
        <aside className="space-y-6 xl:sticky xl:top-6">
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
                          onError: (err: unknown) => {
                            const msg =
                              err instanceof Error
                                ? err.message
                                : "Failed to update policy publication status.";
                            toast.error(msg);
                          },
                        },
                      );
                    }}
                  />
                )}
              </div>
            </CardHeader>
            <CardContent className="pt-4 space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Serial Number</span>
                <span className="font-mono font-semibold text-right break-all">
                  {policy.serialNumber || "—"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Active Version</span>
                <span className="font-mono font-semibold">
                  {formatVersionBadge(policy.versionCode)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Access Level</span>
                <span className="font-medium capitalize">
                  {policy.accessLevelLabel || policy.accessLevel}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Downloads</span>
                <span className="font-mono font-semibold">
                  {policy.downloadCount}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Operational Period</span>
                <span className="font-medium text-right">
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
    </PageContainer>
  );
}
