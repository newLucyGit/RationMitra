export interface User {
  id: number;
  name: string;
  email: string;
  is_active: boolean;
  roles: string[];
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
}

export type ApplicationStatus =
  | "RECEIVED"
  | "INITIAL_REVIEW"
  | "DOCUMENT_REVIEW"
  | "FINAL_REVIEW"
  | "RETURNED"
  | "APPROVED"
  | "REJECTED";

export type ApplicationType =
  | "NEW_RATION_CARD"
  | "NAME_CORRECTION"
  | "ADD_MEMBER"
  | "REMOVE_MEMBER"
  | "ADDRESS_CHANGE"
  | "DUPLICATE_CARD";

export interface Application {
  id: number;
  application_number: string;
  applicant_name: string;
  application_type: ApplicationType;
  district: string;
  taluka: string;
  village: string;
  status: ApplicationStatus;
  created_by: number;
  created_at: string;
  updated_at: string;
}

export interface ApplicationCreateRequest {
  application_number: string;
  applicant_name: string;
  application_type: ApplicationType;
  district: string;
  taluka: string;
  village: string;
}

export interface ApplicationListResponse {
  items?: Application[];
  applications?: Application[];
  data?: Application[];
  total?: number;
  page?: number;
  page_size?: number;
}