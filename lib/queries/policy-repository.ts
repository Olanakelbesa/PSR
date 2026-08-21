import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import api from "@/lib/axios";
import { API_ENDPOINTS } from "@/api/endpoints";
import { invalidateDashboardAnalytics } from "@/lib/queries/dashboard";
import { resolveFileUrl, extractFileName } from "@/lib/utils/resolve-file-url";

export interface PolicyRepositoryItem {
  id: number;
  draftPolicyId: number;
  draftPolicy: string;
  docType: string;
  accessLevel: "public" | "restricted";
  effectiveDate: string;
  status: "Published" | "Unpublished";
  serialNumber: string;
  versionCode: string;
  draftFile: string;
  organizationName: string;
  downloadCount: number;
}

export interface PolicyRepositoryDownloadResponse {
  success: boolean;
  data: {
    id: number;
    downloadCount: number;
    draftFile: string;
  };
}

export interface PolicyRepositoryResponse {
  success: boolean;
  data: PolicyRepositoryItem[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    statistics?: {
      totalRegistered: number;
      published: number;
      unpublished: number;
      readyForRegistration: number;
    };
  };
}

export interface PolicyRepositoryFilters {
  search?: string;
  access_level?: string;
  publish_status?: boolean;
  source_draft__doc_type?: number | string;
  page?: number;
  limit?: number;
  ordering?: string;
}

export function usePolicyRepository(filters: PolicyRepositoryFilters = {}) {
  return useQuery<PolicyRepositoryResponse>({
    queryKey: ["policy-repository", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters.search) params.append("search", filters.search);
      if (filters.access_level && filters.access_level !== "all") {
        params.append("access_level", filters.access_level);
      }
      if (filters.publish_status !== undefined) {
        params.append("publish_status", String(filters.publish_status));
      }
      if (filters.source_draft__doc_type && filters.source_draft__doc_type !== "all") {
        params.append("source_draft__doc_type", String(filters.source_draft__doc_type));
      }
      if (filters.page) params.append("page", String(filters.page));
      if (filters.limit) params.append("limit", String(filters.limit));
      if (filters.ordering) params.append("ordering", filters.ordering);

      const queryString = params.toString();
      const url = `${API_ENDPOINTS.POLICY_REPOSITORY.LIST}${queryString ? `?${queryString}` : ""}`;
      
      const { data } = await api.get(url);
      const response = data as PolicyRepositoryResponse;
      if (response?.data) {
        response.data = response.data.map((item) => ({
          ...item,
          downloadCount: item.downloadCount ?? 0,
          draftFile: resolveFileUrl(item.draftFile) ?? item.draftFile,
        }));
      }
      return response;
    },
    placeholderData: keepPreviousData,
    refetchOnMount: "always",
  });
}

export interface PolicyRepositoryDetailThematicArea {
  id?: number;
  name: string;
}

export interface PolicyRepositoryDetail {
  id: number;
  overview: {
    title: string;
    policyDescription: string;
    draftFile: string;
  };
  registryMetadata: {
    serialNumber: string;
    versionCode: string;
    documentType: string;
    sourceDraft: string;
    approvalDate: string;
    effectiveDate: string;
    operationalPeriod: string;
    nextReviewDate: string;
    organizationName?: string;
    issueType?: { id: number; name: string; acronym: string } | null;
    classification?: { id: number; name: string; code: string } | null;
  };
  thematicAreas: PolicyRepositoryDetailThematicArea[];
  publicationStatus: {
    status: string;
    accessLevel: string;
    nextReview: string;
    period: string;
    downloadCount?: number;
  };
}

export interface PolicyRepositoryDetailResponse {
  success: boolean;
  data: PolicyRepositoryDetail;
}

export interface PolicyRepositoryViewModel {
  id: number;
  title: string;
  serialNumber: string;
  versionCode: string;
  type: string;
  organization: string;
  approvalDate: string;
  effectiveDate: string;
  operationalPeriod: string;
  nextReviewDate: string;
  publishStatus: boolean;
  publishStatusLabel: string;
  accessLevel: string;
  accessLevelLabel: string;
  description: string;
  executiveSummary: string;
  draftFile: string;
  documentUrl: string | null;
  documentFileName: string;
  sourceDraft: string;
  thematicAreas: string[];
  downloadCount: number;
  issueTypeId?: number | null;
  issueTypeName?: string | null;
  issueTypeAcronym?: string | null;
  classificationId?: number | null;
  classificationName?: string | null;
  classificationCode?: string | null;
  versionHistory: Array<{
    id?: number | null;
    version: string;
    versionCode?: string | null;
    serialNumber?: string | null;
    date: string;
    author: { firstName: string; lastName: string };
    description: string;
    status: string;
    isCurrent?: boolean;
    isSearchable?: boolean;
    size: string;
    file: string | null;
  }>;
  timeline: Array<{
    date: string;
    label: string;
    status: "done" | "upcoming";
  }>;
}

function normalizeAccessLevel(value?: string): string {
  return (value ?? "public").toLowerCase();
}

function isPublishedStatus(value?: string): boolean {
  return (value ?? "").toLowerCase() === "published";
}

export function mapPolicyRepositoryDetail(
  detail: PolicyRepositoryDetail | { data: PolicyRepositoryDetail } | any,
  extractName: (path?: string | null) => string = extractFileName,
): PolicyRepositoryViewModel {
  const root = detail?.data ?? detail ?? {};
  const { overview, registryMetadata, publicationStatus, thematicAreas } =
    root;

  const rawDraftPath =
    overview?.draftFile ??
    overview?.draft_file ??
    overview?.documentUrl ??
    overview?.document_url ??
    root?.draftFile ??
    root?.draft_file ??
    "";
  const draftFile = resolveFileUrl(rawDraftPath?.trim()) ?? rawDraftPath;
  const documentUrl = draftFile || null;
  const approvalDate = registryMetadata?.approvalDate ?? registryMetadata?.approval_date ?? "";
  const effectiveDate = registryMetadata?.effectiveDate ?? registryMetadata?.effective_date ?? "";
  const nextReviewDate =
    registryMetadata?.nextReviewDate ??
    registryMetadata?.next_review_date ??
    publicationStatus?.nextReview ??
    publicationStatus?.next_review ??
    "";

  const thematicAreaNames = (thematicAreas ?? []).map((area: any) =>
    typeof area === "string" ? area : area.name,
  );

  const versionCode = registryMetadata?.versionCode ?? registryMetadata?.version_code ?? "";
  const documentType = registryMetadata?.documentType ?? registryMetadata?.document_type ?? "Policy Document";

  const timeline: PolicyRepositoryViewModel["timeline"] = [
    approvalDate && {
      date: approvalDate,
      label: "Approved",
      status: "done" as const,
    },
    effectiveDate && {
      date: effectiveDate,
      label: "Effective",
      status: "done" as const,
    },
    nextReviewDate && {
      date: nextReviewDate,
      label: "Next review",
      status: "upcoming" as const,
    },
  ].filter(Boolean) as PolicyRepositoryViewModel["timeline"];

  return {
    id: root.id ?? detail?.id,
    title: overview?.title ?? root.title ?? "Registered Policy",
    serialNumber: registryMetadata?.serialNumber ?? registryMetadata?.serial_number ?? "",
    versionCode,
    type: documentType,
    organization: registryMetadata?.organizationName ?? registryMetadata?.organization_name ?? "—",
    approvalDate,
    effectiveDate,
    operationalPeriod:
      registryMetadata?.operationalPeriod ??
      registryMetadata?.operational_period ??
      publicationStatus?.period ??
      "",
    nextReviewDate,
    publishStatus: isPublishedStatus(publicationStatus?.status),
    publishStatusLabel: publicationStatus?.status ?? "Unpublished",
    accessLevel: normalizeAccessLevel(publicationStatus?.accessLevel ?? publicationStatus?.access_level),
    accessLevelLabel: publicationStatus?.accessLevel ?? publicationStatus?.access_level ?? "Public",
    description: overview?.policyDescription ?? overview?.policy_description ?? overview?.description ?? "",
    executiveSummary: overview?.policyDescription ?? overview?.policy_description ?? overview?.description ?? "",
    draftFile,
    documentUrl,
    documentFileName: extractName(draftFile) || overview?.title || "Document",
    sourceDraft: registryMetadata?.sourceDraft ?? registryMetadata?.source_draft ?? "",
    thematicAreas: thematicAreaNames,
    downloadCount: publicationStatus?.downloadCount ?? 0,
    issueTypeId:
      registryMetadata?.issueType?.id ??
      registryMetadata?.issue_type?.id ??
      registryMetadata?.issueTypeId ??
      registryMetadata?.issue_type_id ??
      root?.issue_type_id ??
      null,
    issueTypeName:
      registryMetadata?.issueType?.name ??
      registryMetadata?.issue_type?.name ??
      null,
    issueTypeAcronym:
      registryMetadata?.issueType?.acronym ??
      registryMetadata?.issue_type?.acronym ??
      null,
    classificationId:
      registryMetadata?.classification?.id ??
      registryMetadata?.classification?.id ??
      registryMetadata?.classificationId ??
      registryMetadata?.classification_id ??
      root?.classification_id ??
      null,
    classificationName:
      registryMetadata?.classification?.name ??
      registryMetadata?.classification?.name ??
      null,
    classificationCode:
      registryMetadata?.classification?.code ??
      registryMetadata?.classification?.code ??
      null,
    versionHistory: Array.isArray(root.version_history || root.versionHistory) && (root.version_history || root.versionHistory).length > 0
      ? (root.version_history || root.versionHistory).map((vh: any) => {
          const authorName = vh.author?.name || vh.author_name || "Ministry of Health";
          const [firstName, ...rest] = authorName.split(" ");
          return {
            id: vh.id ?? null,
            version: vh.version || vh.version_number || versionCode || "v1.0",
            versionCode: vh.version_code || null,
            serialNumber: vh.serial_number || null,
            date: vh.date || vh.created_at || approvalDate || effectiveDate,
            author: { firstName, lastName: rest.join(" ") },
            description: vh.description || `Registered policy version (${documentType}).`,
            status: vh.status || (vh.is_current ? "current" : "archived"),
            isCurrent: vh.is_current !== undefined ? Boolean(vh.is_current) : (vh.status === "current"),
            isSearchable: vh.is_searchable !== undefined ? Boolean(vh.is_searchable) : Boolean(vh.isSearchable),
            size: vh.size || documentType,
            file: resolveFileUrl(vh.file) || vh.file || null,
            isOfficialRecord: Boolean(vh.is_official_repository_record),
          };
        })
      : versionCode
        ? [
            {
              version: versionCode,
              date: approvalDate || effectiveDate,
              author: { firstName: "Ministry of Health", lastName: "" },
              description: `Official registered policy document (${documentType}).`,
              status: "current",
              size: documentType,
              file: documentUrl,
              isOfficialRecord: true,
            },
          ]
        : [],
    timeline,
  };
}

export function usePolicyRepositoryDetail(id: string | number) {
  return useQuery<PolicyRepositoryDetailResponse>({
    queryKey: ["policy-repository-detail", String(id)],
    queryFn: async () => {
      const { data } = await api.get<PolicyRepositoryDetailResponse>(
        API_ENDPOINTS.POLICY_REPOSITORY.DETAIL(id),
      );
      return data;
    },
    enabled: !!id,
  });
}

export function useRecordPolicyDownload() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: number) => {
      const { data } = await api.post<PolicyRepositoryDownloadResponse>(
        API_ENDPOINTS.POLICY_REPOSITORY.DOWNLOAD(id),
      );
      const payload = data.data;
      return {
        ...payload,
        draftFile: resolveFileUrl(payload.draftFile) ?? payload.draftFile,
      };
    },
    onSuccess: (result, id) => {
      queryClient.setQueryData(["policy-repository"], (old: any) => {
        if (!old?.data) return old;
        return {
          ...old,
          data: old.data.map((item: any) =>
            item.id === id ? { ...item, downloadCount: result.downloadCount } : item
          ),
        };
      });
      queryClient.setQueryData(["policy-repository-detail", String(id)], (old: any) => {
        if (!old) return old;
        return { ...old, data: { ...old.data, downloadCount: result.downloadCount } };
      });
      queryClient.invalidateQueries({ queryKey: ["policy-repository"] });
      queryClient.invalidateQueries({
        queryKey: ["policy-repository-detail", String(id)],
      });
    },
  });
}

export function useRegisterPolicy() {
  const queryClient = useQueryClient();
  return useMutation<
    any,
    any,
    {
      source_draft_id: number;
      approval_date: string;
      effective_date: string;
      next_review_date: string;
      access_level: string;
      publish_status: boolean;
      policy_document_source?: File | null;
      issue_type_id: number;
      classification_id: number;
    }
  >({
    mutationFn: async (variables) => {
      const formData = new FormData();
      formData.append("source_draft_id", String(variables.source_draft_id));
      formData.append("approval_date", variables.approval_date);
      formData.append("effective_date", variables.effective_date);
      formData.append("next_review_date", variables.next_review_date);
      formData.append("access_level", variables.access_level.toLowerCase());
      formData.append("publish_status", String(variables.publish_status));
      formData.append("issue_type_id", String(variables.issue_type_id));
      formData.append("classification_id", String(variables.classification_id));
      if (variables.policy_document_source) {
        formData.append("policy_document_source", variables.policy_document_source);
      }

      const { data } = await api.post(
        API_ENDPOINTS.POLICY_REPOSITORY.REGISTER,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );
      return data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["policy-repository"] });
      queryClient.invalidateQueries({ queryKey: ["policy-drafts"] });
      queryClient.invalidateQueries({ queryKey: ["policy-drafts-my-drafts"] });
      queryClient.invalidateQueries({ queryKey: ["policy-draft", String(variables.source_draft_id)] });
      queryClient.invalidateQueries({ queryKey: ["policy-draft", Number(variables.source_draft_id)] });
      queryClient.invalidateQueries({ queryKey: ["policy-drafts-manage"] });
      void invalidateDashboardAnalytics(queryClient);
    },
  });
}

export function useDeleteRegisteredPolicy() {
  const queryClient = useQueryClient();
  return useMutation<void, any, number>({
    mutationFn: async (id) => {
      await api.delete(API_ENDPOINTS.POLICY_REPOSITORY.DELETE(id));
    },
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: ["policy-repository"] });
      queryClient.invalidateQueries({ queryKey: ["policy-drafts"] });
      queryClient.invalidateQueries({ queryKey: ["policy-drafts-my-drafts"] });
      queryClient.invalidateQueries({ queryKey: ["policy-drafts-manage"] });
      queryClient.removeQueries({
        queryKey: ["policy-repository-detail", String(id)],
      });
      void invalidateDashboardAnalytics(queryClient);
    },
  });
}

export function useUpdateRegisteredPolicy(id: string | number) {
  const queryClient = useQueryClient();
  return useMutation<
    any,
    any,
    {
      serial_number: string;
      version_code: string;
      approval_date: string;
      effective_date: string;
      next_review_date: string;
      access_level: string;
      publish_status: boolean;
      policy_document_source?: File | null;
      issue_type_id?: number | null;
      classification_id?: number | null;
    }
  >({
    mutationFn: async (variables) => {
      const formData = new FormData();
      formData.append("serial_number", variables.serial_number.trim());
      formData.append("version_code", variables.version_code.trim());
      formData.append("approval_date", variables.approval_date);
      formData.append("effective_date", variables.effective_date);
      formData.append("next_review_date", variables.next_review_date);
      formData.append("access_level", variables.access_level.toLowerCase());
      formData.append("publish_status", String(variables.publish_status));
      if (variables.issue_type_id) {
        formData.append("issue_type_id", String(variables.issue_type_id));
      }
      if (variables.classification_id) {
        formData.append("classification_id", String(variables.classification_id));
      }
      if (variables.policy_document_source) {
        formData.append(
          "policy_document_source",
          variables.policy_document_source,
        );
      }

      const { data } = await api.patch(
        API_ENDPOINTS.POLICY_REPOSITORY.UPDATE(id),
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        },
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["policy-repository"] });
      queryClient.invalidateQueries({
        queryKey: ["policy-repository-detail", String(id)],
      });
      void invalidateDashboardAnalytics(queryClient);
    },
  });
}

export function usePublishPolicyVersion(id: string | number) {
  const queryClient = useQueryClient();
  return useMutation<
    any,
    any,
    {
      version_number: string;
      document_file: File;
      effective_date: string;
      approval_date?: string;
      summary_of_changes?: string;
    }
  >({
    mutationFn: async (variables) => {
      const formData = new FormData();
      formData.append("version_number", variables.version_number.trim());
      formData.append("document_file", variables.document_file);
      formData.append("effective_date", variables.effective_date);
      if (variables.approval_date) {
        formData.append("approval_date", variables.approval_date);
      }
      if (variables.summary_of_changes) {
        formData.append("summary_of_changes", variables.summary_of_changes.trim());
      }

      const { data } = await api.post(
        API_ENDPOINTS.POLICY_REPOSITORY.PUBLISH_VERSION(id),
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        },
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["policy-repository"] });
      queryClient.invalidateQueries({
        queryKey: ["policy-repository-detail", String(id)],
      });
      void invalidateDashboardAnalytics(queryClient);
    },
  });
}

export function useRevertPolicyVersion(policyId: string | number) {
  const queryClient = useQueryClient();
  return useMutation<any, any, string | number>({
    mutationFn: async (versionId) => {
      const { data } = await api.post(
        API_ENDPOINTS.POLICY_REPOSITORY.REVERT_VERSION(policyId, versionId),
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["policy-repository"] });
      queryClient.invalidateQueries({
        queryKey: ["policy-repository-detail", String(policyId)],
      });
      void invalidateDashboardAnalytics(queryClient);
    },
  });
}

export function useTogglePolicyVersionVisibility(policyId: string | number) {
  const queryClient = useQueryClient();
  return useMutation<any, any, { versionId: string | number; isSearchable?: boolean }>({
    mutationFn: async ({ versionId, isSearchable }) => {
      const payload = isSearchable !== undefined ? { is_searchable: isSearchable } : {};
      const { data } = await api.post(
        API_ENDPOINTS.POLICY_REPOSITORY.TOGGLE_VERSION_VISIBILITY(policyId, versionId),
        payload,
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["policy-repository"] });
      queryClient.invalidateQueries({
        queryKey: ["policy-repository-detail", String(policyId)],
      });
      queryClient.invalidateQueries({ queryKey: ["unified-search"] });
      queryClient.invalidateQueries({ queryKey: ["public-overview"] });
      void invalidateDashboardAnalytics(queryClient);
    },
  });
}

export function useTogglePolicyPublishStatus(policyId: string | number) {
  const queryClient = useQueryClient();
  return useMutation<any, any, { publishStatus?: boolean } | void>({
    mutationFn: async (variables) => {
      const payload =
        variables && variables.publishStatus !== undefined
          ? { publish_status: variables.publishStatus }
          : {};
      const { data } = await api.post(
        API_ENDPOINTS.POLICY_REPOSITORY.TOGGLE_PUBLISH(policyId),
        payload,
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["policy-repository"] });
      queryClient.invalidateQueries({
        queryKey: ["policy-repository-detail", String(policyId)],
      });
      queryClient.invalidateQueries({ queryKey: ["unified-search"] });
      queryClient.invalidateQueries({ queryKey: ["publications"] });
      queryClient.invalidateQueries({ queryKey: ["public-overview"] });
      void invalidateDashboardAnalytics(queryClient);
    },
  });
}


