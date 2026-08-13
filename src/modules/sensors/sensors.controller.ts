import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import {
  createSensor,
  editSensor,
  listSensors,
  provisionPrimarySensor,
  removeSensor,
} from "./sensors.service";
import type { CreateSensorInput, SensorDTO, UpdateSensorInput } from "./sensors.schemas";

export const sensorsQueryKey = ["sensors"] as const;

export function useSensors() {
  const fetchSensors = useServerFn(listSensors);
  return useQuery<SensorDTO[]>({
    queryKey: sensorsQueryKey,
    queryFn: () => fetchSensors(),
  });
}

export function useSensorMutations() {
  const queryClient = useQueryClient();
  const create = useServerFn(createSensor);
  const update = useServerFn(editSensor);
  const destroy = useServerFn(removeSensor);
  const provision = useServerFn(provisionPrimarySensor);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: sensorsQueryKey });
    queryClient.invalidateQueries({ queryKey: ["dashboard"] });
  };

  const createMutation = useMutation({
    mutationFn: (data: CreateSensorInput) => create({ data }),
    onSuccess: () => {
      toast.success("Sensor cadastrado");
      invalidate();
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const updateMutation = useMutation({
    mutationFn: (data: UpdateSensorInput) => update({ data }),

    onSuccess: () => {
      toast.success("Sensor atualizado");
      invalidate();
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => destroy({ data: { id } }),
    onSuccess: () => {
      toast.success("Sensor removido");
      invalidate();
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const provisionMutation = useMutation({
    mutationFn: () => provision(),
    onSuccess: () => {
      toast.success("Sensor primário criado a partir da SENSOR_API_KEY");
      invalidate();
    },
    onError: (error: Error) => toast.error(error.message),
  });

  return { createMutation, updateMutation, deleteMutation, provisionMutation };
}
