import { createFileRoute } from "@tanstack/react-router";

import { readingPayloadSchema } from "@/modules/ingestion/ingestion.schemas";
import { ingestReading } from "@/modules/ingestion/ingestion.server";

function json(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

export const Route = createFileRoute("/api/public/readings")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let raw: unknown;
        try {
          raw = await request.json();
        } catch {
          return json({ error: "JSON inválido" }, 400);
        }

        const parsed = readingPayloadSchema.safeParse(raw);
        if (!parsed.success) {
          return json({ error: "Payload inválido" }, 400);
        }

        try {
          const result = await ingestReading(parsed.data);
          return json(result.body, result.status);
        } catch (error) {
          console.error("[ingest] falha ao registrar leitura", error);
          return json({ error: "Falha ao registrar leitura" }, 500);
        }
      },
    },
  },
});
