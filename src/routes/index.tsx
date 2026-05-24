import { createFileRoute } from "@tanstack/react-router";
import SteppeRunner from "@/components/SteppeRunner";

export const Route = createFileRoute("/")({
  component: Index,
  head: () => ({
    meta: [
      { title: "Steppe Runner — Minimalist Kazakh Endless Runner" },
      {
        name: "description",
        content:
          "A minimalist endless runner across the Kazakh steppe. Jump over yurts and rocks at sunset. Press space or tap to play.",
      },
      { property: "og:title", content: "Steppe Runner" },
      { property: "og:description", content: "Minimalist endless runner across the Kazakh steppe." },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,600&family=Inter:wght@400;500&display=swap",
      },
    ],
  }),
});

function Index() {
  return (
    <main className="w-screen h-screen overflow-hidden">
      <h1 className="sr-only">Steppe Runner — endless runner game</h1>
      <SteppeRunner />
    </main>
  );
}
