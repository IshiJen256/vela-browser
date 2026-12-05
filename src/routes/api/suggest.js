import { createFileRoute } from "@tanstack/react-router";

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

export const Route = createFileRoute("/api/suggest")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const term = String(url.searchParams.get("q") || "").trim().slice(0, 120);
        if (!term) return Response.json({ suggestions: [] });

        try {
          const res = await fetch(
            `https://duckduckgo.com/ac/?q=${encodeURIComponent(term)}&type=list`,
            { headers: { "user-agent": UA, accept: "application/json" } }
          );
          const data = await res.json();
          const list = Array.isArray(data) ? data : [];
          const suggestions = list
            .map((item) => (typeof item === "string" ? item : item?.phrase))
            .filter((item) => typeof item === "string" && item.length > 0)
            .slice(0, 8);
          return Response.json({ suggestions });
        } catch {
          return Response.json({ suggestions: [] });
        }
      },
    },
  },
});