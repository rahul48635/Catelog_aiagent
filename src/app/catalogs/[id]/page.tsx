import { AppShell } from "@/components/AppShell";
import { CatalogViewer } from "@/components/CatalogViewer";

export default async function CatalogPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return (
    <AppShell>
      <CatalogViewer catalogId={id} />
    </AppShell>
  );
}
