// Types mirroring the FastAPI schemas in the backend
// (app/schemas/*.py). Keep them in step when the backend changes.

export interface User {
  user_id: string;
  name: string;
  email: string;
  is_active: boolean;
  // False for accounts created with Google that never set a password.
  has_password: boolean;
}

// One signed-in browser or device.
export interface Session {
  session_id: string;
  user_agent: string | null;
  ip_address: string | null;
  signed_in_at: string | null;
  last_used_at: string | null;
  expires_at: string | null;
  current: boolean;
}

export interface SessionList {
  sessions: Session[];
  // False when this browser's token predates device tracking.
  current_identified: boolean;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}

// Result of a Google sign-in. "password_required": an account with this
// email already exists and its password is needed once to connect it.
export type GoogleExchange =
  | { status: "signed_in"; email: string; tokens: TokenResponse }
  | { status: "password_required"; email: string; link_token: string };

// ---------- Contracts ----------

export type ContractStatus =
  | "uploaded"
  | "extracting"
  | "extracted"
  | "needs_ocr"
  | "extraction_failed"
  | string;

export interface Contract {
  contract_id: string;
  original_filename: string;
  storage_bucket: string;
  storage_path: string;
  content_type: string;
  size_bytes: number;
  status: ContractStatus;
}

export interface ContractList {
  contracts: Contract[];
  total: number;
  limit: number;
  skip: number;
}

export interface ExtractResult {
  contract_id: string;
  status: string;
  message: string;
  word_count?: number;
  page_count?: number | null;
  chunk_count?: number;
  needs_ocr?: boolean;
}

export interface ExtractionChunk {
  chunk_index: number;
  source_location: string;
  page_number: number | null;
  text: string;
}

export interface Extraction {
  contract_id: string;
  original_filename: string;
  extraction: {
    status: string;
    extraction_id: string | null;
    page_count: number | null;
    word_count: number | null;
    chunk_count: number | null;
    error: string | null;
  };
  chunks: ExtractionChunk[];
  total_chunks: number;
  skip: number;
  limit: number;
}

// ---------- Analyses ----------

export interface CompanyContext {
  company_name: string;
  represented_party_name: string;
  business_context: string;
}

export type AnalysisStatus = "queued" | "processing" | "completed" | "failed";

export interface AnalysisProgress {
  current_stage: string;
  stage_label: string;
  completed_stages: number;
  total_stages: number;
  percentage: number;
  failed_stage: string | null;
}

export interface AnalysisSummary {
  analysis_id: string;
  contract_id: string;
  status: AnalysisStatus;
  message: string;
  created_at: string;
  progress: AnalysisProgress;
}

// One row of GET /analyses: every report the user owns, across contracts.
export interface AnalysisReportItem {
  analysis_id: string;
  contract_id: string;
  contract_filename: string | null;
  status: AnalysisStatus;
  created_at: string;
  completed_at: string | null;
  progress: AnalysisProgress;
  company_name: string | null;
  represented_party_name: string | null;
  overall_risk_level: string | null;
  highest_risk_score: number | null;
  total_risks: number | null;
  total_conflicts: number | null;
  total_obligations: number | null;
}

export type ReportStatusFilter = "completed" | "in_progress" | "failed";

export interface AnalysisReportList {
  total: number;
  skip: number;
  limit: number;
  reports: AnalysisReportItem[];
}

export type VerificationStatus =
  | "verified"
  | "normalized_match"
  | "not_found"
  | "invalid_location"
  | "ambiguous";

export type RiskLevel = "low" | "moderate" | "high" | "critical";

export interface EvidenceVerification {
  status: VerificationStatus;
  matched_chunk_indexes: number[];
  matched_source_locations: string[];
  matched_page_numbers: number[];
  message: string | null;
}

export interface ContractParty {
  name: string;
  role: string;
  description: string;
}

export interface ImportantTerm {
  term: string;
  value: string;
  explanation: string;
  source_quote: string;
  source_location: string;
}

export interface ContractObservation {
  observation: string;
  importance: "low" | "medium" | "high";
  explanation: string;
  source_quote: string | null;
  source_location: string | null;
}

export interface ContractUnderstanding {
  contract_title: string;
  contract_type: string;
  contract_purpose: string;
  summary: string;
  parties: ContractParty[];
  represented_party: string;
  represented_party_role: string;
  effective_date: string | null;
  expiry_date: string | null;
  governing_law: string | null;
  jurisdiction: string | null;
  important_terms: ImportantTerm[];
  main_responsibilities: string[];
  observations: ContractObservation[];
  missing_information: string[];
  overall_explanation: string;
  synthesis_notes: string[];
}

export interface EvidenceItem {
  path: string;
  source_quote: string | null;
  claimed_source_location: string | null;
  status: VerificationStatus;
  matched_chunk_indexes: number[];
  matched_source_locations: string[];
  matched_page_numbers: number[];
  message: string | null;
}

export interface EvidenceValidationReport {
  total_evidence: number;
  verified_evidence: number;
  unverified_evidence: number;
  verification_rate: number;
  status_counts: Record<VerificationStatus, number>;
  evidence: EvidenceItem[];
}

export interface RiskRegisterEvidence {
  evidence_type: "primary" | "additional";
  evidence_index: number;
  source_quote: string;
  source_location: string;
  verification_status: VerificationStatus | "missing";
  is_verified: boolean;
}

export interface RegisterIssue {
  code: string;
  message: string;
  severity: "warning" | "error";
}

export interface RiskRegisterEntry {
  risk_index: number;
  title: string;
  category: string;
  description: string;
  why_it_is_a_risk: string;
  potential_consequences: string[];
  affected_party: string;
  likelihood: number;
  impact: number;
  risk_score: number;
  risk_level: RiskLevel;
  evidence: RiskRegisterEvidence[];
  consistency_issues: RegisterIssue[];
}

export interface RiskRegisterReport {
  total_risks: number;
  total_evidence_items: number;
  verified_evidence_items: number;
  unverified_evidence_items: number;
  total_issues: number;
  is_consistent: boolean;
  entries: RiskRegisterEntry[];
  issues: RegisterIssue[];
}

export interface ConflictClaim {
  field_name: string;
  value: string;
  explanation: string;
  source_quote: string;
  source_location: string;
  evidence_verification: EvidenceItem | null;
}

export interface ConflictEntry {
  conflict_index: number;
  field_name: string;
  description: string;
  resolution_status: "unresolved" | "resolved" | "requires_human_review";
  conflicting_values: ConflictClaim[];
  consistency_issues: RegisterIssue[];
}

export interface ConflictReport {
  total_conflicts: number;
  total_claims: number;
  verified_claims: number;
  unverified_claims: number;
  unresolved_conflicts: number;
  total_issues: number;
  is_consistent: boolean;
  entries: ConflictEntry[];
  issues: RegisterIssue[];
}

export interface PartyValidation {
  status: "matched" | "possible_match" | "not_found" | "ambiguous";
  requested_party_name: string;
  matched_party_name: string | null;
  matched_party_role: string | null;
  requires_confirmation: boolean;
  message: string;
}

export interface AnalysisResult {
  contract_id: string;
  extraction_id: string;
  analysis_type: "full";
  understanding: ContractUnderstanding;
  evidence_validation: EvidenceValidationReport;
  risk_summary: {
    overall_risk_level: RiskLevel | "not_assessed";
    highest_risk_score: number | null;
    total_risks: number;
  };
  processing_metadata: {
    total_batches: number;
    successful_batches: number;
    total_source_chunks: number;
    total_source_blocks: number;
  };
  party_validation: PartyValidation | null;
  risk_register: RiskRegisterReport | null;
  conflict_report: ConflictReport | null;
  obligations_summary: {
    total_obligations: number;
    total_batches: number;
  } | null;
}

export interface AnalysisDetail {
  analysis_id: string;
  contract_id: string;
  status: AnalysisStatus;
  result: AnalysisResult | null;
  error: string | null;
  created_at: string;
  completed_at: string | null;
  progress: AnalysisProgress;
  /** Report tabs already opened; null for reports without tab badges. */
  seen_tabs?: string[] | null;
}

// ---------- Obligations ----------

export type ObligationStatus = "pending" | "completed" | "overdue" | "waived";

export interface Obligation {
  obligation_id: string;
  contract_id: string;
  analysis_id: string;
  title: string;
  description: string;
  responsible_party: string;
  obligation_type: string;
  trigger_event: string | null;
  deadline_type: "fixed_date" | "relative" | "not_specified";
  deadline_expression: string | null;
  deadline_date: string | null;
  frequency: "one_time" | "recurring" | "ongoing" | "conditional";
  frequency_details: string | null;
  source_quote: string;
  source_location: string;
  status: ObligationStatus;
  verification: EvidenceVerification;
  created_at: string;
  updated_at: string;
}

export interface ObligationList {
  total: number;
  skip: number;
  limit: number;
  obligations: Obligation[];
}

// ---------- Deadlines and dashboard ----------

export type DeadlineView =
  "overdue" | "next_7" | "next_30" | "next_90" | "later" | "all";

export type DeadlineKind = "dated" | "relative";

export interface DeadlineItem extends Obligation {
  contract_filename: string | null;
  days_remaining: number | null;
  is_overdue: boolean;
}

export type DeadlineCounts = Record<DeadlineView | "relative", number>;

export interface DeadlineList {
  today: string;
  total: number;
  skip: number;
  limit: number;
  counts: DeadlineCounts;
  deadlines: DeadlineItem[];
}

export interface RiskyContract {
  contract_id: string;
  contract_filename: string | null;
  analysis_id: string;
  overall_risk_level: string;
  highest_risk_score: number | null;
  total_risks: number;
}

export interface Dashboard {
  today: string;
  contracts: {
    total: number;
    analysed: number;
    not_analysed: number;
    needs_attention: number;
  };
  analyses: {
    total: number;
    completed: number;
    in_progress: number;
    failed: number;
  };
  risk: {
    distribution: Record<string, number>;
    total_risks: number;
    total_conflicts: number;
    riskiest_contracts: RiskyContract[];
  };
  obligations: {
    total: number;
    by_status: Record<string, number>;
    by_type: Record<string, number>;
    overdue: number;
    due_next_7: number;
    due_next_30: number;
    relative_deadlines: number;
  };
  upcoming_deadlines: DeadlineItem[];
  recent_reports: AnalysisReportItem[];
}

// ---------- Risks and obligations across contracts ----------

export interface NamedCount {
  name: string;
  count: number;
}

export type RiskLevelFilter = "all" | RiskLevel;

export interface ContractGroup {
  contract_id: string;
  analysis_id: string;
  contract_filename: string | null;
  /** Items this contract has across every page. */
  count: number;
}

export interface RiskItem extends RiskRegisterEntry {
  analysis_id: string;
  contract_id: string;
  contract_filename: string | null;
}

export interface RiskList {
  total: number;
  skip: number;
  limit: number;
  counts: Record<RiskLevelFilter, number>;
  categories: NamedCount[];
  contracts: ContractGroup[];
  risks: RiskItem[];
}

export type ObligationStatusFilter = "open" | ObligationStatus | "all";

export interface ObligationOverview {
  today: string;
  total: number;
  skip: number;
  limit: number;
  counts: Record<ObligationStatusFilter, number>;
  types: NamedCount[];
  contracts: ContractGroup[];
  obligations: DeadlineItem[];
}

// ---------- "New since you last looked" ----------

export type UnseenSection = "reports" | "risks" | "obligations";

export type UnseenCounts = Record<UnseenSection, number>;

export type ReportTabId =
  "overview" | "risks" | "conflicts" | "obligations" | "evidence";
