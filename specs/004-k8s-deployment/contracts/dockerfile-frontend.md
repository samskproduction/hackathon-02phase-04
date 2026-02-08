# Contract: Frontend Dockerfile Specification

**Feature**: 004-k8s-deployment | **Date**: 2026-02-08
**Purpose**: Define requirements and structure for frontend (Next.js) Docker image

## Overview

This contract specifies the exact requirements for the frontend Dockerfile that containerizes the Next.js application. The Dockerfile must produce a production-ready, optimized image suitable for Kubernetes deployment.

## Requirements

### Functional Requirements

**FR-1**: Dockerfile MUST use multi-stage build pattern
- Stage 1 (builder): Build Next.js application
- Stage 2 (runner): Serve production build

**FR-2**: Base images MUST be Alpine-based for minimal size
- Builder stage: `node:20-alpine`
- Runner stage: `node:20-alpine`

**FR-3**: Next.js MUST be built with standalone output mode
- Enables minimal production bundle
- Reduces image size by ~70%

**FR-4**: Image MUST run as non-root user
- Create user with UID 1001
- Switch to non-root user before CMD

**FR-5**: Image MUST NOT contain development dependencies
- Only production node_modules in final image
- No source code, only built artifacts

**FR-6**: Image MUST expose port 3000
- Standard Next.js port
- Matches Kubernetes Service configuration

**FR-7**: .dockerignore MUST exclude unnecessary files
- node_modules, .git, .next (build artifacts), .env files

### Non-Functional Requirements

**NFR-1**: Image size MUST be under 200MB
- Target: ~150MB with standalone build
- Measured after build completion

**NFR-2**: Build time SHOULD be under 3 minutes
- On standard development machine
- With warm Docker cache

**NFR-3**: Image MUST pass security scanning
- No critical vulnerabilities
- Alpine base provides minimal attack surface

**NFR-4**: Image MUST support health checks
- Next.js server responds to HTTP requests
- Kubernetes liveness/readiness probes compatible

## Dockerfile Structure

```dockerfile
# Stage 1: Builder
FROM node:20-alpine AS builder
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy application code
COPY . .

# Build Next.js with standalone output
RUN npm run build

# Stage 2: Runner
FROM node:20-alpine AS runner
WORKDIR /app

# Create non-root user
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

# Copy built artifacts from builder
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

# Switch to non-root user
USER nextjs

# Expose port
EXPOSE 3000

# Set environment
ENV NODE_ENV=production
ENV PORT=3000

# Start application
CMD ["node", "server.js"]
```

## .dockerignore Specification

```
node_modules
.next
.git
.gitignore
.env*
.vscode
.idea
*.log
npm-debug.log*
yarn-debug.log*
yarn-error.log*
README.md
.DS_Store
coverage
.nyc_output
```

## Build Commands

**Local Build**:
```bash
docker build -t todo-frontend:latest -f infra/docker/frontend/Dockerfile ./frontend
```

**Minikube Build** (recommended):
```bash
eval $(minikube docker-env)
docker build -t todo-frontend:latest -f infra/docker/frontend/Dockerfile ./frontend
```

**Gordon AI Build** (if available):
```bash
docker ai build --tag todo-frontend:latest -f infra/docker/frontend/Dockerfile ./frontend
```

## Validation Criteria

**Build Validation**:
- [ ] `docker build` completes without errors
- [ ] Image size is under 200MB (`docker images todo-frontend:latest`)
- [ ] No critical vulnerabilities (`docker scan todo-frontend:latest`)

**Runtime Validation**:
- [ ] Container starts successfully (`docker run -p 3000:3000 todo-frontend:latest`)
- [ ] Application responds to HTTP requests (`curl http://localhost:3000`)
- [ ] Container runs as non-root user (`docker exec <container> whoami` returns "nextjs")
- [ ] Health check endpoint accessible

**Kubernetes Validation**:
- [ ] Image loads into Minikube (`minikube image load todo-frontend:latest`)
- [ ] Pod starts successfully with this image
- [ ] Liveness probe passes
- [ ] Readiness probe passes

## Environment Variables

Required at runtime (injected by Kubernetes):
- `NEXT_PUBLIC_API_URL`: Backend API URL (e.g., "http://backend-service:8000")
- `BETTER_AUTH_URL`: Better Auth URL (from Kubernetes Secret)

Optional:
- `NODE_ENV`: Set to "production" (default in Dockerfile)
- `PORT`: Set to 3000 (default in Dockerfile)

## Notes

- Next.js standalone output is critical for size optimization
- Multi-stage build ensures no build tools in final image
- Alpine base provides security and size benefits
- Non-root user follows security best practices
- .dockerignore prevents unnecessary files in build context
