import { Suspense } from "react";
import { WeaknessDetail } from "@/components/skills/weakness-detail";

export default function WeaknessDetailPage({
  params,
}: {
  params: Promise<{ hypothesisId: string }>;
}) {
  return (
    <div className="max-w-3xl">
      <Suspense fallback={<p className="text-sm text-muted-foreground">Loading weakness explanation…</p>}>
        <WeaknessDetailLoader params={params} />
      </Suspense>
    </div>
  );
}

async function WeaknessDetailLoader({ params }: { params: Promise<{ hypothesisId: string }> }) {
  const { hypothesisId } = await params;
  return <WeaknessDetail hypothesisId={hypothesisId} />;
}
