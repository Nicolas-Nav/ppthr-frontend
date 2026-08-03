// Misma regla que el backend (PasswordFuerte, ppthr-backend/src/common/validators/
// password-fuerte.decorator.ts): mínimo 8 caracteres, mayúscula, minúscula y
// número. Mantener ambos en sync si cambia la regla.
const REGEX_FUERTE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/;

export interface RequisitoPassword {
  label: string;
  cumple: boolean;
}

export function passwordRequisitos(password: string): RequisitoPassword[] {
  return [
    { label: "Al menos 8 caracteres", cumple: password.length >= 8 },
    { label: "Una mayúscula", cumple: /[A-Z]/.test(password) },
    { label: "Una minúscula", cumple: /[a-z]/.test(password) },
    { label: "Un número", cumple: /\d/.test(password) },
  ];
}

export function passwordEsValida(password: string): boolean {
  return password.length >= 8 && REGEX_FUERTE.test(password);
}
