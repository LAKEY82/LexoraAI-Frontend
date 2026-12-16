import type {
  AnalysisDetail,
  AnalysisReportList,
  AnalysisSummary,
  CompanyContext,
  Contract,
  ContractList,
  Dashboard,
  DeadlineKind,
  DeadlineList,
  DeadlineView,
  ExtractResult,
  Extraction,
  GoogleExchange,
  Obligation,
  ObligationList,
  ObligationStatus,
  ReportStatusFilter,
  TokenResponse,
  SessionList,
  User,
  ObligationOverview,
  ObligationStatusFilter,
  RiskLevelFilter,
  RiskList,
  ReportTabId,
  UnseenCounts,
  UnseenSection,
} from "./types";

export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1"
).replace(/\/$/, "");

const ACCESS_KEY = "lexita.access_token";
const REFRESH_KEY = "lexita.refresh_token";

// ---------- Token storage ----------

export const tokens = {
  get access() {
    return typeof window === "undefined"
      ? null
      : localStorage.getItem(ACCESS_KEY);
  },
  get refresh() {
    return typeof window === "undefined"
      ? null
      : localStorage.getItem(REFRESH_KEY);
  },
  set(pair: TokenResponse) {
    localStorage.setItem(ACCESS_KEY, pair.access_token);
    localStorage.setItem(REFRESH_KEY, pair.refresh_token);
  },
  clear() {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};

// ---------- Errors ----------

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

export function errorMessage(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

// FastAPI returns { detail: "..." } or, for validation errors,
// { detail: [{ loc: [...], msg: "..." }, ...] }.
function readDetail(body: unknown, fallback: string): string {
  if (body && typeof body === "object" && "detail" in body) {
    const detail = (body as { detail: unknown }).detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) {
      return detail
        .map((item) => {
          const field = Array.isArray(item?.loc)
            ? item.loc.filter((part: unknown) => part !== "body").join(".")
            : "";
          return field ? `${field}: ${item.msg}` : item?.msg;
        })
        .filter(Boolean)
        .join("; ");
    }
  }
  return fallback;
}

// Called when the session can no longer be refreshed.
let onSessionExpired: (() => void) | null = null;
export function setSessionExpiredHandler(handler: (() => void) | null) {
  onSessionExpired = handler;
}

// ---------- Refresh (one at a time) ----------

let refreshing: Promise<boolean> | null = null;

export async function refreshTokens(): Promise<boolean> {
  const refreshToken = tokens.refresh;
  if (!refreshToken) return false;

  refreshing ??= (async () => {
    try {
      const response = await fetch(`${API_URL}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });
      if (!response.ok) return false;
      tokens.set((await response.json()) as TokenResponse);
      return true;
    } catch {
      return false;
    } finally {
      refreshing = null;
    }
  })();

  return refreshing;
}

// ---------- Request helper ----------

interface RequestOptions {
  method?: string;
  body?: unknown;
  auth?: boolean;
}

async function request<T>(
  path: string,
  { method = "GET", body, auth = true }: RequestOptions = {},
  retried = false,
): Promise<T> {
  const headers: Record<string, string> = {};
  const isForm = body instanceof FormData;

  if (body !== undefined && !isForm) {
    headers["Content-Type"] = "application/json";
  }
  if (auth && tokens.access) {
    headers.Authorization = `Bearer ${tokens.access}`;
  }
  // Signed out: don't send a request that can only fail.
  if (auth && !tokens.access && !tokens.refresh) {
    throw new ApiError("You are not signed in.", 401);
  }

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body:
        body === undefined
          ? undefined
          : isForm
            ? (body as FormData)
            : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      `Cannot reach the API at ${API_URL}. Is the backend running?`,
      0,
    );
  }

  if (response.status === 401 && auth && !retried) {
    if (await refreshTokens()) {
      return request<T>(path, { method, body, auth }, true);
    }
    tokens.clear();
    onSessionExpired?.();
  }

  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    throw new ApiError(
      readDetail(data, `Request failed (${response.status}).`),
      response.status,
    );
  }

  return data as T;
}

// YYYY-MM-DD in the browser's time zone.
export function localToday(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function query(params: Record<string, string | number | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}

// ---------- Endpoints ----------

export const api = {
  // Auth
  register: (name: string, email: string, password: string) =>
    request<User>("/auth/register", {
      method: "POST",
      body: { name, email, password },
      auth: false,
    }),

  login: (email: string, password: string) =>
    request<TokenResponse>("/auth/login", {
      method: "POST",
      body: { email, password },
      auth: false,
    }),

  me: () => request<User>("/auth/me"),

  logout: (refreshToken: string) =>
    request<{ message: string }>("/auth/logout", {
      method: "POST",
      body: { refresh_token: refreshToken },
    }),

  updateMe: (name: string) =>
    request<User>("/auth/me", { method: "PATCH", body: { name } }),

  changePassword: (currentPassword: string, newPassword: string) =>
    request<TokenResponse>("/auth/change-password", {
      method: "POST",
      body: {
        current_password: currentPassword,
        new_password: newPassword,
      },
    }),

  // Only for accounts without a password (created with Google).
  setPassword: (newPassword: string) =>
    request<{ message: string }>("/auth/set-password", {
      method: "POST",
      body: { new_password: newPassword },
    }),

  exchangeGoogleCode: (code: string, verifier: string) =>
    request<GoogleExchange>("/auth/google/exchange", {
      method: "POST",
      body: { code, verifier },
      auth: false,
    }),

  linkGoogle: (linkToken: string, password: string) =>
    request<GoogleExchange>("/auth/google/link", {
      method: "POST",
      body: { link_token: linkToken, password },
      auth: false,
    }),

  listSessions: () => request<SessionList>("/auth/sessions"),

  revokeSession: (sessionId: string) =>
    request<{ message: string; current: boolean }>(
      `/auth/sessions/${encodeURIComponent(sessionId)}`,
      { method: "DELETE" },
    ),

  revokeOtherSessions: () =>
    request<{ message: string; revoked_sessions: number }>(
      "/auth/sessions/revoke-others",
      { method: "POST" },
    ),

  logoutAll: () =>
    request<{ message: string; revoked_sessions: number }>("/auth/logout-all", {
      method: "POST",
    }),

  // Contracts
  listContracts: (skip = 0, limit = 20) =>
    request<ContractList>(`/contracts/${query({ skip, limit })}`),

  uploadContract: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return request<Contract>("/contracts/upload", {
      method: "POST",
      body: form,
    });
  },

  extractContract: (contractId: string) =>
    request<ExtractResult>(`/contracts/${contractId}/extract`, {
      method: "POST",
    }),

  getExtraction: (contractId: string, skip = 0, limit = 50) =>
    request<Extraction>(
      `/contracts/${contractId}/extraction${query({ skip, limit })}`,
    ),

  // Analyses
  startAnalysis: (contractId: string, companyContext: CompanyContext) =>
    request<AnalysisSummary>(`/contracts/${contractId}/analyses`, {
      method: "POST",
      body: { company_context: companyContext, analysis_type: "full" },
    }),

  listAnalyses: (contractId: string, skip = 0, limit = 20) =>
    request<AnalysisSummary[]>(
      `/contracts/${contractId}/analyses${query({ skip, limit })}`,
    ),

  getAnalysis: (analysisId: string) =>
    request<AnalysisDetail>(`/analyses/${analysisId}`),

  markReportTabSeen: (analysisId: string, tab: ReportTabId) =>
    request<{ seen_tabs: string[] | null }>(
      `/analyses/${analysisId}/seen/${tab}`,
      {
        method: "POST",
      },
    ),

  getUnseen: () => request<UnseenCounts>("/notifications/unseen"),

  markSectionSeen: (section: UnseenSection) =>
    request<UnseenCounts>(`/notifications/seen/${section}`, { method: "POST" }),

  listReports: (skip = 0, limit = 20, status?: ReportStatusFilter) =>
    request<AnalysisReportList>(`/analyses${query({ skip, limit, status })}`),

  // Dashboard and deadlines. `today` is the browser's local date, so
  // "overdue" and "due soon" follow the user's calendar.
  getDashboard: () =>
    request<Dashboard>(`/dashboard${query({ today: localToday() })}`),

  listDeadlines: (params: {
    view?: DeadlineView;
    kind?: DeadlineKind;
    includeClosed?: boolean;
    skip?: number;
    limit?: number;
  }) =>
    request<DeadlineList>(
      `/deadlines${query({
        view: params.view,
        kind: params.kind,
        include_closed: params.includeClosed ? "true" : undefined,
        skip: params.skip,
        limit: params.limit,
        today: localToday(),
      })}`,
    ),

  listRisks: (params: {
    level?: RiskLevelFilter;
    category?: string;
    skip?: number;
    limit?: number;
  }) =>
    request<RiskList>(
      `/risks${query({
        level: params.level,
        category: params.category || undefined,
        skip: params.skip,
        limit: params.limit,
      })}`,
    ),

  listAllObligations: (params: {
    status?: ObligationStatusFilter;
    type?: string;
    skip?: number;
    limit?: number;
  }) =>
    request<ObligationOverview>(
      `/obligations${query({
        status: params.status,
        type: params.type || undefined,
        skip: params.skip,
        limit: params.limit,
        today: localToday(),
      })}`,
    ),

  // Obligations
  listContractObligations: (
    contractId: string,
    skip = 0,
    limit = 20,
    status?: ObligationStatus,
  ) =>
    request<ObligationList>(
      `/contracts/${contractId}/obligations${query({ skip, limit, status })}`,
    ),

  listAnalysisObligations: (
    analysisId: string,
    skip = 0,
    limit = 20,
    status?: ObligationStatus,
  ) =>
    request<ObligationList>(
      `/analyses/${analysisId}/obligations${query({ skip, limit, status })}`,
    ),

  updateObligationStatus: (obligationId: string, status: ObligationStatus) =>
    request<Obligation>(`/obligations/${obligationId}`, {
      method: "PATCH",
      body: { status },
    }),

  reextractObligations: (analysisId: string) =>
    request<{ total_obligations: number }>(
      `/analyses/${analysisId}/obligations/extract`,
      { method: "POST" },
    ),
};
