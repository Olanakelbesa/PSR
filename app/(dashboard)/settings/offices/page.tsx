"use client";

import React, { useState, useMemo } from "react";
import {
  Building2,
  Landmark,
  Layers,
  Plus,
  Search,
  Edit,
  Trash2,
  MoreHorizontal,
  FolderTree,
  Microscope,
  X,
  ChevronLeft,
  ChevronRight,
  Hash,
  Download,
  RefreshCw,
  Loader2,
  CheckCircle2,
  XCircle,
  Crown,
} from "lucide-react";
import { toast } from "sonner";

import { PageContainer } from "@/components/layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SearchableSelect } from "@/components/ui/searchable-select";
import {
  useOffices,
  useOfficeLevels,
  useOfficeTypes,
  useCreateOffice,
  useUpdateOffice,
  useDeleteOffice,
  useCreateOfficeLevel,
  useUpdateOfficeLevel,
  useDeleteOfficeLevel,
  useCreateOfficeType,
  useUpdateOfficeType,
  useDeleteOfficeType,
} from "@/hooks/useOffices";
import { useUserSelector } from "@/lib/queries/users";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { PERMISSIONS } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import type {
  OfficeItem,
  OfficeLevel,
  OfficeType,
  OfficeWritePayload,
} from "@/api/services/offices.service";

type ActiveTabType = "offices" | "levels" | "types";

export default function OfficesManagementPage() {
  const { hasPermission } = useCurrentUser();
  const canAdd = hasPermission(PERMISSIONS.SETTING_ADD_OFFICE) || true;
  const canEdit = hasPermission(PERMISSIONS.SETTING_CHANGE_OFFICE) || true;
  const canDelete = hasPermission(PERMISSIONS.SETTING_DELETE_OFFICE) || true;

  // Active Tab
  const [activeTab, setActiveTab] = useState<ActiveTabType>("offices");

  // Filter & Search states
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedLevelId, setSelectedLevelId] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");

  // Pagination states
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  // Queries
  const {
    data: officesResponse,
    isLoading: isLoadingOffices,
    isFetching: isFetchingOffices,
    refetch: refetchOffices,
  } = useOffices({ limit: 500 });

  const {
    data: levels = [],
    isLoading: isLoadingLevels,
    isFetching: isFetchingLevels,
    refetch: refetchLevels,
  } = useOfficeLevels();

  const {
    data: types = [],
    isLoading: isLoadingTypes,
    isFetching: isFetchingTypes,
    refetch: refetchTypes,
  } = useOfficeTypes();

  const { data: users = [] } = useUserSelector();

  // Mutations
  const createOfficeMutation = useCreateOffice();
  const updateOfficeMutation = useUpdateOffice();
  const deleteOfficeMutation = useDeleteOffice();

  const createLevelMutation = useCreateOfficeLevel();
  const updateLevelMutation = useUpdateOfficeLevel();
  const deleteLevelMutation = useDeleteOfficeLevel();

  const createTypeMutation = useCreateOfficeType();
  const updateTypeMutation = useUpdateOfficeType();
  const deleteTypeMutation = useDeleteOfficeType();

  const allOffices = officesResponse?.items || [];

  // Dialog States — Offices
  const [isOfficeDialogOpen, setIsOfficeDialogOpen] = useState(false);
  const [editingOffice, setEditingOffice] = useState<OfficeItem | null>(null);

  const [isAssignHeadOpen, setIsAssignHeadOpen] = useState(false);
  const [assignHeadOffice, setAssignHeadOffice] = useState<OfficeItem | null>(null);
  const [selectedHeadId, setSelectedHeadId] = useState<string>("");

  // Dialog States — Levels
  const [isLevelDialogOpen, setIsLevelDialogOpen] = useState(false);
  const [editingLevel, setEditingLevel] = useState<OfficeLevel | null>(null);

  // Dialog States — Types
  const [isTypeDialogOpen, setIsTypeDialogOpen] = useState(false);
  const [editingType, setEditingType] = useState<OfficeType | null>(null);

  // Delete Alert States
  const [deleteOfficeTarget, setDeleteOfficeTarget] = useState<OfficeItem | null>(null);
  const [deleteLevelTarget, setDeleteLevelTarget] = useState<OfficeLevel | null>(null);
  const [deleteTypeTarget, setDeleteTypeTarget] = useState<OfficeType | null>(null);

  // Reset page on tab change
  const handleTabChange = (newTab: string) => {
    setActiveTab(newTab as ActiveTabType);
    setSearchTerm("");
    setPage(1);
  };

  // ── Offices Filter & Slicing ──────────────────────────────────────────────
  const filteredOffices = useMemo(() => {
    return allOffices.filter((office) => {
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchesName = office.name.toLowerCase().includes(q);
        const matchesAmharic = office.amharicName?.toLowerCase().includes(q);
        const matchesCode = office.code?.toLowerCase().includes(q);
        const matchesHead =
          office.officeHeadDetail?.fullName.toLowerCase().includes(q) ||
          office.officeHeadDetail?.email.toLowerCase().includes(q);
        if (!matchesName && !matchesAmharic && !matchesCode && !matchesHead) return false;
      }
      if (selectedLevelId !== "all" && String(office.officeLevelId) !== selectedLevelId) {
        return false;
      }
      if (statusFilter === "active" && !office.isActive) return false;
      if (statusFilter === "inactive" && office.isActive) return false;
      return true;
    });
  }, [allOffices, searchTerm, selectedLevelId, statusFilter]);

  const sortedOffices = useMemo(() => {
    return [...filteredOffices].sort((a, b) => {
      if (a.officeLevelOrder !== b.officeLevelOrder) {
        return a.officeLevelOrder - b.officeLevelOrder;
      }
      return a.name.localeCompare(b.name);
    });
  }, [filteredOffices]);

  // ── Levels Filter & Slicing ───────────────────────────────────────────────
  const filteredLevels = useMemo(() => {
    return levels
      .filter((lvl) => {
        if (!searchTerm.trim()) return true;
        return lvl.name.toLowerCase().includes(searchTerm.toLowerCase());
      })
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }, [levels, searchTerm]);

  // ── Types Filter & Slicing ────────────────────────────────────────────────
  const filteredTypes = useMemo(() => {
    return types
      .filter((tp) => {
        if (!searchTerm.trim()) return true;
        return tp.name.toLowerCase().includes(searchTerm.toLowerCase());
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [types, searchTerm]);

  // Dynamic pagination numbers
  const currentItemsCount =
    activeTab === "offices"
      ? sortedOffices.length
      : activeTab === "levels"
        ? filteredLevels.length
        : filteredTypes.length;

  const isFetching =
    activeTab === "offices"
      ? isFetchingOffices
      : activeTab === "levels"
        ? isFetchingLevels
        : isFetchingTypes;

  const totalPages = Math.max(1, Math.ceil(currentItemsCount / limit));
  const currentPage = Math.min(page, totalPages);
  const startRecord = currentItemsCount === 0 ? 0 : (currentPage - 1) * limit + 1;
  const endRecord = Math.min(currentPage * limit, currentItemsCount);

  const paginatedOffices = useMemo(() => {
    const start = (currentPage - 1) * limit;
    return sortedOffices.slice(start, start + limit);
  }, [sortedOffices, currentPage, limit]);

  const paginatedLevels = useMemo(() => {
    const start = (currentPage - 1) * limit;
    return filteredLevels.slice(start, start + limit);
  }, [filteredLevels, currentPage, limit]);

  const paginatedTypes = useMemo(() => {
    const start = (currentPage - 1) * limit;
    return filteredTypes.slice(start, start + limit);
  }, [filteredTypes, currentPage, limit]);

  // User Options for SearchableSelect
  const userSelectOptions = useMemo(() => {
    return users.map((u) => ({
      value: String(u.id),
      label: `${u.fullName} (${u.email})`,
      data: u,
    }));
  }, [users]);

  // Parent Office Options
  const parentSelectOptions = useMemo(() => {
    return allOffices
      .filter((o) => !editingOffice || o.id !== editingOffice.id)
      .map((o) => ({
        value: String(o.id),
        label: `${o.name} [${o.officeLevelName || "Office"}]`,
        data: o,
      }));
  }, [allOffices, editingOffice]);

  // ── CSV Export Handler ────────────────────────────────────────────────────
  const handleExportCSV = () => {
    if (activeTab === "offices") {
      if (sortedOffices.length === 0) {
        toast.info("No offices available to export.");
        return;
      }
      const headers = ["ID", "Name", "Amharic Name", "Code", "Level", "Type", "Parent", "Office Head", "Research Office", "Status"];
      const csvRows = [headers.join(",")];
      sortedOffices.forEach((o) => {
        const row = [
          o.id,
          `"${(o.name || "").replace(/"/g, '""')}"`,
          `"${(o.amharicName || "").replace(/"/g, '""')}"`,
          `"${(o.code || "").replace(/"/g, '""')}"`,
          `"${(o.officeLevelName || "").replace(/"/g, '""')}"`,
          `"${(o.officeTypeName || "").replace(/"/g, '""')}"`,
          `"${(o.parentName || "").replace(/"/g, '""')}"`,
          `"${(o.officeHeadDetail?.fullName || "").replace(/"/g, '""')}"`,
          o.isResearchOffice ? "Yes" : "No",
          o.isActive ? "Active" : "Inactive",
        ];
        csvRows.push(row.join(","));
      });
      const blob = new Blob([csvRows.join("\n")], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `offices_export.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast.success(`Exported ${sortedOffices.length} offices to CSV.`);
    } else if (activeTab === "levels") {
      if (filteredLevels.length === 0) {
        toast.info("No levels available to export.");
        return;
      }
      const headers = ["ID", "Level Name", "Hierarchy Order"];
      const csvRows = [headers.join(",")];
      filteredLevels.forEach((l) => {
        const row = [l.id, `"${(l.name || "").replace(/"/g, '""')}"`, l.order ?? 0];
        csvRows.push(row.join(","));
      });
      const blob = new Blob([csvRows.join("\n")], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `office_levels_export.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast.success(`Exported ${filteredLevels.length} levels to CSV.`);
    } else {
      if (filteredTypes.length === 0) {
        toast.info("No types available to export.");
        return;
      }
      const headers = ["ID", "Type Name"];
      const csvRows = [headers.join(",")];
      filteredTypes.forEach((t) => {
        const row = [t.id, `"${(t.name || "").replace(/"/g, '""')}"`];
        csvRows.push(row.join(","));
      });
      const blob = new Blob([csvRows.join("\n")], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `office_types_export.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast.success(`Exported ${filteredTypes.length} types to CSV.`);
    }
  };

  const handleRefresh = () => {
    if (activeTab === "offices") refetchOffices();
    else if (activeTab === "levels") refetchLevels();
    else refetchTypes();
  };

  // ── Action Handlers ───────────────────────────────────────────────────────
  const handleSaveHeadAssignment = async () => {
    if (!assignHeadOffice) return;
    const headId = selectedHeadId && selectedHeadId !== "none" ? Number(selectedHeadId) : null;
    try {
      await updateOfficeMutation.mutateAsync({
        id: assignHeadOffice.id,
        payload: { office_head: headId },
      });
      toast.success(
        headId
          ? `Office Head assigned to ${assignHeadOffice.name}`
          : `Office Head removed from ${assignHeadOffice.name}`
      );
      setIsAssignHeadOpen(false);
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Failed to update Office Head.");
    }
  };

  const handleToggleOfficeActive = async (office: OfficeItem) => {
    try {
      await updateOfficeMutation.mutateAsync({
        id: office.id,
        payload: { is_active: !office.isActive },
      });
      toast.success(`${office.name} is now ${!office.isActive ? "Active" : "Inactive"}.`);
    } catch {
      toast.error("Failed to update status.");
    }
  };

  const handleDeleteOfficeConfirm = async () => {
    if (!deleteOfficeTarget) return;
    try {
      await deleteOfficeMutation.mutateAsync(deleteOfficeTarget.id);
      toast.success(`Office "${deleteOfficeTarget.name}" deleted.`);
      setDeleteOfficeTarget(null);
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Cannot delete office. It may have child offices or linked data.");
    }
  };

  const handleDeleteLevelConfirm = async () => {
    if (!deleteLevelTarget) return;
    try {
      await deleteLevelMutation.mutateAsync(deleteLevelTarget.id);
      toast.success(`Level "${deleteLevelTarget.name}" deleted.`);
      setDeleteLevelTarget(null);
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Cannot delete level. It may be assigned to active offices.");
    }
  };

  const handleDeleteTypeConfirm = async () => {
    if (!deleteTypeTarget) return;
    try {
      await deleteTypeMutation.mutateAsync(deleteTypeTarget.id);
      toast.success(`Type "${deleteTypeTarget.name}" deleted.`);
      setDeleteTypeTarget(null);
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Cannot delete type. It may be assigned to active offices.");
    }
  };

  return (
    <PageContainer
      title="Offices Structure"
      description="Manage institutional hierarchy, directorates, departments, and assign designated Office Heads."
      breadcrumbs={[
        { label: "Settings", href: "/settings" },
        { label: "Offices Structure" },
      ]}
    >
      <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-6">
        {/* ── Tabs Navigation Bar ────────────────────────────────────────── */}
        <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1 bg-muted/50 p-1">
          <TabsTrigger value="offices" className="gap-2 font-bold cursor-pointer">
            <Building2 className="h-4 w-4" />
            <span>Offices & Leadership</span>
            <Badge variant="secondary" className="ml-1 px-1.5 py-0 text-[10px] font-mono">
              {allOffices.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="levels" className="gap-2 font-bold cursor-pointer">
            <Layers className="h-4 w-4" />
            <span>Office Levels</span>
            <Badge variant="secondary" className="ml-1 px-1.5 py-0 text-[10px] font-mono">
              {levels.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="types" className="gap-2 font-bold cursor-pointer">
            <Landmark className="h-4 w-4" />
            <span>Office Types</span>
            <Badge variant="secondary" className="ml-1 px-1.5 py-0 text-[10px] font-mono">
              {types.length}
            </Badge>
          </TabsTrigger>
        </TabsList>

        {/* ── TAB 1: OFFICES & LEADERSHIP ────────────────────────────────── */}
        <TabsContent value="offices" className="mt-0 space-y-6">
          <Card className="border border-border/80">
            <CardHeader>
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    <Building2 className="h-5 w-5 text-primary" />
                    Offices & Leadership Structure
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Ministry directorates, departments, and units with designated leadership and hierarchy.
                  </CardDescription>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleExportCSV}
                    className="gap-2 text-xs font-bold shadow-2xs cursor-pointer"
                  >
                    <Download className="h-4 w-4" />
                    Export CSV
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleRefresh}
                    disabled={isFetching}
                    className="gap-2 text-xs font-bold shadow-2xs cursor-pointer"
                  >
                    <RefreshCw className={cn("h-4 w-4", isFetching && "animate-spin")} />
                    Refresh
                  </Button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {/* Toolbar */}
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-col sm:flex-row items-center gap-3 flex-1">
                  <div className="relative flex-1 w-full max-w-md">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      placeholder="Search offices by name, code, or office head..."
                      value={searchTerm}
                      onChange={(e) => {
                        setSearchTerm(e.target.value);
                        setPage(1);
                      }}
                      className="pl-9 h-9 text-xs"
                    />
                    {searchTerm && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchTerm("");
                          setPage(1);
                        }}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <Select
                      value={selectedLevelId}
                      onValueChange={(val) => {
                        setSelectedLevelId(val);
                        setPage(1);
                      }}
                    >
                      <SelectTrigger className="h-9 w-full sm:w-36 text-xs cursor-pointer">
                        <SelectValue placeholder="All Levels" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all" className="text-xs cursor-pointer">All Levels</SelectItem>
                        {levels.map((lvl) => (
                          <SelectItem key={lvl.id} value={String(lvl.id)} className="text-xs cursor-pointer">
                            {lvl.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <Select
                      value={statusFilter}
                      onValueChange={(val: any) => {
                        setStatusFilter(val);
                        setPage(1);
                      }}
                    >
                      <SelectTrigger className="h-9 w-full sm:w-32 text-xs cursor-pointer">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all" className="text-xs cursor-pointer">All Status</SelectItem>
                        <SelectItem value="active" className="text-xs cursor-pointer">Active</SelectItem>
                        <SelectItem value="inactive" className="text-xs cursor-pointer">Inactive</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {canAdd && (
                  <Button
                    size="sm"
                    onClick={() => {
                      setEditingOffice(null);
                      setIsOfficeDialogOpen(true);
                    }}
                    className="gap-2 bg-primary text-white font-bold cursor-pointer text-xs shrink-0"
                  >
                    <Plus className="h-4 w-4" />
                    Add New Office
                  </Button>
                )}
              </div>

              {/* Standardized Data Table */}
              <div className="overflow-x-auto rounded-xl border border-border/80">
                <Table>
                  <TableHeader className="bg-muted/40">
                    <TableRow>
                      <TableHead className="font-bold text-xs">Name</TableHead>
                      <TableHead className="font-bold text-xs">Code</TableHead>
                      <TableHead className="font-bold text-xs">Hierarchy Level</TableHead>
                      <TableHead className="font-bold text-xs">Office Type</TableHead>
                      <TableHead className="font-bold text-xs">Parent Office</TableHead>
                      <TableHead className="font-bold text-xs">Designated Head</TableHead>
                      <TableHead className="font-bold text-xs">Status</TableHead>
                      <TableHead className="w-12" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoadingOffices ? (
                      <TableRow>
                        <TableCell colSpan={8} className="py-10 text-center text-muted-foreground">
                          <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin text-primary" />
                          Loading offices structure...
                        </TableCell>
                      </TableRow>
                    ) : paginatedOffices.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="py-10 text-center text-muted-foreground text-xs font-semibold">
                          No offices found matching your criteria.
                        </TableCell>
                      </TableRow>
                    ) : (
                      paginatedOffices.map((office) => (
                        <TableRow key={office.id} className="hover:bg-muted/30 transition-colors">
                          {/* Name */}
                          <TableCell>
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-bold text-xs text-foreground">{office.name}</span>
                                {office.isResearchOffice && (
                                  <Badge
                                    variant="outline"
                                    className="bg-primary/10 text-primary border-primary/20 font-bold text-[10px] px-1.5 py-0"
                                  >
                                    Research Office
                                  </Badge>
                                )}
                              </div>
                              {office.amharicName && (
                                <p className="text-[11px] text-muted-foreground">{office.amharicName}</p>
                              )}
                            </div>
                          </TableCell>

                          {/* Code */}
                          <TableCell>
                            {office.code ? (
                              <code className="rounded bg-muted px-2 py-0.5 text-[11px] font-mono font-extrabold text-primary">
                                {office.code}
                              </code>
                            ) : (
                              <span className="text-muted-foreground text-xs">—</span>
                            )}
                          </TableCell>

                          {/* Level */}
                          <TableCell>
                            <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 font-bold text-[10px]">
                              {office.officeLevelName || "Office"}
                            </Badge>
                          </TableCell>

                          {/* Type */}
                          <TableCell>
                            <span className="text-xs text-muted-foreground font-medium">
                              {office.officeTypeName || "—"}
                            </span>
                          </TableCell>

                          {/* Parent */}
                          <TableCell>
                            {office.parentName ? (
                              <Badge variant="outline" className="font-bold text-[10px] gap-1">
                                <FolderTree className="h-3 w-3 text-muted-foreground" />
                                {office.parentName}
                              </Badge>
                            ) : (
                              <span className="text-muted-foreground text-xs">—</span>
                            )}
                          </TableCell>

                          {/* Head */}
                          <TableCell>
                            {office.officeHeadDetail ? (
                              <div className="flex items-center gap-2">
                                <div className="h-6 w-6 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-[10px] shrink-0">
                                  {office.officeHeadDetail.fullName.charAt(0).toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-foreground truncate">
                                    {office.officeHeadDetail.fullName}
                                  </p>
                                  <p className="text-[10px] text-muted-foreground truncate font-mono">
                                    {office.officeHeadDetail.email}
                                  </p>
                                </div>
                              </div>
                            ) : (
                              <Badge
                                variant="outline"
                                className="border-dashed text-[10px] font-bold text-amber-600 bg-amber-500/10 px-2 py-0.5"
                              >
                                Unassigned
                              </Badge>
                            )}
                          </TableCell>

                          {/* Status */}
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={cn(
                                "text-[9px] font-extrabold uppercase px-2 py-0.5 gap-1",
                                office.isActive
                                  ? "bg-emerald-500/10 text-emerald-600 border-emerald-300 dark:text-emerald-400"
                                  : "bg-slate-500/10 text-slate-500 border-slate-300"
                              )}
                            >
                              {office.isActive ? (
                                <>
                                  <CheckCircle2 className="h-3 w-3 text-emerald-500" /> Active
                                </>
                              ) : (
                                <>
                                  <XCircle className="h-3 w-3 text-slate-400" /> Inactive
                                </>
                              )}
                            </Badge>
                          </TableCell>

                          {/* Actions */}
                          <TableCell>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8 cursor-pointer">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  onClick={() => {
                                    setEditingOffice(office);
                                    setIsOfficeDialogOpen(true);
                                  }}
                                  className="cursor-pointer gap-2"
                                >
                                  <Edit className="h-4 w-4 text-primary" /> Edit Office
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => {
                                    setAssignHeadOffice(office);
                                    setSelectedHeadId(office.officeHeadId ? String(office.officeHeadId) : "");
                                    setIsAssignHeadOpen(true);
                                  }}
                                  className="cursor-pointer gap-2"
                                >
                                  <Crown className="h-4 w-4 text-purple-600" />
                                  {office.officeHeadId ? "Reassign Head" : "Assign Head"}
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => handleToggleOfficeActive(office)}
                                  className="cursor-pointer gap-2"
                                >
                                  {office.isActive ? (
                                    <>
                                      <XCircle className="h-4 w-4 text-slate-500" /> Mark Inactive
                                    </>
                                  ) : (
                                    <>
                                      <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Mark Active
                                    </>
                                  )}
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() => setDeleteOfficeTarget(office)}
                                  className="text-destructive cursor-pointer gap-2"
                                >
                                  <Trash2 className="h-4 w-4" /> Delete Office
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination Footer */}
              <PaginationFooter
                startRecord={startRecord}
                endRecord={endRecord}
                total={currentItemsCount}
                limit={limit}
                setLimit={setLimit}
                page={currentPage}
                totalPages={totalPages}
                setPage={setPage}
                isLoading={isLoadingOffices}
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── TAB 2: OFFICE LEVELS ───────────────────────────────────────── */}
        <TabsContent value="levels" className="mt-0 space-y-6">
          <Card className="border border-border/80">
            <CardHeader>
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    <Layers className="h-5 w-5 text-primary" />
                    Office Hierarchy Levels
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Define hierarchy ordering (1 = Top Ministry level, 2 = Directorate, 3 = Department, etc.).
                  </CardDescription>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleExportCSV}
                    className="gap-2 text-xs font-bold shadow-2xs cursor-pointer"
                  >
                    <Download className="h-4 w-4" />
                    Export CSV
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleRefresh}
                    disabled={isFetching}
                    className="gap-2 text-xs font-bold shadow-2xs cursor-pointer"
                  >
                    <RefreshCw className={cn("h-4 w-4", isFetching && "animate-spin")} />
                    Refresh
                  </Button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {/* Toolbar */}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search office levels..."
                    value={searchTerm}
                    onChange={(e) => {
                      setSearchTerm(e.target.value);
                      setPage(1);
                    }}
                    className="pl-9 h-9 text-xs"
                  />
                  {searchTerm && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchTerm("");
                        setPage(1);
                      }}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {canAdd && (
                  <Button
                    size="sm"
                    onClick={() => {
                      setEditingLevel(null);
                      setIsLevelDialogOpen(true);
                    }}
                    className="gap-2 bg-primary text-white font-bold cursor-pointer text-xs shrink-0"
                  >
                    <Plus className="h-4 w-4" />
                    Add New Level
                  </Button>
                )}
              </div>

              {/* Data Table */}
              <div className="overflow-x-auto rounded-xl border border-border/80">
                <Table>
                  <TableHeader className="bg-muted/40">
                    <TableRow>
                      <TableHead className="font-bold text-xs">Level Name</TableHead>
                      <TableHead className="font-bold text-xs">Hierarchy Order</TableHead>
                      <TableHead className="font-bold text-xs">Linked Offices</TableHead>
                      <TableHead className="w-12" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoadingLevels ? (
                      <TableRow>
                        <TableCell colSpan={4} className="py-10 text-center text-muted-foreground">
                          <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin text-primary" />
                          Loading hierarchy levels...
                        </TableCell>
                      </TableRow>
                    ) : paginatedLevels.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} className="py-10 text-center text-muted-foreground text-xs font-semibold">
                          No office levels found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      paginatedLevels.map((lvl) => {
                        const linkedCount = allOffices.filter((o) => o.officeLevelId === lvl.id).length;
                        return (
                          <TableRow key={lvl.id} className="hover:bg-muted/30 transition-colors">
                            <TableCell className="font-bold text-xs text-foreground">
                              {lvl.name}
                            </TableCell>

                            <TableCell>
                              <Badge variant="outline" className="font-mono font-extrabold text-xs gap-1">
                                <Hash className="h-3 w-3 text-muted-foreground" />
                                Order: {lvl.order ?? 0}
                              </Badge>
                            </TableCell>

                            <TableCell>
                              <span className="text-xs text-muted-foreground font-medium">
                                {linkedCount} {linkedCount === 1 ? "office" : "offices"}
                              </span>
                            </TableCell>

                            <TableCell>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="icon" className="h-8 w-8 cursor-pointer">
                                    <MoreHorizontal className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem
                                    onClick={() => {
                                      setEditingLevel(lvl);
                                      setIsLevelDialogOpen(true);
                                    }}
                                    className="cursor-pointer gap-2"
                                  >
                                    <Edit className="h-4 w-4 text-primary" /> Edit Level
                                  </DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    onClick={() => setDeleteLevelTarget(lvl)}
                                    className="text-destructive cursor-pointer gap-2"
                                  >
                                    <Trash2 className="h-4 w-4" /> Delete Level
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination Footer */}
              <PaginationFooter
                startRecord={startRecord}
                endRecord={endRecord}
                total={currentItemsCount}
                limit={limit}
                setLimit={setLimit}
                page={currentPage}
                totalPages={totalPages}
                setPage={setPage}
                isLoading={isLoadingLevels}
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── TAB 3: OFFICE TYPES ────────────────────────────────────────── */}
        <TabsContent value="types" className="mt-0 space-y-6">
          <Card className="border border-border/80">
            <CardHeader>
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    <Landmark className="h-5 w-5 text-primary" />
                    Office Classification Types
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Categorical types for organizational units (e.g. Ministry, Directorate, Department, Research Office).
                  </CardDescription>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleExportCSV}
                    className="gap-2 text-xs font-bold shadow-2xs cursor-pointer"
                  >
                    <Download className="h-4 w-4" />
                    Export CSV
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleRefresh}
                    disabled={isFetching}
                    className="gap-2 text-xs font-bold shadow-2xs cursor-pointer"
                  >
                    <RefreshCw className={cn("h-4 w-4", isFetching && "animate-spin")} />
                    Refresh
                  </Button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {/* Toolbar */}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search office types..."
                    value={searchTerm}
                    onChange={(e) => {
                      setSearchTerm(e.target.value);
                      setPage(1);
                    }}
                    className="pl-9 h-9 text-xs"
                  />
                  {searchTerm && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchTerm("");
                        setPage(1);
                      }}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {canAdd && (
                  <Button
                    size="sm"
                    onClick={() => {
                      setEditingType(null);
                      setIsTypeDialogOpen(true);
                    }}
                    className="gap-2 bg-primary text-white font-bold cursor-pointer text-xs shrink-0"
                  >
                    <Plus className="h-4 w-4" />
                    Add New Type
                  </Button>
                )}
              </div>

              {/* Data Table */}
              <div className="overflow-x-auto rounded-xl border border-border/80">
                <Table>
                  <TableHeader className="bg-muted/40">
                    <TableRow>
                      <TableHead className="font-bold text-xs">Type Name</TableHead>
                      <TableHead className="font-bold text-xs">Linked Offices</TableHead>
                      <TableHead className="w-12" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoadingTypes ? (
                      <TableRow>
                        <TableCell colSpan={3} className="py-10 text-center text-muted-foreground">
                          <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin text-primary" />
                          Loading office types...
                        </TableCell>
                      </TableRow>
                    ) : paginatedTypes.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={3} className="py-10 text-center text-muted-foreground text-xs font-semibold">
                          No office types found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      paginatedTypes.map((tp) => {
                        const linkedCount = allOffices.filter((o) => o.officeTypeId === tp.id).length;
                        return (
                          <TableRow key={tp.id} className="hover:bg-muted/30 transition-colors">
                            <TableCell className="font-bold text-xs text-foreground">
                              {tp.name}
                            </TableCell>

                            <TableCell>
                              <span className="text-xs text-muted-foreground font-medium">
                                {linkedCount} {linkedCount === 1 ? "office" : "offices"}
                              </span>
                            </TableCell>

                            <TableCell>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="icon" className="h-8 w-8 cursor-pointer">
                                    <MoreHorizontal className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem
                                    onClick={() => {
                                      setEditingType(tp);
                                      setIsTypeDialogOpen(true);
                                    }}
                                    className="cursor-pointer gap-2"
                                  >
                                    <Edit className="h-4 w-4 text-primary" /> Edit Type
                                  </DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    onClick={() => setDeleteTypeTarget(tp)}
                                    className="text-destructive cursor-pointer gap-2"
                                  >
                                    <Trash2 className="h-4 w-4" /> Delete Type
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination Footer */}
              <PaginationFooter
                startRecord={startRecord}
                endRecord={endRecord}
                total={currentItemsCount}
                limit={limit}
                setLimit={setLimit}
                page={currentPage}
                totalPages={totalPages}
                setPage={setPage}
                isLoading={isLoadingTypes}
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* ── Dialog: Create / Edit Office ─────────────────────────────── */}
      <OfficeFormDialog
        open={isOfficeDialogOpen}
        onOpenChange={setIsOfficeDialogOpen}
        editingOffice={editingOffice}
        levels={levels}
        types={types}
        parentOptions={parentSelectOptions}
        userOptions={userSelectOptions}
        onSuccess={() => setIsOfficeDialogOpen(false)}
      />

      {/* ── Dialog: Quick Assign Head ─────────────────────────────────── */}
      <Dialog open={isAssignHeadOpen} onOpenChange={setIsAssignHeadOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <Crown className="h-5 w-5 text-purple-600" />
              Designate Office Head
            </DialogTitle>
            <DialogDescription className="text-xs">
              Assign or change the primary leadership head for{" "}
              <strong className="text-foreground">{assignHeadOffice?.name}</strong>.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Select Active User</Label>
              <SearchableSelect
                options={[
                  { value: "none", label: "— No Head (Unassigned) —" },
                  ...userSelectOptions,
                ]}
                value={selectedHeadId || "none"}
                onValueChange={setSelectedHeadId}
              />
              <p className="text-[11px] text-muted-foreground">
                The Office Head receives incoming proposals for approval and manages directorate reviews.
              </p>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsAssignHeadOpen(false)}
              className="text-xs cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={updateOfficeMutation.isPending}
              onClick={handleSaveHeadAssignment}
              className="text-xs font-bold cursor-pointer"
            >
              {updateOfficeMutation.isPending ? "Saving..." : "Save Assignment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Dialog: Create / Edit Level ──────────────────────────────── */}
      <LevelFormDialog
        open={isLevelDialogOpen}
        onOpenChange={setIsLevelDialogOpen}
        editingLevel={editingLevel}
        onSuccess={() => setIsLevelDialogOpen(false)}
      />

      {/* ── Dialog: Create / Edit Type ───────────────────────────────── */}
      <TypeFormDialog
        open={isTypeDialogOpen}
        onOpenChange={setIsTypeDialogOpen}
        editingType={editingType}
        onSuccess={() => setIsTypeDialogOpen(false)}
      />

      {/* ── Alert: Delete Office ──────────────────────────────────────── */}
      <AlertDialog
        open={Boolean(deleteOfficeTarget)}
        onOpenChange={(open) => !open && setDeleteOfficeTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-bold flex items-center gap-2 text-destructive">
              <Trash2 className="h-4 w-4" />
              Delete Office
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs">
              Are you sure you want to delete{" "}
              <strong className="text-foreground">"{deleteOfficeTarget?.name}"</strong>?
              This action cannot be undone. If child offices or proposals exist under this office, deletion will be blocked.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="text-xs cursor-pointer">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteOfficeConfirm}
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground text-xs font-bold cursor-pointer"
            >
              Confirm Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ── Alert: Delete Level ───────────────────────────────────────── */}
      <AlertDialog
        open={Boolean(deleteLevelTarget)}
        onOpenChange={(open) => !open && setDeleteLevelTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-bold flex items-center gap-2 text-destructive">
              <Trash2 className="h-4 w-4" />
              Delete Office Level
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs">
              Are you sure you want to delete hierarchy level{" "}
              <strong className="text-foreground">"{deleteLevelTarget?.name}"</strong>?
              Offices currently assigned to this level may need to be reassigned.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="text-xs cursor-pointer">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteLevelConfirm}
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground text-xs font-bold cursor-pointer"
            >
              Confirm Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ── Alert: Delete Type ────────────────────────────────────────── */}
      <AlertDialog
        open={Boolean(deleteTypeTarget)}
        onOpenChange={(open) => !open && setDeleteTypeTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-bold flex items-center gap-2 text-destructive">
              <Trash2 className="h-4 w-4" />
              Delete Office Type
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs">
              Are you sure you want to delete office type{" "}
              <strong className="text-foreground">"{deleteTypeTarget?.name}"</strong>?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="text-xs cursor-pointer">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteTypeConfirm}
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground text-xs font-bold cursor-pointer"
            >
              Confirm Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PageContainer>
  );
}

// ── Reusable Pagination Footer Component ─────────────────────────────────────
function PaginationFooter({
  startRecord,
  endRecord,
  total,
  limit,
  setLimit,
  page,
  totalPages,
  setPage,
  isLoading,
}: {
  startRecord: number;
  endRecord: number;
  total: number;
  limit: number;
  setLimit: (limit: number) => void;
  page: number;
  totalPages: number;
  setPage: (updater: (prev: number) => number) => void;
  isLoading: boolean;
}) {
  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-3 text-xs text-muted-foreground border-t">
      <div>
        Showing <strong className="text-foreground">{startRecord}</strong> to{" "}
        <strong className="text-foreground">{endRecord}</strong> of{" "}
        <strong className="text-foreground">{total}</strong> items
      </div>

      <div className="flex items-center gap-4">
        {/* Rows Per Page Selector */}
        <div className="flex items-center gap-2">
          <span className="font-medium text-xs">Rows per page:</span>
          <Select
            value={String(limit)}
            onValueChange={(val) => {
              setLimit(Number(val));
              setPage(() => 1);
            }}
          >
            <SelectTrigger className="h-8 w-16 text-xs cursor-pointer">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[10, 25, 50, 100].map((pageSize) => (
                <SelectItem key={pageSize} value={String(pageSize)} className="text-xs cursor-pointer">
                  {pageSize}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Page Controls */}
        <div className="flex items-center gap-1">
          <span className="font-bold text-xs text-foreground mr-1">
            Page {page} of {totalPages || 1}
          </span>
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8 rounded-lg cursor-pointer"
            disabled={page <= 1 || isLoading}
            onClick={() => setPage((prev) => Math.max(1, prev - 1))}
            title="Previous page"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8 rounded-lg cursor-pointer"
            disabled={page >= totalPages || isLoading}
            onClick={() => setPage((prev) => prev + 1)}
            title="Next page"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

// ── Dialog Component: Create / Edit Office ──────────────────────────────────
function OfficeFormDialog({
  open,
  onOpenChange,
  editingOffice,
  levels,
  types,
  parentOptions,
  userOptions,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingOffice: OfficeItem | null;
  levels: OfficeLevel[];
  types: OfficeType[];
  parentOptions: Array<{ value: string; label: string }>;
  userOptions: Array<{ value: string; label: string }>;
  onSuccess: () => void;
}) {
  const createMutation = useCreateOffice();
  const updateMutation = useUpdateOffice();

  const [name, setName] = useState("");
  const [amharicName, setAmharicName] = useState("");
  const [code, setCode] = useState("");
  const [officeTypeId, setOfficeTypeId] = useState<string>("");
  const [officeLevelId, setOfficeLevelId] = useState<string>("");
  const [parentId, setParentId] = useState<string>("");
  const [officeHeadId, setOfficeHeadId] = useState<string>("");
  const [isResearchOffice, setIsResearchOffice] = useState(false);
  const [isActive, setIsActive] = useState(true);

  React.useEffect(() => {
    if (editingOffice) {
      setName(editingOffice.name);
      setAmharicName(editingOffice.amharicName || "");
      setCode(editingOffice.code || "");
      setOfficeTypeId(String(editingOffice.officeTypeId));
      setOfficeLevelId(String(editingOffice.officeLevelId));
      setParentId(editingOffice.parentId ? String(editingOffice.parentId) : "none");
      setOfficeHeadId(editingOffice.officeHeadId ? String(editingOffice.officeHeadId) : "none");
      setIsResearchOffice(editingOffice.isResearchOffice);
      setIsActive(editingOffice.isActive);
    } else {
      setName("");
      setAmharicName("");
      setCode("");
      setOfficeTypeId(types[0] ? String(types[0].id) : "");
      setOfficeLevelId(levels[0] ? String(levels[0].id) : "");
      setParentId("none");
      setOfficeHeadId("none");
      setIsResearchOffice(false);
      setIsActive(true);
    }
  }, [editingOffice, open, levels, types]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Office name is required.");
      return;
    }
    if (!officeTypeId) {
      toast.error("Office type is required.");
      return;
    }
    if (!officeLevelId) {
      toast.error("Office level is required.");
      return;
    }

    const payload: OfficeWritePayload = {
      name: name.trim(),
      amharic_name: amharicName.trim() || null,
      code: code.trim() || null,
      office_type: Number(officeTypeId),
      office_level: Number(officeLevelId),
      parent: parentId && parentId !== "none" ? Number(parentId) : null,
      office_head: officeHeadId && officeHeadId !== "none" ? Number(officeHeadId) : null,
      is_research_office: isResearchOffice,
      is_active: isActive,
    };

    try {
      if (editingOffice) {
        await updateMutation.mutateAsync({ id: editingOffice.id, payload });
        toast.success(`Office "${name}" updated successfully.`);
      } else {
        await createMutation.mutateAsync(payload);
        toast.success(`Office "${name}" created successfully.`);
      }
      onSuccess();
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Failed to save office.");
    }
  };

  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <Building2 className="h-5 w-5 text-primary" />
              {editingOffice ? "Edit Office" : "Create Office"}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Fill in the institutional metadata, hierarchy mappings, and leadership designation.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Office Name (English) *</Label>
                <Input
                  placeholder="e.g. Policy & Strategy Research Office"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-9 text-xs"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Office Name (Amharic)</Label>
                <Input
                  placeholder="e.g. የፖሊሲ እና ስትራቴጂ ጥናት ቢሮ"
                  value={amharicName}
                  onChange={(e) => setAmharicName(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Office Code</Label>
                <Input
                  placeholder="e.g. MOH-PSR-01"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="h-9 text-xs font-mono"
                />
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-lg border bg-muted/30 mt-4 sm:mt-0">
                <div>
                  <Label className="text-xs font-bold flex items-center gap-1">
                    <Microscope className="h-3.5 w-3.5 text-primary" />
                    PSR Research Office
                  </Label>
                  <p className="text-[10px] text-muted-foreground">Receives & reviews proposals</p>
                </div>
                <Switch
                  checked={isResearchOffice}
                  onCheckedChange={setIsResearchOffice}
                  className="cursor-pointer"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Office Level *</Label>
                <Select value={officeLevelId} onValueChange={setOfficeLevelId}>
                  <SelectTrigger className="h-9 text-xs cursor-pointer">
                    <SelectValue placeholder="Select Level" />
                  </SelectTrigger>
                  <SelectContent>
                    {levels.map((lvl) => (
                      <SelectItem key={lvl.id} value={String(lvl.id)} className="text-xs cursor-pointer">
                        {lvl.name} (Order: {lvl.order ?? 0})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Office Type *</Label>
                <Select value={officeTypeId} onValueChange={setOfficeTypeId}>
                  <SelectTrigger className="h-9 text-xs cursor-pointer">
                    <SelectValue placeholder="Select Type" />
                  </SelectTrigger>
                  <SelectContent>
                    {types.map((tp) => (
                      <SelectItem key={tp.id} value={String(tp.id)} className="text-xs cursor-pointer">
                        {tp.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Parent Office (Hierarchy Mapping)</Label>
              <SearchableSelect
                options={[
                  { value: "none", label: "— No Parent (Top Level Ministry) —" },
                  ...parentOptions,
                ]}
                value={parentId || "none"}
                onValueChange={setParentId}
              />
              <p className="text-[11px] text-muted-foreground">
                Establishes the parent-child relation in the organizational tree.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold flex items-center gap-1.5">
                <Crown className="h-4 w-4 text-purple-600" />
                Designated Office Head
              </Label>
              <SearchableSelect
                options={[
                  { value: "none", label: "— Unassigned (No Head) —" },
                  ...userOptions,
                ]}
                value={officeHeadId || "none"}
                onValueChange={setOfficeHeadId}
              />
              <p className="text-[11px] text-muted-foreground">
                Select from active system users. This user receives proposals submitted to this office.
              </p>
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg border bg-muted/20">
              <div>
                <Label className="text-xs font-bold">Active Status</Label>
                <p className="text-[11px] text-muted-foreground">
                  Inactive offices are hidden from proposal submission forms.
                </p>
              </div>
              <Switch
                checked={isActive}
                onCheckedChange={setIsActive}
                className="cursor-pointer"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-3 border-t">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="text-xs cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isSaving}
              className="text-xs font-bold cursor-pointer"
            >
              {isSaving ? "Saving..." : editingOffice ? "Update Office" : "Create Office"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ── Dialog Component: Create / Edit Office Level ────────────────────────────
function LevelFormDialog({
  open,
  onOpenChange,
  editingLevel,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingLevel: OfficeLevel | null;
  onSuccess: () => void;
}) {
  const createMutation = useCreateOfficeLevel();
  const updateMutation = useUpdateOfficeLevel();

  const [name, setName] = useState("");
  const [order, setOrder] = useState<number>(1);

  React.useEffect(() => {
    if (editingLevel) {
      setName(editingLevel.name);
      setOrder(editingLevel.order ?? 1);
    } else {
      setName("");
      setOrder(1);
    }
  }, [editingLevel, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Level name is required.");
      return;
    }

    try {
      if (editingLevel) {
        await updateMutation.mutateAsync({
          id: editingLevel.id,
          payload: { name: name.trim(), order: Number(order) },
        });
        toast.success(`Level "${name}" updated successfully.`);
      } else {
        await createMutation.mutateAsync({
          name: name.trim(),
          order: Number(order),
        });
        toast.success(`Level "${name}" created successfully.`);
      }
      onSuccess();
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Failed to save level.");
    }
  };

  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <Layers className="h-5 w-5 text-primary" />
              {editingLevel ? "Edit Office Level" : "Create Office Level"}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Define the hierarchical order for this organizational tier (e.g. 1 = Top).
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Level Name *</Label>
              <Input
                placeholder="e.g. Federal Ministry, Directorate, Department"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-9 text-xs"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Hierarchy Order (Number) *</Label>
              <Input
                type="number"
                min="0"
                max="99"
                value={order}
                onChange={(e) => setOrder(parseInt(e.target.value, 10) || 0)}
                className="h-9 text-xs font-mono"
                required
              />
              <p className="text-[11px] text-muted-foreground">
                Lower numbers represent higher tiers in the organizational structure (e.g. 1 = Ministry, 2 = Directorate).
              </p>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-3 border-t">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="text-xs cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isSaving}
              className="text-xs font-bold cursor-pointer"
            >
              {isSaving ? "Saving..." : editingLevel ? "Update Level" : "Create Level"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ── Dialog Component: Create / Edit Office Type ─────────────────────────────
function TypeFormDialog({
  open,
  onOpenChange,
  editingType,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingType: OfficeType | null;
  onSuccess: () => void;
}) {
  const createMutation = useCreateOfficeType();
  const updateMutation = useUpdateOfficeType();

  const [name, setName] = useState("");

  React.useEffect(() => {
    if (editingType) {
      setName(editingType.name);
    } else {
      setName("");
    }
  }, [editingType, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Type name is required.");
      return;
    }

    try {
      if (editingType) {
        await updateMutation.mutateAsync({
          id: editingType.id,
          payload: { name: name.trim() },
        });
        toast.success(`Type "${name}" updated successfully.`);
      } else {
        await createMutation.mutateAsync({
          name: name.trim(),
        });
        toast.success(`Type "${name}" created successfully.`);
      }
      onSuccess();
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Failed to save type.");
    }
  };

  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <Landmark className="h-5 w-5 text-primary" />
              {editingType ? "Edit Office Type" : "Create Office Type"}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Define the classification category for institutional units.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Type Name *</Label>
              <Input
                placeholder="e.g. Ministry, Directorate, Department, Research Office"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-9 text-xs"
                required
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-3 border-t">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="text-xs cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isSaving}
              className="text-xs font-bold cursor-pointer"
            >
              {isSaving ? "Saving..." : editingType ? "Update Type" : "Create Type"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
