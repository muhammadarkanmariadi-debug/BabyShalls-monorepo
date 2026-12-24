import { redirect } from 'next/navigation';

interface AdminProductRedirectPageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminProductRedirectPage({
  params,
}: AdminProductRedirectPageProps) {
  const { id } = await params;
  redirect(`/admin/products/${encodeURIComponent(id)}/edit`);
}

