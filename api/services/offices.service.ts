// ============================================================================
// RPDMS — Service Layer: Offices & Hierarchy
// ============================================================================

import { z } from "zod";
import apiClient from "@/api/client";
import { API_ENDPOINTS } from "@/api/endpoints";

// ─── Zod Schemas ──────────────────────────────────────────────────────────────

export const OfficeTypeSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(Number),
  name: z.string(),
});

export type OfficeType = z.infer<typeof OfficeTypeSchema>;

export const OfficeLevelSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(Number),
  name: z.string(),
  order: z.union([z.string(), z.number()]).nullable().optional().transform((v) => (v != null ? Number(v) : 0)),
});

export type OfficeLevel = z.infer<typeof OfficeLevelSchema>;

export const OfficeHeadDetailSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(Number),
  firstName: z.string().optional().default(""),
  lastName: z.string().optional().default(""),
  fullName: z.string().optional().default(""),
  email: z.string().optional().default(""),
});

export type OfficeHeadDetail = z.infer<typeof OfficeHeadDetailSchema>;

export const OfficeSchema = z
  .object({
    id: z.union([z.string(), z.number()]).transform(Number),
    name: z.string(),
    amharic_name: z.string().nullable().optional(),
    amharicName: z.string().nullable().optional(),
    office_type: z.union([z.string(), z.number()]).nullable().optional(),
    officeType: z.union([z.string(), z.number()]).nullable().optional(),
    office_type_name: z.string().nullable().optional(),
    officeTypeName: z.string().nullable().optional(),
    office_level: z.union([z.string(), z.number()]).nullable().optional(),
    officeLevel: z.union([z.string(), z.number()]).nullable().optional(),
    office_level_name: z.string().nullable().optional(),
    officeLevelName: z.string().nullable().optional(),
    office_level_order: z.union([z.string(), z.number()]).nullable().optional(),
    officeLevelOrder: z.union([z.string(), z.number()]).nullable().optional(),
    parent: z.union([z.string(), z.number()]).nullable().optional().transform((v) => (v != null ? Number(v) : null)),
    parent_name: z.string().nullable().optional(),
    parentName: z.string().nullable().optional(),
    is_research_office: z.boolean().nullable().optional(),
    isResearchOffice: z.boolean().nullable().optional(),
    code: z.string().nullable().optional(),
    office_head: z.union([z.string(), z.number()]).nullable().optional().transform((v) => (v != null ? Number(v) : null)),
    officeHead: z.union([z.string(), z.number()]).nullable().optional().transform((v) => (v != null ? Number(v) : null)),
    office_head_detail: z.any().nullable().optional(),
    officeHeadDetail: z.any().nullable().optional(),
    is_active: z.boolean().nullable().optional(),
    isActive: z.boolean().nullable().optional(),
    children_count: z.number().nullable().optional(),
    childrenCount: z.number().nullable().optional(),
  })
  .transform((raw) => {
    const headObj = raw.office_head_detail || raw.officeHeadDetail;
    const headDetail: OfficeHeadDetail | null = headObj
      ? {
          id: Number(headObj.id),
          firstName: headObj.first_name || headObj.firstName || "",
          lastName: headObj.last_name || headObj.lastName || "",
          fullName:
            headObj.full_name ||
            headObj.fullName ||
            `${headObj.first_name || headObj.firstName || ""} ${headObj.last_name || headObj.lastName || ""}`.trim() ||
            headObj.email ||
            "",
          email: headObj.email || "",
        }
      : null;

    const officeTypeId =
      raw.office_type != null
        ? Number(raw.office_type)
        : raw.officeType != null
        ? Number(raw.officeType)
        : 1;

    const officeLevelId =
      raw.office_level != null
        ? Number(raw.office_level)
        : raw.officeLevel != null
        ? Number(raw.officeLevel)
        : 1;

    const orderVal = raw.office_level_order ?? raw.officeLevelOrder ?? 0;

    return {
      id: raw.id,
      name: raw.name,
      amharicName: raw.amharic_name || raw.amharicName || null,
      officeTypeId,
      officeTypeName: raw.office_type_name || raw.officeTypeName || "",
      officeLevelId,
      officeLevelName: raw.office_level_name || raw.officeLevelName || "",
      officeLevelOrder: Number(orderVal),
      parentId: raw.parent ?? null,
      parentName: raw.parent_name || raw.parentName || null,
      isResearchOffice: Boolean(raw.is_research_office ?? raw.isResearchOffice ?? false),
      code: raw.code || null,
      officeHeadId: raw.office_head ?? raw.officeHead ?? null,
      officeHeadDetail: headDetail,
      isActive: Boolean(raw.is_active ?? raw.isActive ?? true),
      childrenCount: raw.children_count ?? raw.childrenCount ?? 0,
    };
  });

export type OfficeItem = z.infer<typeof OfficeSchema>;

export interface OfficeWritePayload {
  name: string;
  amharic_name?: string | null;
  office_type: number;
  office_level: number;
  parent?: number | null;
  is_research_office?: boolean;
  code?: string | null;
  office_head?: number | null;
  is_active?: boolean;
}

export interface OfficeFilters {
  search?: string;
  office_type?: number;
  office_level?: number;
  parent?: number;
  is_research_office?: boolean;
  is_active?: boolean;
  limit?: number;
  page?: number;
}

export interface OfficeListResponse {
  items: OfficeItem[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

// ─── Helper to extract array from any backend envelope ────────────────────────
function extractArray(responseBody: any): any[] {
  if (!responseBody) return [];
  if (Array.isArray(responseBody)) return responseBody;
  if (Array.isArray(responseBody.data)) return responseBody.data;
  if (Array.isArray(responseBody.results)) return responseBody.results;
  if (Array.isArray(responseBody.items)) return responseBody.items;
  return [];
}

// ─── Service Functions ────────────────────────────────────────────────────────

export async function getOffices(filters?: OfficeFilters): Promise<OfficeListResponse> {
  const params: Record<string, any> = {};
  if (filters?.search) params.search = filters.search;
  if (filters?.office_type) params.office_type = filters.office_type;
  if (filters?.office_level) params.office_level = filters.office_level;
  if (filters?.parent) params.parent = filters.parent;
  if (filters?.is_research_office !== undefined) params.is_research_office = filters.is_research_office;
  if (filters?.is_active !== undefined) params.is_active = filters.is_active;
  if (filters?.limit) params.limit = filters.limit;
  if (filters?.page) params.page = filters.page;

  const res = await apiClient.get<any>(API_ENDPOINTS.OFFICES.LIST, { params });
  const rawData = res.data;
  const rawList = extractArray(rawData);

  const total = rawData?.meta?.total ?? rawData?.count ?? rawData?.total ?? rawList.length;
  const page = rawData?.meta?.page ?? filters?.page ?? 1;
  const limit = rawData?.meta?.limit ?? filters?.limit ?? (rawList.length || 100);
  const totalPages = rawData?.meta?.totalPages ?? rawData?.meta?.total_pages ?? Math.max(1, Math.ceil(total / (limit || 1)));

  const items = rawList.map((item) => OfficeSchema.parse(item));
  return {
    items,
    meta: {
      total,
      page,
      limit,
      totalPages,
    },
  };
}

export async function getOfficeById(id: number | string): Promise<OfficeItem> {
  const res = await apiClient.get<any>(API_ENDPOINTS.OFFICES.DETAIL(id));
  const raw = res.data?.data ?? res.data;
  return OfficeSchema.parse(raw);
}

export async function createOffice(payload: OfficeWritePayload): Promise<OfficeItem> {
  const res = await apiClient.post<any>(API_ENDPOINTS.OFFICES.CREATE, payload);
  const raw = res.data?.data ?? res.data;
  return OfficeSchema.parse(raw);
}

export async function updateOffice(id: number | string, payload: Partial<OfficeWritePayload>): Promise<OfficeItem> {
  const res = await apiClient.patch<any>(API_ENDPOINTS.OFFICES.UPDATE(id), payload);
  const raw = res.data?.data ?? res.data;
  return OfficeSchema.parse(raw);
}

export async function deleteOffice(id: number | string): Promise<void> {
  await apiClient.delete(API_ENDPOINTS.OFFICES.DELETE(id));
}

export async function getOfficeLevels(): Promise<OfficeLevel[]> {
  const res = await apiClient.get<any>(API_ENDPOINTS.OFFICE_LEVELS.LIST, { params: { limit: 100 } });
  const rawList = extractArray(res.data);
  return rawList.map((item: any) => OfficeLevelSchema.parse(item));
}

export async function createOfficeLevel(payload: { name: string; order?: number }): Promise<OfficeLevel> {
  const res = await apiClient.post<any>(API_ENDPOINTS.OFFICE_LEVELS.CREATE, payload);
  const raw = res.data?.data ?? res.data;
  return OfficeLevelSchema.parse(raw);
}

export async function updateOfficeLevel(id: number | string, payload: { name?: string; order?: number }): Promise<OfficeLevel> {
  const res = await apiClient.patch<any>(API_ENDPOINTS.OFFICE_LEVELS.UPDATE(id), payload);
  const raw = res.data?.data ?? res.data;
  return OfficeLevelSchema.parse(raw);
}

export async function deleteOfficeLevel(id: number | string): Promise<void> {
  await apiClient.delete(API_ENDPOINTS.OFFICE_LEVELS.DELETE(id));
}

export async function getOfficeTypes(): Promise<OfficeType[]> {
  const res = await apiClient.get<any>(API_ENDPOINTS.OFFICE_TYPES.LIST, { params: { limit: 100 } });
  const rawList = extractArray(res.data);
  return rawList.map((item: any) => OfficeTypeSchema.parse(item));
}

export async function createOfficeType(payload: { name: string }): Promise<OfficeType> {
  const res = await apiClient.post<any>(API_ENDPOINTS.OFFICE_TYPES.CREATE, payload);
  const raw = res.data?.data ?? res.data;
  return OfficeTypeSchema.parse(raw);
}

export async function updateOfficeType(id: number | string, payload: { name?: string }): Promise<OfficeType> {
  const res = await apiClient.patch<any>(API_ENDPOINTS.OFFICE_TYPES.UPDATE(id), payload);
  const raw = res.data?.data ?? res.data;
  return OfficeTypeSchema.parse(raw);
}

export async function deleteOfficeType(id: number | string): Promise<void> {
  await apiClient.delete(API_ENDPOINTS.OFFICE_TYPES.DELETE(id));
}

