"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Eye,
  FileCheck2,
  FileClock,
  FileText,
  GitBranch,
  Globe,
  Layers,
  Library,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Settings2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { PageContainer } from "@/components/layout";
import { PublishVersionDialog } from "@/components/policies/repository/publish-version-dialog";
import { QuickReviewApplicationDialog } from "@/components/policies/repository/quick-review-application-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useDebounce } from "@/hooks/useDebounce";
import { PERMISSIONS } from "@/lib/permissions";
import {
  type PolicyRepositoryItem,
  type RepositoryApplicationItem,
  useManageRepositoryApplications,
  usePolicyRepository,
  useReadyForRegistrationDrafts,
  useToggleAnyPolicyPublishStatus,
} from "@/lib/queries/policy-repository";
import { cn } from "@/lib/utils";
import { resolveFileUrl } from "@/lib/utils/resolve-file-url";

interface ReadyDraftRow {
  id: number;
  title?: string;
  versionNumber?: string | null;
  organization?: { name?: string | null } | null;
  docType?: { name?: string | null } | null;
  submittedBy?: { fullName?: string | null; email?: string | null } | null;
}

type ManageTabKey = "applications" | "registered" | "ready";

function StatusBadge({ status }: { status: string }) {
  if (status === "approved") {
    return (
      <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 border dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800">
        <CheckCircle2 className="mr-1 h-3 w-3" />
        Approved
      </Badge>
    );
  }
  if (status === "rejected") {
    return (
      <Badge className="bg-red-100 text-red-800 border-red-200 border dark:bg-red-950/50 dark:text-red-300 dark:border-red-800">
        <XCircle className="mr-1 h-3 w-3" />
        Rejected
      </Badge>
    );
  }
  if (status === "resubmitted") {
    return (
      <Badge className="bg-blue-100 text-blue-800 border-blue-200 border dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800">
        <RotateCcw className="mr-1 h-3 w-3" />
        Resubmitted
      </Badge>
    );
  }
  return (
    <Badge className="bg-amber-100 text-amber-800 border-amber-200 border dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800">
      <Clock className="mr-1 h-3 w-3" />
      Pending
    </Badge>
  );
}

export default function ManageRepositoryApplicationsPage() {
  const { hasAny } = useCurrentUser();
  const canCreateRegistry = hasAny([PERMISSIONS.POLICY_ADD_REPOSITORY]);
  const canViewReadyDrafts = hasAny([
    PERMISSIONS.POLICY_ADD_REPOSITORY,
    PERMISSIONS.POLICY_PSR_DECISION,
  ]);
  const canTogglePublish = hasAny([
    PERMISSIONS.POLICY_ADD_REPOSITORY,
    PERMISSIONS.POLICY_CHANGE_REPOSITORY,
    PERMISSIONS.POLICY_PSR_DECISION,
  ]);
  const canPublishVersion = hasAny([
    PERMISSIONS.POLICY_ADD_REPOSITORY,
    PERMISSIONS.POLICY_CHANGE_REPOSITORY,
    PERMISSIONS.POLICY_ADD_REPOSITORY_VERSION,
    PERMISSIONS.POLICY_CHANGE_REPOSITORY_VERSION,
    PERMISSIONS.POLICY_PSR_DECISION,
  ]);

  const togglePublishMutation = useToggleAnyPolicyPublishStatus();

  const [activeTab, setActiveTab] = useState<ManageTabKey>("applications");
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 300);

  const [readySearch, setReadySearch] = useState("");

  const [repoSearch, setRepoSearch] = useState("");
  const [repoPublishFilter, setRepoPublishFilter] = useState<
    "all" | "published" | "unpublished"
  >("all");
  const [repoAccessFilter, setRepoAccessFilter] = useState<
    "all" | "public" | "restricted"
  >("all");
  const debouncedRepoSearch = useDebounce(repoSearch, 300);

  // Quick-action dialog states
  const [quickReviewApp, setQuickReviewApp] =
    useState<RepositoryApplicationItem | null>(null);
  const [quickReviewDecision, setQuickReviewDecision] = useState<
    "approved" | "rejected"
  >("approved");
  const [publishVersionPolicy, setPublishVersionPolicy] =
    useState<PolicyRepositoryItem | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const tab = params.get("tab");
    if (tab === "registered" || tab === "ready" || tab === "applications") {
      setActiveTab(tab);
    }
  }, []);

  const handleTabChange = (nextTab: string) => {
    const typed = nextTab as ManageTabKey;
    setActiveTab(typed);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", typed);
      window.history.replaceState({}, "", url.toString());
    }
  };

  const {
    data: applicationsRes,
    isLoading,
    isFetching,
    refetch,
  } = useManageRepositoryApplications({
    status: statusFilter,
    search: debouncedSearch || undefined,
    page,
    limit: 10,
  });

  const mappedPublishStatus =
    repoPublishFilter === "published"
      ? true
      : repoPublishFilter === "unpublished"
        ? false
        : undefined;

  const {
    data: registeredRes,
    isLoading: isLoadingRepo,
    isFetching: isFetchingRepo,
    refetch: refetchRepo,
  } = usePolicyRepository({
    scope: "manage",
    search: debouncedRepoSearch || undefined,
    publish_status: mappedPublishStatus,
    access_level: repoAccessFilter !== "all" ? repoAccessFilter : undefined,
    limit: 100,
  });

  const {
    data: readyDraftsRes,
    isLoading: isLoadingReady,
    isFetching: isFetchingReady,
    refetch: refetchReady,
  } = useReadyForRegistrationDrafts({ enabled: canViewReadyDrafts });

  const applications = applicationsRes?.data ?? [];
  const readyDrafts = (readyDraftsRes?.data ?? []) as ReadyDraftRow[];
  const filteredReadyDrafts = readyDrafts.filter((d) => {
    if (!readySearch.trim()) return true;
    const q = readySearch.toLowerCase();
    return (
      String(d.title ?? "").toLowerCase().includes(q) ||
      String(d.organization?.name ?? "").toLowerCase().includes(q) ||
      String(d.submittedBy?.fullName ?? d.submittedBy?.email ?? "")
        .toLowerCase()
        .includes(q)
    );
  });

  const meta = applicationsRes?.meta;
  const stats = meta?.statistics ?? {
    total: applications.length,
    pending: 0,
    resubmitted: 0,
    approved: 0,
    rejected: 0,
  };
  const needsReviewCount = stats.pending + (stats.resubmitted ?? 0);

  const registeredPolicies = registeredRes?.data ?? [];
  const repoStats = registeredRes?.meta?.statistics ?? {
    totalRegistered: registeredPolicies.length,
    published: registeredPolicies.filter((p) => p.status === "Published").length,
    unpublished: registeredPolicies.filter((p) => p.status !== "Published")
      .length,
    readyForRegistration: 0,
  };

  const applicationCards = [
    {
      key: "all",
      label: "All Applications",
      value: stats.total,
      sub: "Total submissions received",
      icon: Layers,
      color: "text-primary",
      bg: "bg-primary/10",
      border: "border-primary/20",
      activeRing: "ring-primary/50 border-primary/40",
    },
    {
      key: "needs_review",
      label: "Needs Review",
      value: needsReviewCount,
      sub: `${stats.pending} pending · ${stats.resubmitted ?? 0} resubmitted`,
      icon: AlertCircle,
      color: "text-amber-600",
      bg: "bg-amber-50 dark:bg-amber-950/40",
      border: "border-amber-200 dark:border-amber-900",
      activeRing: "ring-amber-500/60 border-amber-400",
    },
    {
      key: "resubmitted",
      label: "Resubmitted",
      value: stats.resubmitted ?? 0,
      sub: "Revised after rejection",
      icon: RotateCcw,
      color: "text-blue-600",
      bg: "bg-blue-50 dark:bg-blue-950/40",
      border: "border-blue-200 dark:border-blue-900",
      activeRing: "ring-blue-500/60 border-blue-400",
    },
    {
      key: "approved",
      label: "Approved",
      value: stats.approved,
      sub: "Registered in repository",
      icon: CheckCircle2,
      color: "text-emerald-600",
      bg: "bg-emerald-50 dark:bg-emerald-950/40",
      border: "border-emerald-200 dark:border-emerald-900",
      activeRing: "ring-emerald-500/60 border-emerald-400",
    },
    {
      key: "rejected",
      label: "Rejected",
      value: stats.rejected,
      sub: "Returned for revision",
      icon: XCircle,
      color: "text-rose-600",
      bg: "bg-rose-50 dark:bg-rose-950/40",
      border: "border-rose-200 dark:border-rose-900",
      activeRing: "ring-rose-500/60 border-rose-400",
    },
  ];

  const registeredCards = [
    {
      key: "all" as const,
      label: "Total Registered",
      value: repoStats.totalRegistered,
      sub: "All entries in official registry",
      icon: Library,
      color: "text-primary",
      bg: "bg-primary/10",
      border: "border-primary/20",
      activeRing: "ring-primary/50 border-primary/40",
    },
    {
      key: "published" as const,
      label: "Published Live",
      value: repoStats.published,
      sub: "Visible in Policy Repository",
      icon: Globe,
      color: "text-emerald-600",
      bg: "bg-emerald-50 dark:bg-emerald-950/40",
      border: "border-emerald-200 dark:border-emerald-900",
      activeRing: "ring-emerald-500/60 border-emerald-400",
    },
    {
      key: "unpublished" as const,
      label: "Unpublished Staging",
      value: repoStats.unpublished,
      sub: "Hidden until switched live",
      icon: FileClock,
      color: "text-amber-600",
      bg: "bg-amber-50 dark:bg-amber-950/40",
      border: "border-amber-200 dark:border-amber-900",
      activeRing: "ring-amber-500/60 border-amber-400",
    },
  ];

  return (
    <PageContainer
      title="Manage Repository & Applications"
      description="Review submitted repository applications, publish policies live, manage versions, and register PSR-approved drafts."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" asChild size="sm" className="rounded-xl h-9 gap-1.5">
            <Link href="/policies/repository">
              <Library className="h-4 w-4" />
              <span>Browse Repository</span>
            </Link>
          </Button>
          {canCreateRegistry && (
            <Button asChild size="sm" className="rounded-xl h-9 gap-1.5">
              <Link href="/policies/repository/create">
                <Plus className="h-4 w-4" />
                <span>Register Policy</span>
              </Link>
            </Button>
          )}
        </div>
      }
    >
      <Tabs
        value={activeTab}
        onValueChange={handleTabChange}
        className="w-full space-y-6"
      >
        {/* Scrollable Sleek Pill Tab Bar */}
        <div className="bg-muted/60 dark:bg-muted/40 p-1.5 rounded-2xl border border-border/40 shadow-2xs overflow-x-auto scrollbar-none">
          <TabsList className="w-full justify-start bg-transparent p-0 gap-1.5 h-auto border-none shadow-none min-w-max">
            <TabsTrigger
              value="applications"
              className="data-[state=active]:bg-background data-[state=active]:text-primary data-[state=active]:shadow-2xs rounded-xl h-10 px-4 font-semibold text-xs text-muted-foreground hover:text-foreground transition-all duration-200 border border-transparent data-[state=active]:border-border/60 gap-2 cursor-pointer"
            >
              <Clock className="h-4 w-4 shrink-0" />
              <span>Applications Queue</span>
              <Badge
                variant="secondary"
                className={cn(
                  "text-[10px] px-1.5 py-0.5 font-bold border-none rounded-md",
                  needsReviewCount > 0
                    ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                    : "bg-primary/10 text-primary",
                )}
              >
                {needsReviewCount > 0
                  ? `${needsReviewCount} to review`
                  : stats.total}
              </Badge>
            </TabsTrigger>

            <TabsTrigger
              value="registered"
              className="data-[state=active]:bg-background data-[state=active]:text-primary data-[state=active]:shadow-2xs rounded-xl h-10 px-4 font-semibold text-xs text-muted-foreground hover:text-foreground transition-all duration-200 border border-transparent data-[state=active]:border-border/60 gap-2 cursor-pointer"
            >
              <Library className="h-4 w-4 shrink-0" />
              <span>All Registered Policies</span>
              <Badge
                variant="secondary"
                className="text-[10px] px-1.5 py-0.5 font-bold bg-primary/10 text-primary border-none rounded-md"
              >
                {repoStats.totalRegistered}
              </Badge>
            </TabsTrigger>

            {canViewReadyDrafts && (
              <TabsTrigger
                value="ready"
                className="data-[state=active]:bg-background data-[state=active]:text-primary data-[state=active]:shadow-2xs rounded-xl h-10 px-4 font-semibold text-xs text-muted-foreground hover:text-foreground transition-all duration-200 border border-transparent data-[state=active]:border-border/60 gap-2 cursor-pointer"
              >
                <FileCheck2 className="h-4 w-4 shrink-0" />
                <span>Ready for Registration</span>
                <Badge
                  variant="secondary"
                  className="text-[10px] px-1.5 py-0.5 font-bold bg-teal-500/15 text-teal-700 dark:text-teal-300 border-none rounded-md"
                >
                  {repoStats.readyForRegistration ?? readyDrafts.length}
                </Badge>
              </TabsTrigger>
            )}
          </TabsList>
        </div>

        {/* Tab 1: Repository Applications Queue */}
        <TabsContent value="applications" className="mt-0 space-y-6">
          <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 xl:grid-cols-5">
            {applicationCards.map((card) => {
              const Icon = card.icon;
              const isActive = statusFilter === card.key;
              return (
                <Card
                  key={card.key}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setStatusFilter((prev) =>
                      prev === card.key && card.key !== "all" ? "all" : card.key,
                    );
                    setPage(1);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setStatusFilter((prev) =>
                        prev === card.key && card.key !== "all"
                          ? "all"
                          : card.key,
                      );
                      setPage(1);
                    }
                  }}
                  className={cn(
                    "cursor-pointer border rounded-2xl shadow-2xs transition-all hover:shadow-md",
                    card.border,
                    isActive && cn("ring-2 shadow-sm", card.activeRing),
                  )}
                >
                  <CardContent className="flex items-center gap-3.5 p-4">
                    <div className={cn("shrink-0 rounded-xl p-2.5", card.bg)}>
                      <Icon className={cn("h-4.5 w-4.5", card.color)} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xl font-bold leading-none">
                        {card.value}
                      </p>
                      <p className="text-xs font-semibold text-foreground mt-1 truncate">
                        {card.label}
                      </p>
                      <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                        {card.sub}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <Card className="rounded-2xl shadow-2xs">
            <CardHeader className="pb-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="text-base">
                    Repository Registration Queue
                  </CardTitle>
                  <CardDescription>
                    Use quick Approve / Reject actions right in the queue, or open Details to inspect full audit trail & versions.
                  </CardDescription>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => refetch()}
                  disabled={isFetching}
                  className="rounded-xl self-start sm:self-auto"
                >
                  <RefreshCw
                    className={cn(
                      "mr-2 h-3.5 w-3.5",
                      isFetching && "animate-spin",
                    )}
                  />
                  Refresh
                </Button>
              </div>

              <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search by draft title, applicant, or issue type..."
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                    className="pl-9 rounded-xl"
                  />
                </div>
                <Select
                  value={statusFilter}
                  onValueChange={(val) => {
                    setStatusFilter(val);
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="w-full sm:w-[230px] rounded-xl">
                    <SelectValue placeholder="All Statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="needs_review">
                      Needs Review (Pending & Resubmitted)
                    </SelectItem>
                    <SelectItem value="pending">Pending Only</SelectItem>
                    <SelectItem value="resubmitted">Resubmitted Only</SelectItem>
                    <SelectItem value="approved">Approved</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>

            <CardContent className="px-4 sm:px-6 pb-6">
              <div className="overflow-x-auto rounded-xl border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Policy Draft</TableHead>
                      <TableHead className="hidden md:table-cell">
                        Applicant
                      </TableHead>
                      <TableHead className="hidden lg:table-cell">
                        Classification
                      </TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Quick Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoading ? (
                      <TableRow>
                        <TableCell colSpan={5} className="h-32 text-center">
                          <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" />
                        </TableCell>
                      </TableRow>
                    ) : applications.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={5}
                          className="h-32 text-center text-muted-foreground"
                        >
                          No repository applications match your current filter.
                        </TableCell>
                      </TableRow>
                    ) : (
                      applications.map((app) => {
                        const needsReview =
                          app.status === "pending" ||
                          app.status === "resubmitted";
                        const rawDoc =
                          app.policyDocumentSource || app.draftFile;
                        const docUrl = rawDoc
                          ? resolveFileUrl(rawDoc) ?? rawDoc
                          : null;

                        return (
                          <TableRow key={app.id}>
                            <TableCell className="min-w-[200px]">
                              <div className="flex flex-wrap items-center gap-2">
                                <Link
                                  href={`/policies/repository/manage-applications/${app.id}`}
                                  className="font-semibold text-foreground hover:text-primary"
                                >
                                  {app.draftTitle}
                                </Link>
                                {app.latestVersionNumber && (
                                  <Badge
                                    variant="outline"
                                    className="font-mono text-[10px]"
                                  >
                                    {app.latestVersionNumber}
                                  </Badge>
                                )}
                              </div>
                              <div className="mt-0.5 text-xs text-muted-foreground">
                                {app.draftOrganization || "—"}
                              </div>
                              {app.registeredPolicySerial && (
                                <p className="mt-0.5 font-mono text-[11px] text-emerald-700 dark:text-emerald-300">
                                  Serial: {app.registeredPolicySerial}
                                </p>
                              )}
                            </TableCell>

                            <TableCell className="hidden md:table-cell">
                              <div className="text-xs font-medium">
                                {app.submittedByName}
                              </div>
                              <div className="text-[11px] text-muted-foreground">
                                {app.submittedByEmail}
                              </div>
                            </TableCell>

                            <TableCell className="hidden lg:table-cell">
                              <div className="text-xs font-medium">
                                {app.issueTypeName}
                              </div>
                              <div className="text-[11px] text-muted-foreground capitalize">
                                {app.classificationName} · {app.accessLevel}
                              </div>
                            </TableCell>

                            <TableCell>
                              <StatusBadge status={app.status} />
                            </TableCell>

                            <TableCell className="text-right">
                              <div className="flex flex-wrap justify-end gap-1.5">
                                {needsReview && (
                                  <>
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="outline"
                                      className="h-8 px-2.5 text-xs border-emerald-200 bg-emerald-50/70 text-emerald-700 hover:bg-emerald-100 hover:text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300"
                                      onClick={() => {
                                        setQuickReviewApp(app);
                                        setQuickReviewDecision("approved");
                                      }}
                                    >
                                      <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                                      Approve
                                    </Button>
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="outline"
                                      className="h-8 px-2.5 text-xs border-red-200 bg-red-50/70 text-red-700 hover:bg-red-100 hover:text-red-800 dark:border-red-800 dark:bg-red-950/30 dark:text-red-300"
                                      onClick={() => {
                                        setQuickReviewApp(app);
                                        setQuickReviewDecision("rejected");
                                      }}
                                    >
                                      <XCircle className="mr-1 h-3.5 w-3.5" />
                                      Reject
                                    </Button>
                                  </>
                                )}
                                {docUrl && !needsReview && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    asChild
                                    className="h-8 px-2.5 text-xs"
                                  >
                                    <a
                                      href={docUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                    >
                                      <FileText className="mr-1 h-3.5 w-3.5" />
                                      Doc
                                    </a>
                                  </Button>
                                )}
                                {app.registeredPolicy && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    asChild
                                    className="h-8 px-2.5 text-xs"
                                  >
                                    <Link
                                      href={`/policies/repository/manage-applications/policy/${app.registeredPolicy}`}
                                    >
                                      <Settings2 className="mr-1 h-3.5 w-3.5" />
                                      Policy
                                    </Link>
                                  </Button>
                                )}
                                <Button
                                  asChild
                                  size="sm"
                                  variant={needsReview ? "default" : "outline"}
                                  className="h-8 px-2.5 text-xs"
                                >
                                  <Link
                                    href={`/policies/repository/manage-applications/${app.id}`}
                                  >
                                    <Eye className="mr-1.5 h-3.5 w-3.5" />
                                    {needsReview ? "Details" : "Manage"}
                                  </Link>
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>

              {meta && meta.totalPages > 1 && (
                <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    Page {meta.page} of {meta.totalPages} ({meta.total} total)
                  </span>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={meta.page <= 1}
                      onClick={() => setPage((p) => p - 1)}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={meta.page >= meta.totalPages}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 2: All Registered Policies */}
        <TabsContent value="registered" className="mt-0 space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            {registeredCards.map((card) => {
              const Icon = card.icon;
              const isActive = repoPublishFilter === card.key;
              return (
                <Card
                  key={card.key}
                  role="button"
                  tabIndex={0}
                  onClick={() =>
                    setRepoPublishFilter((prev) =>
                      prev === card.key && card.key !== "all" ? "all" : card.key,
                    )
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setRepoPublishFilter((prev) =>
                        prev === card.key && card.key !== "all"
                          ? "all"
                          : card.key,
                      );
                    }
                  }}
                  className={cn(
                    "cursor-pointer border rounded-2xl shadow-2xs transition-all hover:shadow-md",
                    card.border,
                    isActive && cn("ring-2 shadow-sm", card.activeRing),
                  )}
                >
                  <CardContent className="flex items-center gap-4 p-4 sm:p-5">
                    <div className={cn("shrink-0 rounded-xl p-3", card.bg)}>
                      <Icon className={cn("h-5 w-5", card.color)} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-2xl font-bold leading-none">
                        {card.value}
                      </p>
                      <p className="text-xs font-semibold text-foreground mt-1.5">
                        {card.label}
                      </p>
                      <p className="text-[11px] text-muted-foreground mt-0.5 truncate">
                        {card.sub}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <Card className="rounded-2xl shadow-2xs">
            <CardHeader className="pb-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="text-base">
                    All Registered Policies
                  </CardTitle>
                  <CardDescription>
                    Toggle publication status inline, publish new policy versions directly, or manage full registry settings.
                  </CardDescription>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => refetchRepo()}
                  disabled={isFetchingRepo}
                  className="rounded-xl self-start sm:self-auto"
                >
                  <RefreshCw
                    className={cn(
                      "mr-2 h-3.5 w-3.5",
                      isFetchingRepo && "animate-spin",
                    )}
                  />
                  Refresh
                </Button>
              </div>

              <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search by title, serial number, or organization..."
                    value={repoSearch}
                    onChange={(e) => setRepoSearch(e.target.value)}
                    className="pl-9 rounded-xl"
                  />
                </div>
                <Select
                  value={repoPublishFilter}
                  onValueChange={(val) =>
                    setRepoPublishFilter(
                      val as "all" | "published" | "unpublished",
                    )
                  }
                >
                  <SelectTrigger className="w-full sm:w-[180px] rounded-xl">
                    <SelectValue placeholder="Publication" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="published">Published Live</SelectItem>
                    <SelectItem value="unpublished">Unpublished</SelectItem>
                  </SelectContent>
                </Select>
                <Select
                  value={repoAccessFilter}
                  onValueChange={(val) =>
                    setRepoAccessFilter(val as "all" | "public" | "restricted")
                  }
                >
                  <SelectTrigger className="w-full sm:w-[160px] rounded-xl">
                    <SelectValue placeholder="Access Level" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Access</SelectItem>
                    <SelectItem value="public">Public</SelectItem>
                    <SelectItem value="restricted">Restricted</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>

            <CardContent className="px-4 sm:px-6 pb-6">
              <div className="overflow-x-auto rounded-xl border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Policy Title</TableHead>
                      <TableHead className="hidden md:table-cell">
                        Serial & Version
                      </TableHead>
                      <TableHead className="hidden lg:table-cell">
                        Access & Effective Date
                      </TableHead>
                      <TableHead>Publication</TableHead>
                      <TableHead className="text-right">Quick Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoadingRepo ? (
                      <TableRow>
                        <TableCell colSpan={5} className="h-32 text-center">
                          <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" />
                        </TableCell>
                      </TableRow>
                    ) : registeredPolicies.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={5}
                          className="h-32 text-center text-muted-foreground"
                        >
                          No registered policies match your filters.
                        </TableCell>
                      </TableRow>
                    ) : (
                      registeredPolicies.map((policy) => (
                        <TableRow key={policy.id}>
                          <TableCell className="min-w-[200px]">
                            <Link
                              href={`/policies/repository/manage-applications/policy/${policy.id}`}
                              className="font-semibold text-foreground hover:text-primary"
                            >
                              {policy.draftPolicy}
                            </Link>
                            <div className="mt-0.5 text-xs text-muted-foreground">
                              {policy.organizationName || "—"} ·{" "}
                              {policy.docType || "Policy"}
                            </div>
                          </TableCell>

                          <TableCell className="hidden md:table-cell">
                            <div className="font-mono text-xs font-semibold">
                              {policy.serialNumber}
                            </div>
                            <div className="text-[11px] text-muted-foreground">
                              {policy.versionCode}
                            </div>
                          </TableCell>

                          <TableCell className="hidden lg:table-cell text-xs text-muted-foreground">
                            <div className="inline-flex items-center gap-1 capitalize font-medium text-foreground">
                              {policy.accessLevel === "restricted" ? (
                                <Lock className="h-3 w-3 text-rose-600" />
                              ) : (
                                <Globe className="h-3 w-3 text-emerald-600" />
                              )}
                              {policy.accessLevel}
                            </div>
                            <div>Effective: {policy.effectiveDate || "—"}</div>
                          </TableCell>

                          <TableCell>
                            <div className="flex items-center gap-2.5">
                              <Badge
                                variant="outline"
                                className={cn(
                                  policy.status === "Published"
                                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                    : "border-amber-200 bg-amber-50 text-amber-700",
                                )}
                              >
                                {policy.status}
                              </Badge>
                              {canTogglePublish && (
                                <Switch
                                  aria-label={`Toggle publication for ${policy.draftPolicy}`}
                                  checked={policy.status === "Published"}
                                  disabled={togglePublishMutation.isPending}
                                  onCheckedChange={(checked) => {
                                    togglePublishMutation.mutate(
                                      {
                                        policyId: policy.id,
                                        publishStatus: checked,
                                      },
                                      {
                                        onSuccess: () => {
                                          toast.success(
                                            checked
                                              ? `"${policy.draftPolicy}" is now published.`
                                              : `"${policy.draftPolicy}" is now unpublished.`,
                                          );
                                          void refetchRepo();
                                        },
                                        onError: (err: unknown) => {
                                          const msg =
                                            err instanceof Error
                                              ? err.message
                                              : "Failed to update publication status.";
                                          toast.error(msg);
                                        },
                                      },
                                    );
                                  }}
                                />
                              )}
                            </div>
                          </TableCell>

                          <TableCell className="text-right">
                            <div className="flex flex-wrap justify-end gap-1.5">
                              {canPublishVersion && (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  className="h-8 px-2.5 text-xs"
                                  onClick={() => setPublishVersionPolicy(policy)}
                                >
                                  <GitBranch className="mr-1 h-3.5 w-3.5" />
                                  New Version
                                </Button>
                              )}
                              <Button
                                variant="outline"
                                size="sm"
                                asChild
                                className="h-8 px-2.5 text-xs"
                                title="View in Browse Repository"
                              >
                                <Link href={`/policies/repository/${policy.id}`}>
                                  <ExternalLink className="mr-1 h-3.5 w-3.5" />
                                  Browse
                                </Link>
                              </Button>
                              <Button
                                asChild
                                size="sm"
                                variant="default"
                                className="h-8 px-2.5 text-xs"
                              >
                                <Link
                                  href={`/policies/repository/manage-applications/policy/${policy.id}`}
                                >
                                  <Settings2 className="mr-1.5 h-3.5 w-3.5" />
                                  Manage
                                </Link>
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 3: Ready for Registration Drafts */}
        {canViewReadyDrafts && (
          <TabsContent value="ready" className="mt-0 space-y-6">
            <Card className="border-teal-200/70 bg-teal-50/40 dark:border-teal-900/50 dark:bg-teal-950/20 rounded-2xl shadow-2xs">
              <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5">
                <div className="flex items-center gap-3.5">
                  <div className="shrink-0 rounded-xl bg-teal-500/15 p-3 text-teal-700 dark:text-teal-300">
                    <FileCheck2 className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-foreground">
                      {readyDrafts.length} PSR-Approved Draft
                      {readyDrafts.length === 1 ? "" : "s"} Awaiting Repository
                      Registration
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Inspect any draft or click Register Policy to assign an official serial number and publish it directly.
                    </p>
                  </div>
                </div>
                {canCreateRegistry && (
                  <Button
                    asChild
                    size="sm"
                    className="rounded-xl shrink-0 self-start sm:self-auto"
                  >
                    <Link href="/policies/repository/create">
                      <Plus className="mr-1.5 h-4 w-4" />
                      Manual Registration
                    </Link>
                  </Button>
                )}
              </CardContent>
            </Card>

            <Card className="rounded-2xl shadow-2xs">
              <CardHeader className="pb-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle className="text-base">
                      PSR-Approved Drafts Ready for Registration
                    </CardTitle>
                    <CardDescription>
                      Drafts approved at PSR stage that do not yet have a repository entry.
                    </CardDescription>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => refetchReady()}
                    disabled={isFetchingReady}
                    className="rounded-xl self-start sm:self-auto"
                  >
                    <RefreshCw
                      className={cn(
                        "mr-2 h-3.5 w-3.5",
                        isFetchingReady && "animate-spin",
                      )}
                    />
                    Refresh
                  </Button>
                </div>

                <div className="mt-3 relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search ready drafts by title, organization, or author..."
                    value={readySearch}
                    onChange={(e) => setReadySearch(e.target.value)}
                    className="pl-9 rounded-xl"
                  />
                </div>
              </CardHeader>

              <CardContent className="px-4 sm:px-6 pb-6">
                <div className="overflow-x-auto rounded-xl border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Policy Draft</TableHead>
                        <TableHead className="hidden md:table-cell">
                          Author
                        </TableHead>
                        <TableHead className="hidden lg:table-cell">
                          Type & Version
                        </TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Quick Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {isLoadingReady ? (
                        <TableRow>
                          <TableCell colSpan={5} className="h-32 text-center">
                            <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" />
                          </TableCell>
                        </TableRow>
                      ) : filteredReadyDrafts.length === 0 ? (
                        <TableRow>
                          <TableCell
                            colSpan={5}
                            className="h-32 text-center text-muted-foreground"
                          >
                            No PSR-approved drafts awaiting registration.
                          </TableCell>
                        </TableRow>
                      ) : (
                        filteredReadyDrafts.map((draft) => (
                          <TableRow key={draft.id}>
                            <TableCell className="min-w-[200px]">
                              <Link
                                href={`/policies/drafts/manage-drafts/${draft.id}`}
                                className="font-semibold text-foreground hover:text-primary"
                              >
                                {draft.title}
                              </Link>
                              <div className="mt-0.5 text-xs text-muted-foreground">
                                {draft.organization?.name || "—"} · Draft #
                                {draft.id}
                              </div>
                            </TableCell>
                            <TableCell className="hidden md:table-cell">
                              <div className="text-xs font-medium">
                                {draft.submittedBy?.fullName ||
                                  draft.submittedBy?.email ||
                                  "—"}
                              </div>
                            </TableCell>
                            <TableCell className="hidden lg:table-cell text-xs text-muted-foreground">
                              <div>{draft.docType?.name || "Policy Draft"}</div>
                              <div>{draft.versionNumber || "v1.0"}</div>
                            </TableCell>
                            <TableCell>
                              <Badge className="bg-teal-100 text-teal-800 border-teal-200 border">
                                PSR Approved
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex flex-wrap justify-end gap-1.5">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  asChild
                                  className="h-8 text-xs"
                                >
                                  <Link
                                    href={`/policies/drafts/manage-drafts/${draft.id}`}
                                  >
                                    <Eye className="mr-1.5 h-3.5 w-3.5" />
                                    Draft
                                  </Link>
                                </Button>
                                {canCreateRegistry && (
                                  <Button size="sm" asChild className="h-8 text-xs">
                                    <Link
                                      href={`/policies/repository/create?draftId=${draft.id}`}
                                    >
                                      <Plus className="mr-1.5 h-3.5 w-3.5" />
                                      Register
                                    </Link>
                                  </Button>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>

      {/* Quick Review Dialog for Applications Queue */}
      <QuickReviewApplicationDialog
        application={quickReviewApp}
        initialDecision={quickReviewDecision}
        open={Boolean(quickReviewApp)}
        onOpenChange={(open) => !open && setQuickReviewApp(null)}
        onCompleted={() => {
          void refetch();
          void refetchRepo();
        }}
      />

      {/* Quick Publish New Version Dialog for Registered Policies */}
      {publishVersionPolicy && (
        <PublishVersionDialog
          open={Boolean(publishVersionPolicy)}
          onOpenChange={(open) => !open && setPublishVersionPolicy(null)}
          policyId={publishVersionPolicy.id}
          currentVersionCode={publishVersionPolicy.versionCode}
          currentSerialNumber={publishVersionPolicy.serialNumber}
          policyTitle={publishVersionPolicy.draftPolicy}
        />
      )}
    </PageContainer>
  );
}
