FROM node:22-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV HOST=0.0.0.0
ENV DATA_DIR=/app/data

COPY package.json ./
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/server ./server
COPY --from=builder /app/server.mjs ./server.mjs
COPY --from=builder /app/src/data/portfolioData.json ./src/data/portfolioData.json
COPY --from=builder /app/src/data/portfolioValidator.js ./src/data/portfolioValidator.js

VOLUME ["/app/data"]
EXPOSE 3000
CMD ["node", "server.mjs"]
