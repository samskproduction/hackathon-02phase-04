# Research: Cloud-Native Kubernetes Deployment

**Feature**: 004-k8s-deployment | **Date**: 2026-02-08
**Purpose**: Resolve technical unknowns and document technology decisions for Phase IV infrastructure

## Research Areas

### 1. Docker Multi-Stage Builds

**Research Question**: How to optimize Docker images for Next.js frontend and FastAPI backend?

**Findings**:

**Frontend (Next.js) Multi-Stage Build**:
- **Stage 1 (Builder)**: Use `node:20-alpine` as base, install dependencies, run `next build` with standalone output
- **Stage 2 (Runner)**: Use `node:20-alpine`, copy only production artifacts (.next/standalone, .next/static, public)
- **Optimization**: Standalone output reduces image size by ~70% (from 1.2GB to ~150MB)
- **Security**: Alpine base reduces attack surface, non-root user for runtime

**Backend (FastAPI) Single-Stage Build**:
- **Base**: Use `python:3.11-slim` for smaller footprint vs full Python image
- **Dependencies**: Install only production requirements, use pip cache mount for faster builds
- **Optimization**: Multi-stage possible but single-stage sufficient for Python (slim base already optimized)
- **Security**: Non-root user, minimal system packages

**Decision**: Frontend uses multi-stage (node build → node serve), Backend uses optimized single-stage (python:3.11-slim)

**Alternatives Considered**:
- nginx for frontend serving (rejected - Next.js standalone server simpler, supports SSR)
- Distroless images (rejected - debugging difficulty outweighs size benefits for local dev)

### 2. Helm Chart Best Practices

**Research Question**: What's the optimal Helm chart structure for a multi-service application?

**Findings**:

**Chart Structure**:
- `Chart.yaml`: Metadata (name, version, appVersion, description, maintainers)
- `values.yaml`: Parameterized configuration (image tags, replicas, resources, ingress)
- `templates/_helpers.tpl`: Reusable template functions (labels, selectors, names)
- `templates/*.yaml`: Resource templates (deployment, service, ingress, secret, configmap)

**Parameterization Strategy**:
- Image tags: `{{ .Values.frontend.image.tag }}` for easy version updates
- Replicas: `{{ .Values.frontend.replicas }}` for scaling control
- Resources: `{{ .Values.frontend.resources }}` for environment-specific limits
- Secrets: `{{ .Values.secrets }}` with base64 encoding in template

**Secret Management**:
- Use Kubernetes Secret resource, not plain values.yaml
- Support both `--set` flags and values file for secret injection
- Document secret creation in README (kubectl create secret)

**Decision**: Comprehensive chart with _helpers.tpl, parameterized values.yaml, separate templates per resource type

**Alternatives Considered**:
- Single template file (rejected - harder to maintain)
- External secret manager (rejected - overkill for local Minikube)

### 3. Minikube Configuration

**Research Question**: What Minikube configuration ensures smooth local Kubernetes deployment?

**Findings**:

**Resource Allocation**:
- Minimum: 4GB RAM, 2 CPUs (for frontend + backend + system pods)
- Recommended: 8GB RAM, 4 CPUs (comfortable headroom for development)
- Command: `minikube start --cpus=4 --memory=8192 --driver=docker`

**Ingress Setup**:
- Enable addon: `minikube addons enable ingress`
- Ingress controller: nginx-ingress (default, production-ready)
- Host mapping: Add `$(minikube ip) todo.local` to /etc/hosts (or C:\Windows\System32\drivers\etc\hosts on Windows)

**Image Loading**:
- Option 1: Build inside Minikube (`eval $(minikube docker-env)` then docker build)
- Option 2: Load from local (`minikube image load todo-frontend:latest`)
- **Decision**: Build inside Minikube (faster, no image transfer)

**Performance Tuning**:
- Driver: Docker driver (best compatibility on Windows/macOS/Linux)
- Kubernetes version: 1.28+ (stable, widely supported)
- Disk: 20GB minimum for images and logs

**Decision**: 4 CPU, 8GB RAM, docker driver, ingress addon, build images inside Minikube

**Alternatives Considered**:
- VirtualBox driver (rejected - slower, deprecated)
- Kind (rejected - less user-friendly for local dev)

### 4. AI Tool Integration

**Research Question**: How to effectively integrate Gordon, kubectl-ai, and kagent into the workflow?

**Findings**:

**Gordon (Docker AI)**:
- **Availability**: Docker Desktop 4.53+ Beta with AI features enabled
- **Capabilities**: Intelligent Dockerfile generation, optimization suggestions, security scanning
- **Usage**: `docker ai build --tag todo-frontend:latest ./frontend` or `docker ai optimize Dockerfile`
- **Limitations**: Beta feature, may not be available on all systems
- **Fallback**: Claude Code generates production-quality Dockerfiles following same patterns

**kubectl-ai**:
- **Capabilities**: Natural language to kubectl commands, manifest generation, debugging assistance
- **Usage Examples**:
  - "deploy todo-backend with 3 replicas and 500m CPU limit"
  - "scale backend deployment to 5 replicas"
  - "explain why pod todo-backend-xyz is crashing"
  - "create ingress for todo.local routing to frontend-service"
- **Integration**: Use for deployment generation, scaling operations, debugging demos

**kagent**:
- **Capabilities**: Cluster health analysis, resource optimization, intelligent troubleshooting
- **Usage Examples**:
  - "check cluster health"
  - "why is backend pod using high CPU?"
  - "suggest resource limits for frontend deployment"
  - "analyze pod restart patterns"
- **Integration**: Use for cluster analysis, optimization recommendations, demo showcase

**AI Tool Workflow**:
1. **Containerization**: Gordon generates/optimizes Dockerfiles
2. **Deployment**: kubectl-ai creates manifests and executes deployments
3. **Analysis**: kagent analyzes cluster health and suggests optimizations
4. **Documentation**: Record all AI interactions for demo script

**Decision**: Layered AI tool approach (Gordon → kubectl-ai → kagent) with Claude Code fallback

**Alternatives Considered**:
- Manual commands only (rejected - violates AI-first principle)
- Single AI tool (rejected - less impressive, limited capabilities)

### 5. Kubernetes Resource Patterns

**Research Question**: What Kubernetes resource configurations ensure production-grade deployment?

**Findings**:

**Deployment Strategy**:
- **Replicas**: 2 per service (frontend, backend) for basic redundancy
- **Rolling Update**: maxSurge=1, maxUnavailable=0 (zero-downtime updates)
- **Image Pull Policy**: IfNotPresent (faster for local images)

**Service Configuration**:
- **Type**: ClusterIP (internal cluster communication)
- **Ports**: frontend:3000, backend:8000
- **Selectors**: Match deployment labels (app=todo-frontend, app=todo-backend)

**Ingress Configuration**:
- **Host**: todo.local (requires /etc/hosts entry)
- **Paths**: / → frontend-service:3000, /api → backend-service:8000
- **Ingress Class**: nginx (Minikube default)

**Health Checks**:
- **Liveness Probe**: HTTP GET /health (or / for frontend), failureThreshold=3, periodSeconds=10
- **Readiness Probe**: HTTP GET /health, initialDelaySeconds=10, periodSeconds=5
- **Purpose**: Automatic pod restart on failure, traffic routing only to ready pods

**Resource Limits**:
- **Frontend**: requests(100m CPU, 128Mi RAM), limits(200m CPU, 256Mi RAM)
- **Backend**: requests(200m CPU, 256Mi RAM), limits(300m CPU, 512Mi RAM)
- **Rationale**: Conservative for Minikube, prevents resource exhaustion

**Secret Management**:
- **Type**: Opaque (generic key-value secrets)
- **Keys**: BETTER_AUTH_SECRET, COHERE_API_KEY, DATABASE_URL
- **Injection**: envFrom secretRef in deployment spec

**Decision**: 2 replicas, ClusterIP services, nginx Ingress, health checks, conservative resource limits, Kubernetes Secrets

**Alternatives Considered**:
- NodePort services (rejected - not production-like)
- No health checks (rejected - violates best practices)
- Higher resource limits (rejected - exceeds Minikube capacity)

## Technology Stack Summary

| Component | Technology | Version | Rationale |
|-----------|-----------|---------|-----------|
| Container Runtime | Docker Desktop | 4.53+ | Gordon AI support, wide compatibility |
| Orchestration | Minikube | 1.32+ | Local K8s, easy setup, ingress support |
| Package Manager | Helm | 3.13+ | Industry standard, templating, versioning |
| CLI | kubectl | 1.28+ | Kubernetes management |
| AI - Containerization | Gordon | Beta | Intelligent Dockerfile generation |
| AI - Deployment | kubectl-ai | Latest | Natural language K8s operations |
| AI - Analysis | kagent | Latest | Cluster health and optimization |
| Frontend Base Image | node:20-alpine | 20-alpine | Small footprint, security |
| Backend Base Image | python:3.11-slim | 3.11-slim | Optimized Python runtime |
| Ingress Controller | nginx-ingress | Default | Production-ready, Minikube default |

## Implementation Recommendations

1. **Start with Minikube setup** - Ensure cluster is healthy before containerization
2. **Build images inside Minikube** - Faster than loading from local registry
3. **Use Helm for all deployments** - Consistent, repeatable, parameterized
4. **Document all AI tool interactions** - Critical for demo impact
5. **Test incrementally** - Validate each phase (containers → Helm → deployment → AI tools)
6. **Keep application code unchanged** - Infrastructure layer only
7. **Monitor resource usage** - Stay within Minikube limits (4GB RAM, 2 CPU)

## Risks and Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Gordon unavailable | Medium | Claude Code fallback for Dockerfiles |
| Minikube resource exhaustion | High | Conservative resource limits, monitoring |
| Ingress routing issues | Medium | Clear /etc/hosts documentation, troubleshooting guide |
| Secret misconfiguration | High | Validation scripts, clear README instructions |
| AI tool demo failures | Medium | Pre-record outputs, have manual fallback commands |
| Phase III regression | High | Comprehensive end-to-end testing before demo |

## Next Steps

Phase 0 research complete. Proceed to Phase 1: Design & Contracts (data-model.md, contracts/, quickstart.md).
