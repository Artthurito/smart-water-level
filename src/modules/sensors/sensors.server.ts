import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import type { SensorDTO } from "./sensors.schemas";

type Client = SupabaseClient<Database>;
type SensorRow = Database["public"]["Tables"]["sensors"]["Row"];

/** Hash SHA-256 (hex) — usado para armazenar chaves de API de forma não reversível. */
export async function hashApiKey(apiKey: string): Promise<string> {
  const bytes = new TextEncoder().encode(apiKey.trim());
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function apiKeyHint(apiKey: string): string {
  const clean = apiKey.trim();
  return `••••${clean.slice(-4)}`;
}

export function toSensorDTO(row: SensorRow): SensorDTO {
  return {
    id: row.id,
    name: row.name,
    location: row.location,
    description: row.description,
    mountHeightCm: Number(row.mount_height_cm),
    floodThresholdMm: Number(row.flood_threshold_mm),
    isActive: row.is_active,
    apiKeyHint: row.api_key_hint,
    thingspeakChannelId: row.thingspeak_channel_id,
    thingspeakHasReadKey: Boolean(row.thingspeak_read_key),
    thingspeakDistanceField: Number(row.thingspeak_distance_field ?? 1),
    thingspeakTemperatureField: row.thingspeak_temperature_field,
    thingspeakRainfallField: row.thingspeak_rainfall_field,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const SAFE_COLUMNS =
  "id,name,location,description,mount_height_cm,flood_threshold_mm,is_active,api_key_hint," +
  "thingspeak_channel_id,thingspeak_read_key,thingspeak_distance_field,thingspeak_temperature_field," +
  "thingspeak_rainfall_field,created_at,updated_at";

export interface ThingSpeakConfigInput {
  thingspeakChannelId?: string | null | undefined;
  thingspeakReadKey?: string | null | undefined;
  thingspeakDistanceField?: number | undefined;
  thingspeakTemperatureField?: number | null | undefined;
  thingspeakRainfallField?: number | null | undefined;
}

function thingspeakPatch(input: ThingSpeakConfigInput, keepKeyWhenEmpty: boolean) {
  const patch: Database["public"]["Tables"]["sensors"]["Update"] = {
    thingspeak_channel_id: input.thingspeakChannelId?.trim() || null,
    thingspeak_distance_field: input.thingspeakDistanceField ?? 1,
    thingspeak_temperature_field: input.thingspeakTemperatureField ?? null,
    thingspeak_rainfall_field: input.thingspeakRainfallField ?? null,
  };
  const key = input.thingspeakReadKey?.trim();
  if (key) patch.thingspeak_read_key = key;
  else if (!keepKeyWhenEmpty) patch.thingspeak_read_key = null;
  return patch;
}

export async function listSensorsForUser(supabase: Client, userId: string): Promise<SensorDTO[]> {
  const { data, error } = await supabase
    .from("sensors")
    .select(SAFE_COLUMNS)
    .eq("user_id", userId)
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => toSensorDTO(row as SensorRow));
}

export async function insertSensor(
  supabase: Client,
  userId: string,
  input: {
    name: string;
    location?: string | null | undefined;
    description?: string | null | undefined;
    mountHeightCm: number;
    floodThresholdMm: number;
    isActive: boolean;
    apiKey: string;
  } & ThingSpeakConfigInput,
): Promise<SensorDTO> {
  const { data, error } = await supabase
    .from("sensors")
    .insert({
      user_id: userId,
      name: input.name,
      location: input.location ?? null,
      description: input.description ?? null,
      mount_height_cm: input.mountHeightCm,
      flood_threshold_mm: input.floodThresholdMm,
      is_active: input.isActive,
      api_key_hash: await hashApiKey(input.apiKey),
      api_key_hint: apiKeyHint(input.apiKey),
      ...thingspeakPatch(input, false),
    })
    .select(SAFE_COLUMNS)
    .single();
  if (error) {
    if (error.code === "23505") throw new Error("Esta chave de API já está em uso por outro sensor");
    throw new Error(error.message);
  }
  return toSensorDTO(data as SensorRow);
}

export async function updateSensor(
  supabase: Client,
  userId: string,
  input: {
    id: string;
    name: string;
    location?: string | null | undefined;
    description?: string | null | undefined;
    mountHeightCm: number;
    floodThresholdMm: number;
    isActive: boolean;
    apiKey?: string | null | undefined;
  } & ThingSpeakConfigInput,
): Promise<SensorDTO> {
  const patch: Database["public"]["Tables"]["sensors"]["Update"] = {
    name: input.name,
    location: input.location ?? null,
    description: input.description ?? null,
    mount_height_cm: input.mountHeightCm,
    flood_threshold_mm: input.floodThresholdMm,
    is_active: input.isActive,
    ...thingspeakPatch(input, true),
  };

  if (input.apiKey) {
    patch.api_key_hash = await hashApiKey(input.apiKey);
    patch.api_key_hint = apiKeyHint(input.apiKey);
  }

  const { data, error } = await supabase
    .from("sensors")
    .update(patch)
    .eq("id", input.id)
    .eq("user_id", userId)
    .select(SAFE_COLUMNS)
    .single();
  if (error) throw new Error(error.message);
  return toSensorDTO(data as SensorRow);
}

export async function deleteSensor(supabase: Client, userId: string, id: string): Promise<void> {
  const { error } = await supabase.from("sensors").delete().eq("id", id).eq("user_id", userId);
  if (error) throw new Error(error.message);
}

/** Cria o "sensor primário" usando a chave definida em SENSOR_API_KEY. */
export async function createPrimarySensor(supabase: Client, userId: string): Promise<SensorDTO> {
  const apiKey = process.env["SENSOR_API_KEY"];
  if (!apiKey) throw new Error("SENSOR_API_KEY não configurada no ambiente");
  return insertSensor(supabase, userId, {
    name: "Sensor primário",
    location: "Ponto de referência",
    description: "Sensor ultrassônico ESP32 configurado via SENSOR_API_KEY",
    mountHeightCm: 100,
    floodThresholdMm: 300,
    isActive: true,
    apiKey,
  });
}
