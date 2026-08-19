"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpDown,
  BookOpen,
  Building2,
  Calendar,
  Download,
  Eye,
  FileText,
  Globe,
  Library,
  Lock,
  Maximize2,
  Microscope,
  Search,
  Sparkles,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import {
  useUnifiedSearch,
  type SearchResultItem,
} from "@/lib/queries/search";
import { extractFileName, resolveFileUrl, downloadRemoteFile } from "@/lib/utils/resolve-file-url";
import { tokenStorage } from "@/api";
import { useQueryClient } from "@tanstack/react-query";
import { SearchDocumentFullViewer } from "@/components/features/search/SearchDocumentFullViewer";

const PAGE_SIZE = 100;

type PublicationTab = "all" | "policy_repository" | "research_output";

const TABS: Array<{
  value: PublicationTab;
  label: string;
  shortLabel: string;
  description: string;
  icon: typeof Library;
}> = [
  {
    value: "all",
    label: "All",
    shortLabel: "All",
    description: "Published repository",
    icon: Library,
  },
  {
    value: "policy_repository",
    label: "Policy Docs",
    shortLabel: "Policies",
    description: "Published policies",
    icon: FileText,
  },
  {
    value: "research_output",
    label: "Research",
    shortLabel: "Research",
    description: "Approved outputs",
    icon: Microscope,
  },
];

function formatDate(dateValue?: string | null) {
  if (!dateValue) return "N/A";
  const parsed = new Date(dateValue);
  return Number.isNaN(parsed.getTime())
    ? dateValue
    : parsed.toLocaleDateString();
}

function getAccessBadgeClass(accessLevel?: string) {
  return accessLevel === "restricted"
    ? "bg-red-500/10 text-red-500 border-red-500/20"
    : "bg-emerald-500/10 text-emerald-500 border-emerald-500/20";
}

function getSourceBadgeClass(item: SearchResultItem) {
  if (item.source === "policy_repository") {
    return "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20";
  }
  const isExt = item.is_external || item.source_type === "external_research" || item.metadata?.is_external || item.metadata?.source_type === "external_research";
  return isExt
    ? "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/20"
    : "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/20";
}

function getSourceLabel(item: SearchResultItem) {
  if (item.source === "policy_repository") return "Policy";
  const isExt = item.is_external || item.source_type === "external_research" || item.metadata?.is_external || item.metadata?.source_type === "external_research";
  return isExt ? "External Research" : "Internal Research";
}

function isPublishedPolicy(item: SearchResultItem) {
  if (item.source !== "policy_repository") return true;
  const status = String(item.metadata?.status ?? "").toLowerCase();
  return !status || status === "published";
}

function resolveTabFromParams(
  typeParam: string | null,
  sourceParam: string | null,
): PublicationTab {
  const raw = (typeParam || sourceParam || "all").toLowerCase();
  if (raw === "research" || raw === "research_output") return "research_output";
  if (raw === "policy" || raw === "policy_docs" || raw === "policy_repository") {
    return "policy_repository";
  }
  return "all";
}

function tabToUrlType(tab: PublicationTab) {
  if (tab === "research_output") return "research";
  if (tab === "policy_repository") return "policy";
  return null;
}

export default function PublicPublicationsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const routeSearch = searchParams.get("search") ?? "";
  const routeSelected = searchParams.get("selected") ?? null;
  const routeSelectedSource = searchParams.get("selected_source") ?? null;
  const routeType = searchParams.get("type");
  const routeSource = searchParams.get("source");

  const [searchQuery, setSearchQuery] = useState(routeSearch);
  const [activeTab, setActiveTab] = useState<PublicationTab>(() =>
    resolveTabFromParams(routeType, routeSource),
  );
  const [selectedDoc, setSelectedDoc] = useState<SearchResultItem | null>(null);
  const [sortBy, setSortBy] = useState<"newest" | "oldest">("newest");
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    setSearchQuery(routeSearch);
  }, [routeSearch]);

  useEffect(() => {
    setActiveTab(resolveTabFromParams(routeType, routeSource));
  }, [routeType, routeSource]);

  const isAuth = typeof window !== "undefined" ? !!tokenStorage.get() : false;
  const [accessFilter, setAccessFilter] = useState<"all" | "public" | "restricted">("all");

  const { data, isLoading, isError } = useUnifiedSearch({
    search: routeSearch,
    source: activeTab,
    access_level: isAuth ? accessFilter : "public",
    mode: "hybrid",
    sort: sortBy === "newest" ? "date_desc" : "date_asc",
    page_size: PAGE_SIZE,
  });

  const publications = useMemo(() => {
    const results = (data?.results ?? []).filter(isPublishedPolicy);

    if (!searchQuery.trim()) return results;

    const q = searchQuery.toLowerCase();
    return results.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.document_type.toLowerCase().includes(q) ||
        item.snippet.toLowerCase().includes(q) ||
        String(item.metadata?.organization ?? "")
          .toLowerCase()
          .includes(q) ||
        String(item.metadata?.serial_number ?? "")
          .toLowerCase()
          .includes(q) ||
        String(item.metadata?.version_code ?? "")
          .toLowerCase()
          .includes(q),
    );
  }, [data?.results, searchQuery]);

  const tabCounts = useMemo(() => {
    const policy =
      data?.meta?.counts?.policy_repository ??
      publications.filter((item) => item.source === "policy_repository").length;
    const research =
      data?.meta?.counts?.research_outputs ??
      publications.filter((item) => item.source === "research_output").length;
    return {
      all: policy + research,
      policy_repository: policy,
      research_output: research,
    };
  }, [data?.meta?.counts, publications]);

  // Sync selected document from URL parameters if present
  useEffect(() => {
    if (!routeSelected || !data?.results) return;

    const match = publications.find(
      (item) =>
        String(item.id) === String(routeSelected) &&
        (!routeSelectedSource || item.source === routeSelectedSource),
    );

    if (match) {
      setSelectedDoc(match);
    }
  }, [routeSelected, routeSelectedSource, data?.results, publications]);

  const handleOpenDoc = (pub: SearchResultItem) => {
    setSelectedDoc(pub);
    const params = new URLSearchParams(searchParams.toString());
    params.set("selected", String(pub.id));
    params.set("selected_source", pub.source);
    router.replace(`/publications?${params.toString()}`, { scroll: false });
  };

  const handleCloseDoc = () => {
    setSelectedDoc(null);
    const params = new URLSearchParams(searchParams.toString());
    params.delete("selected");
    params.delete("selected_source");
    const qs = params.toString();
    router.replace(qs ? `/publications?${qs}` : "/publications", { scroll: false });
  };

  const handleTabChange = (value: string) => {
    const next = value as PublicationTab;
    setActiveTab(next);

    const params = new URLSearchParams(searchParams.toString());
    const typeValue = tabToUrlType(next);
    if (typeValue) {
      params.set("type", typeValue);
    } else {
      params.delete("type");
    }
    params.delete("source");
    params.delete("selected");
    params.delete("selected_source");
    const qs = params.toString();
    router.push(qs ? `/publications?${qs}` : "/publications");
  };

  const trackDownload = async (item: SearchResultItem) => {
    try {
      const token = tokenStorage.get();
      const headers: HeadersInit = { "Content-Type": "application/json", accept: "application/json" };
      if (token) headers.Authorization = `Bearer ${token}`;
      const url = item.source === "policy_repository"
        ? `/bff/v1/policy-repository/${item.id}/download/`
        : `/bff/v1/final-submissions/${item.id}/download/`;
      await fetch(url, { method: "POST", headers });
      queryClient.invalidateQueries({ queryKey: ["public-overview"] });
    } catch {
      // Best effort
    }
  };

  const handleDownload = async (item: SearchResultItem, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const rowKey = `${item.source}-${item.id}`;
    setDownloadingId(rowKey);
    const resolvedUrl = item.file_url && item.file_url !== "#" ? item.file_url : item.url;
    const isExternal = resolvedUrl.startsWith("http://") || resolvedUrl.startsWith("https://");

    if (isExternal) {
      window.open(resolvedUrl, "_blank", "noopener,noreferrer");
      setDownloadingId(null);
      return;
    }

    await trackDownload(item);
    setDownloadingId(null);
    downloadRemoteFile(resolvedUrl, extractFileName(resolvedUrl));
  };

  const emptyLabel =
    activeTab === "research_output"
      ? "research outputs"
      : activeTab === "policy_repository"
        ? "policy documents"
        : "publications";

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <main className="grow w-full">
        <section className="relative w-full h-[380px] md:h-[480px] overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 z-10 opacity-90" />

          <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
            <motion.div
              className="absolute top-[-10%] right-[-5%] w-[500px] h-[500px] bg-primary/10 rounded-full blur-3xl"
              animate={{ x: [0, 20, 0], y: [0, -10, 0] }}
              transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
            />
            <motion.div
              className="absolute bottom-[-10%] left-[-5%] w-[450px] h-[450px] bg-indigo-500/10 rounded-full blur-3xl"
              animate={{ x: [0, -15, 0], y: [0, 15, 0] }}
              transition={{
                duration: 18,
                repeat: Infinity,
                ease: "easeInOut",
                delay: 1,
              }}
            />
          </div>

          <Image
            alt="Research and Books"
            className="absolute inset-0 w-full h-full object-cover opacity-15 z-0 grayscale"
            src="https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&q=80&w=1920"
            width={1920}
            height={1080}
          />

          <div className="relative z-20 h-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col justify-center items-center text-center">
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="space-y-4"
            >
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white tracking-tight">
                Policy &{" "}
                <span className="text-primary">Research Repository</span>
              </h1>
              <p className="max-w-2xl text-base md:text-lg text-white leading-relaxed mx-auto">
                A centralized repository for accessing research publications,
                policy documents, reports, guidelines, and institutional
                resources.
              </p>
            </motion.div>
          </div>
        </section>

        {/* Tab & Search Navigation Section */}
        <section className="relative z-30 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-10 mb-12">
          <Card className="border border-border/80 shadow-2xl bg-card/95 backdrop-blur-xl p-4 sm:p-6 rounded-3xl space-y-6">
            {/* Filter Tabs */}
            <div className="grid grid-cols-3 gap-2 sm:gap-4 p-1.5 bg-muted/60 rounded-2xl border border-border/60">
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.value;
                const count = tabCounts[tab.value];

                return (
                  <button
                    key={tab.value}
                    type="button"
                    onClick={() => handleTabChange(tab.value)}
                    className={`flex flex-col sm:flex-row items-center justify-center gap-2 p-3 sm:py-3.5 rounded-xl font-bold text-xs sm:text-sm transition-all duration-200 ${
                      isActive
                        ? "bg-primary text-primary-foreground shadow-md scale-[1.02]"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{tab.label}</span>
                    <Badge
                      variant={isActive ? "secondary" : "outline"}
                      className="text-[10px] font-mono font-bold rounded-md px-1.5 py-0"
                    >
                      {count}
                    </Badge>
                  </button>
                );
              })}
            </div>

            {/* Search Input & Sort Controls */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="relative w-full sm:flex-1">
                <Search className="absolute left-4 top-3.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search titles, summaries, organization, serial numbers..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-11 h-11 rounded-2xl bg-background border-border/80 text-sm font-medium"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
                {isAuth && (
                  <div className="flex items-center p-1 bg-muted/70 rounded-2xl border border-border/80 gap-1 shrink-0">
                    {[
                      { value: "all", label: "All Access" },
                      { value: "public", label: "Public" },
                      { value: "restricted", label: "🔒 Restricted" },
                    ].map((lvl) => (
                      <button
                        key={lvl.value}
                        type="button"
                        onClick={() => setAccessFilter(lvl.value as any)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          accessFilter === lvl.value
                            ? "bg-background text-foreground shadow-2xs border border-border/60"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {lvl.label}
                      </button>
                    ))}
                  </div>
                )}

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSortBy(sortBy === "newest" ? "oldest" : "newest")}
                  className="h-11 rounded-2xl gap-2 font-semibold text-xs border-border/80 shrink-0"
                >
                  <ArrowUpDown className="w-3.5 h-3.5" />
                  <span>Sort: {sortBy === "newest" ? "Newest First" : "Oldest First"}</span>
                </Button>
              </div>
            </div>
          </Card>
        </section>

        {/* Publications Results List */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-24 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <Library className="w-5 h-5 text-primary" />
              Repository Documents ({publications.length})
            </h2>
          </div>

          {isLoading ? (
            <div className="py-24 text-center">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto" />
              <p className="text-muted-foreground text-sm mt-4 font-medium">
                Indexing repository database...
              </p>
            </div>
          ) : isError ? (
            <div className="py-20 text-center border border-dashed border-destructive/20 rounded-3xl bg-destructive/5 p-8">
              <BookOpen className="w-10 h-10 text-destructive/60 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-foreground">Unable to load repository</h3>
              <p className="text-sm text-muted-foreground max-w-xs mx-auto mt-1">
                The public repository could not be retrieved right now. Please try again.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <AnimatePresence mode="popLayout">
                {publications.map((pub) => {
                  const rowKey = `${pub.source}-${pub.id}`;
                  const organization = String(
                    pub.metadata?.organization ?? pub.subtitle ?? "—",
                  );
                  const isDownloading = downloadingId === rowKey;

                  return (
                    <motion.div
                      id={`pub-${rowKey}`}
                      key={rowKey}
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.98 }}
                      transition={{ duration: 0.2 }}
                    >
                      <Card
                        onClick={() => handleOpenDoc(pub)}
                        className="group border border-border/70 hover:border-primary/40 transition-all duration-300 rounded-2xl overflow-hidden shadow-sm hover:shadow-md cursor-pointer bg-card"
                      >
                        <CardContent className="p-6 space-y-4">
                          {/* Badges & Meta Row */}
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge
                                className={`border text-[10px] font-bold tracking-wider uppercase px-2.5 py-0.5 rounded-lg ${getSourceBadgeClass(
                                  pub,
                                )}`}
                              >
                                {getSourceLabel(pub)}
                              </Badge>
                              <Badge
                                className={`border text-[10px] font-bold tracking-wider uppercase px-2.5 py-0.5 rounded-lg ${getAccessBadgeClass(
                                  pub.access_level,
                                )}`}
                              >
                                {pub.access_level === "restricted" ? (
                                  <span className="inline-flex items-center gap-1">
                                    <Lock className="h-3 w-3" /> Restricted
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1">
                                    <Globe className="h-3 w-3" /> Public Access
                                  </span>
                                )}
                              </Badge>
                            </div>

                            <span className="text-xs text-muted-foreground font-semibold flex items-center gap-1 font-mono">
                              <Calendar className="w-3.5 h-3.5 text-primary" />
                              {formatDate(pub.date)}
                            </span>
                          </div>

                          {/* Title & Subtitle */}
                          <div className="space-y-1.5">
                            <h3 className="text-lg md:text-xl font-bold text-foreground group-hover:text-primary transition-colors leading-snug">
                              {pub.title}
                            </h3>
                            <div className="text-xs text-muted-foreground font-semibold flex items-center gap-1.5">
                              <Building2 className="w-3.5 h-3.5 text-primary shrink-0" />
                              <span className="line-clamp-1">{organization}</span>
                            </div>
                          </div>

                          {/* Excerpt Snippet */}
                          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed line-clamp-2">
                            {pub.snippet || pub.title}
                          </p>

                          {/* Card Footer Actions */}
                          <div className="pt-3 border-t border-border/60 flex items-center justify-between gap-4">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenDoc(pub);
                              }}
                              className="text-xs font-bold text-primary group-hover:text-primary/90 gap-1.5 px-3 h-9 rounded-xl hover:bg-primary/5"
                            >
                              <Maximize2 className="w-3.5 h-3.5" />
                              View Document Details
                            </Button>

                            <Button
                              size="sm"
                              disabled={isDownloading}
                              onClick={(e) => handleDownload(pub, e)}
                              className="rounded-xl font-bold text-xs uppercase px-4 h-9 gap-1.5 shadow"
                            >
                              <Download className="w-3.5 h-3.5" />
                              {isDownloading ? "Downloading..." : "Download File"}
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  );
                })}
              </AnimatePresence>

              {!isLoading && publications.length === 0 && (
                <div className="py-20 text-center border border-dashed border-border rounded-3xl bg-card/40 space-y-3">
                  <BookOpen className="w-10 h-10 text-muted-foreground/40 mx-auto" />
                  <h3 className="text-base font-bold text-foreground">No documents found</h3>
                  <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                    No {emptyLabel} found
                    {searchQuery ? ` matching "${searchQuery}"` : ""}. Try adjusting your search query or switching tabs.
                  </p>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSearchQuery("");
                      handleTabChange("all");
                    }}
                    className="mt-2 text-xs font-bold rounded-xl"
                  >
                    Clear Search
                  </Button>
                </div>
              )}
            </div>
          )}
        </section>
      </main>

      {/* Full-Page Document Intelligence Viewer (Reused from Search) */}
      <AnimatePresence>
        {selectedDoc && (
          <SearchDocumentFullViewer
            document={selectedDoc}
            onClose={handleCloseDoc}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
