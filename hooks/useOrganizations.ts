// ============================================================================
// RPDMS — TanStack Query Hooks: Organizations Mutations
// ============================================================================
// Rule ref: NEXTJS_FRONTEND_API_RULES.md §3.7
// All CRUD mutations are handled through these hooks.

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getOrganizations,
  getOrganization,
  createOrganization,
  updateOrganization,
  patchOrganization,
  deleteOrganization,
  getOrganizationTypes,
  getOrganizationType,
  createOrganizationType,
  updateOrganizationType,
  patchOrganizationType,
  deleteOrganizationType,
  getUnitsList,
  createUnit,
  updateUnit,
  deleteUnit,
  type Organization,
  type OrganizationType,
  type Unit,
  type CreateOrganizationInput,
  type UpdateOrganizationInput,
  type CreateOrganizationTypeInput,
  type UpdateOrganizationTypeInput,
  type CreateUnitInput,
  type UpdateUnitInput,
} from "@/api/services/organizations.service";

// Long stale time: reference data rarely changes
const REFERENCE_STALE_TIME = 1_000 * 60 * 30; // 30 minutes

export const organizationKeys = {
  all: ["organizations"] as const,
  lists: () => [...organizationKeys.all, "list"] as const,
  list: (params?: any) => [...organizationKeys.lists(), params ?? {}] as const,
  details: () => [...organizationKeys.all, "detail"] as const,
  detail: (id: string | number) =>
    [...organizationKeys.details(), id] as const,
};

export const organizationTypeKeys = {
  all: ["organizationTypes"] as const,
  lists: () => [...organizationTypeKeys.all, "list"] as const,
  list: (params?: any) =>
    [...organizationTypeKeys.lists(), params ?? {}] as const,
  details: () => [...organizationTypeKeys.all, "detail"] as const,
  detail: (id: string | number) =>
    [...organizationTypeKeys.details(), id] as const,
};

// ═══════════════════════════════════════════════════════════════════════════════
// ─── ORGANIZATIONS: QUERIES ────────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════════════

export function useOrganizationsList(params?: {
  search?: string;
  limit?: number;
  page?: number;
  org_type?: string | number;
}) {
  return useQuery({
    queryKey: organizationKeys.list(params ?? {}),
    queryFn: () => getOrganizations(params),
    staleTime: REFERENCE_STALE_TIME,
  });
}

export function useOrganization(id: string | number | undefined) {
  return useQuery({
    queryKey: organizationKeys.detail(id || ""),
    queryFn: () => getOrganization(id!),
    enabled: !!id,
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// ─── ORGANIZATIONS: MUTATIONS ──────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════════════

export function useCreateOrganization() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateOrganizationInput) =>
      createOrganization(input),
    onSuccess: (newOrg) => {
      queryClient.invalidateQueries({
        queryKey: organizationKeys.lists(),
      });
      queryClient.invalidateQueries({ queryKey: ["organizations"] });
      queryClient.invalidateQueries({ queryKey: ["reference", "organizations"] });
      queryClient.setQueryData(
        organizationKeys.detail(newOrg.id),
        newOrg,
      );
    },
  });
}

export function useUpdateOrganization(id: string | number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: UpdateOrganizationInput) =>
      updateOrganization(id, input),
    onSuccess: (updatedOrg) => {
      queryClient.setQueryData(
        organizationKeys.detail(id),
        updatedOrg,
      );
      queryClient.invalidateQueries({
        queryKey: organizationKeys.lists(),
      });
      queryClient.invalidateQueries({ queryKey: ["organizations"] });
      queryClient.invalidateQueries({ queryKey: ["reference", "organizations"] });
    },
  });
}

export function usePatchOrganization(id: string | number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: Partial<UpdateOrganizationInput>) =>
      patchOrganization(id, input),
    onSuccess: (updatedOrg) => {
      queryClient.setQueryData(
        organizationKeys.detail(id),
        updatedOrg,
      );
      queryClient.invalidateQueries({
        queryKey: organizationKeys.lists(),
      });
      queryClient.invalidateQueries({ queryKey: ["organizations"] });
      queryClient.invalidateQueries({ queryKey: ["reference", "organizations"] });
    },
  });
}

export function useDeleteOrganization() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string | number) => deleteOrganization(id),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: organizationKeys.lists(),
      });
      queryClient.invalidateQueries({ queryKey: ["organizations"] });
      queryClient.invalidateQueries({ queryKey: ["reference", "organizations"] });
    },
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// ─── ORGANIZATION TYPES: QUERIES ───────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════════════

export function useOrganizationTypesList(params?: {
  search?: string;
  limit?: number;
  page?: number;
}) {
  return useQuery({
    queryKey: organizationTypeKeys.list(params ?? {}),
    queryFn: () => getOrganizationTypes(params),
    staleTime: REFERENCE_STALE_TIME,
  });
}

export function useOrganizationType(id: string | number | undefined) {
  return useQuery({
    queryKey: organizationTypeKeys.detail(id || ""),
    queryFn: () => getOrganizationType(id!),
    enabled: !!id,
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// ─── ORGANIZATION TYPES: MUTATIONS ─────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════════════

export function useCreateOrganizationType() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateOrganizationTypeInput) =>
      createOrganizationType(input),
    onSuccess: (newType) => {
      queryClient.invalidateQueries({
        queryKey: organizationTypeKeys.lists(),
      });
      queryClient.setQueryData(
        organizationTypeKeys.detail(newType.id),
        newType,
      );
    },
  });
}

export function useUpdateOrganizationType(id: string | number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: UpdateOrganizationTypeInput) =>
      updateOrganizationType(id, input),
    onSuccess: (updatedType) => {
      queryClient.setQueryData(
        organizationTypeKeys.detail(id),
        updatedType,
      );
      queryClient.invalidateQueries({
        queryKey: organizationTypeKeys.lists(),
      });
    },
  });
}

export function usePatchOrganizationType(id: string | number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: Partial<UpdateOrganizationTypeInput>) =>
      patchOrganizationType(id, input),
    onSuccess: (updatedType) => {
      queryClient.setQueryData(
        organizationTypeKeys.detail(id),
        updatedType,
      );
      queryClient.invalidateQueries({
        queryKey: organizationTypeKeys.lists(),
      });
    },
  });
}

export function useDeleteOrganizationType() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string | number) => deleteOrganizationType(id),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: organizationTypeKeys.lists(),
      });
    },
  });
}

export function useUpdateOrganizationById() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string | number; data: UpdateOrganizationInput }) =>
      updateOrganization(id, data),
    onSuccess: (updatedOrg, { id }) => {
      queryClient.setQueryData(organizationKeys.detail(id), updatedOrg);
      queryClient.invalidateQueries({ queryKey: organizationKeys.lists() });
      queryClient.invalidateQueries({ queryKey: ["organizations"] });
      queryClient.invalidateQueries({ queryKey: ["reference", "organizations"] });
    },
  });
}

export function useUpdateOrganizationTypeById() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string | number; data: UpdateOrganizationTypeInput }) =>
      updateOrganizationType(id, data),
    onSuccess: (updatedType, { id }) => {
      queryClient.setQueryData(organizationTypeKeys.detail(id), updatedType);
      queryClient.invalidateQueries({ queryKey: organizationTypeKeys.lists() });
    },
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// ─── UNITS: QUERIES & MUTATIONS ────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════════════

export const unitKeys = {
  all: ["units"] as const,
  lists: () => [...unitKeys.all, "list"] as const,
  list: (params?: Record<string, unknown>) => [...unitKeys.lists(), params ?? {}] as const,
};

export function useUnitsList(params?: {
  search?: string;
  limit?: number;
  page?: number;
  organization?: string | number;
}) {
  return useQuery({
    queryKey: unitKeys.list(params ?? {}),
    queryFn: () => getUnitsList(params),
    staleTime: REFERENCE_STALE_TIME,
  });
}

export function useCreateUnit() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateUnitInput) => createUnit(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: unitKeys.lists() });
      queryClient.invalidateQueries({ queryKey: ["units"] });
      queryClient.invalidateQueries({ queryKey: ["reference", "units"] });
    },
  });
}

export function useUpdateUnit() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string | number; data: UpdateUnitInput }) =>
      updateUnit(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: unitKeys.lists() });
      queryClient.invalidateQueries({ queryKey: ["units"] });
      queryClient.invalidateQueries({ queryKey: ["reference", "units"] });
    },
  });
}

export function useDeleteUnit() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string | number) => deleteUnit(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: unitKeys.lists() });
      queryClient.invalidateQueries({ queryKey: ["units"] });
      queryClient.invalidateQueries({ queryKey: ["reference", "units"] });
    },
  });
}
