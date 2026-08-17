import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { sensorsQueryKey } from "@/modules/sensors/sensors.controller";
import { syncThingSpeakReadings } from "./thingspeak.service";
import type { SyncThingSpeakResult } from "./thingspeak.schemas";

export function useThingSpeakSync() {
  const queryClient = useQueryClient();
  const sync = useServerFn(syncThingSpeakReadings);

  return useMutation<SyncThingSpeakResult, Error, { sensorId?: string | null }>({
    mutationFn: ({ sensorId }) => sync({ data: { sensorId: sensorId ?? null, results: 500 } }),
    onSuccess: (result) => {
      const failed = result.sensors.filter((s) => s.error);
      if (result.totalImported > 0) {
        toast.success(`${result.totalImported} leitura(s) importada(s) do ThingSpeak`);
      } else if (failed.length === 0) {
        toast.info("Nenhuma leitura nova no ThingSpeak");
      }
      for (const item of failed) toast.error(`${item.sensorName}: ${item.error}`);
      queryClient.invalidateQueries({ queryKey: sensorsQueryKey });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => toast.error(error.message),
  });
}
