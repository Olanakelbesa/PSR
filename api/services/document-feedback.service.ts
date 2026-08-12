import apiClient from "@/api/client";
import { API_ENDPOINTS } from "@/api/endpoints";

export interface DocumentFeedbackItem {
  id: number;
  document_id: string;
  documentId?: string;
  document_title: string;
  documentTitle?: string;
  document_source?: string | null;
  documentSource?: string | null;
  organization_name: string;
  organizationName?: string;
  usage_purpose: string;
  usagePurpose?: string;
  feedback: string;
  submitted_at: string;
  submittedAt?: string;
}

export interface CreateDocumentFeedbackPayload {
  document_id: string;
  document_title: string;
  document_source?: string;
  organization_name: string;
  usage_purpose: string;
  feedback: string;
}

/**
  Submit reader feedback for a document (No login required)
 */
export async function submitDocumentFeedback(
  payload: CreateDocumentFeedbackPayload
): Promise<DocumentFeedbackItem> {
  const fullPayload = {
    ...payload,
    documentId: payload.document_id,
    documentTitle: payload.document_title,
    documentSource: payload.document_source,
    organizationName: payload.organization_name,
    usagePurpose: payload.usage_purpose,
  };
  const response = await apiClient.post<DocumentFeedbackItem>(
    API_ENDPOINTS.DOCUMENT_FEEDBACK.CREATE,
    fullPayload
  );
  return response.data;
}

/**
  Fetch reader feedback list (with optional filtering by document_id and document_source)
 */
export async function getDocumentFeedbacks(params?: {
  document_id?: string | number;
  document_source?: string;
}): Promise<DocumentFeedbackItem[]> {
  const response = await apiClient.get<any>(
    API_ENDPOINTS.DOCUMENT_FEEDBACK.LIST,
    { params }
  );

  const resData = response.data;
  if (Array.isArray(resData)) return resData;
  if (Array.isArray(resData?.results)) return resData.results;
  if (Array.isArray(resData?.data)) return resData.data;
  if (Array.isArray(resData?.data?.results)) return resData.data.results;
  return [];
}
