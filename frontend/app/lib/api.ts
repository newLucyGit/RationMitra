import type {
  LoginRequest,
  LoginResponse,
  User,
  Application,
  ApplicationCreateRequest,
  ApplicationStatus,
} from "./types";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

const TOKEN_KEY = "ration_mitra_access_token";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function saveToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function removeToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getToken();

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      ...(options.body instanceof FormData
        ? {}
        : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(
      error.detail || `Request failed with status ${response.status}`,
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export async function loginUser(
  credentials: LoginRequest,
): Promise<LoginResponse> {
  return apiRequest<LoginResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify(credentials),
  });
}

export async function getCurrentUser(): Promise<User> {
  return apiRequest<User>("/auth/me");
}

export async function getApplications(): Promise<Application[]> {
  const pageSize = 100;
  let skip = 0;
  let allApplications: Application[] = [];
  let total = 0;

  do {
    const response = await apiRequest<{
      items: Application[];
      total: number;
    }>(`/applications?skip=${skip}&limit=${pageSize}`);

    allApplications = [...allApplications, ...response.items];
    total = response.total;
    skip += pageSize;
  } while (allApplications.length < total);

  return allApplications;
}

export async function createApplication(
  payload: ApplicationCreateRequest,
): Promise<Application> {
  return apiRequest<Application>("/applications", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export interface ApplicationDocument {
  id: number;
  application_id: number;
  document_type: string;
  original_filename: string;
  mime_type: string;
  file_size: number;
  description?: string | null;
  uploaded_by: number;
  created_at: string;
}

export interface WorkflowEvent {
  id: number;
  application_id: number;
  from_status: string | null;
  to_status: string;
  event_type: string;
  remarks?: string | null;
  performed_by: number;
  created_at: string;
}

export interface AuditEvent {
  id: number;
  application_id: number | null;
  user_id: number;
  action: string;
  description: string;
  created_at: string;
}

export interface AIAnalysis {
  id: number;
  application_id: number;
  stage: string;
  status: string;
  provider: string;
  model_name: string;
  summary?: string | null;
  structured_result?: {
    summary?: string;
    missing_information?: string[];
    recommended_actions?: string[];
    human_review_required?: boolean;
  } | null;
  requested_by: number;
  created_at: string;
  findings: {
    id: number;
    category: string;
    severity: string;
    title: string;
    description: string;
    evidence?: unknown;
  }[];
}

export const getApplication = (id: number) =>
  apiRequest<Application>(`/applications/${id}`);

export const getDocuments = (id: number) =>
  apiRequest<ApplicationDocument[]>(`/applications/${id}/documents`);

export const getWorkflowHistory = (id: number) =>
  apiRequest<WorkflowEvent[]>(`/applications/${id}/workflow-history`);

export const getAuditHistory = (id: number) =>
  apiRequest<AuditEvent[]>(`/applications/${id}/audit-history`);

export const getAIAnalyses = (id: number) =>
  apiRequest<AIAnalysis[]>(`/applications/${id}/ai-analyses`);

export async function uploadDocument(
  applicationId: number,
  file: File,
  documentType: string,
  description: string,
) {
  const body = new FormData();
  body.append("file", file);
  body.append("document_type", documentType);
  body.append("description", description);

  return apiRequest<ApplicationDocument>(
    `/applications/${applicationId}/documents`,
    {
      method: "POST",
      body,
    },
  );
}

export async function downloadDocument(documentId: number) {
  const token = getToken();

  const response = await fetch(
    `${API_URL}/documents/${documentId}/download`,
    {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    },
  );

  if (!response.ok) {
    throw new Error("Unable to download document.");
  }

  return response.blob();
}

export interface WorkflowTransitionRequest {
  to_status: ApplicationStatus;
  remarks: string;
}

export interface WorkflowResubmissionRequest {
  remarks: string;
}

export async function transitionApplication(
  applicationId: number,
  payload: WorkflowTransitionRequest,
) {
  return apiRequest<WorkflowEvent>(
    `/applications/${applicationId}/transition`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}

export async function resubmitApplication(
  applicationId: number,
  payload: WorkflowResubmissionRequest,
) {
  return apiRequest<WorkflowEvent>(
    `/applications/${applicationId}/resubmit`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}

export interface AIAnalysisRequest {
  stage: "INITIAL_REVIEW" | "DOCUMENT_REVIEW" | "FINAL_REVIEW";
  additional_context: string;
}

export async function analyzeApplication(
  applicationId: number,
  payload: AIAnalysisRequest,
) {
  return apiRequest<AIAnalysis>(
    `/applications/${applicationId}/analyze`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}
