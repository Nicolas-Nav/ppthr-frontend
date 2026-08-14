import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import security from "eslint-plugin-security";
import noUnsanitized from "eslint-plugin-no-unsanitized";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Reglas de seguridad (§6.3 del informe 14-08).
  security.configs.recommended,
  {
    plugins: { "no-unsanitized": noUnsanitized },
    rules: {
      // Marca cualquier obj[variable]: demasiado ruido para lo que aporta.
      "security/detect-object-injection": "off",
      // Estas dos son las que importan en un frontend: atrapan
      // dangerouslySetInnerHTML e innerHTML con datos que no son constantes.
      // Hoy no hay ninguno en el código y la idea es que siga así, porque la
      // CSP todavía lleva 'unsafe-inline' en script-src.
      "no-unsanitized/property": "error",
      "no-unsanitized/method": "error",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
