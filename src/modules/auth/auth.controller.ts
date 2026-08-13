import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import type { PublicProfile } from "./auth.schemas";
import { credentialsSchema, signUpSchema } from "./auth.schemas";
import * as authService from "./auth.service";

/** Controller da feature Auth: orquestra formulários, sessão e navegação. */

export function useSession() {
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      setProfile(session?.user ? { id: session.user.id, email: session.user.email ?? "" } : null);
      setLoading(false);
    });

    supabase.auth.getSession().then(({ data }) => {
      setProfile(data.session?.user ? { id: data.session.user.id, email: data.session.user.email ?? "" } : null);
      setLoading(false);
    });

    return () => subscription.subscription.unsubscribe();
  }, []);

  return { profile, loading };
}

export function useAuthForm() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setErrors({});

    const parsed =
      mode === "signin"
        ? credentialsSchema.safeParse({ email, password })
        : signUpSchema.safeParse({ email, password, confirmPassword });

    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] = issue.message;
      setErrors(fieldErrors);
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "signin") {
        await authService.signIn({ email, password });
        await queryClient.invalidateQueries();
        toast.success("Bem-vindo de volta!");
        navigate({ to: "/dashboard" });
      } else {
        const { needsConfirmation } = await authService.signUp({ email, password });
        if (needsConfirmation) {
          toast.success("Cadastro criado! Confirme seu e-mail para entrar.");
          setMode("signin");
        } else {
          toast.success("Conta criada com sucesso!");
          navigate({ to: "/dashboard" });
        }
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível autenticar");
    } finally {
      setSubmitting(false);
    }
  }

  return {
    mode,
    setMode,
    email,
    setEmail,
    password,
    setPassword,
    confirmPassword,
    setConfirmPassword,
    errors,
    submitting,
    submit,
  };
}

export function useSignOut() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await authService.signOut();
    navigate({ to: "/auth", replace: true });
  };
}
