import { classifyWaterLevel, distanceToWaterLevelMm } from "@/enums";
import { hashApiKey } from "@/modules/sensors/sensors.server";
import { IngestionError } from "./ingestion.enums";
import type { ReadingPayload } from "./ingestion.schemas";

export async function ingestReading(payload: ReadingPayload) {
  const { supabaseAdmin } = await import("@/infra/supabase/client.server");

  const keyHash = await hashApiKey(payload.api_key);
  const { data: sensor, error } = await supabaseAdmin
    .from("sensors")
    .select("id,mount_height_cm,flood_threshold_mm,is_active")
    .eq("api_key_hash", keyHash)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!sensor) return { ok: false as const, status: 401, body: { error: IngestionError.INVALID_KEY } };
  if (!sensor.is_active)
    return { ok: false as const, status: 403, body: { error: IngestionError.SENSOR_INACTIVE } };

  const mountHeight = Number(sensor.mount_height_cm);
  const waterLevelMm =
    payload.water_level_mm ??
    (payload.distance_cm != null ? distanceToWaterLevelMm(payload.distance_cm, mountHeight) : 0);
  const status = classifyWaterLevel(waterLevelMm, Number(sensor.flood_threshold_mm));

  const { error: insertError } = await supabaseAdmin.from("readings").insert({
    sensor_id: sensor.id,
    distance_cm: payload.distance_cm ?? null,
    water_level_mm: waterLevelMm,
    rainfall_mm: payload.rainfall_mm ?? 0,
    status,
    recorded_at: payload.recorded_at ?? new Date().toISOString(),
  });
  if (insertError) throw new Error(insertError.message);

  return {
    ok: true as const,
    status: 201,
    body: { received: true, water_level_mm: waterLevelMm, status },
  };
}
