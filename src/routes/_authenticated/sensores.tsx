import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { KeyRound, Pencil, Plus, RefreshCw, Trash2, Zap } from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { useSensorMutations, useSensors } from "@/modules/sensors/sensors.controller";
import type { SensorDTO } from "@/modules/sensors/sensors.schemas";
import { useThingSpeakSync } from "@/modules/thingspeak/thingspeak.controller";

export const Route = createFileRoute("/_authenticated/sensores")({
  head: () => ({
    meta: [
      { title: "Sensores — HidroSense" },
      {
        name: "description",
        content: "Cadastre, edite e remova sensores ultrassônicos ESP32 e suas chaves de API.",
      },
      { property: "og:title", content: "Sensores — HidroSense" },
      {
        property: "og:description",
        content: "Cadastre, edite e remova sensores ultrassônicos ESP32 e suas chaves de API.",
      },
    ],
  }),
  component: SensorsPage,
});

interface FormState {
  name: string;
  location: string;
  description: string;
  mountHeightCm: string;
  floodThresholdMm: string;
  isActive: boolean;
  apiKey: string;
  thingspeakChannelId: string;
  thingspeakReadKey: string;
  thingspeakDistanceField: string;
  thingspeakTemperatureField: string;
  thingspeakRainfallField: string;
}

const emptyForm: FormState = {
  name: "",
  location: "",
  description: "",
  mountHeightCm: "100",
  floodThresholdMm: "200",
  isActive: true,
  apiKey: "",
  thingspeakChannelId: "",
  thingspeakReadKey: "",
  thingspeakDistanceField: "1",
  thingspeakTemperatureField: "2",
  thingspeakRainfallField: "",
};

function SensorsPage() {
  const sensors = useSensors();
  const { createMutation, updateMutation, deleteMutation, provisionMutation } = useSensorMutations();
  const thingspeakSync = useThingSpeakSync();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<SensorDTO | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [pendingDelete, setPendingDelete] = useState<SensorDTO | null>(null);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setOpen(true);
  }

  function openEdit(sensor: SensorDTO) {
    setEditing(sensor);
    setForm({
      name: sensor.name,
      location: sensor.location ?? "",
      description: sensor.description ?? "",
      mountHeightCm: String(sensor.mountHeightCm),
      floodThresholdMm: String(sensor.floodThresholdMm),
      isActive: sensor.isActive,
      apiKey: "",
      thingspeakChannelId: sensor.thingspeakChannelId ?? "",
      thingspeakReadKey: "",
      thingspeakDistanceField: String(sensor.thingspeakDistanceField),
      thingspeakTemperatureField: sensor.thingspeakTemperatureField
        ? String(sensor.thingspeakTemperatureField)
        : "",
      thingspeakRainfallField: sensor.thingspeakRainfallField
        ? String(sensor.thingspeakRainfallField)
        : "",
    });
    setOpen(true);
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const base = {
      name: form.name.trim(),
      location: form.location.trim() || null,
      description: form.description.trim() || null,
      mountHeightCm: Number(form.mountHeightCm),
      floodThresholdMm: Number(form.floodThresholdMm),
      isActive: form.isActive,
      thingspeakChannelId: form.thingspeakChannelId.trim() || null,
      thingspeakReadKey: form.thingspeakReadKey.trim() || null,
      thingspeakDistanceField: Number(form.thingspeakDistanceField) || 1,
      thingspeakTemperatureField: form.thingspeakTemperatureField
        ? Number(form.thingspeakTemperatureField)
        : null,
      thingspeakRainfallField: form.thingspeakRainfallField
        ? Number(form.thingspeakRainfallField)
        : null,
    };

    if (editing) {
      updateMutation.mutate(
        { ...base, id: editing.id, apiKey: form.apiKey.trim() || null },
        { onSuccess: () => setOpen(false) },
      );
    } else {
      createMutation.mutate({ ...base, apiKey: form.apiKey.trim() }, { onSuccess: () => setOpen(false) });
    }
  }

  const saving = createMutation.isPending || updateMutation.isPending;

  return (
    <AppShell
      title="Sensores"
      subtitle="Gerencie os dispositivos ESP32 e suas chaves de API"
      actions={
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => thingspeakSync.mutate({})}
            disabled={thingspeakSync.isPending}
          >
            <RefreshCw className={`mr-1 h-4 w-4 ${thingspeakSync.isPending ? "animate-spin" : ""}`} />
            Sincronizar ThingSpeak
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => provisionMutation.mutate()}
            disabled={provisionMutation.isPending}
          >
            <Zap className="mr-1 h-4 w-4" />
            Sensor primário
          </Button>
          <Button size="sm" onClick={openCreate}>
            <Plus className="mr-1 h-4 w-4" />
            Novo sensor
          </Button>
        </div>
      }
    >
      <div className="panel overflow-hidden">
        {sensors.isLoading ? (
          <div className="space-y-3 p-6">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : (sensors.data ?? []).length === 0 ? (
          <div className="flex flex-col items-center gap-3 p-12 text-center">
            <KeyRound className="h-8 w-8 text-muted-foreground" />
            <h2 className="text-lg font-semibold">Nenhum sensor cadastrado</h2>
            <p className="max-w-md text-sm text-muted-foreground">
              Cadastre um sensor informando a chave de API que o ESP32 usará para enviar as leituras. A chave é
              armazenada apenas como hash SHA-256 e nunca é retornada pela API.
            </p>
            <Button onClick={openCreate}>Cadastrar primeiro sensor</Button>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>Local</TableHead>
                <TableHead className="text-right">Altura (cm)</TableHead>
                <TableHead className="text-right">Alagamento (mm)</TableHead>
                <TableHead>Chave</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-24 text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(sensors.data ?? []).map((sensor) => (
                <TableRow key={sensor.id}>
                  <TableCell className="font-medium">{sensor.name}</TableCell>
                  <TableCell className="text-muted-foreground">{sensor.location ?? "—"}</TableCell>
                  <TableCell className="text-right tabular-nums">{sensor.mountHeightCm}</TableCell>
                  <TableCell className="text-right tabular-nums">{sensor.floodThresholdMm}</TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    ••••{sensor.apiKeyHint}
                  </TableCell>
                  <TableCell>
                    <span
                      className={
                        sensor.isActive
                          ? "rounded-full bg-primary/10 px-2 py-1 text-xs font-medium text-primary"
                          : "rounded-full bg-muted px-2 py-1 text-xs font-medium text-muted-foreground"
                      }
                    >
                      {sensor.isActive ? "Ativo" : "Inativo"}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button size="icon" variant="ghost" onClick={() => openEdit(sensor)} aria-label="Editar">
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => setPendingDelete(sensor)}
                        aria-label="Remover"
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Editar sensor" : "Novo sensor"}</DialogTitle>
            <DialogDescription>
              A chave de API é convertida em hash SHA-256 e nunca é exibida novamente.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nome</Label>
              <Input id="name" value={form.name} onChange={(e) => set("name", e.target.value)} required />
            </div>

            <div className="space-y-2">
              <Label htmlFor="location">Local</Label>
              <Input
                id="location"
                value={form.location}
                onChange={(e) => set("location", e.target.value)}
                placeholder="Reservatório norte"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="mountHeightCm">Altura de instalação (cm)</Label>
                <Input
                  id="mountHeightCm"
                  type="number"
                  min="1"
                  step="0.1"
                  value={form.mountHeightCm}
                  onChange={(e) => set("mountHeightCm", e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="floodThresholdMm">Limiar de alagamento (mm)</Label>
                <Input
                  id="floodThresholdMm"
                  type="number"
                  min="1"
                  step="1"
                  value={form.floodThresholdMm}
                  onChange={(e) => set("floodThresholdMm", e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="apiKey">{editing ? "Nova chave de API (opcional)" : "Chave de API"}</Label>
              <Input
                id="apiKey"
                value={form.apiKey}
                onChange={(e) => set("apiKey", e.target.value)}
                placeholder="mínimo 12 caracteres"
                {...(editing ? {} : { required: true })}
              />
            </div>

            <div className="space-y-3 rounded-lg border p-3">
              <div>
                <p className="text-sm font-medium">Integração ThingSpeak (opcional)</p>
                <p className="text-xs text-muted-foreground">
                  Informe o Channel ID e a Read API Key para importar as leituras do canal.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="tsChannel">Channel ID</Label>
                  <Input
                    id="tsChannel"
                    value={form.thingspeakChannelId}
                    onChange={(e) => set("thingspeakChannelId", e.target.value)}
                    placeholder="3458306"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="tsKey">
                    {editing ? "Read API Key (deixe vazio p/ manter)" : "Read API Key"}
                  </Label>
                  <Input
                    id="tsKey"
                    value={form.thingspeakReadKey}
                    onChange={(e) => set("thingspeakReadKey", e.target.value)}
                    placeholder="chave de leitura do canal"
                  />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="tsDist">Campo distância</Label>
                  <Input
                    id="tsDist"
                    type="number"
                    min="1"
                    max="8"
                    value={form.thingspeakDistanceField}
                    onChange={(e) => set("thingspeakDistanceField", e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="tsTemp">Campo temperatura</Label>
                  <Input
                    id="tsTemp"
                    type="number"
                    min="1"
                    max="8"
                    value={form.thingspeakTemperatureField}
                    onChange={(e) => set("thingspeakTemperatureField", e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="tsRain">Campo chuva</Label>
                  <Input
                    id="tsRain"
                    type="number"
                    min="1"
                    max="8"
                    value={form.thingspeakRainfallField}
                    onChange={(e) => set("thingspeakRainfallField", e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Descrição</Label>
              <Textarea
                id="description"
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
                rows={3}
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <Label htmlFor="isActive">Sensor ativo</Label>
                <p className="text-xs text-muted-foreground">Sensores inativos deixam de aceitar leituras.</p>
              </div>
              <Switch id="isActive" checked={form.isActive} onCheckedChange={(v) => set("isActive", v)} />
            </div>

            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Salvando..." : "Salvar"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={pendingDelete !== null} onOpenChange={(v) => !v && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover sensor</AlertDialogTitle>
            <AlertDialogDescription>
              Todas as leituras de “{pendingDelete?.name}” serão apagadas. Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (pendingDelete) deleteMutation.mutate(pendingDelete.id);
                setPendingDelete(null);
              }}
            >
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppShell>
  );
}
