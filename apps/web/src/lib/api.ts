import type {
  AppSettings,
  AspectRatio,
  AuthStatusResponse,
  AuthTokenResponse,
  Campaign,
  CampaignListResponse,
  CampaignMode,
  CampaignStatus,
  CurrencyCode,
  DashboardStats,
  HealthResponse,
  Project,
  ProjectListResponse,
  ProjectStatus,
  TargetMarket,
  UserProfile,
} from "./types";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"
).replace(/\/$/, "");
const API_PREFIX = "/api/v1";
export const TOKEN_STORAGE_KEY = "ad_studio_access_token";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type") && init.body) {
    headers.set("Content-Type", "application/json");
  }
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${API_PREFIX}${path}`, {
      ...init,
      headers,
      cache: "no-store",
    });
  } catch {
    throw new ApiError(
      `Unable to reach the backend API at ${API_BASE_URL}. Ensure the FastAPI server is running.`,
      0
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (!response.ok) {
    const detail =
      body && typeof body === "object" && "detail" in body
        ? String((body as { detail: unknown }).detail)
        : `Request failed with status ${response.status}`;
    throw new ApiError(detail, response.status);
  }

  return body as T;
}

export const api = {
  baseUrl: API_BASE_URL,

  health: () => request<HealthResponse>("/health"),

  dashboardStats: () => request<DashboardStats>("/dashboard/stats"),

  auth: {
    status: () => request<AuthStatusResponse>("/auth/status"),
    register: (data: { email: string; full_name: string; password: string }) =>
      request<AuthTokenResponse>("/auth/register", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    login: (data: { email: string; password: string }) =>
      request<AuthTokenResponse>("/auth/login", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    me: () => request<UserProfile>("/auth/me"),
    updateMe: (data: { full_name: string }) =>
      request<UserProfile>("/auth/me", {
        method: "PATCH",
        body: JSON.stringify(data),
      }),
  },

  projects: {
    list: (params?: { q?: string; status?: string; market?: string; limit?: number }) => {
      const qs = new URLSearchParams();
      if (params?.q) qs.set("q", params.q);
      if (params?.status) qs.set("status", params.status);
      if (params?.market) qs.set("market", params.market);
      if (params?.limit) qs.set("limit", String(params.limit));
      const query = qs.toString();
      return request<ProjectListResponse>(`/projects${query ? `?${query}` : ""}`);
    },
    get: (id: string) => request<Project>(`/projects/${encodeURIComponent(id)}`),
    create: (data: {
      title: string;
      description: string;
      market: TargetMarket;
      status: ProjectStatus;
      primary_language: string;
      tags: string;
    }) =>
      request<Project>("/projects", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    update: (
      id: string,
      data: Partial<{
        title: string;
        description: string;
        market: TargetMarket;
        status: ProjectStatus;
        primary_language: string;
        tags: string;
      }>
    ) =>
      request<Project>(`/projects/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify(data),
      }),
    delete: (id: string) =>
      request<void>(`/projects/${encodeURIComponent(id)}`, {
        method: "DELETE",
      }),
  },

  campaigns: {
    list: (params?: {
      q?: string;
      project_id?: string;
      mode?: string;
      status?: string;
      limit?: number;
    }) => {
      const qs = new URLSearchParams();
      if (params?.q) qs.set("q", params.q);
      if (params?.project_id) qs.set("project_id", params.project_id);
      if (params?.mode) qs.set("mode", params.mode);
      if (params?.status) qs.set("status", params.status);
      if (params?.limit) qs.set("limit", String(params.limit));
      const query = qs.toString();
      return request<CampaignListResponse>(
        `/campaigns${query ? `?${query}` : ""}`
      );
    },
    create: (data: {
      project_id: string;
      name: string;
      mode: CampaignMode;
      status: CampaignStatus;
      objective: string;
      target_market: TargetMarket;
      target_platform: string;
      aspect_ratio: AspectRatio;
      budget_amount: number | null;
      currency: CurrencyCode;
      target_launch_date: string | null;
    }) =>
      request<Campaign>("/campaigns", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    update: (
      id: string,
      data: Partial<{
        name: string;
        status: CampaignStatus;
        objective: string;
        target_market: TargetMarket;
        target_platform: string;
        aspect_ratio: AspectRatio;
        budget_amount: number | null;
        currency: CurrencyCode;
        target_launch_date: string | null;
      }>
    ) =>
      request<Campaign>(`/campaigns/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify(data),
      }),
    delete: (id: string) =>
      request<void>(`/campaigns/${encodeURIComponent(id)}`, {
        method: "DELETE",
      }),
  },

  settings: {
    get: () => request<AppSettings>("/settings"),
    update: (
      data: Partial<{
        studio_name: string;
        studio_tagline: string;
        default_market: TargetMarket;
        default_currency: CurrencyCode;
        default_language: string;
        default_aspect_ratio: AspectRatio;
        timezone: string;
        strict_mode_separation: boolean;
        watermark_drafts: boolean;
      }>
    ) =>
      request<AppSettings>("/settings", {
        method: "PATCH",
        body: JSON.stringify(data),
      }),
  },
};
