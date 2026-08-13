/**
 * ENUMS centrais da aplicação.
 * Compartilhado entre frontend e backend (arquivo isomórfico, sem browser APIs).
 */

export enum WaterStatus {
  DRY = "DRY",
  SLIGHTLY_WET = "SLIGHTLY_WET",
  WET = "WET",
  FLOODED = "FLOODED",
}

export const WATER_STATUS_VALUES = Object.values(WaterStatus);

export interface WaterStatusMeta {
  label: string;
  message: string;
  /** classe de cor semântica (token do design system) */
  colorVar: string;
  severity: number;
}

export const WATER_STATUS_META: Record<WaterStatus, WaterStatusMeta> = {
  [WaterStatus.DRY]: {
    label: "Sem Água",
    message: "Nenhuma lâmina de água detectada no ponto monitorado.",
    colorVar: "var(--status-dry)",
    severity: 0,
  },
  [WaterStatus.SLIGHTLY_WET]: {
    label: "Levemente molhado",
    message: "Umidade superficial detectada. Situação sob controle.",
    colorVar: "var(--status-damp)",
    severity: 1,
  },
  [WaterStatus.WET]: {
    label: "Molhado",
    message: "Acúmulo de água relevante. Recomenda-se acompanhamento.",
    colorVar: "var(--status-wet)",
    severity: 2,
  },
  [WaterStatus.FLOODED]: {
    label: "Alagado",
    message: "Nível crítico atingido. Risco de alagamento no local!",
    colorVar: "var(--status-flood)",
    severity: 3,
  },
};

export enum SensorHealth {
  ONLINE = "ONLINE",
  STALE = "STALE",
  OFFLINE = "OFFLINE",
}

export const SENSOR_HEALTH_LABEL: Record<SensorHealth, string> = {
  [SensorHealth.ONLINE]: "Online",
  [SensorHealth.STALE]: "Sinal atrasado",
  [SensorHealth.OFFLINE]: "Offline",
};

export enum TimeRange {
  LAST_24H = "24h",
  LAST_7D = "7d",
  LAST_30D = "30d",
}

export const TIME_RANGE_HOURS: Record<TimeRange, number> = {
  [TimeRange.LAST_24H]: 24,
  [TimeRange.LAST_30D]: 24 * 30,
  [TimeRange.LAST_7D]: 24 * 7,
};

/**
 * Classifica o nível de água (mm) em relação ao limiar de alagamento do sensor.
 */
export function classifyWaterLevel(waterLevelMm: number, floodThresholdMm: number): WaterStatus {
  const threshold = floodThresholdMm > 0 ? floodThresholdMm : 300;
  const ratio = waterLevelMm / threshold;
  if (waterLevelMm <= 1 || ratio <= 0.02) return WaterStatus.DRY;
  if (ratio < 0.25) return WaterStatus.SLIGHTLY_WET;
  if (ratio < 1) return WaterStatus.WET;
  return WaterStatus.FLOODED;
}

/** Converte distância medida pelo ultrassônico (cm) em lâmina de água (mm). */
export function distanceToWaterLevelMm(distanceCm: number, mountHeightCm: number): number {
  const level = (mountHeightCm - distanceCm) * 10;
  return Math.max(0, Math.round(level * 100) / 100);
}

export function sensorHealthFromLastReading(lastReadingAt: string | null): SensorHealth {
  if (!lastReadingAt) return SensorHealth.OFFLINE;
  const diffMin = (Date.now() - new Date(lastReadingAt).getTime()) / 60000;
  if (diffMin <= 15) return SensorHealth.ONLINE;
  if (diffMin <= 120) return SensorHealth.STALE;
  return SensorHealth.OFFLINE;
}
