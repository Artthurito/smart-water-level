import { z } from "zod";

/** Payload enviado pelo ESP32 via Wi-Fi. */
export const readingPayloadSchema = z.object({
  api_key: z.string().min(8),
  distance_cm: z.number().min(0).max(1000).optional(),
  water_level_mm: z.number().min(0).max(20000).optional(),
  rainfall_mm: z.number().min(0).max(1000).optional(),
  recorded_at: z.string().datetime().optional(),
});

export type ReadingPayload = z.infer<typeof readingPayloadSchema>;
