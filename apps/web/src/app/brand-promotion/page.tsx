import { PhasePlaceholder } from "@/components/PhasePlaceholder";

export default function BrandPromotionPage() {
  return (
    <PhasePlaceholder
      phase="Phase 2"
      title="Brand Promotion Studio"
      description="Commercial product advertising workflows with verified product details, authorized assets, storyboards, CTAs, and client approvals. You can already create Brand Promotion campaigns under Campaigns."
      plannedItems={[
        "Secure product image and authorized logo uploads",
        "Product name, brand name, and verified product feature registry",
        "Campaign scripts, shot-by-shot storyboards, and advertising CTAs",
        "Structured client review and approval state machine with audit trail",
      ]}
      ctaHref="/campaigns"
      ctaLabel="Manage Brand Campaigns"
    />
  );
}
