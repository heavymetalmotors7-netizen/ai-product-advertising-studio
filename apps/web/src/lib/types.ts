export type ProjectStatus =
  | "planning"
  | "active"
  | "in_review"
  | "completed"
  | "archived";

export type TargetMarket = "india" | "international" | "global";

export type CampaignMode = "growth_reel" | "brand_promotion";

export type CampaignStatus =
  | "draft"
  | "briefing"
  | "in_production"
  | "review"
  | "approved"
  | "scheduled"
  | "completed"
  | "archived";

export type AspectRatio = "9:16" | "16:9" | "1:1" | "4:5";

export type CurrencyCode = "INR" | "USD" | "EUR" | "GBP" | "AED";

export interface HealthResponse {
  status: "ok" | "degraded";
  app: string;
  environment: string;
  version: string;
  auth_required: boolean;
  database: {
    dialect: string;
    connected: boolean;
    error: string | null;
  };
  ffmpeg: {
    available: boolean;
    path: string | null;
    version: string | null;
  };
}

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: "admin" | "producer" | "reviewer";
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AuthTokenResponse {
  access_token: string;
  token_type: string;
  user: UserProfile;
}

export interface AuthStatusResponse {
  auth_required: boolean;
  user_count: number;
  registration_open: boolean;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  market: TargetMarket;
  status: ProjectStatus;
  primary_language: string;
  tags: string;
  owner_id: string | null;
  campaign_count: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectListResponse {
  items: Project[];
  total: number;
  limit: number;
  offset: number;
}

export interface Campaign {
  id: string;
  project_id: string;
  project_title: string;
  name: string;
  mode: CampaignMode;
  status: CampaignStatus;
  objective: string;
  target_market: TargetMarket;
  target_platform: string;
  aspect_ratio: AspectRatio;
  budget_amount: string | null;
  currency: CurrencyCode;
  target_launch_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface CampaignListResponse {
  items: Campaign[];
  total: number;
  limit: number;
  offset: number;
}

export interface IntegrationStatusItem {
  name: string;
  category: string;
  configured: boolean;
  detail: string;
}

export interface DashboardStats {
  total_projects: number;
  active_projects: number;
  total_campaigns: number;
  growth_reel_campaigns: number;
  brand_promotion_campaigns: number;
  campaigns_in_production: number;
  campaigns_in_review: number;
  campaigns_completed: number;
  registered_users: number;
  projects_by_status: Record<string, number>;
  campaigns_by_status: Record<string, number>;
  campaigns_by_market: Record<string, number>;
  recent_projects: Array<{
    id: string;
    title: string;
    status: string;
    market: string;
    campaign_count: number;
    updated_at: string;
  }>;
  recent_campaigns: Array<{
    id: string;
    project_id: string;
    project_title: string;
    name: string;
    mode: CampaignMode;
    status: string;
    aspect_ratio: string;
    updated_at: string;
  }>;
  integrations: IntegrationStatusItem[];
  data_source: string;
}

export interface AppSettings {
  id: string;
  studio_name: string;
  studio_tagline: string;
  default_market: TargetMarket;
  default_currency: CurrencyCode;
  default_language: string;
  default_aspect_ratio: AspectRatio;
  timezone: string;
  strict_mode_separation: boolean;
  watermark_drafts: boolean;
  updated_at: string;
}
