# Implementation Plan: Cloud-Native Kubernetes Deployment

**Branch**: `004-k8s-deployment` | **Date**: 2026-02-08 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/004-k8s-deployment/spec.md`

## Summary

Transform the existing Phase III full-stack Todo AI Chatbot (Next.js frontend + FastAPI backend + Cohere-powered agent) into a production-grade, cloud-native application deployed locally on Minikube. This infrastructure layer adds containerization (Docker), orchestration (Kubernetes), and package management (Helm) without modifying existing application code. The implementation heavily leverages AI tools (Gordon for Docker, kubectl-ai for K8s manifests, kagent for cluster analysis) to demonstrate modern AI-augmented DevOps practices. Primary deliverables include production-ready Dockerfiles, comprehensive Helm chart, Minikube deployment scripts, and impressive AI tool demonstrations for hackathon judges.

## Technical Context

**Language/Version**: Infrastructure-as-Code (Dockerfile, Helm templates, YAML manifests) - no single programming language
**Primary Dependencies**:
- Docker Desktop 4.53+ (with Gordon AI Beta for intelligent containerization)
- Minikube 1.32+ (local Kubernetes cluster)
- Helm 3.13+ (Kubernetes package manager)
- kubectl 1.28+ (Kubernetes CLI)
- kubectl-ai (AI-powered Kubernetes operations)
- kagent (AI cluster analysis and optimization)

**Storage**: External Neon PostgreSQL (continued from Phase III) - connection string injected via Kubernetes Secret
**Testing**:
- Container build validation (docker build + docker run)
- Helm chart linting (helm lint)
- Kubernetes deployment validation (kubectl get pods/svc/ingress)
- End-to-end application testing (curl http://todo.local)
- AI tool demonstration validation

**Target Platform**: Local Minikube (Kubernetes 1.28+) on Windows/macOS/Linux with minimum 4GB RAM, 2 CPU cores
**Project Type**: Infrastructure layer for existing web application (frontend + backend)
**Performance Goals**:
- Complete deployment: <5 minutes (minikube start → accessible application)
- Helm chart installation: <2 minutes (all pods Running)
- Docker image builds: <3 minutes (both frontend + backend)
- Application response time: <2 seconds p95 latency through Ingress

**Constraints**:
- Local Minikube only (no cloud providers)
- Resource limits: 4GB RAM, 2 CPU cores total cluster capacity
- Zero application code changes (infrastructure layer only)
- External database (Neon) - no local PostgreSQL pod
- Single-node cluster (no high availability)
- AI tool availability (Gordon, kubectl-ai, kagent must be installed)

**Scale/Scope**:
- 2 containerized services (frontend, backend)
- 2 Kubernetes Deployments with 2 replicas each
- 2 Kubernetes Services (ClusterIP)
- 1 Kubernetes Ingress (http://todo.local)
- 1 Helm chart with 5+ templates
- Single-node Minikube cluster

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### Principle I: AI-Powered Infrastructure Automation
✅ **PASS** - Plan includes Gordon for Dockerfiles, kubectl-ai for manifests, kagent for analysis. All infrastructure operations leverage AI tools with fallback to Claude Code.

### Principle II: Containerization with Gordon AI
✅ **PASS** - Gordon (Docker AI) is primary tool for Dockerfile generation. Fallback to Claude Code for production-quality multi-stage Dockerfiles if Gordon unavailable.

### Principle III: Kubernetes-Native Architecture
✅ **PASS** - Full Kubernetes deployment on Minikube with Deployments, Services, Ingress, Secrets, ConfigMaps. Health checks, resource limits, and service discovery included.

### Principle IV: Helm-Based Deployment
✅ **PASS** - Complete Helm chart with templates, values.yaml, Chart.yaml. One-command deployment via `helm install`.

### Principle V: AI-Augmented DevOps Workflow
✅ **PASS** - kubectl-ai and kagent extensively used for deployment, scaling, debugging. All AI tool usage documented in demo script.

### Principle VI: Seamless Evolution from Phase III
✅ **PASS** - Zero application code changes. Infrastructure layer only (Dockerfiles, Helm charts, K8s manifests). Phase III functionality preserved 100%.

### Principle VII: Secure Local Cloud-Native Setup
✅ **PASS** - Kubernetes Secrets for JWT, Cohere API key, DB credentials. No hardcoded secrets in images. Ingress with todo.local host mapping.

### Principle VIII: Observability and Demo-Ready Operations
✅ **PASS** - Pod monitoring, health checks, log access, kubectl-ai analysis. Demo script showcases Gordon, kubectl-ai, kagent operations.

**Constitution Check Result**: ✅ ALL GATES PASSED - Proceed to Phase 0 Research

## Project Structure

### Documentation (this feature)

```text
specs/004-k8s-deployment/
├── plan.md              # This file (/sp.plan command output)
├── research.md          # Phase 0 output (/sp.plan command)
├── data-model.md        # Phase 1 output (/sp.plan command)
├── quickstart.md        # Phase 1 output (/sp.plan command)
├── contracts/           # Phase 1 output (/sp.plan command)
│   ├── dockerfile-frontend.md
│   ├── dockerfile-backend.md
│   ├── helm-values-schema.md
│   └── kubernetes-resources.md
├── checklists/
│   └── requirements.md  # Specification quality checklist
└── tasks.md             # Phase 2 output (/sp.tasks command - NOT created by /sp.plan)
```

### Infrastructure Code (repository root)

```text
infra/
├── docker/
│   ├── frontend/
│   │   ├── Dockerfile           # Multi-stage: build (Node.js) → serve (nginx)
│   │   └── .dockerignore        # Exclude node_modules, .git, etc.
│   └── backend/
│       ├── Dockerfile           # Python slim + uvicorn
│       └── .dockerignore        # Exclude __pycache__, .venv, etc.
│
└── helm/
    └── todo-app/
        ├── Chart.yaml           # Helm chart metadata
        ├── values.yaml          # Configurable parameters
        ├── templates/
        │   ├── _helpers.tpl     # Template helpers
        │   ├── deployment-frontend.yaml
        │   ├── deployment-backend.yaml
        │   ├── service-frontend.yaml
        │   ├── service-backend.yaml
        │   ├── ingress.yaml
        │   ├── secret.yaml      # JWT, Cohere API key, DB URL
        │   └── configmap.yaml   # Non-sensitive config
        └── README.md            # Chart usage documentation
```

### Existing Application Structure (unchanged)

```text
frontend/
├── src/
│   ├── app/              # Next.js App Router
│   ├── components/       # React components
│   └── lib/              # Utilities
├── public/               # Static assets
├── package.json
└── next.config.js

backend/
├── src/
│   ├── api/              # FastAPI routes
│   ├── models/           # SQLModel entities
│   ├── services/         # Business logic
│   └── agents/           # Cohere agent integration
├── requirements.txt
└── main.py
```

**Structure Decision**: Infrastructure layer is completely separate from application code. The `infra/` directory at repository root contains all Kubernetes-related artifacts (Dockerfiles, Helm charts). Existing `frontend/` and `backend/` directories remain unchanged, demonstrating proper separation of concerns between application and infrastructure layers. This structure enables independent evolution of application code and deployment infrastructure.

## Complexity Tracking

> **No violations detected** - All constitutional principles satisfied without exceptions.

## Phase 0: Research & Technology Decisions

### Research Areas

1. **Docker Multi-Stage Builds**
   - Frontend: Node.js build stage → nginx serve stage
   - Backend: Python slim base image optimization
   - Security scanning and vulnerability management
   - Image size optimization techniques

2. **Helm Chart Best Practices**
   - Template organization and helpers
   - Values.yaml parameterization strategies
   - Secret management patterns
   - Chart versioning and dependencies

3. **Minikube Configuration**
   - Resource allocation (CPU, memory)
   - Ingress addon setup and configuration
   - Local image loading strategies
   - Performance tuning for local development

4. **AI Tool Integration**
   - Gordon (Docker AI) capabilities and limitations
   - kubectl-ai command patterns and examples
   - kagent analysis and optimization workflows
   - Fallback strategies when AI tools unavailable

5. **Kubernetes Resource Patterns**
   - Deployment replica strategies
   - Service discovery and networking
   - Ingress routing and host mapping
   - Health check configuration (liveness, readiness)

### Key Decisions

**Decision 1: Containerization Tool**
- **Chosen**: Gordon (Docker AI) with Claude Code fallback
- **Rationale**: Gordon provides intelligent, optimized Dockerfile generation with security best practices. Fallback ensures delivery even if Gordon unavailable.
- **Alternatives Considered**: Manual Dockerfile creation (rejected - violates AI-first principle), Buildpacks (rejected - less control over optimization)

**Decision 2: Database Strategy**
- **Chosen**: External Neon PostgreSQL (continued from Phase III)
- **Rationale**: Simpler deployment, no data migration, consistent with Phase III, reduces Minikube resource usage
- **Alternatives Considered**: Local PostgreSQL pod (rejected - adds complexity, requires persistent volumes, data migration)

**Decision 3: Helm Chart Complexity**
- **Chosen**: Comprehensive templates with health checks, resource limits, and future-ready comments
- **Rationale**: Demonstrates production-grade practices while keeping implementation manageable
- **Alternatives Considered**: Minimal chart (rejected - insufficient for judges), Advanced with HPA (rejected - overkill for local Minikube)

**Decision 4: Ingress Configuration**
- **Chosen**: todo.local with /etc/hosts mapping + Minikube ingress addon
- **Rationale**: Professional domain-based routing, demonstrates Ingress usage, easy local testing
- **Alternatives Considered**: localhost:port (rejected - less impressive), NodePort (rejected - not production-like)

**Decision 5: Resource Allocation**
- **Chosen**: Conservative limits (frontend: 256Mi/200m, backend: 512Mi/300m)
- **Rationale**: Fits within Minikube constraints while demonstrating resource management
- **Alternatives Considered**: No limits (rejected - violates best practices), Higher limits (rejected - exceeds Minikube capacity)

**Decision 6: Secrets Management**
- **Chosen**: Kubernetes Secrets with Helm template injection
- **Rationale**: Secure, demonstrates best practices, separates secrets from code
- **Alternatives Considered**: Direct env in values.yaml (rejected - insecure), External secret manager (rejected - overkill for local)

**Decision 7: AI Tool Workflow**
- **Chosen**: Gordon → kubectl-ai → kagent layered approach
- **Rationale**: Each tool serves distinct purpose (containerization → deployment → analysis)
- **Alternatives Considered**: Single tool (rejected - less impressive), Manual with AI assist (rejected - violates AI-first principle)

## Phase 1: Design & Contracts

### Infrastructure Entities (see data-model.md)

- Docker Image (frontend, backend)
- Helm Chart (todo-app)
- Kubernetes Deployment (frontend-deployment, backend-deployment)
- Kubernetes Service (frontend-service, backend-service)
- Kubernetes Ingress (todo-ingress)
- Kubernetes Secret (todo-secrets)
- Minikube Cluster (local-cluster)

### Infrastructure Contracts (see contracts/)

- Dockerfile specifications (frontend, backend)
- Helm values.yaml schema
- Kubernetes resource templates
- Minikube configuration requirements

### Quick Start Guide (see quickstart.md)

One-command deployment workflow:
1. Start Minikube
2. Build Docker images
3. Install Helm chart
4. Access application

## Implementation Phases

### Phase 0: Foundation - Containerization ✅ (Completed in research.md)

**Objective**: Create production-ready Docker images for frontend and backend

**Tasks**:
- Enable Gordon (Docker AI) if available
- Generate optimized Dockerfiles (multi-stage for frontend, slim for backend)
- Create .dockerignore files
- Build and test images locally
- Validate application runs in containers

**Success Criteria**: `docker build` succeeds, `docker run` shows working application

### Phase 1: Minikube Setup ✅ (Completed in quickstart.md)

**Objective**: Configure local Kubernetes cluster

**Tasks**:
- Start Minikube with appropriate resources (4 CPU, 8GB RAM)
- Enable ingress addon
- Configure /etc/hosts for todo.local
- Verify cluster health

**Success Criteria**: `kubectl get nodes` shows Ready, ingress controller running

### Phase 2: Helm Chart Generation (Next: /sp.tasks)

**Objective**: Create comprehensive Helm chart for deployment

**Tasks**:
- Generate Chart.yaml with metadata
- Create values.yaml with parameters
- Generate deployment templates (frontend, backend)
- Generate service templates (ClusterIP)
- Generate ingress template (todo.local routing)
- Generate secret template (JWT, Cohere, DB)
- Add health checks and resource limits

**Success Criteria**: `helm lint` passes, chart structure complete

### Phase 3: Secrets & Configuration (Next: /sp.tasks)

**Objective**: Externalize sensitive configuration

**Tasks**:
- Create Kubernetes Secret for BETTER_AUTH_SECRET
- Create Kubernetes Secret for COHERE_API_KEY
- Create Kubernetes Secret for DATABASE_URL
- Reference secrets in deployment templates
- Document secret creation in README

**Success Criteria**: Secrets created, pods can access environment variables

### Phase 4: Deployment & Verification (Next: /sp.tasks)

**Objective**: Deploy application to Minikube

**Tasks**:
- Run `helm install todo-app ./infra/helm/todo-app`
- Wait for pods to reach Running state
- Verify services are created
- Verify ingress is configured
- Access http://todo.local
- Test full application functionality

**Success Criteria**: All pods Running, application accessible, Phase III features work

### Phase 5: AI DevOps Showcase (Next: /sp.tasks)

**Objective**: Demonstrate AI tool capabilities

**Tasks**:
- Document Gordon containerization commands
- Use kubectl-ai to scale backend replicas
- Simulate pod failure and use kubectl-ai to debug
- Use kagent to analyze cluster health
- Use kagent to suggest resource optimizations
- Record all AI tool interactions

**Success Criteria**: 3+ AI tool demonstrations documented, impressive outputs captured

### Phase 6: Polish & Documentation (Next: /sp.tasks)

**Objective**: Finalize deployment and documentation

**Tasks**:
- Update README with one-command deployment
- Create demo script for judges
- Add troubleshooting guide
- Verify no Phase III regressions
- Final end-to-end testing

**Success Criteria**: README complete, demo script ready, all tests passing

## Next Steps

1. **Review this plan** - Validate technical decisions and phase structure
2. **Run `/sp.tasks`** - Generate detailed task list from this plan
3. **Run `/sp.implement`** - Execute tasks with Claude Code + AI tools
4. **Iterate** - Refine based on implementation learnings

## Notes

- This is an infrastructure-only feature - no application code changes
- All AI tool usage must be documented for demo purposes
- Minikube resource constraints require careful resource limit configuration
- External Neon database simplifies deployment but requires network connectivity
- Demo script is critical for judge impact - prioritize impressive AI tool interactions
