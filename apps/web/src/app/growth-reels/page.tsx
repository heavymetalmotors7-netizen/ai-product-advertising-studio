import { PhasePlaceholder } from "@/components/PhasePlaceholder";

export default function GrowthReelsPage() {
  return (
    <PhasePlaceholder
      phase="Phase 2"
      title="Growth Reels Studio"
      description="Original viral short-form concepts strictly isolated from commercial brand content. You can already create Growth Reel campaigns under Campaigns."
      plannedItems={[
        "Original creative concept builder with hook, pacing, and narrative beats",
        "Automated content compliance validator blocking brand names, logos, promo text, and shopping links",
        "Dedicated Growth Reel script and visual prompt library",
        "Separate database tables isolated from Brand Promotion assets",
      ]}
      ctaHref="/campaigns"
      ctaLabel="Manage Growth Reel Campaigns"
    />
  );
}
