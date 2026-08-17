import { useEffect } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Waves } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ThemeToggle } from "@/components/theme-toggle";
import { useAuthForm, useSession } from "@/modules/auth/auth.controller";

export const Route = createFileRoute("/auth")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Entrar — HidroSense Monitoramento" },
      {
        name: "description",
        content: "Acesse o painel HidroSense para acompanhar os sensores ultrassônicos ESP32 em tempo real.",
      },
      { property: "og:title", content: "Entrar — HidroSense Monitoramento" },
      {
        property: "og:description",
        content: "Acesse o painel HidroSense para acompanhar os sensores ultrassônicos ESP32 em tempo real.",
      },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const { profile, loading } = useSession();
  const form = useAuthForm();

  useEffect(() => {
    if (!loading && profile) navigate({ to: "/dashboard", replace: true });
  }, [loading, profile, navigate]);

  const isSignUp = form.mode === "signup";

  return (
    <main className="grid-backdrop flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>

      <div className="panel w-full max-w-md p-8">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Waves className="h-6 w-6" />
          </span>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">HidroSense</h1>
            <p className="text-sm text-muted-foreground">
              {isSignUp ? "Crie sua conta para monitorar sensores" : "Entre para acessar seu painel"}
            </p>
          </div>
        </div>

        <form onSubmit={form.submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">E-mail</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={(e) => form.setEmail(e.target.value)}
              placeholder="voce@exemplo.com"
            />
            {form.errors["email"] && <p className="text-xs text-destructive">{form.errors["email"]}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Senha</Label>
            <Input
              id="password"
              type="password"
              autoComplete={isSignUp ? "new-password" : "current-password"}
              value={form.password}
              onChange={(e) => form.setPassword(e.target.value)}
              placeholder="••••••••"
            />
            {form.errors["password"] && <p className="text-xs text-destructive">{form.errors["password"]}</p>}
          </div>

          {isSignUp && (
            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirmar senha</Label>
              <Input
                id="confirmPassword"
                type="password"
                autoComplete="new-password"
                value={form.confirmPassword}
                onChange={(e) => form.setConfirmPassword(e.target.value)}
                placeholder="••••••••"
              />
              {form.errors["confirmPassword"] && (
                <p className="text-xs text-destructive">{form.errors["confirmPassword"]}</p>
              )}
            </div>
          )}

          <Button type="submit" className="w-full" disabled={form.submitting}>
            {form.submitting ? "Processando..." : isSignUp ? "Criar conta" : "Entrar"}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          {isSignUp ? "Já possui conta?" : "Ainda não tem conta?"}{" "}
          <button
            type="button"
            className="font-medium text-primary underline-offset-4 hover:underline"
            onClick={() => form.setMode(isSignUp ? "signin" : "signup")}
          >
            {isSignUp ? "Entrar" : "Cadastre-se"}
          </button>
        </p>
      </div>
    </main>
  );
}
