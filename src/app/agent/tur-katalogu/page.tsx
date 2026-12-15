import { AgentShell } from "@/components/layout/AgentShell";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { TourCatalogResults } from "@/components/tours/TourCatalogResults";
import { repository } from "@/lib/data";

interface PageProps {
  searchParams: Promise<{ region?: string }>;
}

export default async function AgentTourCatalogPage({ searchParams }: PageProps) {
  const { region } = await searchParams;
  const [tours, regions] = await Promise.all([
    // Arama (q) istemcide süzülür, bkz. TourCatalogResults.
    repository.listTours({ region, onlyActive: true }),
    repository.listTourRegions(),
  ]);

  return (
    <AgentShell title="Tur Kataloğu">
      <PageHeader
        title="Turlar"
        description="Acenteniz için en uygun komisyon oranlı paketler"
      />
      <div className="mb-6 flex items-center gap-2 rounded-lg border border-secondary/30 bg-secondary/10 px-4 py-3 text-sm text-secondary">
        <Icon name="info" className="text-[18px]" />
        Talep oluşturmak için bir tur seçin.
      </div>
      <TourCatalogResults tours={tours} regions={regions} basePath="/agent/tur-katalogu" />
    </AgentShell>
  );
}
