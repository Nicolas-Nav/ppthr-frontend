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
| Empresas — formulario público | público | ✅ `FormularioEmpresa` crea empresa + inicia diagnóstico. Sector/Área/Industria como `SelectConOtro` (opción **"Otro"** → input); el valor nuevo lo normaliza el backend (`catalogos`) y queda en la empresa. Rubro texto libre |
| Encuesta | público | ✅ `EncuestaModulos` (gates, spn/cumplimiento/factual, progreso, guía por tamaño). Botón por módulo **siempre habilitado**: si falta responder, lleva a la 1ª pregunta pendiente con **resaltado animado**; si completo, avanza; en el último, **finaliza** cuando toda la encuesta está lista |
| Resultados | público | ✅ `DashboardResultados` fiel al HTML (nivel, brechas, multa, categorías, planes) + **sidebar** (Inicio, Guía por tamaño inline, 8 categorías), botón **Descargar Informe Ejecutivo** (público por token) y contacto |
| Auth / login | transversal | ✅ login JWT + guards de rol (`/login`, `AuthGuard`, token en localStorage), **ojito** mostrar/ocultar contraseña (`PasswordInput`) y **recuperar contraseña** (`/recuperar` → `/restablecer/[token]`, checklist de fuerza en vivo, mismo mecanismo de token de un solo uso que la invitación) |
| Marco Estratégico | solo Suite | ✅ embudo 9 capas con **paridad HTML** (validadores en vivo, chips de palabras, buscador, ejemplos por rubro, encadenamiento obj→estr→inic→kpi, "Siguiente capa", "Ayúdame a construirla") + resumen/declaración con alertas de coherencia locales; exporta Word/PDF/.txt/.json. **Solo para Cliente Suite con sesión** (todo el controller exige login): carga/guarda por `clienteSuiteId`, prellena la empresa read-only. Se retiró el **modo libre** (endpoints + tabla `marco_libre`) y el botón de **revisión con IA**. Carga robusta (no sobrescribe si falla) |
| Suite Cliente (empresa) | empresa | ✅ `SuiteTopbar` (nombre real de la empresa desde la cuenta) + `SidebarSuite` + `RielSuite` + `/portada`. **Marco, Diagnóstico e Informes conectados:** `/mi-diagnostico` (madurez + link a resultados, o **crear diagnóstico**) y `/mis-informes` (**A3**: muestra los 3 informes; Hoja de Ruta y Gantt como **vitrina bloqueada** con botón **Solicitar plan**; Ejecutivo descargable). Resto de módulos "Próximamente" |
| Cuenta por invitación (A2) | admin → empresa | ✅ Botón "Enviar invitación" en `DetalleEmpresa` → correo con link → el cliente define su clave en `/activar/[token]` (backend: `Usuario.passwordHash` opcional + token; login rechaza cuenta no activada). Verificado e2e |
| Empresas — panel | admin | ✅ `TablaEmpresas` (lista) + `DetalleEmpresa` (`/empresas/[id]`): ficha, indicadores, diagnósticos, solicitudes y acciones (editar / convertir a ClienteSuite / **enviar invitación** / eliminar) |
| Reportes internos agregados | admin | ✅ **Familias A–G + MRR** (`PanelReportes` + `GET /reportes/resumen`, anonimizado, cache 60s), **rediseñado** con gráficos variados en SVG (dona, columnas, gauge, línea+área, rango de percentiles con eje, embudo comercial), paleta emerald→navy y **descripción por dato del doc interno**. Fixes de datos: embudo de conversión **por empresa** (antes daba >100%), diagnósticos nacen **`INICIADO`** (el abandono ahora funciona) y `completadoEn` mide el tiempo del diagnóstico |
| Informes | admin + empresa | ✅ **Los 3 informes fieles al entregable real de Patricio (v2):** Ejecutivo (PDF, con foto+trayectoria del fundador, pasos a seguir, contexto de mercado, "¿cómo avanzamos?"), Hoja de Ruta (PPTX, 8 slides **SMART** + mapa de calor + método 6R), Carta Gantt (XLSX, **2 hojas**: Cuadro de Mando con fórmulas + tabla con paso a paso, Estado/%Avance y cronograma). **Se generan/descargan desde la ficha de la empresa** (`InformesEmpresa`, ya no hay menú "Informes"): empresa normal ve solo el Ejecutivo (gratis), Cliente Suite ve los 3. Generar/Regenerar pide **confirmación** y todo da **toast**. La IA se llama **1 vez al generar**; descargar es gratis |
| UX / feedback | transversal | ✅ **Toasts de marca** (`ToastProvider`/`useToast`, navy/emerald/rose) en invitación, convertir, eliminar, guardar, solicitudes, activación e informes · **`ConfirmDialog`** de marca (reemplaza el `window.confirm`) para convertir/eliminar/generar · botón "Ver ficha" en la tabla de empresas · helper `lib/descargarArchivo` (descarga DRY) |
| Solicitar plan (A1) | público + empresa | ✅ `POST /solicitudes/publica` (token del diagnóstico como credencial, monto fijo por servicio, correo al admin, rate-limit 5/min). Botones cableados en Resultados y en Mis Informes. **Precios (A4):** Plan de acción 1 UF (incluye Hoja de Ruta + Gantt), Acompañamiento 4 UF/mes |
| Correos (backend) | transversal | ✅ correos con plantilla HTML de marca (empresa nueva, link de continuación, encuesta completada, invitación de cuenta, aviso de solicitud). El de **encuesta completada** lleva el **Informe Ejecutivo en PDF adjunto** + botón "Ir a mis resultados"; además el Ejecutivo se descarga desde Resultados vía `GET /encuestas/:token/informe-ejecutivo` (público por token). SMTP Gmail probado. **Destino decidido: contacto@ppthr.cl** (remitente propio con Google Workspace = pendiente) |
| Seguridad (backend) | transversal | ✅ SEG-02/03/04/06 del MVP + **rate limiting** (`@nestjs/throttler`): global 100/min, login 10/min, crear empresa/solicitud 5/min. El **flujo de responder la encuesta va exento** (`@SkipThrottle`, protegido por token) — antes se cortaba con 429 a mitad de las ~194 preguntas. Inyección SQL cubierta por Prisma. **Cerrado el `POST /encuestas/iniciar` público** (recibía `?empresaId=N` sin credencial: permitía crear diagnósticos a nombre de empresas ajenas y dispararles el correo del link). SEG-01/05 diferidos; respaldos+región Chile = infra |
| UI base | admin | ✅ `Sidebar` navy de marca + encabezados; queda `ui/Button` del starter (sin uso activo) |

## Cómo vamos y qué sigue

**Cómo vamos (jul-2026):** el flujo completo está cerrado punta a punta —captación → diagnóstico → resultados → solicitud → cuenta por invitación → Suite del cliente— y los **3 informes** quedaron fieles a los entregables reales de Patricio. Las 4 decisiones de producto de Patricio (A1 solicitar, A2 cuenta, A3 informes, A4 precios) están implementadas y verificadas con e2e. Últimas rondas: **informes movidos a la ficha**, **toasts + ConfirmDialog** de marca, **cache** de preguntas/reportes, limpieza de deuda técnica (descarga DRY, borrado de `/informes` huérfano, split de renderers), **Marco solo-Suite** (sin modo libre ni revisión IA), **DS 44** condicional en el Ejecutivo, **Reportes C/D/E/G + MRR**, y fix de `parseMultaUtm` (multa de valor único). **Suite e2e: 8/8 · 59 tests verdes.** Últimos cierres: **Reportes-G completo** (abandono + aperturas por módulo) y la **infraestructura GCP como código** (`ppthr-backend/infra/`: Dockerfiles verificados + Terraform Santiago + runbook con 3 versiones de precio). Ronda más reciente: **catálogos "Otro"** con normalización en el formulario; **navegación por módulos** en la encuesta (siguiente/pendiente con resaltado + finalizar en el último); **Resultados con sidebar** (Guía por tamaño inline) y **botón de descarga** del Ejecutivo; el **Informe Ejecutivo se envía por correo con el PDF adjunto** + botón a resultados y descarga pública por token; **rediseño del panel de reportes** (gráficos variados + paleta + descripciones del doc); y fixes de datos de reportes (**embudo por empresa**, estado **`INICIADO`**, `completadoEn`).

**Ronda más reciente (10-ago) — cambios pedidos por Patricio tras probar el diagnóstico:** (1) **"Parcial" y "No aplica" dejaron de ser lo mismo.** Eran el mismo valor `NA` (excluido de todo), así que "Parcial" no sumaba multa. Ahora hay un valor `PARCIAL` propio: cuenta como brecha y **suma multa igual que "No cumple"**; y `NA` **no penaliza y suma como cumple** en el %. Qué pregunta muestra cuál lo define `Pregunta.permiteNoAplica` en la BD (no una lista de textos en el front): 12 preguntas llevan "No aplica" (tamaño de empresa, trabajadoras, teletrabajo, subcontratación, remuneración variable, Ley de Inclusión). (2) **Relaciones Laborales**: "¿La empresa monitorea el clima de relaciones laborales?" pasa de escala 1-5 a Sí/Parcial/No. (3) **Se quitó la cantidad de preguntas** de toda la encuesta (la tarjeta "Respondidas 0/137"); el avance se sigue viendo con las barras y el %. (4) **"Lleva tu diagnóstico al siguiente nivel" bajó al final** de Resultados, sobre "¿Qué sigue ahora?", también en la vista pública (antes solo en la Suite). (5) **Porcentajes sin decimales en todos lados** (el informe mostraba "60.00%"), incluidos los que se le mandan a Claude, para que no los escriba con decimales en la narrativa. (6) **Pantalla de carga al finalizar**: las 4 etapas pasaban en 3,6s y quedaba un minuto congelada en "Preparando tu informe…"; ahora las etapas se reparten a lo largo de todo el minuto y dice explícitamente que puede tardar hasta un minuto. El tope de espera del informe subió de 80s a 150s (los 80s se calibraron con `max_tokens` en 4000, que cortaba el informe; ahora son 16000 y tarda más).

**Ronda anterior (3-ago):** **Contraseña fuerte + recuperar contraseña + ojito.** Ninguna regla exigía mayúscula/minúscula/número (solo 8 caracteres), y no existía forma de recuperar el acceso si un cliente EMPRESA o el ADMIN olvidaban su contraseña. Nuevo decorator compartido `@PasswordFuerte` en el backend (8+, mayúscula, minúscula, número) aplicado a crear/activar/restablecer. "Recuperar contraseña" clona el mecanismo de la invitación de cuenta: `Usuario.tokenReset`/`tokenResetExpira` (token de un solo uso, vence en 1h), `/recuperar` (pide el correo, siempre el mismo mensaje de éxito exista o no la cuenta) → correo con botón → `/restablecer/[token]` (clon de `ActivarCuenta`). Nuevo `PasswordInput` reusable con el ojito (mostrar/ocultar) y `PasswordStrengthHint` (checklist en vivo) aplicados en login, activar y restablecer. Test e2e nuevo cubre el ciclo completo.

**Ronda anterior (1-ago, parte 3):** (1) **Drift de migraciones resuelto** — se reconstruyó en SQL lo que quedó aplicado en Aiven vía `db push` sin migración (retiro de "Marco libre", `completadoEn`, cuenta por invitación, `EventoUso`, avisos de retención) en dos migraciones y se marcaron `applied` con `prisma migrate resolve` (sin re-ejecutarlas). `prisma migrate dev` vuelve a decir "Already in sync". (2) Confirmado que `JWT_SECRET` en el `.env` local ya es un valor real (no `changeme`). (3) `RETENCION_BORRADO_AUTOMATICO` queda pendiente de activar recién cuando exista un ambiente de producción real.

**Ronda anterior (1-ago, parte 2):** (1) **Retención automática implementada** — `RetencionService` (cron diario, `@nestjs/schedule`): calcula el último contacto de cada lead sin `ClienteSuite`, manda avisos a 30/14/7/1 día antes de cumplir 24 meses sin actividad (`Empresa.avisoBorradoXEn` evita duplicados) y borra en cascada (transacción + registro en auditoría). **Apagado por defecto** (`RETENCION_BORRADO_AUTOMATICO`) hasta que el equipo lo active en producción. (2) Confirmado que `ADMIN_EMAIL`/`SMTP_*` **ya están configurados** apuntando a `contacto@ppthr.cl` (`mail.ppthr.cl`) en el `.env` local. (3) **Alerta de infra (resuelta arriba):** `prisma migrate dev` detectaba drift entre el historial de migraciones y la base real de Aiven y pedía resetear la base completa (no se ejecutó).

**Última ronda (1-ago, parte 1):** (1) **UTM en vivo** — nuevo módulo `configuracion` en el backend: consulta `mindicador.cl` (caché 12h) en vez del `70588` fijo en el código; `GET /configuracion/utm` público (encuesta, resultados) y `POST /configuracion/utm/refrescar` (ADMIN); nueva página `/configuracion` en el panel admin para ver el valor y forzar el refresco. (2) **Correo de nueva empresa mejorado** — `avisoFormularioCompletado` ahora trae la ficha completa (razón social, RUT, contacto, correo, teléfono, tamaño, trabajadores, sector, rubro, fecha) en una tabla con el diseño de marca (antes era una línea genérica sin estilo), con botón a la ficha en el panel. (3) **Retención (Ley 21.719)**: Patricio confirmó **borrado automático**, con avisos al titular a 30, 14, 7 y 1 día antes (falta implementar el job y los envíos). (4) Se confirmó que `contacto@ppthr.cl` **ya es un buzón real** (webmail cPanel de hplus.cl, no Google Workspace) al que ya llegan avisos del Motor anterior; falta apuntar `ADMIN_EMAIL`/`SMTP_*` de este backend ahí.

**Ronda anterior (31-jul):** (1) **Rediseño de toda la vista Suite** — `SuiteTopbar`/`SidebarSuite` (dimensiones, navy con degradado)/`RielSuite`, íconos SVG propios (`IconoSuite`), portada con hero + accesos, y los **nombres reales de los 8 módulos** (todos "Próximamente"). (2) **`/mis-informes` rediseñado** + **descarga auto-servicio del Ejecutivo**: si falta, el cliente lo genera con `POST /informes/ejecutivo/:diagnosticoId` (JWT, valida propiedad + COMPLETADO). (3) **`/mi-diagnostico` embebe el dashboard completo de resultados** (nuevo prop `embebido` en `DashboardResultados`, sin el cromo público) y reordena las secciones (% primero, "Lleva tu diagnóstico" antes de "¿Qué sigue ahora?"). (4) **Eliminados los guiones largos "—"** de todo el texto visible, de los informes y de los prompts (regla en `claude.prompts.ts` para no generarlos). (5) **Marco Estratégico**: catálogo de sugerencias **restaurado a la paridad de `Marco-estrategico_v10.html`** (estaba recortado; el rubro solo marca/ordena, nunca filtra), abre en **vista resumen** si ya está completo, fix del **nombre de archivo** descargado (`/s+/` → `/\s+/`) y botón **Word igual al de PDF**. (6) **Reportes**: "Tiempo promedio del diagnóstico" en **formato legible** (min/h/días) y sobre **solo diagnósticos terminados**. (7) **Resultados**: al ir a una categoría desde el menú, el header sticky ya no tapa el título ni el %; **HTML embebido en el texto de una pregunta** (compensaciones P25/P50/P75) limpiado en encuesta, resultados, informes y panel admin (`lib/pregunta.ts` / `common/texto-pregunta.ts`). (8) **Rediseño profesional del PPTX (Hoja de Ruta)** manteniendo contenido y colores: cards redondeadas con sombra, badges circulares, acentos mint, timeline con puntos, tablas con zebra. (9) Limpieza de lint (`useSyncExternalStore` para la sesión, reset de paginación ajustado en render) + dependencia `jspdf`/`jspdf-autotable` para el PDF del Marco. Se agregó una **utilidad de regeneración de demos** que reusa el `contenidoJson` guardado + los renderers actuales (sin llamar a la IA), en `informes-demo/`.

**Qué sigue (orden sugerido):**

1. ✅ **Config del correo** — `ADMIN_EMAIL`/`SMTP_*` ya apuntan a `contacto@ppthr.cl` (webmail cPanel de hplus.cl). Verificar que no queden avisos duplicados si el Motor anterior le sigue mandando al mismo buzón.
2. ✅ **Retención (Ley 21.719)** — implementada (borrado automático 24m + avisos 30/14/7/1 día), apagada por defecto (`RETENCION_BORRADO_AUTOMATICO`). Se activa recién cuando exista un ambiente de producción real.
3. ✅ **Drift de migraciones de Prisma** — reconciliado con dos migraciones marcadas `applied` (ver detalle arriba). `prisma migrate dev` vuelve a funcionar normal.
4. ✅ **`JWT_SECRET` real** — ya está puesto en el `.env` local.
5. ✅ **`CLAUDE_API_KEY`** — la key en `.env` ya es real y está funcionando (verificado generando un Informe Ejecutivo real de punta a punta).
6. ✅ **Infra a Chile — desplegada (2026-08-07)** en `ppt-hr-mvp`/`southamerica-west1`: Cloud SQL + Cloud Run backend/frontend + secretos, BD migrada desde Aiven (194 preguntas + 2 admins, sin datos de prueba), imágenes reales desplegadas y verificadas de punta a punta (arranque, lectura y escritura reales). Backups automáticos de Google (Cloud SQL). **URL: `https://ppthr-frontend-trdawiuf7q-tl.a.run.app`** (la alternativa `*-489628653214...run.app` del mismo servicio también funciona: `CORS_ORIGIN` ahora acepta varios orígenes separados por coma, así no importa cuál de las dos URLs de Cloud Run use quien entre). `ppthr-backend/infra/redeploy.sh` sube infra + imágenes en un solo comando para los próximos cambios. Dominios propios quedan pendientes (fuera de alcance por ahora).
7. **Revisión de Patricio** — falta su visto bueno antes de pasar a la fase de producción. Ya tiene URL real para probar.
8. **Opcionales / menores** — sesión en **cookie httpOnly + middleware** (guard SSR sin "flash", más resistente a XSS).
9. ✅ **Cumplimiento Legal — "Parcial" vs "No aplica"** (Patricio, 10-ago-2026) — ya **no** son lo mismo: `PARCIAL` suma multa y es brecha (igual que "No cumple"); `NA` no penaliza y suma como cumple. Lo define `Pregunta.permiteNoAplica` (12 preguntas llevan "No aplica"). La pregunta 56 (equidad salarial) sí va junto al gate de la 19 (RIOHS).
10. ✅ **"Rehacer diagnóstico"** — conectado al JSX en la Suite (`/mi-diagnostico`, al final de "¿Qué sigue ahora?"). Usa `POST /encuestas/:token/rehacer`; crea un diagnóstico nuevo y el anterior queda de histórico. En la vista pública no aparece.
11. ✅ **Pantalla de carga al finalizar** — `FinalizandoOverlay` con etapas + barra de progreso, y `esperarInforme()` pollea el Informe Ejecutivo en segundo plano (tope 80s) antes de navegar a Resultados, para que la descarga funcione al primer intento.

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
   - Bloques fieles al HTML: dona + nivel (HRBP), barras de los 5 niveles con "TÚ", acordeón de niveles, top brechas prioritarias, madurez por categoría (semáforo), exposición a multas, Fortalezas y Brechas, y la sección "Del diagnóstico a la solución" (planes **Gratis / 1 UF / 4 UF**).
   - **El Informe Ejecutivo se entrega por CORREO** (como el HTML), no hay botón de descarga → esto elimina el bloqueo del `JwtAuthGuard` de `/informes`.
   - Si el diagnóstico no está `COMPLETADO`, redirige a `/encuesta/:token`.
   - ✅ **A1 resuelto**: los botones "Solicitar plan"/"Quiero acompañamiento" crean la solicitud real (`POST /solicitudes/publica`, público con el token del diagnóstico); cada tarjeta recuerda su confirmación por separado.
   - ✅ Backend: `finalizar` ahora **valida completitud** — rechaza (400 con `faltan`/`porDimension`) si quedan preguntas visibles sin responder (defensa en profundidad, ya no depende solo del candado del front).

2. ✅ **`/` → `/diagnostico`**. No hay landing: el punto de entrada del flujo es `/diagnostico`. La raíz redirige ahí con `redirect()` en `(public)/page.tsx`.

3. **UI base (cuando toquemos admin)**: llevar `Button` y `Sidebar` del estilo zinc del starter al estilo de marca (navy/emerald). Solo se ven en `(admin)/layout.tsx`, así que puede esperar a la fase admin (P2/P3).

## P2 — Auth (desbloquea todo lo de admin y empresa) ✅

4. ✅ **Login + token**. Página `/login` (`POST /auth/login`) guarda el `accessToken` (JWT) en localStorage (`lib/auth.ts`); `lib/api.ts` manda `Authorization: Bearer` y en 401 borra el token y redirige a `/login`. Redirige por rol tras entrar (ADMIN → `/empresas`, EMPRESA → `/portada`).

5. ✅ **Guards de layout**. `AuthGuard` (client) exige el rol: `(admin)/layout.tsx` = ADMIN, `(empresa)/layout.tsx` = EMPRESA; sin sesión o rol distinto → `/login`. Botón "Cerrar sesión" en el Sidebar.

- Pendiente (endurecer): la sesión es client-side (localStorage); si se quiere guard sin "flash" o SSR, migrar el token a cookie + middleware. La seguridad real ya la hace el backend (verifica la firma del JWT en cada request).

## P3 — Módulos con login

6. ✅ **Panel de Empresas (admin)** (`TablaEmpresas` + `DetalleEmpresa`). Listar (`GET /empresas`), ver detalle (`GET /empresas/:id` con diagnósticos/solicitudes/clienteSuite), estados, acciones `PATCH`/`DELETE` y botón "convertir en ClienteSuite" (`POST /clientes-suite`).

7. ✅ **Informes (admin)** — **se generan/activan/descargan desde la ficha de la empresa** (`InformesEmpresa` dentro de `/empresas/[id]`; **ya no hay ruta `/informes`**). Listar por diagnóstico (`GET /informes/diagnostico/:id`), **activar** Hoja de Ruta / Carta Gantt (`PATCH /informes/:id/activar`) y **descargar** (`POST /informes/:id/descargar`).

8. ✅ **Marco Estratégico** (`/marco` en la Suite, **solo con login**). Embudo/acordeón de 9 capas (porteado de `Marco-estrategico_v10.html`); "Ver mi Marco completo →" arma la declaración (vista resumen) con alertas de coherencia locales y exportar (.txt / .json / imprimir / PDF). Carga/guarda por `clienteSuiteId` (1:1 con ClienteSuite). Se **retiró** el modo libre por token (`marco_libre`) y el botón de revisión con IA.

## P4 — Cuando haya volumen

9. ✅ **Reportes internos (admin)** (`/reportes`). Panel agregado y anonimizado (doc "Reportes_Internos_Indicadores_Administrador"): familias **A–G completas** + MRR desde `GET /reportes/resumen` (cacheado 60s). G incluye tiempo del diagnóstico, **abandono por dimensión** y **aperturas por módulo** (instrumentadas con `EventoUso` + el componente `RegistrarUso` en las páginas de la Suite).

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
- ✅ Multa de valor único: `parseMultaUtm` ahora también acepta un número solo
  (ej. `"150"`, accidentes graves/fatales) además de los rangos `N-M`; las
  `"variable"` siguen sin sumar. La pregunta afectada quedó actualizada en la BD.
