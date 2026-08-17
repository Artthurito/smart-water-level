import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { syncThingSpeakSchema } from "./thingspeak.schemas";
import { syncThingSpeak } from "./thingspeak.server";

export const syncThingSpeakReadings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => syncThingSpeakSchema.parse(data ?? {}))
  .handler(async ({ data, context }) =>
    syncThingSpeak(context.supabase, context.userId, data.sensorId, data.results),
  );
