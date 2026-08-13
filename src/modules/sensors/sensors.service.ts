import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { createSensorSchema, sensorIdSchema, updateSensorSchema } from "./sensors.schemas";
import {
  createPrimarySensor,
  deleteSensor,
  insertSensor,
  listSensorsForUser,
  updateSensor,
} from "./sensors.server";

export const listSensors = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => listSensorsForUser(context.supabase, context.userId));

export const createSensor = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => createSensorSchema.parse(data))
  .handler(async ({ data, context }) => insertSensor(context.supabase, context.userId, data));

export const editSensor = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => updateSensorSchema.parse(data))
  .handler(async ({ data, context }) => updateSensor(context.supabase, context.userId, data));

export const removeSensor = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => sensorIdSchema.parse(data))
  .handler(async ({ data, context }) => {
    await deleteSensor(context.supabase, context.userId, data.id);
    return { ok: true };
  });

export const provisionPrimarySensor = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => createPrimarySensor(context.supabase, context.userId));
