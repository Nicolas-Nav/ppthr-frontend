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

## Estructura del proyecto

```
src/
  app/
    (public)/          rutas sin cuenta: / (→ /diagnostico), /diagnostico, /encuesta/[id], /resultados/[id], /privacidad
    (admin)/           panel admin (guard rol ADMIN): /empresas, /informes, /reportes
    (empresa)/         Suite del cliente (guard rol EMPRESA): /portada, /dimension/[slug], /mi-diagnostico, /mis-informes, /marco
    marco-estrategico/ Marco Estratégico — página libre (sin login)
    login/             login (JWT)
    layout.tsx         layout raíz
  components/
    diagnostico/    formulario de empresa (captación pública)
    encuesta/       módulos, preguntas y controles del diagnóstico
    resultados/     dashboard de resultados (dona, niveles, brechas, planes)
    marco/          editor del Marco Estratégico (embudo de 9 capas + resumen)
    empresa/        Suite del cliente (barra superior, sidebar de dimensiones, riel)
    admin/          tabla de empresas, panel de informes, reportes, encabezados
    auth/           AuthGuard (guard de rol) + botón de cerrar sesión
    brand/          Logo, RadarDiagnostico, DimensionIcon
    layout/         Sidebar del panel admin
    ui/             Button base (del starter)
  lib/
    api.ts          wrapper de fetch al backend (Bearer + manejo de 401)
    auth.ts         sesión (JWT en localStorage), decodificar rol, guards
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

- ✅ **Captación** (`/diagnostico`): formulario de empresa con validación (RUT con dígito verificador, correo, teléfono) → crea empresa e inicia diagnóstico.
- ✅ **Encuesta** (`/encuesta/[id]`): 9 dimensiones, gates, escala/cumplimiento/factual, guía por tamaño y contador de exposición a multa en vivo.
- ✅ **Resultados** (`/resultados/[id]`): fiel al HTML — dona + nivel HRBP, barras de niveles, top brechas, madurez por categoría, exposición a multas, fortalezas/brechas y planes.
- ✅ **Auth** (`/login`): login JWT, guards de rol por layout (`AuthGuard`), cerrar sesión.
- ✅ **Admin — Empresas** (`/empresas`): tabla con estado y madurez, paginación, botón a Informes.
- ✅ **Admin — Informes** (`/informes`): generar / activar / descargar los 3 entregables por diagnóstico.
- ✅ **Marco Estratégico** (`/marco-estrategico` libre + `/marco` en la Suite): embudo de 9 capas con paridad HTML (validadores en vivo, chips de palabras, buscador, ejemplos por rubro, encadenamiento, "Ayúdame a construirla"), resumen con revisión IA y export Word/PDF/.txt/.json. **Conectado al ClienteSuite** cuando el cliente entra logueado (prellena la empresa read-only); libre por token si no.
- ✅ **Suite Cliente** (`/portada`, rol EMPRESA): barra superior + 8 dimensiones (acordeón, en vista previa) + riel con Marco/Diagnóstico/Informes; el login EMPRESA entra acá.
- ✅ **Admin — Reportes** (`/reportes`): familias A/B/F (cartera, madurez agregada, conversión) anonimizadas.
- ✅ **Admin — detalle de empresa** (`/empresas/[id]`): ficha, indicadores, diagnósticos, solicitudes + acciones (editar / convertir a ClienteSuite / eliminar).
- ✅ **Suite Cliente — Diagnóstico e Informes** conectados a los datos del cliente: `/mi-diagnostico` (`MiDiagnostico`) muestra la madurez/nivel del último diagnóstico completado con link a resultados, ofrece continuar el que está en curso, o **crear uno nuevo** (`POST /encuestas/iniciar`) si no hay; `/mis-informes` (`MisInformes`) lista los informes del cliente con descarga.

## Pendiente conocido

- ✅ El Marco embebido en la Suite ya se conecta al `MarcoEstrategico` del `ClienteSuite` (carga/guarda por `clienteSuiteId`, prellena la empresa); la página pública libre sigue por token (`marco_libre`).
- ✅ Consentimiento Ley 21.719: el backend ya persiste `aceptoPrivacidad`/`versionPolitica`/`fechaConsentimiento` en `Empresa` y exige la aceptación.
- La sesión es client-side (localStorage); si se quiere guard sin "flash" o SSR, migrar el token a cookie + middleware. La seguridad real ya la hace el backend (verifica la firma del JWT en cada request).
