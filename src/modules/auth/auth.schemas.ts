import { z } from "zod";

export const credentialsSchema = z.object({
  email: z.string().email("Informe um e-mail válido"),
  password: z.string().min(6, "A senha precisa de ao menos 6 caracteres"),
});

export type Credentials = z.infer<typeof credentialsSchema>;

export const signUpSchema = credentialsSchema
  .extend({ confirmPassword: z.string() })
  .refine((data) => data.password === data.confirmPassword, {
    message: "As senhas não conferem",
    path: ["confirmPassword"],
  });

export type SignUpInput = z.infer<typeof signUpSchema>;

/** Perfil público — nunca expõe token, hash ou chaves. */
export interface PublicProfile {
  id: string;
  email: string;
}
