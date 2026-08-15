# Formato del código

Hay `.prettierrc.json` desde ago-2026. Antes no había ninguno, así que
`npx prettier --write src` usaba los valores por defecto y **reescribía
archivos que nadie había tocado**: pasó dos veces en la sesión del 14-08 y
ensució los diffs de dos ramas (~28 archivos en frontend, ~85 en backend).

`printWidth: 80` es el que menos difiere del código actual (42 archivos
frente a 60 con 100). Se eligió por eso, no por preferencia.

## Pendiente: una pasada de formato

El código **todavía no está formateado** con esta configuración: quedan esos
42 archivos. Se dejó a propósito para no meter ruido de formato en las ramas
de seguridad.

Cuando haya un momento tranquilo, en un commit **propio y solo, sin ningún
cambio de comportamiento**:

```bash
npx prettier --write src
```

A partir de ahí, `--check` se puede añadir al CI y el formato deja de ser un
tema.
