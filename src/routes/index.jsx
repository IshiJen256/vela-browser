import { createFileRoute } from "@tanstack/react-router";
import BrowserApp from "@/components/browser/BrowserApp";

export const Route = createFileRoute("/")({
  component: BrowserApp,
  head: () => ({
    meta: [
      { title: "Vela — Proxy Browser" },
      {
        name: "description",
        content:
          "Search the web, open any site, and move between them in one fast, private proxy browser.",
      },
    ],
  }),
});