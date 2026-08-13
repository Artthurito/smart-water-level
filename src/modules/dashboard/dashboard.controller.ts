import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import { TimeRange } from "@/enums";
import { getDashboard } from "./dashboard.service";
import type { DashboardData } from "./dashboard.schemas";

export function useDashboard() {
  const [range, setRange] = useState<TimeRange>(TimeRange.LAST_24H);
  const [sensorId, setSensorId] = useState<string | null>(null);
  const fetchDashboard = useServerFn(getDashboard);

  const query = useQuery<DashboardData>({
    queryKey: ["dashboard", range, sensorId],
    queryFn: () => fetchDashboard({ data: { range, sensorId } }),
    refetchInterval: 30_000,
  });

  return { range, setRange, sensorId, setSensorId, query };
}
