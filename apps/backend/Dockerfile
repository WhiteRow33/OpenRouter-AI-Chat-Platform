FROM node:20-alpine AS deps
WORKDIR /app

# Workspace manifests
COPY package*.json ./
COPY apps/backend/package*.json apps/backend/
COPY packages/shared/package*.json packages/shared/

# Install all dependencies without running lifecycle scripts
RUN npm ci --ignore-scripts

FROM deps AS build
WORKDIR /app

# Copy sources
COPY apps/backend apps/backend
COPY packages/shared packages/shared

# Build shared types then backend
RUN npm run build --workspace @shared/types
RUN npm run build --workspace openrouter-chat-backend

FROM deps AS runner
WORKDIR /app
ENV NODE_ENV=production

# Remove dev dependencies
RUN npm prune --omit=dev

# Copy built artifacts
COPY --from=build /app/packages/shared/dist packages/shared/dist
COPY --from=build /app/apps/backend/dist apps/backend/dist

EXPOSE 3001
CMD ["node", "apps/backend/dist/index.js"]
