FROM node:22-alpine AS baseline
WORKDIR /app
COPY app/package.json app/package-lock.json ./
RUN npm ci --omit=dev
COPY app/server.js ./
USER node
EXPOSE 3000
CMD ["node", "server.js"]

FROM node:22-alpine AS production
ENV NODE_ENV=production
WORKDIR /app
COPY --from=baseline /app/node_modules ./node_modules
COPY app/package.json app/server.js ./
USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=3 CMD ["node", "-e", "fetch('http://127.0.0.1:3000/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"]
CMD ["node", "server.js"]
