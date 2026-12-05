/** Shared API contract types only. No runtime code, no imports either way. */
export type Verdict = 'STOP' | 'AMBIGUOUS' | 'MATCHES' | 'CANNOT VERIFY';

export interface MedicineInput {
  name: string;
  strength?: string;
  form?: string;
  manufacturer?: string;
}

export interface TeamCheckedRecord {
  id: string;
  brand: string;
  root: string;
  suffix: string;
  manufacturer: string;
  ingredients: string[];
  strength: string;
  form: string;
  source_name: string;
  source_url: string;
  source_date: string;
}

export interface CheckResponse {
  ok: boolean;
  verdict: Verdict;
  action: string;
  reason: string;
  prescriptionRecord: TeamCheckedRecord | null;
  cartRecord: TeamCheckedRecord | null;
  similarityPercent: number;
  nameTrapReason: string;
  strengthComparison: { prescription: string | null; cart: string | null; match: boolean | null; note: string };
  formComparison: { prescription: string | null; cart: string | null; match: boolean | null; note: string };
}
