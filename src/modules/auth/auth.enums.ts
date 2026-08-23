export enum AuthError {
  INVALID_CREDENTIALS = "E-mail ou senha inválidos",
  ALREADY_REGISTERED = "Este e-mail já está cadastrado",
  EMAIL_NOT_CONFIRMED = "Confirme seu e-mail antes de entrar",
}

const ERROR_MAP: Record<string, AuthError> = {
  "Invalid login credentials": AuthError.INVALID_CREDENTIALS,
  "already registered": AuthError.ALREADY_REGISTERED,
  "Email not confirmed": AuthError.EMAIL_NOT_CONFIRMED,
};

export function translateAuthError(message: string): string {
  for (const [key, translated] of Object.entries(ERROR_MAP)) {
    if (message.includes(key)) return translated;
  }
  return message;
}
