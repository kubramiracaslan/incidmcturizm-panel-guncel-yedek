import { AdminShell } from "@/components/layout/AdminShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { TourCatalogResults } from "@/components/tours/TourCatalogResults";
import { NewTourForm } from "@/components/tours/TourFormModal";
import { repository } from "@/lib/data";

interface PageProps {
  searchParams: Promise<{ region?: string }>;
}

export default async function AdminTourCatalogPage({ searchParams }: PageProps) {
  const { region } = await searchParams;
  const [tours, regions] = await Promise.all([
    // Arama (q) istemcide süzülür, bkz. TourCatalogResults.
    repository.listTours({ region }),
    repository.listTourRegions(),
  ]);

  return (
    <AdminShell title="Tur Kataloğu">
      <PageHeader
        title="Tur Kataloğu"
        description="Acentelerin gördüğü katalog görünümü"
        actions={<NewTourForm existingRegions={regions} />}
      />
      <TourCatalogResults tours={tours} regions={regions} basePath="/admin/tur-katalogu" showActiveBadge />
    </AdminShell>
  );
}
