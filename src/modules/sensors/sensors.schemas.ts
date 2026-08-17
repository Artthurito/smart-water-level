import { z } from "zod";

const fieldNumber = z.number().int().min(1).max(8);

export const sensorInputSchema = z.object({
  name: z.string().min(2, "Nome muito curto").max(80),
  location: z.string().max(120).optional().nullable(),
  description: z.string().max(300).optional().nullable(),
  mountHeightCm: z.number().positive("Informe a altura de instalação").max(1000),
  floodThresholdMm: z.number().positive("Informe o limiar de alagamento").max(10000),
  isActive: z.boolean().default(true),
  /** Integração ThingSpeak (opcional) */
  thingspeakChannelId: z.string().max(40).optional().nullable(),
  thingspeakReadKey: z.string().max(120).optional().nullable(),
  thingspeakDistanceField: fieldNumber.default(1),
  thingspeakTemperatureField: fieldNumber.optional().nullable(),
  thingspeakRainfallField: fieldNumber.optional().nullable(),
});

export type SensorInput = z.infer<typeof sensorInputSchema>;

export const createSensorSchema = sensorInputSchema.extend({
  apiKey: z.string().min(12, "A chave de API precisa ter ao menos 12 caracteres").max(200),
});

export const updateSensorSchema = sensorInputSchema.extend({
  id: z.string().uuid(),
  /** opcional: rotaciona a chave de API */
  apiKey: z.string().min(12).max(200).optional().nullable(),
});

export const sensorIdSchema = z.object({ id: z.string().uuid() });

/**
 * DTO público de sensor — jamais inclui api_key, api_key_hash nem a read key do ThingSpeak.
 * Apenas uma dica não reversível (4 últimos caracteres) para identificação.
 */
export interface SensorDTO {
  id: string;
  name: string;
  location: string | null;
  description: string | null;
  mountHeightCm: number;
  floodThresholdMm: number;
  isActive: boolean;
  apiKeyHint: string;
  thingspeakChannelId: string | null;
  thingspeakHasReadKey: boolean;
  thingspeakDistanceField: number;
  thingspeakTemperatureField: number | null;
  thingspeakRainfallField: number | null;
  createdAt: string;
  updatedAt: string;
}

export type CreateSensorInput = z.input<typeof createSensorSchema>;
export type UpdateSensorInput = z.input<typeof updateSensorSchema>;
