import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { dashboardQuerySchema } from "./dashboard.schemas";
import { buildDashboard } from "./dashboard.server";

export const getDashboard = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => dashboardQuerySchema.parse(data ?? {}))
  .handler(async ({ data, context }) =>
    buildDashboard(context.supabase, context.userId, data.range, data.sensorId),
  );
