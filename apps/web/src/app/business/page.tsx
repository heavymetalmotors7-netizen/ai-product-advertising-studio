import { PhasePlaceholder } from "@/components/PhasePlaceholder";

export default function BusinessPage() {
  return (
    <PhasePlaceholder
      phase="Phase 5"
      title="Business Management Suite"
      description="Commercial operations for managing clients, proposals, pricing packages, campaign deliveries, revenue tracking, and performance reporting."
      plannedItems={[
        "Client CRM and linked brand campaigns",
        "Portfolio showcase of approved work",
        "Proposal builder and multi-currency pricing management (INR / USD / EUR / GBP / AED)",
        "Campaign delivery tracking, invoice/revenue records, and real analytics rollups",
      ]}
    />
  );
}
