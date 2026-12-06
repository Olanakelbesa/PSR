import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import api from "@/lib/axios";
import {
  API_ENDPOINTS,
  REPOSITORY_APPLICATIONS_ENDPOINTS,
} from "@/api/endpoints";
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
      publishedPublic?: number;
      publishedRestricted?: number;
      readyForRegistration: number;
      myRepositories?: number;
    };
  };
}

export interface PolicyRepositoryFilters {
  search?: string;
  access_level?: string;
  publish_status?: boolean;
  scope?: "all" | "mine" | "published" | "manage";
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
      if (filters.scope && filters.scope !== "all") {
        params.append("scope", filters.scope);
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
            version: vh.version || vh.version_number || vh.versionNumber || versionCode || "v1.0",
            versionCode: vh.version_code ?? vh.versionCode ?? null,
            serialNumber: vh.serial_number ?? vh.serialNumber ?? null,
            date: vh.date || vh.created_at || vh.createdAt || approvalDate || effectiveDate,
            author: { firstName, lastName: rest.join(" ") },
            description: vh.description || `Registered policy version (${documentType}).`,
            status: vh.status || (vh.is_current || vh.isCurrent ? "current" : "archived"),
            isCurrent:
              vh.is_current !== undefined
                ? Boolean(vh.is_current)
                : vh.isCurrent !== undefined
                  ? Boolean(vh.isCurrent)
                  : vh.status === "current",
            isSearchable:
              vh.is_searchable !== undefined
                ? Boolean(vh.is_searchable)
                : Boolean(vh.isSearchable),
            size: vh.size || documentType,
            file: resolveFileUrl(vh.file) || vh.file || null,
            isOfficialRecord: Boolean(
              vh.is_official_repository_record ?? vh.isOfficialRepositoryRecord,
            ),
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

export function useReadyForRegistrationDrafts(options?: { enabled?: boolean }) {
  return useQuery<{ success: boolean; data: any[] }>({
    queryKey: ["policy-repository", "ready-drafts"],
    queryFn: async () => {
      const { data } = await api.get(API_ENDPOINTS.POLICY_REPOSITORY.READY_DRAFTS);
      return data as { success: boolean; data: any[] };
    },
    enabled: options?.enabled ?? true,
    refetchOnMount: "always",
  });
}

export function usePolicyRepositoryDetail(id?: string | number | null) {
  return useQuery<PolicyRepositoryDetailResponse>({
    queryKey: ["policy-repository-detail", String(id ?? "")],
    queryFn: async () => {
      const { data } = await api.get<PolicyRepositoryDetailResponse>(
        API_ENDPOINTS.POLICY_REPOSITORY.DETAIL(id as string | number),
      );
      return data;
    },
    enabled: Boolean(id),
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

export function useToggleAnyPolicyPublishStatus() {
  const queryClient = useQueryClient();
  return useMutation<any, any, { policyId: string | number; publishStatus?: boolean }>({
    mutationFn: async ({ policyId, publishStatus }) => {
      const payload =
        publishStatus !== undefined ? { publish_status: publishStatus } : {};
      const { data } = await api.post(
        API_ENDPOINTS.POLICY_REPOSITORY.TOGGLE_PUBLISH(policyId),
        payload,
      );
      return data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["policy-repository"] });
      queryClient.invalidateQueries({
        queryKey: ["policy-repository-detail", String(variables.policyId)],
      });
      queryClient.invalidateQueries({ queryKey: ["unified-search"] });
      queryClient.invalidateQueries({ queryKey: ["publications"] });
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

// ─── Repository Applications ─────────────────────────────────────────────────

export interface RepositoryApplicationVersionItem {
  id: number | null;
  versionNumber: string;
  versionSeq: number;
  statusAtSubmission: string;
  issueType: number;
  issueTypeName?: string | null;
  classification: number;
  classificationName?: string | null;
  approvalDate?: string | null;
  effectiveDate?: string | null;
  nextReviewDate?: string | null;
  accessLevel: "public" | "restricted";
  applicantNotes?: string;
  changeSummary?: string;
  policyDocumentSource?: string | null;
  reviewComments?: string;
  createdBy?: number | null;
  createdByName?: string | null;
  createdAt?: string | null;
  metadataSnapshot?: Record<string, unknown>;
  isLatest: boolean;
}

export interface RepositoryApplicationTimelineEvent {
  eventType: string;
  title: string;
  actor: string;
  actorPhoto?: string | null;
  timestamp?: string | null;
  version?: string | null;
  metadataSummary?: Record<string, unknown>;
}

export interface RepositoryApplicationAuditEvent {
  eventId: string;
  eventType: string;
  documentType: string;
  documentId: number;
  fromStatus?: string | null;
  toStatus?: string | null;
  actor?: {
    id: number;
    name: string;
  } | null;
  actorRole?: string | null;
  relatedVersion?: string | null;
  metadata?: Record<string, unknown>;
  timestamp?: string | null;
  ipAddress?: string | null;
}

export type RepositoryApplicationStatus =
  | "pending"
  | "resubmitted"
  | "approved"
  | "rejected";

export interface RepositoryApplicationItem {
  id: number;
  sourceDraft: number;
  draftTitle: string;
  draftDocType?: string | null;
  draftOrganization?: string | null;
  draftVersionNumber?: string | null;
  draftFile?: string | null;
  submittedBy: number;
  submittedByName: string;
  submittedByEmail: string;
  issueType: number;
  issueTypeName: string;
  classification: number;
  classificationName: string;
  approvalDate: string;
  effectiveDate: string;
  nextReviewDate: string;
  accessLevel: "public" | "restricted";
  policyDocumentSource?: string | null;
  applicantNotes?: string;
  status: RepositoryApplicationStatus;
  submissionCount?: number;
  latestVersionNumber?: string | null;
  reviewedBy?: number | null;
  reviewedByName?: string | null;
  reviewedAt?: string | null;
  reviewComments?: string;
  registeredPolicy?: number | null;
  registeredPolicySerial?: string | null;
  createdAt: string;
  updatedAt: string;
  versions?: RepositoryApplicationVersionItem[];
  timeline?: RepositoryApplicationTimelineEvent[];
  auditTrail?: RepositoryApplicationAuditEvent[];
}

export interface RepositoryApplicationsResponse {
  success: boolean;
  data: RepositoryApplicationItem[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    statistics?: {
      total: number;
      pending: number;
      resubmitted?: number;
      approved: number;
      rejected: number;
    };
  };
}

export interface RepositoryApplicationFilters {
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export function useMyRepositoryApplications(
  filters: RepositoryApplicationFilters = {},
) {
  return useQuery<RepositoryApplicationsResponse>({
    queryKey: ["repository-applications", "mine", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters.status && filters.status !== "all") {
        params.append("status", filters.status);
      }
      if (filters.search) params.append("search", filters.search);
      if (filters.page) params.append("page", String(filters.page));
      if (filters.limit) params.append("limit", String(filters.limit));
      const qs = params.toString();
      const url = `${REPOSITORY_APPLICATIONS_ENDPOINTS.LIST}${qs ? `?${qs}` : ""}`;
      const { data } = await api.get(url);
      const response = data as RepositoryApplicationsResponse;
      if (response?.data) {
        response.data = response.data.map((item) => ({
          ...item,
          draftFile: item.draftFile ? resolveFileUrl(item.draftFile) ?? item.draftFile : null,
        }));
      }
      return response;
    },
    placeholderData: keepPreviousData,
  });
}

export function useManageRepositoryApplications(
  filters: RepositoryApplicationFilters = {},
) {
  return useQuery<RepositoryApplicationsResponse>({
    queryKey: ["repository-applications", "manage", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters.status && filters.status !== "all") {
        params.append("status", filters.status);
      }
      if (filters.search) params.append("search", filters.search);
      if (filters.page) params.append("page", String(filters.page));
      if (filters.limit) params.append("limit", String(filters.limit));
      const qs = params.toString();
      const url = `${REPOSITORY_APPLICATIONS_ENDPOINTS.MANAGE}${qs ? `?${qs}` : ""}`;
      const { data } = await api.get(url);
      const response = data as RepositoryApplicationsResponse;
      if (response?.data) {
        response.data = response.data.map((item) => ({
          ...item,
          draftFile: item.draftFile ? resolveFileUrl(item.draftFile) ?? item.draftFile : null,
        }));
      }
      return response;
    },
    placeholderData: keepPreviousData,
  });
}

export function useRepositoryApplication(id: string | number) {
  return useQuery<{ success: boolean; data: RepositoryApplicationItem }>({
    queryKey: ["repository-applications", "detail", String(id)],
    queryFn: async () => {
      const { data } = await api.get(REPOSITORY_APPLICATIONS_ENDPOINTS.DETAIL(id));
      const response = data as { success: boolean; data: RepositoryApplicationItem };
      if (response?.data) {
        const raw = response.data;
        response.data = {
          ...raw,
          draftFile: raw.draftFile ? resolveFileUrl(raw.draftFile) ?? raw.draftFile : null,
          policyDocumentSource: raw.policyDocumentSource
            ? resolveFileUrl(raw.policyDocumentSource) ?? raw.policyDocumentSource
            : null,
          versions: raw.versions?.map((v) => ({
            ...v,
            policyDocumentSource: v.policyDocumentSource
              ? resolveFileUrl(v.policyDocumentSource) ?? v.policyDocumentSource
              : null,
          })),
          timeline: raw.timeline?.map((ev) => ({
            ...ev,
            actorPhoto: ev.actorPhoto ? resolveFileUrl(ev.actorPhoto) ?? ev.actorPhoto : null,
          })),
        };
      }
      return response;
    },
    enabled: Boolean(id),
  });
}

export function useCreateRepositoryApplication() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: FormData) => {
      const { data } = await api.post(
        REPOSITORY_APPLICATIONS_ENDPOINTS.CREATE,
        payload,
        { headers: { "Content-Type": "multipart/form-data" } },
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["repository-applications"] });
    },
  });
}

export function useResubmitRepositoryApplication() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: number | string;
      payload: FormData;
    }) => {
      const { data } = await api.post(
        REPOSITORY_APPLICATIONS_ENDPOINTS.RESUBMIT(id),
        payload,
        { headers: { "Content-Type": "multipart/form-data" } },
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["repository-applications"] });
      queryClient.invalidateQueries({ queryKey: ["policy-drafts"] });
      queryClient.invalidateQueries({ queryKey: ["my-policy-drafts"] });
      void invalidateDashboardAnalytics(queryClient);
    },
  });
}

export function useWithdrawRepositoryApplication() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number | string) => {
      const { data } = await api.delete(
        REPOSITORY_APPLICATIONS_ENDPOINTS.DELETE(id),
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["repository-applications"] });
    },
  });
}

export function useReviewRepositoryApplication() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      decision,
      reviewComments,
      publishImmediately,
    }: {
      id: number | string;
      decision: "approved" | "rejected";
      reviewComments?: string;
      publishImmediately?: boolean;
    }) => {
      const { data } = await api.post(
        REPOSITORY_APPLICATIONS_ENDPOINTS.DECISION(id),
        {
          decision,
          review_comments: reviewComments || "",
          publish_immediately: publishImmediately ?? true,
        },
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["repository-applications"] });
      queryClient.invalidateQueries({ queryKey: ["policy-repository"] });
      queryClient.invalidateQueries({ queryKey: ["policy-drafts"] });
      queryClient.invalidateQueries({ queryKey: ["policy-drafts-manage"] });
      queryClient.invalidateQueries({ queryKey: ["my-policy-drafts"] });
      void invalidateDashboardAnalytics(queryClient);
    },
  });
}


