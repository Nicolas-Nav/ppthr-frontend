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
    (public)/       rutas sin cuenta: landing, /encuesta/[id], /resultados/[id]
    (empresa)/      rutas con login de empresa: /marco-estrategico
    (admin)/        rutas con login de admin: /empresas, /informes, /reportes
    layout.tsx      layout raíz
  components/
    ui/             botones, inputs, modales
    encuesta/       módulos y preguntas del diagnóstico
    resultados/     dashboard de resultados
    admin/          tablas y paneles del panel interno
    layout/         navbar, sidebar
  lib/
    api.ts          wrapper de fetch al backend (usa NEXT_PUBLIC_API_URL)
    utils.ts
  hooks/            custom hooks
  types/            tipos TypeScript compartidos (calzan con los enums/modelos de Prisma)
```

Los grupos de rutas `(public)`, `(empresa)` y `(admin)` son solo organizativos — no aparecen en la URL final (ej. `(admin)/empresas/page.tsx` sirve `/empresas`).

## Estilos

Tailwind **v4** (config vía CSS en `src/app/globals.css`, no existe `tailwind.config.ts`). El diseño de ppthr.cl actual es CSS custom (BEM), no Tailwind — se está traduciendo a utilidades Tailwind acá, no se porta el CSS original tal cual.

## Scripts útiles

```bash
npm run dev     # desarrollo
npm run build   # build de producción
npm run lint    # lint
```

## Pendiente conocido

- Las páginas de encuesta, resultados y panel admin están con contenido placeholder (`TODO` en el código) — falta conectar con los endpoints reales del backend.
- `(admin)/layout.tsx` y `(empresa)/layout.tsx` no validan sesión todavía (falta el guard de login).
