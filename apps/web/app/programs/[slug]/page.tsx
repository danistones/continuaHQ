import { ProgramShell } from "@/components/programs/program-shell";
import { DetailScreen } from "./detail-screen";

export default async function ProgramDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <ProgramShell
      title="Program requirements"
      description="Published requirements, cycles, costs, contacts, forms, and sources for this synthetic program."
    >
      <DetailScreen slug={slug} />
    </ProgramShell>
  );
}
