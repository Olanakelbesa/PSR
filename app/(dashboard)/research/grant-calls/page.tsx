"use client";

import { useMemo, useState } from "react";
import {
  Search,
  Filter,
  RefreshCw,
  Layers,
  ShieldAlert,
  X,
  LayoutGrid,
  List,
  ArrowUpDown,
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
import {
  GrantCallCard,
  isGrantCallOpen,
  getGrantCallDeadlineInfo,
} from "@/components/features/research/grant-calls/GrantCallCard";
import {
  GrantCallStats,
  type GrantCallFilterType,
} from "@/components/features/research/grant-calls/GrantCallStats";
import { cn } from "@/lib/utils";
import type { GrantCall } from "@/types/grant-call";

type SortOption = "closing_soon" | "newest" | "budget_high" | "title_asc";

export default function CallsForProposalsPage() {
  const { data, isLoading, isError, refetch } = useGrantCalls({ limit: 100 });
  const [statsFilter, setStatsFilter] = useState<GrantCallFilterType>("all");
  const [proposalTypeFilter, setProposalTypeFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [sortBy, setSortBy] = useState<SortOption>("closing_soon");

  // Only display published / non-draft grant calls for researchers
  const rawCalls: GrantCall[] = data?.data ?? [];
  const calls = useMemo(() => {
    return rawCalls.filter(
      (c) => (c.status ?? "").toLowerCase() !== "draft",
    );
  }, [rawCalls]);

  const stats = useMemo(() => {
    return {
      total: calls.length,
      open: calls.filter(isGrantCallOpen).length,
      closingSoon: calls.filter((c) => getGrantCallDeadlineInfo(c).isClosingSoon)
        .length,
      closed: calls.filter((c) => !isGrantCallOpen(c)).length,
    };
  }, [calls]);

  // Extract all unique proposal types for filtering
  const availableProposalTypes = useMemo(() => {
    const map = new Map<string | number, string>();
    calls.forEach((call) => {
      (call.proposalTypes ?? []).forEach((type) => {
        if (type.id && type.name) {
          map.set(type.id, type.name);
        }
      });
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [calls]);

  const filteredCalls = useMemo<GrantCall[]>(() => {
    const result = calls.filter((call) => {
      // 1. Stats filter
      if (statsFilter !== "all") {
        const isOpen = isGrantCallOpen(call);
        const { isClosingSoon } = getGrantCallDeadlineInfo(call);

        switch (statsFilter) {
          case "open":
            if (!isOpen) return false;
            break;
          case "closing_soon":
            if (!isClosingSoon) return false;
            break;
          case "closed":
            if (isOpen) return false;
            break;
        }
      }

      // 2. Proposal Type filter
      if (proposalTypeFilter !== "all") {
        const hasType = (call.proposalTypes ?? []).some(
          (t) => String(t.id) === proposalTypeFilter || t.name === proposalTypeFilter,
        );
        if (!hasType) return false;
      }

      // 3. Search Query
      const query = searchQuery.toLowerCase().trim();
      if (!query) return true;

      const searchableText = [
        call.title,
        call.shortDescription,
        call.description,
        call.eligibilityCriteria,
        call.currentYear,
        ...(call.proposalTypes ?? []).map((t) => t.name),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchableText.includes(query);
    });

    // Sort result
    return result.sort((a, b) => {
      if (sortBy === "title_asc") {
        return a.title.localeCompare(b.title);
      }
      if (sortBy === "budget_high") {
        const budgetA = Number(a.budget) || 0;
        const budgetB = Number(b.budget) || 0;
        return budgetB - budgetA;
      }
      if (sortBy === "closing_soon") {
        const aOpen = isGrantCallOpen(a);
        const bOpen = isGrantCallOpen(b);
        if (aOpen && !bOpen) return -1;
        if (!aOpen && bOpen) return 1;

        const dateA = a.closeDate ? new Date(a.closeDate).getTime() : Infinity;
        const dateB = b.closeDate ? new Date(b.closeDate).getTime() : Infinity;
        return dateA - dateB;
      }
      // "newest" by default
      const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return timeB - timeA;
    });
  }, [calls, searchQuery, statsFilter, proposalTypeFilter, sortBy]);

  const isFiltering =
    statsFilter !== "all" ||
    proposalTypeFilter !== "all" ||
    searchQuery.trim().length > 0;

  const resetFilters = () => {
    setStatsFilter("all");
    setProposalTypeFilter("all");
    setSearchQuery("");
  };

  if (isError) {
    return (
      <PageContainer
        title="Grant Calls"
        description="Browse available research funding and grant opportunities"
      >
        <Card className="border-destructive/20 bg-destructive/5 rounded-2xl">
          <CardContent className="p-12 text-center space-y-4">
            <ShieldAlert className="h-12 w-12 mx-auto text-destructive opacity-80" />
            <div className="space-y-1 max-w-md mx-auto">
              <h3 className="text-lg font-bold text-foreground">
                Unable to load grant opportunities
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
      title="Grant Calls"
      description="Browse available research funding opportunities and submit grant proposals"
    >
      <div className="space-y-6 w-full max-w-full">
        {/* Metric Cards (Drafts excluded) */}
        <GrantCallStats
          stats={stats}
          currentFilter={statsFilter}
          onFilterChange={setStatsFilter}
          isLoading={isLoading}
        />

        {/* Search & Filter Controls Toolbar */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          {/* Search Bar */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by title, topics, keywords or academic year..."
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
            {/* Proposal Type Select Filter */}
            {availableProposalTypes.length > 0 && (
              <Select
                value={proposalTypeFilter}
                onValueChange={setProposalTypeFilter}
              >
                <SelectTrigger className="w-full sm:w-48 h-11 rounded-xl bg-card border-border/80 text-xs sm:text-sm">
                  <Layers className="h-4 w-4 mr-2 text-primary opacity-70" />
                  <SelectValue placeholder="Proposal Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Proposal Types</SelectItem>
                  {availableProposalTypes.map((type) => (
                    <SelectItem key={type.id} value={String(type.id)}>
                      {type.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            {/* Sort Select */}
            <Select
              value={sortBy}
              onValueChange={(val) => setSortBy(val as SortOption)}
            >
              <SelectTrigger className="w-full sm:w-44 h-11 rounded-xl bg-card border-border/80 text-xs sm:text-sm">
                <ArrowUpDown className="h-4 w-4 mr-2 text-muted-foreground" />
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="closing_soon">Closing Soonest</SelectItem>
                <SelectItem value="newest">Newest Added</SelectItem>
                <SelectItem value="budget_high">Highest Budget</SelectItem>
                <SelectItem value="title_asc">Title (A - Z)</SelectItem>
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

            {/* Reset Filters button when active */}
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
              Showing <strong className="text-foreground font-semibold">{filteredCalls.length}</strong>{" "}
              {filteredCalls.length === 1 ? "opportunity" : "opportunities"}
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
        ) : filteredCalls.length > 0 ? (
          /* Cards Grid / List */
          <div
            className={cn(
              viewMode === "grid"
                ? "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5"
                : "flex flex-col gap-4",
            )}
          >
            {filteredCalls.map((call) => (
              <GrantCallCard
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
                    ? "No grant opportunities matched your active search or filters. Try adjusting your query or resetting filters."
                    : "There are currently no active grant calls available for application."}
                </p>
              </div>
              {isFiltering && (
                <Button
                  variant="outline"
                  onClick={resetFilters}
                  className="rounded-xl text-xs font-semibold"
                >
                  Clear All Filters
                </Button>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </PageContainer>
  );
}
