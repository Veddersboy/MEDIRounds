# Local development image for the Next.js frontend.
# docker-compose.yml bind-mounts ./frontend over /app (keeping the container's own
# node_modules and .next), so edits on the host hot-reload without a rebuild.
# Environment variables come from docker-compose.yml at runtime, so no build step is needed.
FROM node:22-alpine

WORKDIR /app

ENV NODE_ENV=development \
    NEXT_TELEMETRY_DISABLED=1

COPY package*.json ./
RUN npm ci

COPY . .

EXPOSE 3000

CMD ["npm", "run", "dev", "--", "--hostname", "0.0.0.0", "--port", "3000"]
