import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { classifyWaterLevel, distanceToWaterLevelMm } from "@/enums";
import type { SyncSensorResult, SyncThingSpeakResult } from "./thingspeak.schemas";

type Client = SupabaseClient<Database>;
type SensorRow = Database["public"]["Tables"]["sensors"]["Row"];

interface Feed {
  entry_id: number;
  created_at: string;
  [field: string]: string | number | null;
}

function num(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

async function fetchFeeds(
  channelId: string,
  readKey: string | null,
  results: number,
): Promise<Feed[]> {
  const url = new URL(`https://api.thingspeak.com/channels/${channelId}/feeds.json`);
  url.searchParams.set("results", String(results));
  if (readKey) url.searchParams.set("api_key", readKey);

  const response = await fetch(url.toString());
  if (!response.ok) {
    if (response.status === 400 || response.status === 401) {
      throw new Error("Canal ou chave de leitura do ThingSpeak inválidos");
    }
    throw new Error(`ThingSpeak respondeu ${response.status}`);
  }
  const payload = (await response.json()) as { feeds?: Feed[] };
  return payload.feeds ?? [];
}

async function syncSensor(
  supabase: Client,
  sensor: SensorRow,
  results: number,
): Promise<SyncSensorResult> {
  const base: SyncSensorResult = {
    sensorId: sensor.id,
    sensorName: sensor.name,
    imported: 0,
    skipped: 0,
    error: null,
  };

  if (!sensor.thingspeak_channel_id) {
    return { ...base, error: "Canal do ThingSpeak não configurado" };
  }

  const feeds = await fetchFeeds(sensor.thingspeak_channel_id, sensor.thingspeak_read_key, results);
  const lastEntry = sensor.thingspeak_last_entry_id ?? 0;
  const fresh = feeds.filter((feed) => Number(feed.entry_id) > lastEntry);
  base.skipped = feeds.length - fresh.length;
  if (fresh.length === 0) return base;

  const mountHeight = Number(sensor.mount_height_cm);
  const threshold = Number(sensor.flood_threshold_mm);
  const distField = `field${sensor.thingspeak_distance_field ?? 1}`;
  const tempField = sensor.thingspeak_temperature_field
    ? `field${sensor.thingspeak_temperature_field}`
    : null;
  const rainField = sensor.thingspeak_rainfall_field
    ? `field${sensor.thingspeak_rainfall_field}`
    : null;

  const rows = fresh
    .map((feed) => {
      const distance = num(feed[distField]);
      if (distance === null) return null;
      const waterLevelMm = distanceToWaterLevelMm(distance, mountHeight);
      return {
        sensor_id: sensor.id,
        distance_cm: distance,
        water_level_mm: waterLevelMm,
        rainfall_mm: rainField ? (num(feed[rainField]) ?? 0) : 0,
        temperature_c: tempField ? num(feed[tempField]) : null,
        status: classifyWaterLevel(waterLevelMm, threshold),
        recorded_at: feed.created_at,
        source: "thingspeak",
        external_entry_id: Number(feed.entry_id),
      };
    })
    .filter((row): row is NonNullable<typeof row> => row !== null);

  if (rows.length === 0) return base;

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin
    .from("readings")
    .upsert(rows, { onConflict: "sensor_id,external_entry_id", ignoreDuplicates: true });
  if (error) throw new Error(error.message);

  const maxEntry = rows.reduce((acc, row) => Math.max(acc, row.external_entry_id), lastEntry);
  await supabase
    .from("sensors")
    .update({ thingspeak_last_entry_id: maxEntry })
    .eq("id", sensor.id)
    .eq("user_id", sensor.user_id);

  return { ...base, imported: rows.length };
}

export async function syncThingSpeak(
  supabase: Client,
  userId: string,
  sensorId: string | null | undefined,
  results: number,
): Promise<SyncThingSpeakResult> {
  let query = supabase
    .from("sensors")
    .select("*")
    .eq("user_id", userId)
    .not("thingspeak_channel_id", "is", null);
  if (sensorId) query = query.eq("id", sensorId);

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  const sensors = (data ?? []) as SensorRow[];
  if (sensors.length === 0) {
    throw new Error(
      "Nenhum sensor com canal do ThingSpeak configurado. Edite o sensor e informe o Channel ID.",
    );
  }

  const outcomes: SyncSensorResult[] = [];
  for (const sensor of sensors) {
    try {
      outcomes.push(await syncSensor(supabase, sensor, results));
    } catch (err) {
      outcomes.push({
        sensorId: sensor.id,
        sensorName: sensor.name,
        imported: 0,
        skipped: 0,
        error: err instanceof Error ? err.message : "Falha ao sincronizar",
      });
    }
  }

  return {
    totalImported: outcomes.reduce((acc, o) => acc + o.imported, 0),
    sensors: outcomes,
  };
}
