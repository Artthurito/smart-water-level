import { z } from "zod";
import { TimeRange, WaterStatus } from "@/enums";

export const dashboardQuerySchema = z.object({
  range: z.nativeEnum(TimeRange).default(TimeRange.LAST_24H),
  sensorId: z.string().uuid().optional().nullable(),
});

export type DashboardQuery = z.input<typeof dashboardQuerySchema>;

export interface SensorSnapshot {
  sensorId: string;
  sensorName: string;
  location: string | null;
  status: WaterStatus;
  waterLevelMm: number;
  distanceCm: number | null;
  rainfallMm: number;
  lastReadingAt: string | null;
}

export interface RainfallByHourPoint {
  hour: string;
  rainfallMm: number;
}

export interface LevelPoint {
  timestamp: string;
  label: string;
  waterLevelMm: number;
  rainfallMm: number;
}

export interface StatusDistributionSlice {
  status: WaterStatus;
  count: number;
}

export interface DashboardData {
  snapshots: SensorSnapshot[];
  rainfallByHour: RainfallByHourPoint[];
  levelSeries: LevelPoint[];
  statusDistribution: StatusDistributionSlice[];
  totalReadings: number;
  totalRainfallMm: number;
  peakLevelMm: number;
}
