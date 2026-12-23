# Multi-stage production Dockerfile for Car Rental Platform API Server

FROM node:20-alpine AS runner

WORKDIR /app

# Copy package manifests
COPY package.json package-lock.json ./

# Install production dependencies
RUN npm ci --omit=dev

# Copy server application source code
COPY src ./src

ENV NODE_ENV=production \
    PORT=5000

EXPOSE 5000

# Health check verifies Express HTTP server is active
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:5000/ || exit 1

USER node

CMD ["node", "src/server.js"]
