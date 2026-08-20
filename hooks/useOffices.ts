"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getOffices,
  getOfficeById,
  createOffice,
  updateOffice,
  deleteOffice,
  getOfficeLevels,
  createOfficeLevel,
  updateOfficeLevel,
  deleteOfficeLevel,
  getOfficeTypes,
  createOfficeType,
  updateOfficeType,
  deleteOfficeType,
  type OfficeFilters,
  type OfficeWritePayload,
} from "@/api/services/offices.service";

export const OFFICE_QUERY_KEYS = {
  all: ["offices"] as const,
  lists: () => [...OFFICE_QUERY_KEYS.all, "list"] as const,
  list: (filters?: OfficeFilters) => [...OFFICE_QUERY_KEYS.lists(), filters] as const,
  details: () => [...OFFICE_QUERY_KEYS.all, "detail"] as const,
  detail: (id: string | number) => [...OFFICE_QUERY_KEYS.details(), String(id)] as const,
  levels: ["office-levels"] as const,
  types: ["office-types"] as const,
};

export function useOffices(filters?: OfficeFilters) {
  return useQuery({
    queryKey: OFFICE_QUERY_KEYS.list(filters),
    queryFn: () => getOffices(filters),
  });
}

export function useOffice(id?: number | string) {
  return useQuery({
    queryKey: OFFICE_QUERY_KEYS.detail(id || ""),
    queryFn: () => getOfficeById(id!),
    enabled: Boolean(id),
  });
}

export function useOfficeLevels() {
  return useQuery({
    queryKey: OFFICE_QUERY_KEYS.levels,
    queryFn: getOfficeLevels,
    staleTime: 5 * 60 * 1000,
  });
}

export function useCreateOfficeLevel() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { name: string; order?: number }) => createOfficeLevel(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: OFFICE_QUERY_KEYS.levels });
      queryClient.invalidateQueries({ queryKey: ["reference-data"] });
    },
  });
}

export function useUpdateOfficeLevel() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number | string; payload: { name?: string; order?: number } }) =>
      updateOfficeLevel(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: OFFICE_QUERY_KEYS.levels });
      queryClient.invalidateQueries({ queryKey: OFFICE_QUERY_KEYS.all });
      queryClient.invalidateQueries({ queryKey: ["reference-data"] });
    },
  });
}

export function useDeleteOfficeLevel() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number | string) => deleteOfficeLevel(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: OFFICE_QUERY_KEYS.levels });
      queryClient.invalidateQueries({ queryKey: ["reference-data"] });
    },
  });
}

export function useOfficeTypes() {
  return useQuery({
    queryKey: OFFICE_QUERY_KEYS.types,
    queryFn: getOfficeTypes,
    staleTime: 5 * 60 * 1000,
  });
}

export function useCreateOfficeType() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { name: string }) => createOfficeType(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: OFFICE_QUERY_KEYS.types });
      queryClient.invalidateQueries({ queryKey: ["reference-data"] });
    },
  });
}

export function useUpdateOfficeType() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number | string; payload: { name?: string } }) =>
      updateOfficeType(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: OFFICE_QUERY_KEYS.types });
      queryClient.invalidateQueries({ queryKey: OFFICE_QUERY_KEYS.all });
      queryClient.invalidateQueries({ queryKey: ["reference-data"] });
    },
  });
}

export function useDeleteOfficeType() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number | string) => deleteOfficeType(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: OFFICE_QUERY_KEYS.types });
      queryClient.invalidateQueries({ queryKey: ["reference-data"] });
    },
  });
}

export function useCreateOffice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: OfficeWritePayload) => createOffice(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: OFFICE_QUERY_KEYS.all });
      queryClient.invalidateQueries({ queryKey: ["reference-data"] });
    },
  });
}

export function useUpdateOffice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number | string; payload: Partial<OfficeWritePayload> }) =>
      updateOffice(id, payload),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: OFFICE_QUERY_KEYS.all });
      queryClient.invalidateQueries({ queryKey: OFFICE_QUERY_KEYS.detail(id) });
      queryClient.invalidateQueries({ queryKey: ["reference-data"] });
    },
  });
}

export function useDeleteOffice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number | string) => deleteOffice(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: OFFICE_QUERY_KEYS.all });
      queryClient.invalidateQueries({ queryKey: ["reference-data"] });
    },
  });
}
