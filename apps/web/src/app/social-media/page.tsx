import { PhasePlaceholder } from "@/components/PhasePlaceholder";

export default function SocialMediaPage() {
  return (
    <PhasePlaceholder
      phase="Phase 4"
      title="Social Media Publishing & Analytics"
      description="Architecture for YouTube, Instagram, and Facebook scheduling, publishing status tracking, and analytics. Live publishing will remain disabled until real OAuth credentials and API tests pass."
      plannedItems={[
        "Platform connection status registry for YouTube, Instagram, and Facebook",
        "Content scheduling calendar and draft queue",
        "Publishing job status log with retry and failure details",
        "Analytics ingestion schema ready for real platform API responses",
      ]}
    />
  );
}
