# ─────────────────────────────────────────────────────────────────────────────
# Frontend Next.js 16 (ppthr-frontend) para Cloud Run, usando output standalone.
#
# IMPORTANTE: NEXT_PUBLIC_API_URL se "hornea" en el build (las vars NEXT_PUBLIC_*
# se inlinean en el bundle del navegador). Por eso se pasa como build-arg y debe
# ser el dominio PÚBLICO y estable del backend (p. ej. https://api.ppthr.cl).
# ─────────────────────────────────────────────────────────────────────────────

# ── Stage 1: build ──
FROM node:22-slim AS build
WORKDIR /app

ARG NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
# OJO: no fijar NODE_ENV=production aquí — haría que `npm ci` omita las
# devDependencies (typescript, @tailwindcss/postcss, etc.) y `next build`
# fallaría. `next build` ya genera salida de producción por sí mismo.

COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# ── Stage 2: runtime ──
FROM node:22-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV HOSTNAME=0.0.0.0
# Cloud Run inyecta PORT=8080; server.js de Next lo respeta.

# La salida standalone trae solo server.js + node_modules mínimos.
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public

# El proceso corría como root dentro del contenedor (F-16).
USER node

EXPOSE 8080
CMD ["node", "server.js"]
