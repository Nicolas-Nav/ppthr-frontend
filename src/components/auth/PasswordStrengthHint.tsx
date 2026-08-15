import { passwordRequisitos } from "@/lib/password";

// Checklist en vivo de los requisitos de contraseña — solo donde se define
// una contraseña nueva (activar cuenta, restablecer), no en login.
export function PasswordStrengthHint({ password }: { password: string }) {
  const requisitos = passwordRequisitos(password);
  return (
    <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1">
      {requisitos.map((r) => (
        <li
          key={r.label}
          className={`flex items-center gap-1.5 text-[12px] transition-colors ${
            r.cumple ? "text-emerald-600" : "text-muted"
          }`}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            className="h-3.5 w-3.5 shrink-0"
            aria-hidden="true"
          >
            {r.cumple ? (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="m4.5 12.75 6 6 9-13.5"
              />
            ) : (
              <circle cx="12" cy="12" r="8" strokeWidth={1.5} />
            )}
          </svg>
          {r.label}
        </li>
      ))}
    </ul>
  );
}
