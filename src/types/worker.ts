import type { LanguageCode } from "../constants/languages";

export interface Worker {
  id: string;
  auth_user_id: string | null;
  full_name: string;
  phone: string | null;
  preferred_language: string | null;
  created_at: string | null;
}

export interface RegisterWorkerInput {
  fullName: string;
  phone?: string;
  language: LanguageCode;
}
