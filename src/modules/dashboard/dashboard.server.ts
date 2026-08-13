import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { TIME_RANGE_HOURS, TimeRange, WATER_STATUS_VALUES, WaterStatus, classifyWaterLevel } from "@/enums";
import type {
  DashboardData,
  LevelPoint,
  RainfallByHourPoint,
  SensorSnapshot,
  StatusDistributionSlice,
} from "./dashboard.schemas";

type Client = SupabaseClient<Database>;

export async function buildDashboard(
  supabase: Client,
  userId: string,
  range: TimeRange,
  sensorId?: string | null,
): Promise<DashboardData> {
  const { data: sensors, error: sensorsError } = await supabase
    .from("sensors")
    .select("id,name,location,flood_threshold_mm")
    .eq("user_id", userId);
  if (sensorsError) throw new Error(sensorsError.message);

  const scoped = (sensors ?? []).filter((s) => !sensorId || s.id === sensorId);
  if (scoped.length === 0) return emptyDashboard();

  const since = new Date(Date.now() - TIME_RANGE_HOURS[range] * 3600_000).toISOString();

  const { data: readings, error: readingsError } = await supabase
    .from("readings")
    .select("sensor_id,distance_cm,water_level_mm,rainfall_mm,status,recorded_at")
    .in(
      "sensor_id",
      scoped.map((s) => s.id),
    )
    .gte("recorded_at", since)
    .order("recorded_at", { ascending: true })
    .limit(5000);
  if (readingsError) throw new Error(readingsError.message);

  const rows = readings ?? [];

  const snapshots: SensorSnapshot[] = scoped.map((sensor) => {
    const own = rows.filter((r) => r.sensor_id === sensor.id);
    const last = own.length > 0 ? own[own.length - 1]! : null;
    const level = last ? Number(last.water_level_mm) : 0;
    return {
      sensorId: sensor.id,
      sensorName: sensor.name,
      location: sensor.location,
      status: last
        ? classifyWaterLevel(level, Number(sensor.flood_threshold_mm))
        : WaterStatus.DRY,
      waterLevelMm: level,
      distanceCm: last?.distance_cm != null ? Number(last.distance_cm) : null,
      rainfallMm: last ? Number(last.rainfall_mm) : 0,
      lastReadingAt: last?.recorded_at ?? null,
    };
  });

  const hourBuckets = new Array(24).fill(0) as number[];
  for (const row of rows) {
    const hour = new Date(row.recorded_at).getHours();
    hourBuckets[hour] = (hourBuckets[hour] ?? 0) + Number(row.rainfall_mm);
  }
  const rainfallByHour: RainfallByHourPoint[] = hourBuckets.map((value, hour) => ({
    hour: `${String(hour).padStart(2, "0")}h`,
    rainfallMm: Math.round(value * 100) / 100,
  }));

  const levelSeries: LevelPoint[] = rows.map((row) => ({
    timestamp: row.recorded_at,
    label: new Date(row.recorded_at).toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }),
    waterLevelMm: Number(row.water_level_mm),
    rainfallMm: Number(row.rainfall_mm),
  }));

  const counts = new Map<WaterStatus, number>();
  for (const sensor of scoped) {
    const threshold = Number(sensor.flood_threshold_mm);
    for (const row of rows.filter((r) => r.sensor_id === sensor.id)) {
      const status = classifyWaterLevel(Number(row.water_level_mm), threshold);
      counts.set(status, (counts.get(status) ?? 0) + 1);
    }
  }
  const statusDistribution: StatusDistributionSlice[] = WATER_STATUS_VALUES.map((status) => ({
    status,
    count: counts.get(status) ?? 0,
  }));

  return {
    snapshots,
    rainfallByHour,
    levelSeries,
    statusDistribution,
    totalReadings: rows.length,
    totalRainfallMm: Math.round(rows.reduce((acc, r) => acc + Number(r.rainfall_mm), 0) * 100) / 100,
    peakLevelMm: rows.reduce((acc, r) => Math.max(acc, Number(r.water_level_mm)), 0),
  };
}

function emptyDashboard(): DashboardData {
  return {
    snapshots: [],
    rainfallByHour: new Array(24).fill(0).map((_, hour) => ({
      hour: `${String(hour).padStart(2, "0")}h`,
      rainfallMm: 0,
    })),
    levelSeries: [],
    statusDistribution: WATER_STATUS_VALUES.map((status) => ({ status, count: 0 })),
    totalReadings: 0,
    totalRainfallMm: 0,
    peakLevelMm: 0,
  };
}
