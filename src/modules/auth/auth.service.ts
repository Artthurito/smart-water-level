import { supabase } from "@/integrations/supabase/client";
import type { Credentials, PublicProfile } from "./auth.schemas";

/**
 * Camada de serviço da feature Auth.
 * A sessão (JWT) é gerenciada pelo backend; aqui só guardamos uma impressão
 * digital SHA-256 do token para auditoria local — nunca o token em si.
 */

const TOKEN_FINGERPRINT_KEY = "hidro-session-fingerprint";

export async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function storeTokenFingerprint(accessToken: string | undefined) {
  if (!accessToken) return;
  const fingerprint = await sha256Hex(accessToken);
  localStorage.setItem(TOKEN_FINGERPRINT_KEY, fingerprint);
}

export function getStoredTokenFingerprint(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_FINGERPRINT_KEY);
}

export async function signIn({ email, password }: Credentials): Promise<PublicProfile> {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error(traduzErro(error.message));
  await storeTokenFingerprint(data.session?.access_token);
  return { id: data.user!.id, email: data.user!.email ?? email };
}

export async function signUp({ email, password }: Credentials): Promise<{ needsConfirmation: boolean }> {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${window.location.origin}/dashboard` },
  });
  if (error) throw new Error(traduzErro(error.message));
  await storeTokenFingerprint(data.session?.access_token);
  return { needsConfirmation: data.session === null };
}

export async function signOut() {
  localStorage.removeItem(TOKEN_FINGERPRINT_KEY);
  await supabase.auth.signOut();
}

export async function getCurrentProfile(): Promise<PublicProfile | null> {
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  return { id: data.user.id, email: data.user.email ?? "" };
}

function traduzErro(message: string): string {
  if (message.includes("Invalid login credentials")) return "E-mail ou senha inválidos";
  if (message.includes("already registered")) return "Este e-mail já está cadastrado";
  if (message.includes("Email not confirmed")) return "Confirme seu e-mail antes de entrar";
  return message;
}
