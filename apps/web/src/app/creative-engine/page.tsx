import { PhasePlaceholder } from "@/components/PhasePlaceholder";

export default function CreativeEnginePage() {
  return (
    <PhasePlaceholder
      phase="Phase 3"
      title="AI Creative Engine & FFmpeg Pipeline"
      description="Modular provider interfaces for AI media generation paired with real local FFmpeg assembly. No AI providers are claimed as connected until configured via environment variables."
      plannedItems={[
        "Pluggable adapters for AI image and video generation (including commercially licensed open-source stacks)",
        "Character and scene consistency reference management",
        "Voice generation, music, and sound effects adapters",
        "FFmpeg video assembly, subtitle burn-in, and vertical (9:16) / horizontal (16:9) export presets",
      ]}
      ctaHref="/settings"
      ctaLabel="View Studio Defaults"
    />
  );
}
