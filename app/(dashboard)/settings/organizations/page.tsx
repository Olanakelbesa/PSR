"use client";

import { useMemo, useState } from "react";
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  Edit,
  Globe,
  Layers,
  Loader2,
  Mail,
  MapPin,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Search,
  Tags,
  Trash2,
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { OrganizationForm } from "@/components/organizations/organization-form";
import {
  useCreateOrganization,
  useCreateOrganizationType,
  useCreateUnit,
  useDeleteOrganization,
  useDeleteOrganizationType,
  useDeleteUnit,
  useOrganizationsList,
  useOrganizationTypesList,
  useUnitsList,
  useUpdateOrganizationById,
  useUpdateOrganizationTypeById,
  useUpdateUnit,
} from "@/hooks/useOrganizations";
import { useDebounce } from "@/hooks/useDebounce";
import type {
  Organization,
  OrganizationType,
  Unit,
} from "@/api/services/organizations.service";

type ActiveTab = "organizations" | "units" | "types";

function getErrorMessage(error: unknown, fallback: string): string {
  if (typeof error === "object" && error !== null && "message" in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message) return message;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

const emptyOrgDefaults = {
  name: "",
  orgType: "",
  description: "",
  organizationEmail: "",
  organizationWebsite: "",
  address: "",
};

function TablePagination({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);

  return (
    <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between text-xs text-muted-foreground">
      <div>
        Showing <span className="font-medium text-foreground">{start}</span>–
        <span className="font-medium text-foreground">{end}</span> of{" "}
        <span className="font-medium text-foreground">{total}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={String(pageSize)}
          onValueChange={(val) => {
            onPageSizeChange(Number(val));
            onPageChange(1);
          }}
        >
          <SelectTrigger className="h-8 w-[105px] text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="10">10 / page</SelectItem>
            <SelectItem value="25">25 / page</SelectItem>
            <SelectItem value="50">50 / page</SelectItem>
          </SelectContent>
        </Select>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 px-2"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="px-2 font-medium text-foreground">
            {page} / {totalPages}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 px-2"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function SettingsOrganizationsPage() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("organizations");

  // Filters & Pagination
  const [orgSearch, setOrgSearch] = useState("");
  const [orgTypeFilter, setOrgTypeFilter] = useState("all");
  const [orgPage, setOrgPage] = useState(1);
  const [orgPageSize, setOrgPageSize] = useState(10);

  const [unitSearch, setUnitSearch] = useState("");
  const [unitOrgFilter, setUnitOrgFilter] = useState("all");
  const [unitPage, setUnitPage] = useState(1);
  const [unitPageSize, setUnitPageSize] = useState(10);

  const [typeSearch, setTypeSearch] = useState("");
  const [typePage, setTypePage] = useState(1);
  const [typePageSize, setTypePageSize] = useState(10);

  const debouncedOrgSearch = useDebounce(orgSearch, 300);
  const debouncedUnitSearch = useDebounce(unitSearch, 300);
  const debouncedTypeSearch = useDebounce(typeSearch, 300);

  // Dialog states - Organizations
  const [isCreateOrgOpen, setIsCreateOrgOpen] = useState(false);
  const [editingOrg, setEditingOrg] = useState<Organization | null>(null);
  const [deletingOrg, setDeletingOrg] = useState<Organization | null>(null);

  // Dialog states - Units
  const [isUnitDialogOpen, setIsUnitDialogOpen] = useState(false);
  const [editingUnit, setEditingUnit] = useState<Unit | null>(null);
  const [deletingUnit, setDeletingUnit] = useState<Unit | null>(null);
  const [unitName, setUnitName] = useState("");
  const [unitOrgId, setUnitOrgId] = useState("");
  const [unitDescription, setUnitDescription] = useState("");

  // Dialog states - Organization Types
  const [isTypeDialogOpen, setIsTypeDialogOpen] = useState(false);
  const [editingType, setEditingType] = useState<OrganizationType | null>(null);
  const [deletingType, setDeletingType] = useState<OrganizationType | null>(null);
  const [typeName, setTypeName] = useState("");
  const [typeCode, setTypeCode] = useState("");
  const [typeDescription, setTypeDescription] = useState("");

  // Queries
  const {
    data: organizationsRes,
    isLoading: isLoadingOrgs,
    isFetching: isFetchingOrgs,
    refetch: refetchOrgs,
  } = useOrganizationsList({
    limit: 200,
    search: debouncedOrgSearch || undefined,
    org_type: orgTypeFilter !== "all" ? orgTypeFilter : undefined,
  });

  const {
    data: allOrganizationsRes,
  } = useOrganizationsList({ limit: 500 });

  const {
    data: unitsRes,
    isLoading: isLoadingUnits,
    isFetching: isFetchingUnits,
    refetch: refetchUnits,
  } = useUnitsList({
    limit: 500,
    search: debouncedUnitSearch || undefined,
    organization: unitOrgFilter !== "all" ? unitOrgFilter : undefined,
  });

  const { data: allUnitsRes } = useUnitsList({ limit: 500 });

  const {
    data: orgTypesRes,
    isLoading: isLoadingTypes,
    refetch: refetchTypes,
  } = useOrganizationTypesList({
    limit: 200,
    search: debouncedTypeSearch || undefined,
  });

  const organizations = organizationsRes?.data ?? [];
  const allOrganizations = allOrganizationsRes?.data ?? organizations;
  const units = unitsRes?.data ?? [];
  const allUnits = allUnitsRes?.data ?? units;
  const orgTypes = orgTypesRes?.data ?? [];

  const paginatedOrganizations = useMemo(() => {
    const start = (orgPage - 1) * orgPageSize;
    return organizations.slice(start, start + orgPageSize);
  }, [organizations, orgPage, orgPageSize]);

  const paginatedUnits = useMemo(() => {
    const start = (unitPage - 1) * unitPageSize;
    return units.slice(start, start + unitPageSize);
  }, [units, unitPage, unitPageSize]);

  const paginatedTypes = useMemo(() => {
    const start = (typePage - 1) * typePageSize;
    return orgTypes.slice(start, start + typePageSize);
  }, [orgTypes, typePage, typePageSize]);

  const orgNameMap = useMemo(() => {
    const map = new Map<number, string>();
    allOrganizations.forEach((org) => map.set(org.id, org.name));
    return map;
  }, [allOrganizations]);

  const orgTypeNameMap = useMemo(() => {
    const map = new Map<number, string>();
    orgTypes.forEach((t) => map.set(t.id, t.name));
    return map;
  }, [orgTypes]);

  const unitCountByOrg = useMemo(() => {
    const counts = new Map<number, number>();
    allUnits.forEach((u) => {
      counts.set(u.organization, (counts.get(u.organization) ?? 0) + 1);
    });
    return counts;
  }, [allUnits]);

  // Mutations
  const createOrgMutation = useCreateOrganization();
  const updateOrgMutation = useUpdateOrganizationById();
  const deleteOrgMutation = useDeleteOrganization();

  const createUnitMutation = useCreateUnit();
  const updateUnitMutation = useUpdateUnit();
  const deleteUnitMutation = useDeleteUnit();

  const createTypeMutation = useCreateOrganizationType();
  const updateTypeMutation = useUpdateOrganizationTypeById();
  const deleteTypeMutation = useDeleteOrganizationType();

  // Handlers - Units
  const openCreateUnit = (preselectedOrgId?: number) => {
    setEditingUnit(null);
    setUnitName("");
    setUnitOrgId(
      preselectedOrgId
        ? String(preselectedOrgId)
        : unitOrgFilter !== "all"
          ? unitOrgFilter
          : "",
    );
    setUnitDescription("");
    setIsUnitDialogOpen(true);
  };

  const openEditUnit = (unit: Unit) => {
    setEditingUnit(unit);
    setUnitName(unit.name);
    setUnitOrgId(String(unit.organization));
    setUnitDescription(unit.description ?? "");
    setIsUnitDialogOpen(true);
  };

  const handleSaveUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unitName.trim()) {
      toast.error("Unit name is required.");
      return;
    }
    if (!unitOrgId) {
      toast.error("Please select an organization.");
      return;
    }

    try {
      if (editingUnit) {
        await updateUnitMutation.mutateAsync({
          id: editingUnit.id,
          data: {
            name: unitName.trim(),
            organization: Number(unitOrgId),
            description: unitDescription.trim(),
          },
        });
        toast.success("Unit updated successfully.");
      } else {
        await createUnitMutation.mutateAsync({
          name: unitName.trim(),
          organization: Number(unitOrgId),
          description: unitDescription.trim(),
        });
        toast.success("Unit created successfully.");
      }
      setIsUnitDialogOpen(false);
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to save unit."));
    }
  };

  const handleDeleteUnit = async () => {
    if (!deletingUnit) return;
    try {
      await deleteUnitMutation.mutateAsync(deletingUnit.id);
      toast.success(`Deleted "${deletingUnit.name}".`);
      setDeletingUnit(null);
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to delete unit."));
    }
  };

  // Handlers - Organization Types
  const openCreateType = () => {
    setEditingType(null);
    setTypeName("");
    setTypeCode("");
    setTypeDescription("");
    setIsTypeDialogOpen(true);
  };

  const openEditType = (orgType: OrganizationType) => {
    setEditingType(orgType);
    setTypeName(orgType.name);
    setTypeCode(orgType.code);
    setTypeDescription(orgType.description ?? "");
    setIsTypeDialogOpen(true);
  };

  const handleSaveType = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!typeName.trim() || !typeCode.trim()) {
      toast.error("Name and code are required.");
      return;
    }
    try {
      if (editingType) {
        await updateTypeMutation.mutateAsync({
          id: editingType.id,
          data: {
            name: typeName.trim(),
            code: typeCode.trim().toLowerCase(),
            description: typeDescription.trim(),
          },
        });
        toast.success("Organization type updated.");
      } else {
        await createTypeMutation.mutateAsync({
          name: typeName.trim(),
          code: typeCode.trim().toLowerCase(),
          description: typeDescription.trim(),
        });
        toast.success("Organization type created.");
      }
      setIsTypeDialogOpen(false);
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to save organization type."));
    }
  };

  const handleDeleteType = async () => {
    if (!deletingType) return;
    try {
      await deleteTypeMutation.mutateAsync(deletingType.id);
      toast.success(`Deleted "${deletingType.name}".`);
      setDeletingType(null);
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to delete organization type."));
    }
  };

  const handleDeleteOrganization = async () => {
    if (!deletingOrg) return;
    try {
      await deleteOrgMutation.mutateAsync(deletingOrg.id);
      toast.success(`Deleted "${deletingOrg.name}".`);
      setDeletingOrg(null);
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to delete organization."));
    }
  };

  const handleManageUnitsForOrg = (orgId: number) => {
    setUnitOrgFilter(String(orgId));
    setUnitPage(1);
    setActiveTab("units");
  };

  return (
    <PageContainer
      title="Organizations & Units"
      description="Create, update, and manage institutions, organization types, and their respective units."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {activeTab === "organizations" && (
            <Button onClick={() => setIsCreateOrgOpen(true)} size="sm">
              <Plus className="mr-2 h-4 w-4" />
              Add Organization
            </Button>
          )}
          {activeTab === "units" && (
            <Button onClick={() => openCreateUnit()} size="sm">
              <Plus className="mr-2 h-4 w-4" />
              Add Unit
            </Button>
          )}
          {activeTab === "types" && (
            <Button onClick={openCreateType} size="sm">
              <Plus className="mr-2 h-4 w-4" />
              Add Type
            </Button>
          )}
        </div>
      }
    >
      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as ActiveTab)}
        className="space-y-6"
      >
        <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1 bg-muted/50 p-1">
          <TabsTrigger value="organizations" className="gap-2">
            <Building2 className="h-4 w-4" />
            Organizations ({allOrganizations.length})
          </TabsTrigger>
          <TabsTrigger value="units" className="gap-2">
            <Layers className="h-4 w-4" />
            Units ({allUnits.length})
          </TabsTrigger>
          <TabsTrigger value="types" className="gap-2">
            <Tags className="h-4 w-4" />
            Organization Types ({orgTypes.length})
          </TabsTrigger>
        </TabsList>

        {/* ── Organizations Tab ─────────────────────────────────────────────── */}
        <TabsContent value="organizations" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="text-base">Organizations</CardTitle>
                  <CardDescription>
                    Manage participating institutions and drill into their units.
                  </CardDescription>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => refetchOrgs()}
                  disabled={isFetchingOrgs}
                >
                  <RefreshCw
                    className={`mr-2 h-3.5 w-3.5 ${isFetchingOrgs ? "animate-spin" : ""}`}
                  />
                  Refresh
                </Button>
              </div>

              <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search organizations..."
                    value={orgSearch}
                    onChange={(e) => {
                      setOrgSearch(e.target.value);
                      setOrgPage(1);
                    }}
                    className="pl-9"
                  />
                </div>
                <Select
                  value={orgTypeFilter}
                  onValueChange={(val) => {
                    setOrgTypeFilter(val);
                    setOrgPage(1);
                  }}
                >
                  <SelectTrigger className="w-full sm:w-[220px]">
                    <SelectValue placeholder="All Types" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    {orgTypes.map((t) => (
                      <SelectItem key={t.id} value={String(t.id)}>
                        {t.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>

            <CardContent className="px-4 sm:px-6 pb-6">
              <div className="overflow-x-auto rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Organization</TableHead>
                      <TableHead className="hidden md:table-cell">Type</TableHead>
                      <TableHead className="hidden lg:table-cell">Contact</TableHead>
                      <TableHead className="hidden sm:table-cell">Units</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoadingOrgs ? (
                      <TableRow>
                        <TableCell colSpan={5} className="h-32 text-center">
                          <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" />
                        </TableCell>
                      </TableRow>
                    ) : organizations.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={5}
                          className="h-32 text-center text-muted-foreground"
                        >
                          No organizations found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      paginatedOrganizations.map((org) => {
                        const unitCount = unitCountByOrg.get(org.id) ?? 0;
                        return (
                          <TableRow key={org.id}>
                            <TableCell className="min-w-[160px]">
                              <div className="font-semibold text-foreground break-words">
                                {org.name}
                              </div>
                              {org.address && (
                                <div className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                                  <MapPin className="h-3 w-3 shrink-0" />
                                  <span className="truncate max-w-[220px] sm:max-w-[260px]">
                                    {org.address}
                                  </span>
                                </div>
                              )}
                              <div className="mt-1.5 flex flex-wrap items-center gap-1.5 md:hidden">
                                <Badge variant="secondary" className="text-[10px]">
                                  {orgTypeNameMap.get(org.orgType) ?? "Unassigned"}
                                </Badge>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-6 px-2 text-[10px] sm:hidden"
                                  onClick={() => handleManageUnitsForOrg(org.id)}
                                >
                                  <Layers className="mr-1 h-3 w-3" />
                                  {unitCount} {unitCount === 1 ? "Unit" : "Units"}
                                </Button>
                              </div>
                            </TableCell>
                            <TableCell className="hidden md:table-cell">
                              <Badge variant="secondary">
                                {orgTypeNameMap.get(org.orgType) ?? "Unassigned"}
                              </Badge>
                            </TableCell>
                            <TableCell className="hidden lg:table-cell">
                              <div className="space-y-0.5 text-xs text-muted-foreground">
                                {org.organizationEmail && (
                                  <div className="flex items-center gap-1">
                                    <Mail className="h-3 w-3 shrink-0" />
                                    <span className="truncate max-w-[200px]">
                                      {org.organizationEmail}
                                    </span>
                                  </div>
                                )}
                                {org.organizationWebsite && (
                                  <div className="flex items-center gap-1">
                                    <Globe className="h-3 w-3 shrink-0" />
                                    <span className="truncate max-w-[200px]">
                                      {org.organizationWebsite}
                                    </span>
                                  </div>
                                )}
                                {!org.organizationEmail &&
                                  !org.organizationWebsite && <span>—</span>}
                              </div>
                            </TableCell>
                            <TableCell className="hidden sm:table-cell">
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 text-xs"
                                onClick={() => handleManageUnitsForOrg(org.id)}
                              >
                                <Layers className="mr-1.5 h-3 w-3" />
                                {unitCount} {unitCount === 1 ? "Unit" : "Units"}
                              </Button>
                            </TableCell>
                            <TableCell className="text-right">
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8"
                                  >
                                    <MoreHorizontal className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem
                                    onClick={() =>
                                      handleManageUnitsForOrg(org.id)
                                    }
                                  >
                                    <Layers className="mr-2 h-4 w-4" />
                                    Manage Units
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => setEditingOrg(org)}
                                  >
                                    <Edit className="mr-2 h-4 w-4" />
                                    Edit Organization
                                  </DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    className="text-destructive focus:text-destructive"
                                    onClick={() => setDeletingOrg(org)}
                                  >
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    Delete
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
              <TablePagination
                page={orgPage}
                pageSize={orgPageSize}
                total={organizations.length}
                onPageChange={setOrgPage}
                onPageSizeChange={setOrgPageSize}
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Units Tab ─────────────────────────────────────────────────────── */}
        <TabsContent value="units" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="text-base">
                    Organization Units
                  </CardTitle>
                  <CardDescription>
                    Manage departments, directorates, and units within each
                    organization.
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => refetchUnits()}
                    disabled={isFetchingUnits}
                  >
                    <RefreshCw
                      className={`mr-2 h-3.5 w-3.5 ${isFetchingUnits ? "animate-spin" : ""}`}
                    />
                    Refresh
                  </Button>
                </div>
              </div>

              <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search units..."
                    value={unitSearch}
                    onChange={(e) => {
                      setUnitSearch(e.target.value);
                      setUnitPage(1);
                    }}
                    className="pl-9"
                  />
                </div>
                <Select
                  value={unitOrgFilter}
                  onValueChange={(val) => {
                    setUnitOrgFilter(val);
                    setUnitPage(1);
                  }}
                >
                  <SelectTrigger className="w-full sm:w-[260px]">
                    <SelectValue placeholder="All Organizations" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Organizations</SelectItem>
                    {allOrganizations.map((org) => (
                      <SelectItem key={org.id} value={String(org.id)}>
                        {org.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>

            <CardContent className="px-4 sm:px-6 pb-6">
              <div className="overflow-x-auto rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Unit Name</TableHead>
                      <TableHead className="hidden sm:table-cell">Organization</TableHead>
                      <TableHead className="hidden md:table-cell">Description</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoadingUnits ? (
                      <TableRow>
                        <TableCell colSpan={4} className="h-32 text-center">
                          <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" />
                        </TableCell>
                      </TableRow>
                    ) : units.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={4}
                          className="h-32 text-center text-muted-foreground"
                        >
                          No units found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      paginatedUnits.map((unit) => (
                        <TableRow key={unit.id}>
                          <TableCell className="min-w-[160px]">
                            <div className="font-semibold break-words">
                              {unit.name}
                            </div>
                            <div className="mt-1 sm:hidden">
                              <Badge variant="outline" className="text-[10px]">
                                {unit.organizationName ??
                                  orgNameMap.get(unit.organization) ??
                                  `Org #${unit.organization}`}
                              </Badge>
                            </div>
                          </TableCell>
                          <TableCell className="hidden sm:table-cell">
                            <Badge variant="outline">
                              {unit.organizationName ??
                                orgNameMap.get(unit.organization) ??
                                `Org #${unit.organization}`}
                            </Badge>
                          </TableCell>
                          <TableCell className="hidden md:table-cell max-w-[320px] truncate text-xs text-muted-foreground">
                            {unit.description || "—"}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => openEditUnit(unit)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-destructive hover:text-destructive"
                                onClick={() => setDeletingUnit(unit)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
              <TablePagination
                page={unitPage}
                pageSize={unitPageSize}
                total={units.length}
                onPageChange={setUnitPage}
                onPageSizeChange={setUnitPageSize}
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Organization Types Tab ────────────────────────────────────────── */}
        <TabsContent value="types" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="text-base">
                    Organization Types
                  </CardTitle>
                  <CardDescription>
                    Classifications for organizations (e.g., Ministry, Agency,
                    University).
                  </CardDescription>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => refetchTypes()}
                >
                  <RefreshCw className="mr-2 h-3.5 w-3.5" />
                  Refresh
                </Button>
              </div>

              <div className="mt-3 relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search organization types..."
                  value={typeSearch}
                  onChange={(e) => {
                    setTypeSearch(e.target.value);
                    setTypePage(1);
                  }}
                  className="pl-9"
                />
              </div>
            </CardHeader>

            <CardContent className="px-4 sm:px-6 pb-6">
              <div className="overflow-x-auto rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Code</TableHead>
                      <TableHead className="hidden md:table-cell">Description</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoadingTypes ? (
                      <TableRow>
                        <TableCell colSpan={4} className="h-32 text-center">
                          <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" />
                        </TableCell>
                      </TableRow>
                    ) : orgTypes.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={4}
                          className="h-32 text-center text-muted-foreground"
                        >
                          No organization types found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      paginatedTypes.map((t) => (
                        <TableRow key={t.id}>
                          <TableCell className="font-semibold">
                            <div>{t.name}</div>
                            {t.description ? (
                              <p className="mt-0.5 text-xs font-normal text-muted-foreground md:hidden">
                                {t.description}
                              </p>
                            ) : null}
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary" className="font-mono">
                              {t.code}
                            </Badge>
                          </TableCell>
                          <TableCell className="hidden md:table-cell max-w-[320px] truncate text-xs text-muted-foreground">
                            {t.description || "—"}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => openEditType(t)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-destructive hover:text-destructive"
                                onClick={() => setDeletingType(t)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
              <TablePagination
                page={typePage}
                pageSize={typePageSize}
                total={orgTypes.length}
                onPageChange={setTypePage}
                onPageSizeChange={setTypePageSize}
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* ── Create Organization Dialog ──────────────────────────────────────── */}
      <Dialog open={isCreateOrgOpen} onOpenChange={setIsCreateOrgOpen}>
        <DialogContent className="w-[95vw] max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create Organization</DialogTitle>
            <DialogDescription>
              Add a new institution to the system.
            </DialogDescription>
          </DialogHeader>
          <OrganizationForm
            defaultValues={emptyOrgDefaults}
            organizationTypes={orgTypes}
            submitLabel="Create Organization"
            isPending={createOrgMutation.isPending}
            onSubmit={async (values) => {
              await createOrgMutation.mutateAsync({
                name: values.name,
                orgType: Number(values.orgType),
                description: values.description || undefined,
                organizationEmail: values.organizationEmail || undefined,
                organizationWebsite: values.organizationWebsite || undefined,
                address: values.address || undefined,
              });
              toast.success("Organization created successfully.");
              setIsCreateOrgOpen(false);
            }}
          />
        </DialogContent>
      </Dialog>

      {/* ── Edit Organization Dialog ────────────────────────────────────────── */}
      <Dialog
        open={Boolean(editingOrg)}
        onOpenChange={(open) => !open && setEditingOrg(null)}
      >
        <DialogContent className="w-[95vw] max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Organization</DialogTitle>
            <DialogDescription>
              Update organization details and classification.
            </DialogDescription>
          </DialogHeader>
          {editingOrg && (
            <OrganizationForm
              key={editingOrg.id}
              defaultValues={{
                name: editingOrg.name,
                orgType: editingOrg.orgType ? String(editingOrg.orgType) : "",
                description: editingOrg.description ?? "",
                organizationEmail: editingOrg.organizationEmail ?? "",
                organizationWebsite: editingOrg.organizationWebsite ?? "",
                address: editingOrg.address ?? "",
              }}
              organizationTypes={orgTypes}
              submitLabel="Save Changes"
              isPending={updateOrgMutation.isPending}
              onSubmit={async (values) => {
                await updateOrgMutation.mutateAsync({
                  id: editingOrg.id,
                  data: {
                    name: values.name,
                    orgType: Number(values.orgType),
                    description: values.description || undefined,
                    organizationEmail: values.organizationEmail || undefined,
                    organizationWebsite: values.organizationWebsite || undefined,
                    address: values.address || undefined,
                  },
                });
                toast.success("Organization updated successfully.");
                setEditingOrg(null);
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* ── Create / Edit Unit Dialog ───────────────────────────────────────── */}
      <Dialog open={isUnitDialogOpen} onOpenChange={setIsUnitDialogOpen}>
        <DialogContent className="w-[95vw] max-w-md">
          <form onSubmit={handleSaveUnit} className="space-y-4">
            <DialogHeader>
              <DialogTitle>
                {editingUnit ? "Edit Unit" : "Create Unit"}
              </DialogTitle>
              <DialogDescription>
                {editingUnit
                  ? "Update unit details or parent organization."
                  : "Add a new unit under an organization."}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="unit-org">
                  Organization <span className="text-destructive">*</span>
                </Label>
                <Select value={unitOrgId} onValueChange={setUnitOrgId}>
                  <SelectTrigger id="unit-org">
                    <SelectValue placeholder="Select organization..." />
                  </SelectTrigger>
                  <SelectContent>
                    {allOrganizations.map((org) => (
                      <SelectItem key={org.id} value={String(org.id)}>
                        {org.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="unit-name">
                  Unit Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="unit-name"
                  placeholder="e.g., Policy & Research Directorate"
                  value={unitName}
                  onChange={(e) => setUnitName(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="unit-desc">Description</Label>
                <Textarea
                  id="unit-desc"
                  placeholder="Optional description..."
                  value={unitDescription}
                  onChange={(e) => setUnitDescription(e.target.value)}
                  className="min-h-[80px] resize-none"
                />
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setIsUnitDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  createUnitMutation.isPending || updateUnitMutation.isPending
                }
              >
                {createUnitMutation.isPending || updateUnitMutation.isPending
                  ? "Saving..."
                  : editingUnit
                    ? "Save Changes"
                    : "Create Unit"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Create / Edit Organization Type Dialog ──────────────────────────── */}
      <Dialog open={isTypeDialogOpen} onOpenChange={setIsTypeDialogOpen}>
        <DialogContent className="w-[95vw] max-w-md">
          <form onSubmit={handleSaveType} className="space-y-4">
            <DialogHeader>
              <DialogTitle>
                {editingType
                  ? "Edit Organization Type"
                  : "Create Organization Type"}
              </DialogTitle>
              <DialogDescription>
                Define an institution category (e.g., Ministry, Agency).
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="type-name">
                  Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="type-name"
                  placeholder="e.g., Ministry"
                  value={typeName}
                  onChange={(e) => setTypeName(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="type-code">
                  Code <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="type-code"
                  placeholder="e.g., moh"
                  value={typeCode}
                  onChange={(e) => setTypeCode(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="type-desc">Description</Label>
                <Textarea
                  id="type-desc"
                  placeholder="Optional description..."
                  value={typeDescription}
                  onChange={(e) => setTypeDescription(e.target.value)}
                  className="min-h-[80px] resize-none"
                />
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setIsTypeDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  createTypeMutation.isPending || updateTypeMutation.isPending
                }
              >
                {createTypeMutation.isPending || updateTypeMutation.isPending
                  ? "Saving..."
                  : editingType
                    ? "Save Changes"
                    : "Create Type"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Delete Confirmations ────────────────────────────────────────────── */}
      <AlertDialog
        open={Boolean(deletingOrg)}
        onOpenChange={(open) => !open && setDeletingOrg(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Organization</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &quot;{deletingOrg?.name}&quot;?
              This will also remove its associated units.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteOrganization}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={Boolean(deletingUnit)}
        onOpenChange={(open) => !open && setDeletingUnit(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Unit</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete unit &quot;{deletingUnit?.name}
              &quot;?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteUnit}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={Boolean(deletingType)}
        onOpenChange={(open) => !open && setDeletingType(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Organization Type</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &quot;{deletingType?.name}&quot;?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteType}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PageContainer>
  );
}
