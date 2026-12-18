FROM node:22-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund
COPY platform ./platform
COPY railway ./railway
COPY netlify/database/migrations ./netlify/database/migrations
ENV NODE_ENV=production
CMD ["node", "railway/server.mjs"]
