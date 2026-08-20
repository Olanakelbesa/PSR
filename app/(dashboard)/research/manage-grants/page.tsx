"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  Filter,
  FileText,
  CheckCircle2,
  Clock,
  Ban,
  FileEdit,
  LayoutGrid,
  List,
  ArrowUpDown,
  Layers,
  GraduationCap,
  X,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PageContainer } from "@/components/layout";
import { useGrantCalls } from "@/lib/queries/grant-calls";
import { ManageGrantCard } from "@/components/features/research/grant-calls/ManageGrantCard";
import { isGrantCallOpen } from "@/components/features/research/grant-calls/GrantCallCard";
import { cn } from "@/lib/utils";
import type { GrantCall } from "@/types/grant-call";

export default function ManageGrantsPage() {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [currentYearFilter, setCurrentYearFilter] = useState("");
  const [proposalTypeFilter, setProposalTypeFilter] = useState("");
  const [ordering, setOrdering] = useState("-created_at");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const limit = 12;

  const queryParams = useMemo(() => {
    return {
      page,
      limit,
      search: searchQuery.trim() || undefined,
      status: statusFilter === "all" ? undefined : statusFilter,
      current_year: currentYearFilter.trim() || undefined,
      proposal_types: proposalTypeFilter
        ? Number(proposalTypeFilter)
        : undefined,
      ordering,
    };
  }, [
    currentYearFilter,
    limit,
    ordering,
    page,
    proposalTypeFilter,
    searchQuery,
    statusFilter,
  ]);

  const { data, isLoading, isError, refetch } = useGrantCalls(queryParams);
  const calls: GrantCall[] = data?.data ?? [];
  const meta = data?.meta;

  useEffect(() => {
    setPage(1);
  }, [
    statusFilter,
    currentYearFilter,
    proposalTypeFilter,
    ordering,
    searchQuery,
  ]);

  const openCalls =
    meta?.statistics?.openCalls ?? calls.filter(isGrantCallOpen).length;
  const closedCalls =
    meta?.statistics?.closedCalls ??
    calls.filter((c) => (c.status ?? "").toLowerCase() === "closed").length;
  const draftCalls = calls.filter(
    (c) => (c.status ?? "").toLowerCase() === "draft",
  ).length;

  const currentYears = useMemo(() => {
    return Array.from(
      new Set(calls.map((call) => call.currentYear).filter(Boolean)),
    ) as string[];
  }, [calls]);

  const proposalTypeOptions = useMemo(() => {
    const options = new Map<string, string>();
    calls.forEach((call) => {
      (call.proposalTypes ?? []).forEach((proposalType) => {
        if (proposalType.id && proposalType.name) {
          options.set(String(proposalType.id), proposalType.name);
        }
      });
    });
    return Array.from(options.entries()).map(([value, label]) => ({
      value,
      label,
    }));
  }, [calls]);

  const handleFilterChange =
    (setter: (value: string) => void) => (value: string) => {
      setter(value);
      setPage(1);
    };

  const isFiltering =
    statusFilter !== "all" ||
    Boolean(currentYearFilter) ||
    Boolean(proposalTypeFilter) ||
    searchQuery.trim().length > 0;

  const resetFilters = () => {
    setStatusFilter("all");
    setCurrentYearFilter("");
    setProposalTypeFilter("");
    setSearchQuery("");
    setPage(1);
  };

  if (isError) {
    return (
      <PageContainer
        title="Manage Grant Calls"
        description="Maintain, publish, and configure grant funding opportunities"
      >
        <Card className="border-destructive/20 bg-destructive/5 rounded-2xl">
          <CardContent className="p-12 text-center space-y-4">
            <ShieldAlert className="h-12 w-12 mx-auto text-destructive opacity-80" />
            <div className="space-y-1 max-w-md mx-auto">
              <h3 className="text-lg font-bold text-foreground">
                Unable to load grant calls
              </h3>
              <p className="text-sm text-muted-foreground">
                An error occurred while communicating with the server. Please check your network connection and try again.
              </p>
            </div>
            <Button
              variant="outline"
              onClick={() => refetch()}
              className="gap-2 rounded-xl"
            >
              <RefreshCw className="h-4 w-4" />
              Retry
            </Button>
          </CardContent>
        </Card>
      </PageContainer>
    );
  }

  return (
    <PageContainer
      title="Manage Grant Calls"
      description="Create, maintain, and publish grant funding calls and manage submission parameters"
      actions={
        <Button asChild className="rounded-xl font-semibold gap-2 shadow-sm">
          <Link href="/research/manage-grants/new">
            <Plus className="h-4 w-4" />
            Create New Call
          </Link>
        </Button>
      }
    >
      <div className="space-y-6 w-full max-w-full">
        {/* Metric Cards (Drafts included for administrators) */}
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[
            {
              key: "all",
              label: "Total Opportunities",
              description: "All managed calls",
              value: meta?.total ?? calls.length,
              icon: FileText,
              color: "text-primary",
              bg: "bg-primary/10",
              activeBorder: "border-primary ring-2 ring-primary/20",
            },
            {
              key: "open",
              label: "Open Calls",
              description: "Accepting proposals",
              value: openCalls,
              icon: CheckCircle2,
              color: "text-emerald-600 dark:text-emerald-400",
              bg: "bg-emerald-500/10",
              activeBorder: "border-emerald-500 ring-2 ring-emerald-500/20",
            },
            {
              key: "draft",
              label: "Draft Calls",
              description: "Unpublished drafts",
              value: draftCalls,
              icon: FileEdit,
              color: "text-amber-600 dark:text-amber-400",
              bg: "bg-amber-500/10",
              activeBorder: "border-amber-500 ring-2 ring-amber-500/20",
            },
            {
              key: "closed",
              label: "Closed Calls",
              description: "Past deadline",
              value: closedCalls,
              icon: Ban,
              color: "text-slate-600 dark:text-slate-400",
              bg: "bg-slate-500/10",
              activeBorder: "border-slate-500 ring-2 ring-slate-500/20",
            },
          ].map((stat) => {
            const Icon = stat.icon;
            const isActive = statusFilter === stat.key;

            return (
              <Card
                key={stat.key}
                role="button"
                tabIndex={0}
                onClick={() => handleFilterChange(setStatusFilter)(stat.key)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleFilterChange(setStatusFilter)(stat.key);
                  }
                }}
                className={cn(
                  "cursor-pointer border bg-card transition-shadow duration-150 hover:shadow-md rounded-xl contain-paint",
                  isActive ? stat.activeBorder : "border-border/70",
                )}
              >
                <CardContent className="p-4 flex items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <p className="text-xs font-semibold text-muted-foreground truncate">
                      {stat.label}
                    </p>
                    <div className="text-2xl font-bold tracking-tight text-foreground">
                      {isLoading ? (
                        <Skeleton className="h-8 w-12" />
                      ) : (
                        stat.value
                      )}
                    </div>
                    <p className="text-[11px] text-muted-foreground/80 hidden sm:block truncate">
                      {stat.description}
                    </p>
                  </div>

                  <div className={cn("p-2.5 rounded-xl shrink-0", stat.bg)}>
                    <Icon className={cn("w-5 h-5", stat.color)} />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Filters & Controls Toolbar */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          {/* Search Bar */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search grant calls by title, keywords or criteria..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-9 h-11 rounded-xl bg-card border-border/80 text-sm w-full"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1 rounded-full"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Status Select */}
            <Select
              value={statusFilter}
              onValueChange={handleFilterChange(setStatusFilter)}
            >
              <SelectTrigger className="w-full sm:w-40 h-11 rounded-xl bg-card border-border/80 text-xs sm:text-sm">
                <Filter className="h-4 w-4 mr-2 text-muted-foreground" />
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="published">Published</SelectItem>
                <SelectItem value="open">Open</SelectItem>
                <SelectItem value="closed">Closed</SelectItem>
                <SelectItem value="archived">Archived</SelectItem>
              </SelectContent>
            </Select>

            {/* Year Select */}
            {currentYears.length > 0 && (
              <Select
                value={currentYearFilter || "all"}
                onValueChange={(val) =>
                  handleFilterChange(setCurrentYearFilter)(
                    val === "all" ? "" : val,
                  )
                }
              >
                <SelectTrigger className="w-full sm:w-36 h-11 rounded-xl bg-card border-border/80 text-xs sm:text-sm">
                  <GraduationCap className="h-4 w-4 mr-2 text-primary opacity-70" />
                  <SelectValue placeholder="Year" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Years</SelectItem>
                  {currentYears.map((year) => (
                    <SelectItem key={year} value={year}>
                      {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            {/* Proposal Type Select */}
            {proposalTypeOptions.length > 0 && (
              <Select
                value={proposalTypeFilter || "all"}
                onValueChange={(val) =>
                  handleFilterChange(setProposalTypeFilter)(
                    val === "all" ? "" : val,
                  )
                }
              >
                <SelectTrigger className="w-full sm:w-44 h-11 rounded-xl bg-card border-border/80 text-xs sm:text-sm">
                  <Layers className="h-4 w-4 mr-2 text-primary opacity-70" />
                  <SelectValue placeholder="Proposal Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  {proposalTypeOptions.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            {/* Ordering Select */}
            <Select
              value={ordering}
              onValueChange={handleFilterChange(setOrdering)}
            >
              <SelectTrigger className="w-full sm:w-44 h-11 rounded-xl bg-card border-border/80 text-xs sm:text-sm">
                <ArrowUpDown className="h-4 w-4 mr-2 text-muted-foreground" />
                <SelectValue placeholder="Order by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="-created_at">Newest First</SelectItem>
                <SelectItem value="created_at">Oldest First</SelectItem>
                <SelectItem value="title">Title (A - Z)</SelectItem>
                <SelectItem value="-title">Title (Z - A)</SelectItem>
                <SelectItem value="close_date">Closing Soonest</SelectItem>
              </SelectContent>
            </Select>

            {/* View Mode Toggle */}
            <div className="hidden sm:flex items-center border border-border/80 bg-card rounded-xl p-1 h-11">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setViewMode("grid")}
                className={cn(
                  "h-9 px-2.5 rounded-lg text-xs font-semibold gap-1.5",
                  viewMode === "grid"
                    ? "bg-primary/10 text-primary font-bold shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <LayoutGrid className="h-4 w-4" />
                <span className="hidden md:inline">Grid</span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setViewMode("list")}
                className={cn(
                  "h-9 px-2.5 rounded-lg text-xs font-semibold gap-1.5",
                  viewMode === "list"
                    ? "bg-primary/10 text-primary font-bold shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <List className="h-4 w-4" />
                <span className="hidden md:inline">List</span>
              </Button>
            </div>

            {/* Reset Filters */}
            {isFiltering && (
              <Button
                variant="ghost"
                onClick={resetFilters}
                className="h-11 px-3 text-xs font-semibold text-muted-foreground hover:text-foreground rounded-xl"
              >
                Reset
              </Button>
            )}
          </div>
        </div>

        {/* Results Counter */}
        {!isLoading && (
          <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
            <span>
              Showing <strong className="text-foreground font-semibold">{calls.length}</strong> of{" "}
              <strong className="text-foreground font-semibold">{meta?.total ?? calls.length}</strong>{" "}
              {calls.length === 1 ? "grant call" : "grant calls"}
              {isFiltering ? " matching filters" : ""}
            </span>
          </div>
        )}

        {/* Loading Skeletons */}
        {isLoading ? (
          <div
            className={cn(
              viewMode === "grid"
                ? "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5"
                : "space-y-4",
            )}
          >
            {Array.from({ length: 6 }).map((_, index) => (
              <Card
                key={index}
                className="overflow-hidden rounded-2xl border-border/60"
              >
                <Skeleton className="aspect-[16/9] w-full" />
                <div className="p-5 space-y-3">
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-5 w-4/5" />
                  <Skeleton className="h-10 w-full" />
                  <div className="pt-4 border-t flex justify-between gap-2">
                    <Skeleton className="h-9 flex-1 rounded-xl" />
                    <Skeleton className="h-9 flex-1 rounded-xl" />
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : calls.length > 0 ? (
          /* Cards Grid / List */
          <div
            className={cn(
              viewMode === "grid"
                ? "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5"
                : "flex flex-col gap-4",
            )}
          >
            {calls.map((call) => (
              <ManageGrantCard
                key={call.id}
                call={call}
                viewMode={viewMode}
              />
            ))}
          </div>
        ) : (
          /* Empty State */
          <Card className="rounded-2xl border-dashed border-border/80 bg-muted/20">
            <CardContent className="p-12 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mx-auto text-muted-foreground">
                <Filter className="h-6 w-6 opacity-60" />
              </div>
              <div className="space-y-1 max-w-sm mx-auto">
                <h3 className="text-base font-bold text-foreground">
                  No grant calls found
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {isFiltering
                    ? "No grant calls matched your filter parameters. Try adjusting your query or resetting filters."
                    : "No grant calls are currently registered in the system."}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                {isFiltering && (
                  <Button
                    variant="outline"
                    onClick={resetFilters}
                    className="rounded-xl text-xs font-semibold"
                  >
                    Clear Filters
                  </Button>
                )}
                <Button asChild className="rounded-xl text-xs font-semibold gap-1.5">
                  <Link href="/research/manage-grants/new">
                    <Plus className="h-3.5 w-3.5" />
                    Create First Call
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Server-Side Pagination */}
        {meta && meta.totalPages > 1 ? (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-border/60">
            <p className="text-xs text-muted-foreground">
              Page <strong className="text-foreground">{meta.page}</strong> of{" "}
              <strong className="text-foreground">{meta.totalPages}</strong> ({meta.total} total records)
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="rounded-xl text-xs h-9 px-4 font-medium"
                onClick={() => setPage((current) => Math.max(current - 1, 1))}
                disabled={page <= 1 || isLoading}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="rounded-xl text-xs h-9 px-4 font-medium"
                onClick={() =>
                  setPage((current) => Math.min(current + 1, meta.totalPages))
                }
                disabled={page >= meta.totalPages || isLoading}
              >
                Next
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </PageContainer>
  );
}
