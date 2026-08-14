import { createFileRoute, Link } from "@tanstack/react-router";
import { Activity, Droplets, Radio, Waves } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { WATER_STATUS_META, WATER_STATUS_VALUES } from "@/enums";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "HidroSense — Monitoramento de sensores ultrassônicos ESP32" },
      {
        name: "description",
        content:
          "Acompanhe nível de água e pluviosidade em tempo real com sensores ultrassônicos ESP32 conectados por Wi-Fi.",
      },
      { property: "og:title", content: "HidroSense — Monitoramento de sensores ultrassônicos ESP32" },
      {
        property: "og:description",
        content:
          "Acompanhe nível de água e pluviosidade em tempo real com sensores ultrassônicos ESP32 conectados por Wi-Fi.",
      },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <main className="grid-backdrop min-h-screen bg-background">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Waves className="h-5 w-5" />
          </span>
          <span className="text-lg font-semibold tracking-tight">HidroSense</span>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button asChild>
            <Link to="/auth">Entrar</Link>
          </Button>
        </div>
      </header>

      <section className="mx-auto max-w-5xl px-6 pb-20 pt-12">
        <p className="text-sm font-medium uppercase tracking-widest text-primary">Telemetria hídrica</p>
        <h1 className="mt-4 max-w-3xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
          Monitore nível de água e pluviosidade com sensores ultrassônicos ESP32
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-muted-foreground">
          Cada dispositivo envia leituras por Wi-Fi usando uma chave de API própria. O painel converte
          distância em lâmina de água, classifica a situação do local e desenha os gráficos por hora do dia.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link to="/auth">Acessar painel</Link>
          </Button>
        </div>

        <div className="mt-16 grid gap-4 sm:grid-cols-3">
          {[
            { icon: Radio, title: "CRUD de sensores", text: "Cadastre, edite e remova sensores com chave de API criptografada." },
            { icon: Activity, title: "Gráficos em tempo real", text: "Pluviosidade por hora do dia e evolução da lâmina de água." },
            { icon: Droplets, title: "Status automático", text: "Classificação instantânea do cenário medido em campo." },
          ].map((feature) => (
            <article key={feature.title} className="panel p-5">
              <feature.icon className="h-5 w-5 text-primary" />
              <h2 className="mt-3 text-base font-semibold">{feature.title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{feature.text}</p>
            </article>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap gap-3">
          {WATER_STATUS_VALUES.map((status) => (
            <span
              key={status}
              className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm"
              style={{ borderColor: WATER_STATUS_META[status].colorVar }}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: WATER_STATUS_META[status].colorVar }}
              />
              {WATER_STATUS_META[status].label}
            </span>
          ))}
        </div>
      </section>
    </main>
  );
}
