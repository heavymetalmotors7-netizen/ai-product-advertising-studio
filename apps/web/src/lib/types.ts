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
  growth_reel_concepts: number;
  flagged_growth_reels: number;
  brand_products: number;
  brand_assets: number;
  pending_approvals: number;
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

// --- Phase 2: Growth Reels & Brand Promotion ---

export type GrowthReelCategory =
  | "cinematic_storytelling"
  | "futuristic_tech"
  | "fantasy_scifi"
  | "abstract_visual"
  | "emotional_storytelling"
  | "satisfying_vfx"
  | "creative_transformation"
  | "surreal_environment"
  | "original_entertainment"
  | "visual_experiment";

export type ComplianceStatus =
  | "pending"
  | "passed"
  | "flagged"
  | "override_approved";

export type HumanReviewStatus =
  | "not_required"
  | "pending_review"
  | "approved"
  | "rejected";

export interface StoryboardScene {
  scene_number: number;
  title: string;
  duration_sec: number;
  visual: string;
  audio: string;
  caption: string;
}

export interface ComplianceFinding {
  field: string;
  rule_group: string;
  severity: "block" | "review";
  matched_term: string;
  explanation: string;
}

export interface GrowthReelConcept {
  id: string;
  campaign_id: string;
  campaign_name: string;
  title: string;
  category: GrowthReelCategory;
  language: string;
  target_duration_sec: number;
  hook_text: string;
  script_body: string;
  storyboard: StoryboardScene[];
  visual_prompts: string[];
  compliance_status: ComplianceStatus;
  compliance_findings: ComplianceFinding[];
  human_review_status: HumanReviewStatus;
  human_review_notes: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export type PermissionStatus =
  | "pending"
  | "authorized"
  | "restricted"
  | "revoked";

export type AssetType =
  | "product_image"
  | "transparent_product"
  | "brand_logo"
  | "packaging_reference"
  | "product_video"
  | "client_asset";

export interface BrandProduct {
  id: string;
  name: string;
  brand_name: string;
  category: string;
  description: string;
  verified_specs: string[];
  client_claims: string[];
  permission_status: PermissionStatus;
  licensing_notes: string;
  owner_scope: string;
  asset_count: number;
  created_at: string;
  updated_at: string;
}

export interface BrandAsset {
  id: string;
  product_id: string | null;
  product_name: string;
  asset_type: AssetType;
  title: string;
  file_name: string;
  mime_type: string;
  file_size_bytes: number;
  sha256_hash: string;
  permission_status: PermissionStatus;
  licensing_info: string;
  usage_scope: string;
  version: number;
  created_at: string;
  updated_at: string;
}

export type ApprovalStatus =
  | "draft"
  | "submitted_for_review"
  | "changes_requested"
  | "approved"
  | "rejected";

export interface BrandRevision {
  id: string;
  revision_number: number;
  action: string;
  actor_name: string;
  notes: string;
  created_at: string;
}

export interface BrandBrief {
  id: string;
  campaign_id: string;
  campaign_name: string;
  product_id: string | null;
  exact_product_name: string;
  brand_name: string;
  product_category: string;
  objective: string;
  target_audience: string;
  market: string;
  language: string;
  selected_features: string[];
  client_claims: string[];
  concept_summary: string;
  script_body: string;
  storyboard: Array<Record<string, unknown>>;
  cta_text: string;
  destination_url: string;
  disclosure_required: boolean;
  disclosure_text: string;
  approval_status: ApprovalStatus;
  revision_number: number;
  approved_by: string | null;
  approved_at: string | null;
  revisions: BrandRevision[];
  created_at: string;
  updated_at: string;
}

export interface AuditLogEntry {
  id: string;
  event_type: string;
  entity_type: string;
  entity_id: string;
  actor: string;
  details: Record<string, unknown>;
  created_at: string;
}

