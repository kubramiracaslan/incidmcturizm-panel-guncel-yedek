import Link from "next/link";
import { AdminShell } from "@/components/layout/AdminShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { Icon } from "@/components/ui/Icon";
import { TableScroll } from "@/components/ui/TableScroll";
import { repository } from "@/lib/data";
import { formatDate } from "@/lib/format";
import { BlogPostCreateButton, BlogPostEditButton } from "@/components/blog/BlogPostFormModal";
import { BlogPostDeleteButton } from "@/components/blog/BlogPostDeleteButton";
import { BlogPostStatusToggleButton } from "@/components/blog/BlogPostStatusToggleButton";

export default async function AdminBlogPage() {
  const posts = await repository.listBlogPosts();

  return (
    <AdminShell title="Blog Yönetimi">
      <PageHeader
        title="Blog Yönetimi"
        description={`Sitedeki ${posts.length} blog yazısını görüntüleyin`}
        actions={<BlogPostCreateButton />}
      />

      <div className="overflow-hidden rounded-xl border border-white/10 bg-primary-container shadow-sm">
        <TableScroll>
          <table className="panel-table w-full whitespace-nowrap text-left">
            <thead>
              <tr className="border-b border-white/10 bg-surface-deep/50">
                <th className="px-4 py-3 text-label-sm font-label-sm font-semibold uppercase tracking-wider text-on-surface-variant">
                  Başlık
                </th>
                <th className="px-4 py-3 text-label-sm font-label-sm font-semibold uppercase tracking-wider text-on-surface-variant">
                  Kategori
                </th>
                <th className="px-4 py-3 text-label-sm font-label-sm font-semibold uppercase tracking-wider text-on-surface-variant">
                  Yazar
                </th>
                <th className="px-4 py-3 text-label-sm font-label-sm font-semibold uppercase tracking-wider text-on-surface-variant">
                  Yayın Tarihi
                </th>
                <th className="px-4 py-3 text-label-sm font-label-sm font-semibold uppercase tracking-wider text-on-surface-variant">
                  Durum
                </th>
                <th className="px-4 py-3 text-right text-label-sm font-label-sm font-semibold uppercase tracking-wider text-on-surface-variant">
                  İşlem
                </th>
              </tr>
            </thead>
            <tbody className="text-table-data font-table-data">
              {posts.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-on-surface-variant">
                    Henüz blog yazısı bulunamadı.
                  </td>
                </tr>
              )}
              {posts.map((post) => (
                <tr
                  key={post.id}
                  className="group"
                >
                  <td className="max-w-xs truncate px-4 py-3.5">
                    <span className="font-semibold text-primary">
                      {post.title}
                    </span>
                    {post.isFeatured && (
                      <span className="ml-2 rounded border border-secondary/20 bg-secondary/20 px-1.5 py-0.5 text-[10px] font-medium text-secondary">
                        Öne Çıkan
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-field-text">{post.categoryName || "—"}</td>
                  <td className="px-4 py-3.5 text-field-text">{post.authorName || "—"}</td>
                  <td className="px-4 py-3.5 text-on-surface-variant">
                    {post.publishedAt ? formatDate(post.publishedAt) : "—"}
                  </td>
                  <td className="px-4 py-3.5">
                    <BlogPostStatusToggleButton id={post.id} isPublished={post.isPublished} />
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1">
                      <Link
                        href={`/admin/blog/${post.id}`}
                        className="inline-flex items-center gap-1 rounded p-1 text-on-surface-variant transition-colors hover:bg-surface-container hover:text-primary"
                        title="Görüntüle"
                      >
                        <Icon name="visibility" className="text-[20px]" />
                      </Link>
                      <BlogPostEditButton post={post} />
                      <BlogPostDeleteButton id={post.id} title={post.title} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableScroll>
      </div>
    </AdminShell>
  );
}
