# Formato del código

Hay `.prettierrc.json` desde ago-2026. Antes no había ninguno, así que
`npx prettier --write src` usaba los valores por defecto y **reescribía
archivos que nadie había tocado**: pasó dos veces en la sesión del 14-08 y
ensució los diffs de dos ramas (~28 archivos en frontend, ~85 en backend).

`printWidth: 80` es el que menos difiere del código actual (42 archivos
frente a 60 con 100). Se eligió por eso, no por preferencia.

## Hecho: la pasada de formato

Aplicada el 15-08-2026 en un commit propio y solo, sin ningún cambio de
comportamiento (`[Formato] - [Frontend] - pasada de prettier`). `tsc`, `eslint`
y `prettier --check` quedaron limpios.

A partir de acá el formato es determinista: quien ejecute `npx prettier --write`
no reescribe nada ajeno. Conviene añadir el check al CI para que no se vuelva a
ir:

```yaml
      - run: npx prettier --check src
```
