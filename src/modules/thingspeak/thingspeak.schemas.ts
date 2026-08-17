import { z } from "zod";

export const syncThingSpeakSchema = z.object({
  sensorId: z.string().uuid().optional().nullable(),
  /** Quantas entradas buscar no canal (máx. 8000 pelo ThingSpeak). */
  results: z.number().int().min(1).max(8000).default(500),
});

export type SyncThingSpeakInput = z.input<typeof syncThingSpeakSchema>;

export interface SyncSensorResult {
  sensorId: string;
  sensorName: string;
  imported: number;
  skipped: number;
  error: string | null;
}

export interface SyncThingSpeakResult {
  totalImported: number;
  sensors: SyncSensorResult[];
}
