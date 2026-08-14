# PPT HR Solutions — Frontend

App en Next.js (App Router) + TypeScript + Tailwind para el sitio público, el módulo de empresas (Marco Estratégico) y el panel administrador.

> ⚠️ Este proyecto usa **Next.js 16** (muy reciente). Si algo no se comporta como esperas comparado con versiones anteriores de Next, revisa `node_modules/next/dist/docs/` antes de asumir que es un bug — hay cambios de API respecto a versiones previas (por ejemplo, `params` y `searchParams` ahora son `Promise` en las páginas).

## Requisitos

- Node.js 22+
- npm
- El backend (`ppthr-backend`) corriendo en `http://localhost:3001` para que las llamadas a la API funcionen

## 1. Clonar e instalar dependencias

```bash
git clone https://github.com/Nicolas-Nav/ppthr-frontend.git
cd ppthr-frontend
npm install
```

## 2. Configurar variables de entorno

```bash
cp .env.local.example .env.local
```

Por defecto apunta al backend local (`http://localhost:3001`). Solo cámbialo si el backend corre en otro puerto/URL.

## 3. Levantar el proyecto

```bash
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000).

## Despliegue (GCP)

El `Dockerfile` para producción vive en este repo. La infraestructura completa
(Terraform, arquitectura y costos) está documentada en el backend:
**`ppthr-backend/infra/DEPLOY.md`**. En prod, `NEXT_PUBLIC_API_URL` apunta al
dominio real de la API (se hornea en el build).

## Estructura del proyecto

```
src/
  app/
    (public)/          rutas sin cuenta: / (→ /diagnostico), /diagnostico, /diagnostico/datos, /encuesta/[id], /resultados/[id], /activar/[token], /privacidad
    (admin)/           panel admin (guard rol ADMIN): /empresas, /reportes
    (empresa)/         Suite del cliente (guard rol EMPRESA): /portada, /dimension/[slug], /mi-diagnostico, /mis-informes, /marco
    login/             login (cookie de sesión; ADMIN pide código por correo)
    layout.tsx         layout raíz
  components/
    diagnostico/    formulario de empresa (captación pública)
    encuesta/       módulos, preguntas y controles del diagnóstico
    resultados/     dashboard de resultados (dona, niveles, brechas, planes)
    marco/          editor del Marco Estratégico (embudo de 9 capas + resumen)
    empresa/        Suite del cliente (barra superior, sidebar de dimensiones, riel)
    suite/          RegistrarUso (registra apertura de módulos para el reporte de uso)
    admin/          tabla de empresas, informes en la ficha (InformesEmpresa), reportes, encabezados
    auth/           AuthGuard (guard de rol) + botón de cerrar sesión
    brand/          Logo, RadarDiagnostico, DimensionIcon
    layout/         Sidebar del panel admin
    ui/             Button base (del starter)
  lib/
    api.ts          wrapper de fetch al backend (Bearer + manejo de 401)
    auth.ts         sesión (cookie HttpOnly): la identidad se pide a /auth/session
    marco.ts        datos del Marco Estratégico (9 capas, opciones, ejemplos)
    ...
  types/            tipos TypeScript compartidos (calzan con los enums/modelos de Prisma)
```

Los grupos de rutas `(public)`, `(empresa)` y `(admin)` son solo organizativos — no aparecen en la URL final (ej. `(admin)/empresas/page.tsx` sirve `/empresas`).

### Cómo llama al backend

El navegador siempre pega a `/api/*` (relativo), y `next.config.ts` lo reescribe server-a-server a `http://localhost:3001`. Así un solo túnel de ngrok (solo del frontend) basta para mostrar la app a un cliente, sin CORS. `NEXT_PUBLIC_API_URL` solo se define en producción para apuntar directo al backend real.

## Estilos

Tailwind **v4** (config vía CSS en `src/app/globals.css`, no existe `tailwind.config.ts`). El diseño de ppthr.cl actual es CSS custom (BEM), no Tailwind — se está traduciendo a utilidades Tailwind acá, no se porta el CSS original tal cual.

## Scripts útiles

```bash
npm run dev     # desarrollo
npm run build   # build de producción
npm run lint    # lint
```

## Estado de los módulos

- ✅ **Captación** (`/diagnostico` → `/diagnostico/datos`): formulario de empresa con validación (RUT con dígito verificador, correo, teléfono) → crea empresa e inicia diagnóstico. Sector / Área del servicio / Industria son selects con opción **"Otro"** (`SelectConOtro`) que revela un input; el valor nuevo lo normaliza el backend y queda en la empresa. Rubro es texto libre.
- ✅ **Encuesta** (`/encuesta/[id]`): 9 dimensiones, gates, escala/cumplimiento/factual, guía por tamaño (vista propia dentro de la encuesta) y contador de exposición a multa en vivo. Cada módulo tiene un botón **siempre habilitado**: si faltan preguntas, lleva (scroll + **resaltado animado**) a la primera pendiente; si el módulo está completo, avanza al siguiente; en el último, **finaliza** el diagnóstico cuando toda la encuesta está lista. El botón "Continuar" del inicio también resalta la pregunta pendiente.
- ✅ **Resultados** (`/resultados/[id]`): fiel al HTML — dona + nivel HRBP, barras de niveles, top brechas, madurez por categoría, exposición a multas, fortalezas/brechas y planes (**0,5 UF / 4 UF**). **Sidebar** estilo encuesta (Inicio + Guía por tamaño inline + las 8 categorías que saltan a su detalle). Botón **Descargar Informe Ejecutivo** (endpoint público por token) y contacto `contacto@ppthr.cl` bajo los planes. Los botones "Solicitar plan"/"Acompañamiento" crean la solicitud real (**A1**, `POST /solicitudes/publica`).
- ✅ **Auth** (`/login`): sesión en cookie `HttpOnly` (el token ya no se puede leer desde JS), segundo paso con código por correo para cuentas de administración, guards de rol por layout (`AuthGuard`), cerrar sesión, campo de contraseña con **ojito** (`PasswordInput`) y link "¿Olvidaste tu contraseña?" a `/recuperar`.
- ✅ **Admin — Empresas** (`TablaEmpresas`): columna **Cliente** (chip "Suite" o "—"), razón social acotada a 22 caracteres con el nombre completo en el `title` y `min-w-0` en el layout admin para que la tabla scrollee dentro de su caja en vez de desplazar la página. Convertir en Cliente Suite **manda la invitación en el mismo paso**; el botón aparte quedó como **"Reenviar invitación"**, visible solo mientras la cuenta siga pendiente.
- ✅ **Activar cuenta** (`/activar/[token]`, público): **A2** — el cliente invitado define su contraseña (`ActivarCuenta`) con **checklist de fuerza en vivo** (`PasswordStrengthHint`: 8+ caracteres, mayúscula, minúscula, número); luego entra a la Suite.
- ✅ **Recuperar contraseña** (`/recuperar` → `/restablecer/[token]`, público): pide el correo (`RecuperarPassword`, siempre el mismo mensaje de éxito exista o no la cuenta) y define una contraseña nueva con el token del correo (`RestablecerPassword`, clon de `ActivarCuenta` con el mismo ojito + checklist).
- ✅ **Admin — Empresas** (`/empresas`): tabla con estado y madurez, paginación, botón **Ver ficha** (ícono) para entrar al detalle.
- ✅ **Admin — Informes en la ficha** (`InformesEmpresa`, dentro de `/empresas/[id]`; ya no hay página `/informes`): generar/regenerar (con confirmación que nombra el documento y la empresa en negrita) y descargar. **Los 3 se ven para cualquier empresa**, sea Cliente Suite o no. **Ya no hay botón "Activar"**: generar la Hoja de Ruta o la Carta Gantt las entrega —quedan disponibles para el cliente y se le mandan por correo con el adjunto—, y el chip dice "Entregado". Feedback por **toast**.
- ✅ **Toasts + confirmaciones de marca**: `ToastProvider`/`useToast` (montado global) y `ConfirmDialog` reemplazan el `window.confirm`/mensajes inline; helper `lib/descargarArchivo` centraliza la descarga de binarios.
- ✅ **Marco Estratégico** (`/marco` en la Suite, **solo con login**): embudo de 9 capas con paridad HTML (validadores, chips, buscador, ejemplos por rubro, encadenamiento, "Ayúdame a construirla"), resumen con alertas de coherencia locales y export Word/PDF/.txt/.json. **Catálogo de sugerencias completo (paridad con `Marco-estrategico_v10.html`)** — el rubro solo marca/ordena, nunca filtra. **Abre en la vista resumen si ya está completo.** Carga/guarda por `clienteSuiteId`. Se retiró el modo libre y el botón de revisión con IA.
- ✅ **Suite Cliente** (`/portada`, rol EMPRESA): vista **rediseñada** (navy + emerald, íconos SVG propios `IconoSuite`): `SuiteTopbar` (nombre real de la empresa) + `SidebarSuite` (las 8 dimensiones con sus **nombres/módulos reales**, todos "Próximamente") + `RielSuite` (accesos) + `/portada` con hero y accesos rápidos.
- ✅ **Admin — Reportes** (`/reportes`): panel rediseñado, familias **A–G + MRR** anonimizadas con **gráficos variados en SVG** (dona, columnas, gauge, línea+área, rango de percentiles con eje, embudo comercial) + barras ranked, paleta emerald→navy y una **descripción por dato tomada del doc interno** (`Reportes_Internos_Indicadores_Administrador`). Cubre cartera (A), madurez (B), brechas (C), benchmarking (D), cumplimiento legal (E), conversión + MRR/ARR (F) y uso (G: tiempo, abandono por dimensión, aperturas por módulo vía `RegistrarUso`).
- ✅ **Admin — detalle de empresa** (`/empresas/[id]`): ficha, indicadores, diagnósticos, solicitudes + acciones (editar / convertir a ClienteSuite / **enviar invitación** / eliminar).
- ✅ **Suite Cliente — Diagnóstico** (`/mi-diagnostico`): si hay uno completado, **embebe el dashboard completo de resultados** (reusa `DashboardResultados` con el prop `embebido`, sin el cromo público, con el % primero); si no, continuar el en curso o **crear uno nuevo**. **Mis Informes** (`/mis-informes`, **A3**) **rediseñado**: los 3 informes en cards; Hoja de Ruta y Carta Gantt como vitrina bloqueada con **Solicitar plan**; el **Ejecutivo se descarga**, y si aún no existe el cliente lo **genera él mismo** (`POST /informes/ejecutivo/:diagnosticoId`).
- ✅ **Admin — Configuración** (`/configuracion`): muestra el valor de UTM que usa la exposición a multas (encuesta, resultados e informes), de dónde salió (`mindicador.cl` o el valor de referencia) y cuándo se actualizó, con botón **Actualizar ahora**. Ya no es un número fijo en el código.

## Pendiente conocido

- ✅ El Marco vive en la Suite conectado al `MarcoEstrategico` del `ClienteSuite` (carga/guarda por `clienteSuiteId`); la página pública libre se retiró.
- ✅ Consentimiento Ley 21.719: el backend ya persiste `aceptoPrivacidad`/`versionPolitica`/`fechaConsentimiento` en `Empresa` y exige la aceptación.
- La sesión ya es una cookie `HttpOnly` (ago-2026, F-02b): `localStorage` no guarda nada. `AuthGuard` bloquea el render hasta resolver `GET /auth/session`, por eso los componentes de dentro pueden seguir leyendo `sesionActiva()` de forma síncrona. Si se quiere quitar el "Verificando sesión…" del primer render, el paso siguiente es un `middleware.ts` que decida en el servidor — es experiencia, no seguridad: esa la hace el backend en cada request.
