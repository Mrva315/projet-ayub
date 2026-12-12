# Image pour héberger MTL Location (Railway, Render, Fly.io, un serveur VPS…).
# Node 24 : nécessaire pour la base SQLite intégrée (node:sqlite).
FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production
# Les données (base + photos) vont sur un disque permanent monté sur /data.
ENV DATA_DIR=/data
COPY --from=build /app/package.json /app/package-lock.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/.next ./.next
COPY --from=build /app/public ./public
COPY --from=build /app/next.config.ts ./next.config.ts
# Pas d'utilisateur restreint : les disques permanents (Railway, Render…) sont montés avec les droits root.
RUN mkdir -p /data
EXPOSE 3000
COPY --from=build /app/start.mjs ./start.mjs
# À chaque mise à jour, Railway arrête l'ancienne version (signal SIGTERM). Lancé via npm, cet
# arrêt normal était signalé comme un « crash » : start.mjs démarre Next et s'arrête avec le code 0.
CMD ["node", "start.mjs"]
