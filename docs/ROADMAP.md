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
| Resultados | público | ✅ `DashboardResultados` fiel al HTML (nivel, brechas, multa, categorías, planes) |
| Auth / login | transversal | ✅ login JWT + guards de rol (`/login`, `AuthGuard`, token en localStorage) |
| Marco Estratégico | libre + cliente | ✅ embudo 9 capas con **paridad HTML** (validadores en vivo, chips de palabras, buscador, ejemplos ordenados por rubro, encadenamiento obj→estr→inic→kpi, botón "Siguiente capa", "Ayúdame a construirla" en todos los campos) + resumen/declaración con revisión IA; exporta Word/PDF/.txt/.json. **Conectado al ClienteSuite** cuando el cliente entra logueado (carga/guarda por `clienteSuiteId`, prellena la empresa read-only); la página pública libre sigue por token. Carga robusta (no sobrescribe si falla) |
| Suite Cliente (empresa) | empresa | ✅ `SuiteTopbar` + `SidebarSuite` (acordeón de 8 dimensiones, módulos en vista previa) + `RielSuite` + `/portada`. Login EMPRESA entra a `/portada`. **Marco, Diagnóstico e Informes conectados a la cuenta:** `/mi-diagnostico` (resumen de madurez + link a resultados, o **crear diagnóstico** si no hay) y `/mis-informes` (lista con descarga). Resto de módulos "Próximamente" |
| Empresas — panel | admin | ✅ `TablaEmpresas` (lista) + `DetalleEmpresa` (`/empresas/[id]`): ficha, indicadores (madurez, conversión), diagnósticos, solicitudes y acciones (editar / convertir a ClienteSuite / eliminar) |
| Reportes internos agregados | admin | ✅ **Familias A, B y F completas** (`PanelReportes` + `GET /reportes/resumen`, anonimizado): Cartera (nº, tamaño, sector, rubro, región, servicios), Madurez (global, por nivel, por dimensión, por sector/tamaño, evolución en el tiempo) y Conversión (finalización, % a servicio, ingresos UF). Faltan C/D/E/G (brechas, benchmarking, cumplimiento agregado, uso → volumen/instrumentación) y MRR/retención (→ facturación recurrente) |
| Informes | admin | ⚠️ `PanelInformes`: generar/activar/descargar los 3 por diagnóstico (entrada desde Empresas) |
| Correos (backend) | transversal | ✅ 3 correos con plantilla HTML de marca (empresa nueva → admin, link de continuación y encuesta completada → cliente); SMTP Gmail configurado y probado (falta remitente `@ppthr.cl` para prod) |
| Seguridad (backend) | transversal | ✅ SEG-02/03/04/06 del MVP: JWT_SECRET obligatorio, helmet+HSTS, auditoría append-only, retención documentada. **Rate limiting** (`@nestjs/throttler`): global 100/min por IP + estricto en login (10/min), revisar-ia (5/min, costo de IA) y crear empresa (5/min). Inyección SQL cubierta por Prisma (sin queries raw). SEG-01/05 diferidos (aún no hay datos de trabajadores); respaldos+región Chile = decisión de infra |
| UI base | admin | ✅ `Sidebar` navy de marca + encabezados; queda `ui/Button` del starter (sin uso activo) |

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

1. ✅ **Resultados del diagnóstico** (`/resultados/[id]`, `DashboardResultados`).
   - Consume `GET /encuestas/:token` (estado + `madurezGlobalPct` + `nivelGlobal` + `DimensionResultado`) y `GET /encuestas/:token/progreso` (para chips implementados/en desarrollo/brechas, top brechas y multa — computados en el cliente como `globalScore`/`scoreOf`/`dtMultaTotal` del HTML).
   - Bloques fieles al HTML: dona + nivel (HRBP), barras de los 5 niveles con "TÚ", acordeón de niveles, top brechas prioritarias, madurez por categoría (semáforo), exposición a multas, Fortalezas y Brechas, y la sección "Del diagnóstico a la solución" (planes Gratis / 1 UF / 5 UF).
   - **El Informe Ejecutivo se entrega por CORREO** (como el HTML), no hay botón de descarga → esto elimina el bloqueo del `JwtAuthGuard` de `/informes`.
   - Si el diagnóstico no está `COMPLETADO`, redirige a `/encuesta/:token`.
   - Pendiente backend (P3): endpoint **público** para crear `Solicitud` desde los botones "Solicitar plan"/"Quiero acompañamiento" (hoy `solicitudes` es solo ADMIN → los botones muestran confirmación local).
   - ✅ Backend: `finalizar` ahora **valida completitud** — rechaza (400 con `faltan`/`porDimension`) si quedan preguntas visibles sin responder (defensa en profundidad, ya no depende solo del candado del front).

2. ✅ **`/` → `/diagnostico`**. No hay landing: el punto de entrada del flujo es `/diagnostico`. La raíz redirige ahí con `redirect()` en `(public)/page.tsx`.

3. **UI base (cuando toquemos admin)**: llevar `Button` y `Sidebar` del estilo zinc del starter al estilo de marca (navy/emerald). Solo se ven en `(admin)/layout.tsx`, así que puede esperar a la fase admin (P2/P3).

## P2 — Auth (desbloquea todo lo de admin y empresa) ✅

4. ✅ **Login + token**. Página `/login` (`POST /auth/login`) guarda el `accessToken` (JWT) en localStorage (`lib/auth.ts`); `lib/api.ts` manda `Authorization: Bearer` y en 401 borra el token y redirige a `/login`. Redirige por rol tras entrar (ADMIN → `/empresas`, EMPRESA → `/marco-estrategico`).

5. ✅ **Guards de layout**. `AuthGuard` (client) exige el rol: `(admin)/layout.tsx` = ADMIN, `(empresa)/layout.tsx` = EMPRESA; sin sesión o rol distinto → `/login`. Botón "Cerrar sesión" en el Sidebar.

- Pendiente (endurecer): la sesión es client-side (localStorage); si se quiere guard sin "flash" o SSR, migrar el token a cookie + middleware. La seguridad real ya la hace el backend (verifica la firma del JWT en cada request).

## P3 — Módulos con login

6. **Panel de Empresas (admin)** (`TablaEmpresas`). Listar (`GET /empresas`), ver detalle (`GET /empresas/:id` con diagnósticos/solicitudes/clienteSuite), estados (interesado / encuesta completa / incompleta — ya marcado como TODO en el componente), y las acciones `PATCH`/`DELETE` que agregamos en el backend. Botón "convertir en ClienteSuite" (`POST /clientes-suite`).

7. **Informes (admin)** (`/informes`). Listar por diagnóstico (`GET /informes/diagnostico/:id`), **activar** Hoja de Ruta / Carta Gantt (`PATCH /informes/:id/activar` — el desbloqueo pago) y **descargar** los 3 (`POST /informes/:id/descargar`).

8. ✅ **Marco Estratégico** (`/marco-estrategico`) — **página libre (sin login)**, no bajo `(empresa)`. Porté el HTML de referencia (`Marco-estrategico_v10.html`) como embudo/acordeón de 9 capas: se rellenan las capas y "Ver mi Marco completo →" arma la declaración (vista resumen). El resumen trae alertas de coherencia (cliente), botón "Revisar con IA" (`POST /marco-estrategico/revisar-ia`) y exportar (.txt / .json / imprimir / PDF). Persiste el borrador en el backend por token de navegador (`GET/PUT /marco-estrategico/libre/:token`, tabla `marco_libre`) sin login.
   - Pendiente: **conectar** ese borrador libre al `MarcoEstrategico` real (1:1 con ClienteSuite) cuando el cliente tenga cuenta, y un "Ya lo tengo — cargarlo" para pegar/importar un marco existente.

## P4 — Cuando haya volumen

9. **Reportes internos (admin)** (`/reportes`). Panel agregado y anonimizado (doc "Reportes_Internos_Indicadores_Administrador"). Depende de que el backend exponga esos endpoints agregados (aún no existen).

## Seguridad — Ley 21.719 (spec del cliente, SEG-01…06)

Requisitos de seguridad para la certificación (entra en vigencia dic-2026). Lo del MVP ya está implementado y verificado; el resto se difiere con justificación.

- ✅ **SEG-03** Control de acceso y aislamiento multi-tenant — ya existía (JWT + `RolesGuard`, `clienteSuiteId` desde la sesión).
- ✅ **SEG-06 (parcial)** Transporte: `helmet` + **HSTS** y redirect a HTTPS en producción (`main.ts`). Verificado con el header `Strict-Transport-Security`.
- ✅ **JWT_SECRET obligatorio**: el backend no arranca si falta (`jwt.strategy.ts` y `auth.module.ts`), en vez de usar `changeme`.
- ✅ **SEG-02** Auditoría: tabla `registro_auditoria` **append-only** (`REVOKE UPDATE/DELETE`) + interceptor global con `@Auditoria(accion, recurso)` en empresas, clientes-suite, usuarios, informes (`EXPORTAR`) y marco. Registra usuario, tenant, acción, recurso, id e IP.
- ✅ **SEG-04** Minimización: consentimiento persistido (ver arriba) + plazos de conservación en `ppthr-backend/docs/retencion-datos.md`.
- ⏳ **SEG-01** Cifrado de columna (RUT, remuneración, salud, tests) y ⏳ **SEG-05** Confidencialidad estructural: **diferidos** — el MVP todavía no guarda datos individuales de trabajadores; se diseñan **antes** de crear esas tablas.
- 🔲 **Pendientes NO de código (decisión de Pato/infra):** respaldos cifrados con restauración probada, y **alojar los datos en Chile** (verificar región de Aiven o migrar a un proveedor con datacenter en Chile). El `REVOKE` es la base del append-only; la inviolabilidad real requiere un **rol de BD restringido** para la app.

## Deuda técnica conocida

- ✅ Lints del React Compiler de Next 16 limpiados (memoización no preservable, comillas sin escapar, mutación de variable en render, `setState` en efecto) en `EncuestaModulos`, `ControlPregunta`, `AuthGuard` y `PanelInformes`. `npm run lint` pasa sin errores.
- ✅ Consentimiento Ley 21.719: el backend ya **persiste** `aceptoPrivacidad` + `versionPolitica` + `fechaConsentimiento` (estampada en el servidor) en `Empresa`, y **exige** la aceptación (`@Equals(true)` → 400 sin ella). El formulario ya los enviaba.
- ✅ `lib/api.ts` ya maneja auth: agrega `Authorization: Bearer`, en 401 borra el token y redirige a `/login`, y expone el mensaje de error del backend.
- Multas sin rango (backend, diferido — el cliente confirmará montos): `parseMultaUtm`
  solo parsea `N-M`, así que la multa de valor único `"150"` (notificación de
  accidentes graves/fatales, la más alta) queda `null` y el contador la trata como
  variable en vez de sumarla. Las 6 `"variable"` sí deben quedar como `+`.
