import type {
  AppSettings,
  AspectRatio,
  AssetType,
  AuditLogEntry,
  AuthStatusResponse,
  AuthTokenResponse,
  BrandAsset,
  BrandBrief,
  BrandProduct,
  Campaign,
  CampaignListResponse,
  CampaignMode,
  CampaignStatus,
  CurrencyCode,
  DashboardStats,
  GrowthReelCategory,
  GrowthReelConcept,
  HealthResponse,
  PermissionStatus,
  Project,
  ProjectListResponse,
  ProjectStatus,
  StoryboardScene,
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

  growthReels: {
    list: (params?: { campaign_id?: string; compliance_status?: string }) => {
      const qs = new URLSearchParams();
      if (params?.campaign_id) qs.set("campaign_id", params.campaign_id);
      if (params?.compliance_status)
        qs.set("compliance_status", params.compliance_status);
      const q = qs.toString();
      return request<GrowthReelConcept[]>(`/growth-reels${q ? `?${q}` : ""}`);
    },
    create: (data: {
      campaign_id: string;
      title: string;
      category: GrowthReelCategory;
      language: string;
      target_duration_sec: number;
      hook_text: string;
      script_body: string;
      storyboard: StoryboardScene[];
      visual_prompts: string[];
    }) =>
      request<GrowthReelConcept>("/growth-reels", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    update: (
      id: string,
      data: Partial<{
        title: string;
        category: GrowthReelCategory;
        language: string;
        target_duration_sec: number;
        hook_text: string;
        script_body: string;
        storyboard: StoryboardScene[];
        visual_prompts: string[];
      }>
    ) =>
      request<GrowthReelConcept>(`/growth-reels/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify(data),
      }),
    review: (
      id: string,
      data: { decision: "approved" | "rejected"; notes: string; reviewer_name?: string }
    ) =>
      request<GrowthReelConcept>(
        `/growth-reels/${encodeURIComponent(id)}/review`,
        {
          method: "POST",
          body: JSON.stringify(data),
        }
      ),
    delete: (id: string) =>
      request<void>(`/growth-reels/${encodeURIComponent(id)}`, {
        method: "DELETE",
      }),
  },

  products: {
    list: () => request<BrandProduct[]>("/products"),
    create: (data: {
      name: string;
      brand_name: string;
      category: string;
      description: string;
      verified_specs: string[];
      client_claims: string[];
      permission_status: PermissionStatus;
      licensing_notes: string;
      owner_scope?: string;
    }) =>
      request<BrandProduct>("/products", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    update: (
      id: string,
      data: Partial<{
        name: string;
        brand_name: string;
        category: string;
        description: string;
        verified_specs: string[];
        client_claims: string[];
        permission_status: PermissionStatus;
        licensing_notes: string;
      }>
    ) =>
      request<BrandProduct>(`/products/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify(data),
      }),
    delete: (id: string) =>
      request<void>(`/products/${encodeURIComponent(id)}`, {
        method: "DELETE",
      }),
  },

  brandAssets: {
    list: (params?: { product_id?: string; asset_type?: string }) => {
      const qs = new URLSearchParams();
      if (params?.product_id) qs.set("product_id", params.product_id);
      if (params?.asset_type) qs.set("asset_type", params.asset_type);
      const q = qs.toString();
      return request<BrandAsset[]>(`/brand-assets${q ? `?${q}` : ""}`);
    },
    upload: async (formData: FormData): Promise<BrandAsset> => {
      const token = getStoredToken();
      const headers = new Headers();
      if (token) headers.set("Authorization", `Bearer ${token}`);
      const res = await fetch(`${API_BASE_URL}${API_PREFIX}/brand-assets/upload`, {
        method: "POST",
        headers,
        body: formData,
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        const detail =
          body && typeof body === "object" && "detail" in body
            ? String((body as { detail: unknown }).detail)
            : `Upload failed with status ${res.status}`;
        throw new ApiError(detail, res.status);
      }
      return body as BrandAsset;
    },
    fileUrl: (id: string) =>
      `${API_BASE_URL}${API_PREFIX}/brand-assets/${encodeURIComponent(id)}/file`,
    delete: (id: string) =>
      request<void>(`/brand-assets/${encodeURIComponent(id)}`, {
        method: "DELETE",
      }),
  },

  brandPromotion: {
    listBriefs: (params?: { campaign_id?: string; approval_status?: string }) => {
      const qs = new URLSearchParams();
      if (params?.campaign_id) qs.set("campaign_id", params.campaign_id);
      if (params?.approval_status)
        qs.set("approval_status", params.approval_status);
      const q = qs.toString();
      return request<BrandBrief[]>(
        `/brand-promotion/briefs${q ? `?${q}` : ""}`
      );
    },
    createBrief: (data: {
      campaign_id: string;
      product_id: string | null;
      exact_product_name: string;
      brand_name: string;
      product_category: string;
      objective: string;
      target_audience: string;
      market: TargetMarket;
      language: string;
      selected_features: string[];
      client_claims: string[];
      concept_summary: string;
      script_body: string;
      cta_text: string;
      destination_url: string;
      disclosure_required: boolean;
      disclosure_text: string;
    }) =>
      request<BrandBrief>("/brand-promotion/briefs", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    approvalAction: (
      id: string,
      data: {
        action: "submit" | "request_changes" | "approve" | "reject";
        actor_name?: string;
        notes?: string;
      }
    ) =>
      request<BrandBrief>(
        `/brand-promotion/briefs/${encodeURIComponent(id)}/approval`,
        {
          method: "POST",
          body: JSON.stringify(data),
        }
      ),
    deleteBrief: (id: string) =>
      request<void>(`/brand-promotion/briefs/${encodeURIComponent(id)}`, {
        method: "DELETE",
      }),
  },

  auditLogs: {
    list: (limit = 50) =>
      request<AuditLogEntry[]>(`/audit-logs?limit=${limit}`),
  },
};
