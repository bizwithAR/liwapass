import { Button } from "@/components/ui/Button";
import { Page } from "@/components/Page";
import { useConfig } from "@/config/store";

export default function NotFound() {
  const { pages } = useConfig();
  const copy = pages["notFound"]!;
  return (
    <Page title="Not found" footer={false}>
      <section className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-5 text-center">
        <h1 className="text-7xl font-bold text-primary">404</h1>
        <h2 className="mt-4 text-xl font-semibold">{copy["title"]}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{copy["text"]}</p>
        <Button to="/" className="mt-6">Go home</Button>
      </section>
    </Page>
  );
}
