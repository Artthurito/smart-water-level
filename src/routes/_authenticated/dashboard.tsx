import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CloudRain, Droplets, Gauge, Radio } from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  SENSOR_HEALTH_LABEL,
  TimeRange,
  WATER_STATUS_META,
  sensorHealthFromLastReading,
} from "@/enums";
import { useDashboard } from "@/modules/dashboard/dashboard.controller";
import { useSensors } from "@/modules/sensors/sensors.controller";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Painel de métricas — HidroSense" },
      {
        name: "description",
        content: "Gráficos de pluviosidade por hora do dia e nível de água dos sensores ultrassônicos ESP32.",
      },
      { property: "og:title", content: "Painel de métricas — HidroSense" },
      {
        property: "og:description",
        content: "Gráficos de pluviosidade por hora do dia e nível de água dos sensores ultrassônicos ESP32.",
      },
    ],
  }),
  component: DashboardPage,
});

const RANGE_LABEL: Record<TimeRange, string> = {
  [TimeRange.LAST_24H]: "24 horas",
  [TimeRange.LAST_7D]: "7 dias",
  [TimeRange.LAST_30D]: "30 dias",
};

function DashboardPage() {
  const { range, setRange, sensorId, setSensorId, query } = useDashboard();
  const sensors = useSensors();
  const data = query.data;

  return (
    <AppShell
      title="Painel de métricas"
      subtitle="Leituras dos sensores ultrassônicos em tempo real"
      actions={
        <div className="flex items-center gap-1 rounded-lg border p-1">
          {Object.values(TimeRange).map((value) => (
            <Button
              key={value}
              size="sm"
              variant={range === value ? "default" : "ghost"}
              onClick={() => setRange(value)}
            >
              {RANGE_LABEL[value]}
            </Button>
          ))}
        </div>
      }
    >
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Button size="sm" variant={sensorId === null ? "secondary" : "ghost"} onClick={() => setSensorId(null)}>
          Todos os sensores
        </Button>
        {(sensors.data ?? []).map((sensor) => (
          <Button
            key={sensor.id}
            size="sm"
            variant={sensorId === sensor.id ? "secondary" : "ghost"}
            onClick={() => setSensorId(sensor.id)}
          >
            {sensor.name}
          </Button>
        ))}
      </div>

      {query.isLoading && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
      )}

      {!query.isLoading && data && data.snapshots.length === 0 && (
        <div className="panel flex flex-col items-center gap-3 p-12 text-center">
          <Radio className="h-8 w-8 text-muted-foreground" />
          <h2 className="text-lg font-semibold">Nenhum sensor cadastrado ainda</h2>
          <p className="max-w-md text-sm text-muted-foreground">
            Cadastre um sensor com a chave de API do seu ESP32 para começar a receber leituras.
          </p>
          <Button asChild>
            <Link to="/sensores">Cadastrar sensor</Link>
          </Button>
        </div>
      )}

      {data && data.snapshots.length > 0 && (
        <div className="space-y-6">
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard
              icon={<Droplets className="h-4 w-4" />}
              label="Pico de lâmina d'água"
              value={`${data.peakLevelMm.toFixed(1)} mm`}
            />
            <MetricCard
              icon={<CloudRain className="h-4 w-4" />}
              label="Pluviosidade acumulada"
              value={`${data.totalRainfallMm.toFixed(1)} mm`}
            />
            <MetricCard
              icon={<Gauge className="h-4 w-4" />}
              label="Leituras no período"
              value={String(data.totalReadings)}
            />
            <MetricCard
              icon={<Radio className="h-4 w-4" />}
              label="Sensores monitorados"
              value={String(data.snapshots.length)}
            />
          </section>

          <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {data.snapshots.map((snapshot) => {
              const meta = WATER_STATUS_META[snapshot.status];
              const health = sensorHealthFromLastReading(snapshot.lastReadingAt);
              return (
                <article key={snapshot.sensorId} className="panel p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate font-semibold">{snapshot.sensorName}</h3>
                      <p className="truncate text-xs text-muted-foreground">
                        {snapshot.location ?? "Local não informado"} · {SENSOR_HEALTH_LABEL[health]}
                      </p>
                    </div>
                    <span
                      className="shrink-0 rounded-full px-3 py-1 text-xs font-medium text-background"
                      style={{ backgroundColor: meta.colorVar }}
                    >
                      {meta.label}
                    </span>
                  </div>

                  <p className="mt-4 text-3xl font-semibold tabular-nums">
                    {snapshot.waterLevelMm.toFixed(1)}
                    <span className="ml-1 text-base font-normal text-muted-foreground">mm</span>
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">{meta.message}</p>

                  <dl className="mt-4 grid grid-cols-2 gap-2 border-t pt-3 text-xs text-muted-foreground">
                    <div>
                      <dt>Distância medida</dt>
                      <dd className="font-medium text-foreground">
                        {snapshot.distanceCm != null ? `${snapshot.distanceCm.toFixed(1)} cm` : "—"}
                      </dd>
                    </div>
                    <div>
                      <dt>Última leitura</dt>
                      <dd className="font-medium text-foreground">
                        {snapshot.lastReadingAt
                          ? new Date(snapshot.lastReadingAt).toLocaleString("pt-BR")
                          : "Sem dados"}
                      </dd>
                    </div>
                  </dl>
                </article>
              );
            })}
          </section>

          <section className="panel p-5">
            <h2 className="text-base font-semibold">Pluviosidade por hora do dia</h2>
            <p className="mb-4 text-xs text-muted-foreground">Milímetros acumulados em cada hora (mm)</p>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.rainfallByHour}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="hour" stroke="var(--muted-foreground)" fontSize={12} />
                  <YAxis stroke="var(--muted-foreground)" fontSize={12} unit=" mm" width={60} />
                  <Tooltip
                    contentStyle={{
                      background: "var(--popover)",
                      border: "1px solid var(--border)",
                      borderRadius: "0.5rem",
                      color: "var(--popover-foreground)",
                    }}
                    formatter={(value: number) => [`${value} mm`, "Pluviosidade"]}
                  />
                  <Bar dataKey="rainfallMm" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="panel p-5">
              <h2 className="text-base font-semibold">Evolução da lâmina de água</h2>
              <p className="mb-4 text-xs text-muted-foreground">Nível medido ao longo do período (mm)</p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.levelSeries}>
                    <defs>
                      <linearGradient id="levelFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--chart-2)" stopOpacity={0.6} />
                        <stop offset="100%" stopColor="var(--chart-2)" stopOpacity={0.05} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="label" stroke="var(--muted-foreground)" fontSize={11} minTickGap={24} />
                    <YAxis stroke="var(--muted-foreground)" fontSize={12} unit=" mm" width={60} />
                    <Tooltip
                      contentStyle={{
                        background: "var(--popover)",
                        border: "1px solid var(--border)",
                        borderRadius: "0.5rem",
                        color: "var(--popover-foreground)",
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="waterLevelMm"
                      name="Nível (mm)"
                      stroke="var(--chart-2)"
                      fill="url(#levelFill)"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="panel p-5">
              <h2 className="text-base font-semibold">Distribuição dos cenários</h2>
              <p className="mb-4 text-xs text-muted-foreground">Quantidade de leituras por classificação</p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.statusDistribution.map((slice) => ({
                      name: WATER_STATUS_META[slice.status].label,
                      count: slice.count,
                      color: WATER_STATUS_META[slice.status].colorVar,
                    }))}
                    layout="vertical"
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                    <XAxis type="number" stroke="var(--muted-foreground)" fontSize={12} />
                    <YAxis
                      type="category"
                      dataKey="name"
                      stroke="var(--muted-foreground)"
                      fontSize={12}
                      width={120}
                    />
                    <Tooltip
                      cursor={{ fill: "var(--muted)" }}
                      contentStyle={{
                        background: "var(--popover)",
                        border: "1px solid var(--border)",
                        borderRadius: "0.5rem",
                        color: "var(--popover-foreground)",
                      }}
                    />
                    <Bar dataKey="count" name="Leituras" radius={[0, 4, 4, 0]}>
                      {data.statusDistribution.map((slice) => (
                        <Cell key={slice.status} fill={WATER_STATUS_META[slice.status].colorVar} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          <section className="panel p-5">
            <h2 className="text-base font-semibold">Nível x Pluviosidade</h2>
            <p className="mb-4 text-xs text-muted-foreground">Correlação entre chuva registrada e lâmina de água</p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.levelSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="label" stroke="var(--muted-foreground)" fontSize={11} minTickGap={24} />
                  <YAxis stroke="var(--muted-foreground)" fontSize={12} width={60} />
                  <Tooltip
                    contentStyle={{
                      background: "var(--popover)",
                      border: "1px solid var(--border)",
                      borderRadius: "0.5rem",
                      color: "var(--popover-foreground)",
                    }}
                  />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="waterLevelMm"
                    name="Nível (mm)"
                    stroke="var(--chart-3)"
                    dot={false}
                    strokeWidth={2}
                  />
                  <Line
                    type="monotone"
                    dataKey="rainfallMm"
                    name="Pluviosidade (mm)"
                    stroke="var(--chart-5)"
                    dot={false}
                    strokeWidth={2}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>
      )}
    </AppShell>
  );
}

function MetricCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <article className="panel p-5">
      <div className="flex items-center gap-2 text-muted-foreground">
        {icon}
        <span className="text-xs font-medium uppercase tracking-wide">{label}</span>
      </div>
      <p className="mt-3 text-2xl font-semibold tabular-nums">{value}</p>
    </article>
  );
}
