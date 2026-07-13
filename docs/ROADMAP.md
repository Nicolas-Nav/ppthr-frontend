# Hoja de ruta — Frontend PPT HR

Orden de construcción módulo por módulo (como los e2e del backend). Cada punto
respeta el sistema de diseño existente (`globals.css`: navy + emerald, fuentes
Bricolage/Hanken, animaciones `dg-*`, `.dg-shell`/`.dg-eyebrow`) y **reutiliza
lo que ya está creado** — no se inventa diseño nuevo. Convención git: igual que
el backend (`[Tipo] - [Módulo X] - tarea`, rama `Tipo/modulo-x`, merge `--no-ff`
a `desarrollo`).

## Estado actual (resumen)

| Módulo | Público / Empresa / Admin | Estado |
|---|---|---|
| Empresas — formulario público | público | ✅ `FormularioEmpresa` crea empresa + inicia diagnóstico |
| Encuesta | público | ✅ `EncuestaModulos` (gates, spn/cumplimiento/factual, progreso, guía por tamaño) |
| Resultados | público | ❌ `DashboardResultados` es stub |
| Auth / login | transversal | ❌ no existe (bloquea admin y empresa) |
| Marco Estratégico | empresa | ❌ solo `<h1>` |
| Empresas — panel | admin | ❌ `TablaEmpresas` vacía |
| Informes | admin | ❌ solo `<h1>` |
| Reportes | admin | ❌ solo `<h1>` (P3) |
| Landing / UI base | público | ⚠️ landing placeholder; `Button`/`Sidebar` sin estilo de marca |

## P0 — Encuesta (`EncuestaModulos`)

0a. ✅ **Contador de exposición a multa en Cumplimiento Legal.** En la sección de
    Cumplimiento Legal se muestra el **rango en pesos (CLP)** que sube/baja en
    vivo según se responde, fiel a `dtMultaTotal`/`fmtCLP` del HTML original:
    acumula `multaUtmMin`–`multaUtmMax` de las preguntas legales respondidas "No
    cumple" × valor UTM ($70.588), redondeado al millar. Estado vacío y estado
    con monto, con la nota "por cada trabajador afectado". El cuadro es **sticky**
    (`top-24`) para seguir visible mientras se responde, como la barra de
    progreso. Se calcula en el cliente con los datos del progreso — sin pedir
    nada nuevo al backend (`MultaExposicion` en `EncuestaModulos.tsx`).

## P1 — Cerrar el flujo público (no necesita login)

1. **Resultados del diagnóstico** (`/resultados/[id]`, `DashboardResultados`).
   - Consumir `GET /encuestas/:token` (estado + `madurezGlobalPct` + `nivelGlobal`) y los `DimensionResultado`.
   - Reutilizar `RadarDiagnostico` (ya creado) para el puntaje por dimensión, y `DimensionIcon`/`dimensiones` para el semáforo.
   - Mostrar madurez global, nivel, brechas/fortalezas y el botón de **descarga del Informe Ejecutivo** (`POST /informes/:id/descargar`, que sale del gate de pago porque el EJECUTIVO se activa solo).
   - Verificar que `EncuestaModulos.finalizar()` redirija a esta página.

2. **Landing** (`/`). Portada real con el vocabulario de marca (hoy es placeholder de 10 líneas). Reutilizar `Logo`, `.dg-shell`, `.dg-eyebrow`, animaciones `dg-rise`.

3. **UI base**: llevar `Button` y `Sidebar` del estilo zinc del starter al estilo de marca (navy/emerald), para que todo el panel use el mismo lenguaje.

## P2 — Auth (desbloquea todo lo de admin y empresa)

4. **Login + token**. Página de login (`POST /auth/login`), guardar el `accessToken` (JWT), y agregar el header `Authorization: Bearer` en `lib/api.ts`. Manejar 401 → redirigir a login.

5. **Guards de layout**. `(admin)/layout.tsx` valida rol ADMIN; `(empresa)/layout.tsx` valida sesión de empresa. Hoy ambos tienen el TODO puesto.

## P3 — Módulos con login

6. **Panel de Empresas (admin)** (`TablaEmpresas`). Listar (`GET /empresas`), ver detalle (`GET /empresas/:id` con diagnósticos/solicitudes/clienteSuite), estados (interesado / encuesta completa / incompleta — ya marcado como TODO en el componente), y las acciones `PATCH`/`DELETE` que agregamos en el backend. Botón "convertir en ClienteSuite" (`POST /clientes-suite`).

7. **Informes (admin)** (`/informes`). Listar por diagnóstico (`GET /informes/diagnostico/:id`), **activar** Hoja de Ruta / Carta Gantt (`PATCH /informes/:id/activar` — el desbloqueo pago) y **descargar** los 3 (`POST /informes/:id/descargar`).

8. **Marco Estratégico (empresa)** (`/marco-estrategico`). Portar la UI del HTML de referencia (`Marco-estrategico_v10.html`: pirámide/acordeón de 9 capas). Leer/guardar `GET/PUT /marco-estrategico/:clienteSuiteId`, botón "Revisar coherencia con IA" (`POST /marco-estrategico/revisar-ia`). Mostrar los mensajes de frecuencia de revisión (doc "Frecuencia_Revision_FODA_Marco_Estrategico"). El modelo del backend ya calza 1:1 con los campos del HTML.

## P4 — Cuando haya volumen

9. **Reportes internos (admin)** (`/reportes`). Panel agregado y anonimizado (doc "Reportes_Internos_Indicadores_Administrador"). Depende de que el backend exponga esos endpoints agregados (aún no existen).

## Deuda técnica conocida

- 3 errores de lint preexistentes (reglas nuevas del React Compiler de Next 16) en `EncuestaModulos.tsx` (`214`, `974`) y `ControlPregunta.tsx` (`222`) — el build igual pasa; limpiar al tocar ese módulo.
- Consentimiento Ley 21.719: el formulario envía `aceptoPrivacidad`/`versionPolitica` pero el backend aún no los persiste (hoy `ValidationPipe whitelist:true` los descarta). Coordinar con backend cuando se aborde.
- `lib/api.ts` no maneja auth todavía (ver P1).
- Multas sin rango (backend, diferido — el cliente confirmará montos): `parseMultaUtm`
  solo parsea `N-M`, así que la multa de valor único `"150"` (notificación de
  accidentes graves/fatales, la más alta) queda `null` y el contador la trata como
  variable en vez de sumarla. Las 6 `"variable"` sí deben quedar como `+`.
