import { AdminShell } from "@/components/layout/AdminShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { Icon } from "@/components/ui/Icon";
import { TableScroll } from "@/components/ui/TableScroll";
import { AgencyStatusBadge } from "@/components/agencies/AgencyStatusBadge";
import { AgencyStatusTabs } from "@/components/agencies/AgencyStatusTabs";
import { AgencyActionsMenu } from "@/components/agencies/AgencyActionsMenu";
import { AgencyEditButton } from "@/components/agencies/AgencyEditButton";
import { AgencyCreateButton } from "@/components/agencies/AgencyCreateButton";
import { AgencyPriceVisibilityToggle } from "@/components/agencies/AgencyPriceVisibilityToggle";
import { repository } from "@/lib/data";
import type { AgencyStatus } from "@/lib/types";

interface PageProps {
  searchParams: Promise<{ status?: string }>;
}

export default async function AdminAgenciesPage({ searchParams }: PageProps) {
  const { status } = await searchParams;

  const [agencies, requests] = await Promise.all([
    repository.listAgencies({ status: status as AgencyStatus | undefined }),
    repository.listRequests(),
  ]);

  return (
    <AdminShell title="Acente Yönetimi">
      <PageHeader
        title="Acente Yönetimi"
        description="Platforma kayıtlı acenteleri görüntüleyin ve yönetin"
        actions={<AgencyCreateButton />}
      />

      <div className="overflow-hidden rounded-xl border border-white/10 bg-primary-container shadow-sm">
        <AgencyStatusTabs basePath="/admin/acente-yonetimi" activeStatus={status ?? ""} />

        {agencies.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 py-16 text-center text-on-surface-variant">
            <Icon name="inbox" className="text-4xl" />
            <p>Kayıt bulunamadı.</p>
          </div>
        ) : (
          <TableScroll>
            <table className="panel-table w-full whitespace-nowrap text-left">
              <thead>
                <tr className="border-b border-white/10 bg-surface-deep/50">
                  <th className="px-4 py-3 text-label-sm font-label-sm font-semibold uppercase tracking-wider text-on-surface-variant">
                    Acente
                  </th>
                  <th className="px-4 py-3 text-label-sm font-label-sm font-semibold uppercase tracking-wider text-on-surface-variant">
                    İletişim
                  </th>
                  <th className="w-20 whitespace-normal px-4 py-3 text-right text-label-sm font-label-sm font-semibold uppercase tracking-wider text-on-surface-variant">
                    Talep Sayısı
                  </th>
                  <th className="px-4 py-3 text-label-sm font-label-sm font-semibold uppercase tracking-wider text-on-surface-variant">
                    Durum
                  </th>
                  <th className="w-28 whitespace-normal px-4 py-3 text-label-sm font-label-sm font-semibold uppercase tracking-wider text-on-surface-variant">
                    Fiyatları Görebilir
                  </th>
                  <th className="whitespace-normal px-4 py-3 text-label-sm font-label-sm font-semibold uppercase tracking-wider text-on-surface-variant">
                    Durumu Değiştir
                  </th>
                  <th className="w-20 whitespace-normal px-4 py-3 text-center text-label-sm font-label-sm font-semibold uppercase tracking-wider text-on-surface-variant">
                    Kaydı Düzenle
                  </th>
                </tr>
              </thead>
              <tbody className="text-table-data font-table-data">
                {agencies.map((agency) => {
                  const requestCount = requests.filter((r) => r.agencyId === agency.id).length;
                  return (
                    <tr
                      key={agency.id}
                      className="group"
                    >
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-primary">{agency.name}</div>
                        <div className="mt-0.5 text-field-text">{agency.contactName}</div>
                      </td>
                      <td className="px-4 py-3.5 text-on-surface-variant">
                        <div>{agency.email}</div>
                        <div className="mt-0.5">{agency.phone}</div>
                      </td>
                      <td className="px-4 py-3.5 text-right text-field-text">{requestCount}</td>
                      <td className="px-4 py-3.5">
                        <AgencyStatusBadge status={agency.status} />
                      </td>
                      <td className="px-4 py-3.5">
                        <AgencyPriceVisibilityToggle agencyId={agency.id} canViewPrices={agency.canViewPrices} />
                      </td>
                      <td className="px-4 py-3.5">
                        <AgencyActionsMenu
                          agencyId={agency.id}
                          agencyName={agency.name}
                          currentStatus={agency.status}
                        />
                      </td>
                      <td className="w-20 px-4 py-3.5 text-center">
                        <AgencyEditButton agency={agency} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableScroll>
        )}
      </div>
    </AdminShell>
  );
}
