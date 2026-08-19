"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ColumnDef } from "@tanstack/react-table";
import {
  Search,
  Library,
  FileCheck2,
  FileClock,
  Download,
  Plus,
  Pencil,
  ArrowUpDown,
  Loader2,
  Globe,
  Lock,
  Shield,
  Trash2,
  Calendar,
  Eye,
  FileText,
  Copy,
  Check,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { PageContainer } from "@/components/layout";
import { DataTable } from "@/components/shared/data-table";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import {
  downloadRemoteFile,
  extractFileName,
} from "@/lib/utils/resolve-file-url";
import { tokenStorage } from "@/lib/axios";

import {
  usePolicyRepository,
  useRecordPolicyDownload,
  useDeleteRegisteredPolicy,
  type PolicyRepositoryItem,
  type PolicyRepositoryResponse,
} from "@/lib/queries/policy-repository";
import { usePolicyDocumentTypes } from "@/lib/queries/policy-document-types";
import { ConfirmDialog } from "@/components/shared";
import { PERMISSIONS } from "@/lib/permissions";
import { useCurrentUser } from "@/hooks/useCurrentUser";

type RepositoryQueueFilter = "all" | "ready" | "published" | "unpublished";
type RepositoryStatistics = NonNullable<
  PolicyRepositoryResponse["meta"]["statistics"]
>;

const ACCESS_ICONS: Record<
  string,
  { icon: typeof Globe; label: string; className: string }
> = {
  public: {
    icon: Globe,
    label: "Public",
    className:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300",
  },
  internal: {
    icon: Shield,
    label: "Internal",
    className:
      "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300",
  },
  restricted: {
    icon: Lock,
    label: "Restricted",
    className:
      "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300",
  },
};

function formatDate(value?: string) {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

// ── Helper: Copiable Serial Badge ─────────────────────────────────────────────
function CopiableSerialCell({ serial }: { serial?: string | null }) {
  const [copied, setCopied] = useState(false);
  const displaySerial = serial || "—";

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!serial) return;
    navigator.clipboard.writeText(serial);
    setCopied(true);
    toast.success(`Copied "${serial}" to clipboard`);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <TooltipProvider>
      <Tooltip delayDuration={150}>
        <TooltipTrigger asChild>
          <button
            type="button"
            onClick={handleCopy}
            disabled={!serial}
            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-muted/60 hover:bg-muted font-mono text-[10px] font-bold text-muted-foreground hover:text-foreground border border-border/60 transition-all duration-200 group cursor-pointer shadow-2xs hover:border-primary/40 active:scale-95 disabled:cursor-default"
          >
            <span>{displaySerial}</span>
            {serial && (
              copied ? (
                <Check className="h-3 w-3 text-emerald-500" />
              ) : (
                <Copy className="h-3 w-3 text-muted-foreground group-hover:text-primary shrink-0 transition-colors opacity-70 group-hover:opacity-100" />
              )
            )}
          </button>
        </TooltipTrigger>
        <TooltipContent side="top" className="text-xs">
          {serial ? "Click to copy serial number" : "No serial number"}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

export default function RepositoryDashboardPage() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [accessFilter, setAccessFilter] = useState("all");
  const [queueFilter, setQueueFilter] =
    useState<RepositoryQueueFilter>("all");
  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PolicyRepositoryItem | null>(
    null,
  );

  const { hasAny } = useCurrentUser();
  const canDelete = hasAny([PERMISSIONS.POLICY_DELETE_REPOSITORY]);

  const { data: docTypes = [] } = usePolicyDocumentTypes();
  const recordDownload = useRecordPolicyDownload();
  const deletePolicy = useDeleteRegisteredPolicy();

  const mappedPublishStatus = useMemo(() => {
    if (queueFilter === "published") return true;
    if (queueFilter === "unpublished") return false;
    return undefined;
  }, [queueFilter]);

  const { data: repositoryResponse, isLoading, isFetching } = usePolicyRepository({
    search: search || undefined,
    access_level: accessFilter !== "all" ? accessFilter : undefined,
    publish_status: mappedPublishStatus,
    source_draft__doc_type: typeFilter !== "all" ? typeFilter : undefined,
    limit: 100,
  });

  const [cachedStats, setCachedStats] = useState<RepositoryStatistics | null>(null);

  const policiesList = repositoryResponse?.data ?? [];
  const totalItems = repositoryResponse?.meta?.total ?? policiesList.length;
  const currentStatistics = repositoryResponse?.meta?.statistics;

  useEffect(() => {
    if (currentStatistics) {
      setCachedStats(currentStatistics);
    }
  }, [currentStatistics]);

  const stats = useMemo(() => {
    const activeStats = currentStatistics || cachedStats;
    const publishedFromList = policiesList.filter(
      (p) => p.status === "Published",
    ).length;
    const unpublishedFromList = policiesList.filter(
      (p) => p.status !== "Published",
    ).length;

    return {
      total: activeStats?.totalRegistered ?? totalItems,
      readyForRegistration: activeStats?.readyForRegistration ?? 0,
      published: activeStats?.published ?? publishedFromList,
      unpublished: activeStats?.unpublished ?? unpublishedFromList,
    };
  }, [policiesList, currentStatistics, cachedStats, totalItems]);

  const applyQueueFilter = (filter: RepositoryQueueFilter) => {
    if (filter === "ready") {
      router.push("/policies/repository/create");
      return;
    }
    setQueueFilter((current) => (current === filter ? "all" : filter));
  };

  const handleDownload = useCallback(
    async (policy: PolicyRepositoryItem, event?: React.MouseEvent) => {
      event?.stopPropagation();

      if (!policy.draftFile) {
        toast.error("No document file is available for this policy.");
        return;
      }

      setDownloadingId(policy.id);
      try {
        let fileUrl = policy.draftFile;

        try {
          const result = await recordDownload.mutateAsync(policy.id);
          fileUrl = result.draftFile ?? fileUrl;
        } catch {
          // Still download if count endpoint fails
        }

        await downloadRemoteFile(
          fileUrl,
          extractFileName(policy.draftFile),
          { token: tokenStorage.get() },
        );
      } catch {
        toast.error("Failed to download document.");
      } finally {
        setDownloadingId(null);
      }
    },
    [recordDownload],
  );

  const columns: ColumnDef<PolicyRepositoryItem>[] = useMemo(
    () => [
      {
        accessorKey: "draftPolicy",
        header: ({ column }) => (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-8 px-0 font-semibold hover:bg-transparent"
          >
            Policy Document
            <ArrowUpDown className="ml-2 h-4 w-4 text-muted-foreground" />
          </Button>
        ),
        cell: ({ row }) => {
          const policy = row.original;
          return (
            <div className="min-w-[240px] max-w-[400px] py-1.5 space-y-1">
              <Link
                href={`/policies/repository/${policy.id}`}
                className="line-clamp-2 text-[14px] font-bold leading-snug text-foreground hover:text-primary transition-colors"
                onClick={(e) => e.stopPropagation()}
              >
                {policy.draftPolicy}
              </Link>
              <div className="flex items-center gap-2">
                <CopiableSerialCell serial={policy.serialNumber || policy.versionCode} />
                {policy.organizationName && (
                  <span className="text-[11px] text-muted-foreground truncate max-w-[180px]">
                    {policy.organizationName}
                  </span>
                )}
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: "docType",
        header: () => <span className="font-semibold text-sm">Type</span>,
        cell: ({ row }) => (
          <span className="text-[13px] font-medium text-foreground">
            {row.original.docType || "Strategy/Framework"}
          </span>
        ),
      },
      {
        accessorKey: "accessLevel",
        header: () => <span className="font-semibold text-sm">Access</span>,
        cell: ({ row }) => {
          const accessKey = (row.original.accessLevel ?? "public").toLowerCase();
          const accessCfg = ACCESS_ICONS[accessKey] ?? ACCESS_ICONS.public;
          const AccessIcon = accessCfg.icon;
          return (
            <Badge
              variant="outline"
              className={cn(
                "flex w-fit items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full",
                accessCfg.className,
              )}
            >
              <AccessIcon className="h-3 w-3" />
              {accessCfg.label}
            </Badge>
          );
        },
      },
      {
        accessorKey: "effectiveDate",
        header: ({ column }) => (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-8 font-semibold hover:bg-transparent"
          >
            Effective Date
            <ArrowUpDown className="ml-2 h-4 w-4 text-muted-foreground" />
          </Button>
        ),
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium">
            <Calendar className="h-3.5 w-3.5 text-muted-foreground/80" />
            <span>{formatDate(row.original.effectiveDate)}</span>
          </div>
        ),
      },
      {
        accessorKey: "status",
        header: () => <span className="font-semibold text-sm">Status</span>,
        cell: ({ row }) => {
          const isPublished = row.original.status === "Published";
          return (
            <Badge
              variant="outline"
              className={cn(
                "text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full",
                isPublished
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                  : "border-amber-200 bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
              )}
            >
              {row.original.status}
            </Badge>
          );
        },
      },
      {
        accessorKey: "downloadCount",
        header: ({ column }) => (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-8 px-0 font-semibold hover:bg-transparent"
          >
            Downloads
            <ArrowUpDown className="ml-2 h-4 w-4 text-muted-foreground" />
          </Button>
        ),
        cell: ({ row }) => (
          <span className="tabular-nums text-xs font-bold font-mono text-muted-foreground px-2 py-0.5 bg-muted/40 rounded-md border border-border/50">
            {row.original.downloadCount ?? 0}
          </span>
        ),
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => {
          const policy = row.original;
          const isDownloading = downloadingId === policy.id;
          return (
            <div
              className="flex justify-end gap-1.5"
              onClick={(event) => event.stopPropagation()}
            >
              <Button
                size="sm"
                variant="outline"
                className="h-8 gap-1.5 px-2.5 rounded-lg shadow-2xs font-semibold text-xs"
                asChild
              >
                <Link href={`/policies/repository/${policy.id}`}>
                  <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                  View
                </Link>
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-8 gap-1.5 px-2.5 rounded-lg shadow-2xs font-semibold text-xs"
                asChild
              >
                <Link href={`/policies/repository/${policy.id}/edit`}>
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </Link>
              </Button>
              {policy.draftFile ? (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 gap-1.5 px-2.5 rounded-lg shadow-2xs text-primary hover:bg-primary/5 font-semibold text-xs"
                  disabled={isDownloading}
                  title="Download document"
                  onClick={(event) => void handleDownload(policy, event)}
                >
                  {isDownloading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Download className="h-3.5 w-3.5" />
                  )}
                  Download
                </Button>
              ) : null}
              {canDelete && (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 gap-1.5 px-2.5 rounded-lg shadow-2xs text-red-600 hover:bg-red-50 hover:text-red-700 font-semibold text-xs border-red-200"
                  title="Delete policy"
                  onClick={() => setDeleteTarget(policy)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </Button>
              )}
            </div>
          );
        },
      },
    ],
    [downloadingId, handleDownload, canDelete],
  );

  const toolbar = (
    <div className="flex flex-col gap-4 bg-card p-4 rounded-2xl border shadow-xs">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-sm font-bold text-foreground">Policy Registry</p>
          <p className="text-xs text-muted-foreground">
            {queueFilter === "published"
              ? "Showing published policies"
              : queueFilter === "unpublished"
                ? "Showing unpublished policies"
                : `${totalItems} polic${totalItems === 1 ? "y" : "ies"} in registry`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search title, serial, org…"
              className="h-9 w-full pl-9 sm:w-60 focus-visible:ring-primary/20 rounded-xl text-xs"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="h-9 w-40 focus:ring-primary/20 rounded-xl text-xs">
              <SelectValue placeholder="All types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              {docTypes.map((t) => (
                <SelectItem key={t.id} value={String(t.id)}>
                  {t.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={accessFilter} onValueChange={setAccessFilter}>
            <SelectTrigger className="h-9 w-32 focus:ring-primary/20 rounded-xl text-xs">
              <SelectValue placeholder="Access" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All access</SelectItem>
              <SelectItem value="public">Public</SelectItem>
              <SelectItem value="restricted">Restricted</SelectItem>
            </SelectContent>
          </Select>

          {(queueFilter === "published" || queueFilter === "unpublished") && (
            <Button
              variant="outline"
              size="sm"
              className="h-9 rounded-xl text-xs"
              onClick={() => setQueueFilter("all")}
            >
              Clear status filter
            </Button>
          )}
        </div>
      </div>
    </div>
  );

  const statCards: Array<{
    key: RepositoryQueueFilter;
    label: string;
    value: number;
    icon: typeof Library;
    color: string;
    bg: string;
    border: string;
    activeRing: string;
    sub: string;
  }> = [
    {
      key: "all",
      label: "Total Registered",
      value: stats.total,
      icon: Library,
      color: "text-primary",
      bg: "bg-primary/10",
      border: "border-primary/20",
      activeRing: "ring-primary/50 border-primary/40",
      sub: "In the policy registry",
    },
    {
      key: "ready",
      label: "Ready for Registration",
      value: stats.readyForRegistration,
      icon: FileCheck2,
      color: "text-teal-600",
      bg: "bg-teal-50",
      border: "border-teal-200",
      activeRing: "ring-teal-500/60 border-teal-300",
      sub: "Approved drafts awaiting registry",
    },
    {
      key: "published",
      label: "Published",
      value: stats.published,
      icon: Globe,
      color: "text-emerald-600",
      bg: "bg-emerald-50",
      border: "border-emerald-200",
      activeRing: "ring-emerald-500/60 border-emerald-300",
      sub: "Live in the public registry",
    },
    {
      key: "unpublished",
      label: "Unpublished",
      value: stats.unpublished,
      icon: FileClock,
      color: "text-amber-600",
      bg: "bg-amber-50",
      border: "border-amber-200",
      activeRing: "ring-amber-500/60 border-amber-300",
      sub: "Registered but unpublished",
    },
  ];

  return (
    <PageContainer
      title="Policy Repository"
      description="National Policy Knowledge Management System — registered, versioned, and published policy documents."
      actions={
        <Button
          asChild
          className="rounded-xl h-9 gap-1.5 shadow-xs font-semibold"
        >
          <Link href="/policies/repository/create">
            <Plus className="h-4 w-4" />
            <span>Register Policy</span>
          </Link>
        </Button>
      }
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {statCards.map((stat) => {
            const isActive = queueFilter === stat.key;

            return (
              <Card
                key={stat.key}
                role="button"
                tabIndex={0}
                onClick={() => applyQueueFilter(stat.key)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    applyQueueFilter(stat.key);
                  }
                }}
                className={cn(
                  "cursor-pointer border shadow-xs transition-all hover:shadow-md rounded-2xl",
                  stat.border,
                  isActive && cn("ring-2 shadow-md", stat.activeRing),
                )}
              >
                <CardContent className="flex items-center gap-4 p-5">
                  <div className={cn("shrink-0 rounded-xl p-3", stat.bg)}>
                    <stat.icon className={cn("h-5 w-5", stat.color)} />
                  </div>
                  <div>
                    <div className="text-2xl font-bold">
                      {isLoading && !repositoryResponse ? (
                        <Skeleton className="h-8 w-12" />
                      ) : (
                        stat.value
                      )}
                    </div>
                    <p className="text-xs font-semibold text-muted-foreground">
                      {stat.label}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground/80">
                      {stat.sub}
                    </p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {isLoading && !repositoryResponse ? (
          <div className="rounded-2xl border bg-card p-6 shadow-xs space-y-4">
            <Skeleton className="h-10 w-full max-w-md" />
            <div className="space-y-3">
              {[...Array(6)].map((_, i) => (
                <Skeleton key={i} className="h-14 w-full rounded-lg" />
              ))}
            </div>
          </div>
        ) : (
          <div className="relative">
            {isFetching && (
              <div className="absolute top-3.5 right-3.5 z-10 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-background/90 backdrop-blur-xs border shadow-xs text-xs font-semibold text-primary pointer-events-none transition-all">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Updating...</span>
              </div>
            )}
            <DataTable
              columns={columns}
              data={policiesList}
              toolbar={toolbar}
              onRowClick={(policy) =>
                router.push(`/policies/repository/${policy.id}`)
              }
              emptyMessage="No policies match your criteria"
              emptyDescription="Try adjusting your filters or search term."
            />
          </div>
        )}
      </div>

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete registered policy"
        description={`Are you sure you want to delete "${deleteTarget?.draftPolicy ?? "this policy"}"? The source draft will be reactivated to "PSR Approved" status and can be re-registered.`}
        confirmLabel="Delete"
        variant="danger"
        loading={deletePolicy.isPending}
        onConfirm={() => {
          if (!deleteTarget) return;
          deletePolicy.mutate(deleteTarget.id, {
            onSuccess: () => {
              toast.success("Policy deleted successfully. Draft has been reactivated.");
              setDeleteTarget(null);
            },
            onError: (err: any) => {
              toast.error(err?.message || "Failed to delete policy.");
            },
          });
        }}
      />
    </PageContainer>
  );
}
