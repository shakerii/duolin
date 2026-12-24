import { Badge } from "@/components/ui/badge";

type UnavailableFeatureProps = {
  title: string;
  description: string;
};

export function UnavailableFeature({ title, description }: UnavailableFeatureProps) {
  return (
    <section className="max-w-2xl space-y-3">
      <Badge>Not yet available</Badge>
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="text-muted-foreground">{description}</p>
    </section>
  );
}
