export type AppScreen =
  | 'landing'
  | 'dashboard'
  | 'upload'
  | 'analysis-result'
  | 'medicine-details'
  | 'history'
  | 'database';

export type SummaryLanguage = 'en' | 'hi' | 'kn';

export interface LasaPair {
  name: string;
  genericName: string;
  tallMan: string;
  description: string;
  matchPercent: number;
}

export interface DrugInteraction {
  drug: string;
  note: string;
}

export interface MedicineRecord {
  id: string;
  name: string;
  strength: string;
  tallManName: string;
  genericSalt: string;
  therapeuticClass: string;
  dosageSchedule: string;
  routeForm: string;
  maxDailyLimit: string;
  administration: string;
  statusTag: 'LASA Alert' | 'Pregnancy Risk' | 'Ingredient Match' | 'Cannot Verify';
  riskScore: number;
  riskLevel: 'Low' | 'Moderate' | 'Elevated';
  riskReason: string;
  lasaSimilarityScore: number;
  lasaSummary: string;
  lasaPairs: LasaPair[];
  pregnancyCategory: string;
  pregnancySummary: string;
  pregnancyT12: string;
  pregnancyT3: string;
  lactation: string;
  renalHepatic: string;
  recommendedAction: string;
  interactions: DrugInteraction[];
  counseling: string[];
  aiSummary: string;
  halfLife: string;
  onset: string;
  isFallbackAiSummary?: boolean;
  databaseSource?: string;
}

export interface TranslatedSummary {
  overviewLabel: string;
  actionLabel: string;
  body: string;
  action: string;
}

export interface ChecklistItem {
  id: string;
  text: string;
  checked: boolean;
}

export interface PrescriptionRecord {
  rxId: string;
  reportId: string;
  date: string;
  patientName: string;
  patientAge: number;
  prescriberName: string;
  clinicName: string;
  ocrConfidence: number;
  processingSeconds: number;
  imageUrl?: string;
  extractedOcrLines: string[];
  overallRiskScore: number;
  overallRiskLevel: 'Low' | 'Moderate' | 'Elevated';
  status: 'Review Required' | 'LASA Flagged' | 'Pregnancy Risk' | 'Ingredient Match' | 'Cannot Verify';
  lasaAlertCount: number;
  pregnancyFlagCount: number;
  headlineVerdict: string;
  verdictSummary: string;
  findingsSummary: string;
  medicines: MedicineRecord[];
  checklist: ChecklistItem[];
  verifiedBy: string;
  signOffState?: 'pending' | 'approved' | 'flagged';
  aiTranslations: Partial<Record<SummaryLanguage, TranslatedSummary>>;
}

export interface QuickLookupResult {
  title: string;
  description: string;
  badge: string;
  severity: 'warning' | 'error' | 'match';
  similarityPercent: number;
  source?: 'team-checked' | 'local';
  matchedMedicine?: MedicineRecord;
}

export interface DatabaseTableSummary {
  name: string;
  columns: string[];
  rowCount: number;
  role: 'medicines' | 'lasa_pairs' | 'interactions' | 'pregnancy' | 'other';
}

export interface DatabaseStatus {
  loaded: boolean;
  sourceFileName: string | null;
  importedAt: string | null;
  totalTables: number;
  totalRows: number;
  medicineCount: number;
  lasaPairCount: number;
  interactionCount: number;
  tables: DatabaseTableSummary[];
}
