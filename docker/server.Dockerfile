# syntax=docker/dockerfile:1
FROM node:22-alpine AS deps
WORKDIR /app
COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev

FROM node:22-alpine
ENV NODE_ENV=production PORT=4100 STORAGE_DIR=/data/files
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY server/package.json ./
COPY server/src ./src
# Create the storage dir owned by the non-root user BEFORE declaring the volume,
# so a fresh named volume inherits this ownership.
RUN mkdir -p /data/files && chown -R node:node /data /app
USER node
VOLUME ["/data/files"]
EXPOSE 4100
HEALTHCHECK --interval=15s --timeout=3s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "src/index.js"]