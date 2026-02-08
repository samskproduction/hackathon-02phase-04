# Data Model: Infrastructure Entities

**Feature**: 004-k8s-deployment | **Date**: 2026-02-08
**Purpose**: Define infrastructure entities and their relationships for cloud-native deployment

## Overview

This document describes the infrastructure entities (not application data models) that comprise the Phase IV cloud-native deployment. These entities represent Docker images, Kubernetes resources, Helm charts, and their relationships.

## Entity Definitions

### 1. Docker Image

**Purpose**: Containerized application artifact containing frontend or backend code with all dependencies

**Attributes**:
- `name`: Image name (e.g., "todo-frontend", "todo-backend")
- `tag`: Version identifier (e.g., "latest", "v1.0.0")
- `registry`: Image registry location (local Minikube registry)
- `size`: Image size in MB (target: frontend <200MB, backend <500MB)
- `baseImage`: Parent image (e.g., "node:20-alpine", "python:3.11-slim")
- `buildStage`: Build strategy (multi-stage for frontend, single-stage for backend)
- `layers`: Number of image layers
- `createdAt`: Build timestamp

**Relationships**:
- Built FROM base image (node:20-alpine, python:3.11-slim)
- Referenced BY Kubernetes Deployment
- Stored IN Minikube image registry

**Validation Rules**:
- Image must build successfully without errors
- Image size must be within targets (frontend <200MB, backend <500MB)
- Image must not contain hardcoded secrets
- Image must run as non-root user

**States**:
- `building`: Docker build in progress
- `built`: Image successfully created
- `pushed`: Image available in registry (Minikube)
- `failed`: Build failed

### 2. Helm Chart

**Purpose**: Package containing Kubernetes resource templates and configuration values for deploying the Todo AI Chatbot

**Attributes**:
- `name`: Chart name ("todo-app")
- `version`: Chart version (e.g., "1.0.0")
- `appVersion`: Application version (e.g., "4.0.0" for Phase IV)
- `description`: Chart description
- `templates`: List of template files (deployment, service, ingress, secret, configmap)
- `values`: Default configuration values
- `dependencies`: Chart dependencies (none for this chart)

**Relationships**:
- CONTAINS Kubernetes resource templates
- REFERENCES Docker images via values.yaml
- DEPLOYED TO Minikube cluster
- CREATES Kubernetes resources on installation

**Validation Rules**:
- Chart must pass `helm lint` validation
- All templates must render without errors
- Values.yaml must have valid schema
- Chart.yaml must have required metadata

**States**:
- `created`: Chart files generated
- `validated`: Passed helm lint
- `packaged`: Helm package (.tgz) created
- `installed`: Deployed to cluster
- `failed`: Installation failed

### 3. Kubernetes Deployment

**Purpose**: Manages replicated pods for frontend or backend application

**Attributes**:
- `name`: Deployment name (e.g., "todo-frontend-deployment", "todo-backend-deployment")
- `namespace`: Kubernetes namespace (default: "default")
- `replicas`: Number of pod replicas (2 for both frontend and backend)
- `selector`: Label selector for pods
- `template`: Pod template specification
- `strategy`: Update strategy (RollingUpdate with maxSurge=1, maxUnavailable=0)
- `revisionHistoryLimit`: Number of old ReplicaSets to retain (10)

**Relationships**:
- MANAGES Kubernetes Pods
- REFERENCES Docker Image
- USES Kubernetes Secret for environment variables
- EXPOSED BY Kubernetes Service

**Validation Rules**:
- Replicas must be >= 1
- Resource requests must be <= limits
- Health checks must be configured
- Image pull policy must be valid

**States**:
- `pending`: Deployment created, pods not ready
- `progressing`: Pods being created/updated
- `available`: All replicas ready
- `failed`: Deployment failed

### 4. Kubernetes Service

**Purpose**: Network abstraction providing stable endpoint for accessing pods

**Attributes**:
- `name`: Service name (e.g., "frontend-service", "backend-service")
- `namespace`: Kubernetes namespace (default: "default")
- `type`: Service type (ClusterIP for internal communication)
- `selector`: Label selector matching deployment pods
- `ports`: Port mappings (frontend:3000, backend:8000)
- `clusterIP`: Internal cluster IP (auto-assigned)

**Relationships**:
- ROUTES TO Kubernetes Pods (via selector)
- REFERENCED BY Kubernetes Ingress
- CREATED BY Helm Chart

**Validation Rules**:
- Type must be ClusterIP (internal only)
- Selector must match deployment labels
- Ports must be valid (1-65535)
- Target port must match container port

**States**:
- `pending`: Service created, endpoints not ready
- `active`: Service routing to healthy pods
- `no-endpoints`: No matching pods available

### 5. Kubernetes Ingress

**Purpose**: HTTP routing rule mapping external host (todo.local) to internal services

**Attributes**:
- `name`: Ingress name ("todo-ingress")
- `namespace`: Kubernetes namespace (default: "default")
- `ingressClassName`: Ingress controller class ("nginx")
- `host`: External hostname ("todo.local")
- `rules`: Routing rules (/ → frontend-service, /api → backend-service)
- `tls`: TLS configuration (none for local deployment)

**Relationships**:
- ROUTES TO Kubernetes Services
- MANAGED BY nginx-ingress controller
- REQUIRES /etc/hosts entry (todo.local → Minikube IP)

**Validation Rules**:
- Host must be valid DNS name
- Rules must reference existing services
- Ingress class must be available in cluster
- Paths must not conflict

**States**:
- `pending`: Ingress created, controller not ready
- `active`: Routing traffic to services
- `failed`: Configuration error

### 6. Kubernetes Secret

**Purpose**: Encrypted storage for sensitive data (JWT secrets, API keys, database credentials)

**Attributes**:
- `name`: Secret name ("todo-secrets")
- `namespace`: Kubernetes namespace (default: "default")
- `type`: Secret type (Opaque for generic key-value)
- `data`: Base64-encoded key-value pairs
  - `BETTER_AUTH_SECRET`: Better Auth JWT secret
  - `COHERE_API_KEY`: Cohere API key for AI chatbot
  - `DATABASE_URL`: Neon PostgreSQL connection string

**Relationships**:
- REFERENCED BY Kubernetes Deployments (envFrom)
- CREATED BY Helm Chart (or manually via kubectl)
- INJECTED INTO Pods as environment variables

**Validation Rules**:
- All required keys must be present
- Values must be base64-encoded
- Secret must exist before deployment
- No plaintext secrets in values.yaml

**States**:
- `created`: Secret exists in cluster
- `referenced`: Used by deployments
- `missing`: Secret not found (deployment fails)

### 7. Kubernetes Pod

**Purpose**: Running instance of containerized frontend or backend application

**Attributes**:
- `name`: Pod name (auto-generated with deployment prefix)
- `namespace`: Kubernetes namespace (default: "default")
- `status`: Pod status (Pending, Running, Failed, Succeeded)
- `phase`: Current lifecycle phase
- `containers`: List of containers (1 per pod)
- `restartCount`: Number of container restarts
- `nodeName`: Node where pod is scheduled (minikube)

**Relationships**:
- MANAGED BY Kubernetes Deployment
- RUNS Docker Image
- RECEIVES TRAFFIC FROM Kubernetes Service
- ACCESSES Kubernetes Secret

**Validation Rules**:
- Must pass health checks (liveness, readiness)
- Resource usage must stay within limits
- Restart count should be 0 (no crashes)
- Status should be Running

**States**:
- `Pending`: Pod created, waiting for scheduling
- `ContainerCreating`: Pulling image, starting container
- `Running`: Container running, health checks passing
- `CrashLoopBackOff`: Container repeatedly failing
- `Failed`: Pod terminated with error
- `Succeeded`: Pod completed successfully

### 8. Minikube Cluster

**Purpose**: Single-node local Kubernetes environment hosting the entire application stack

**Attributes**:
- `name`: Cluster name ("minikube")
- `driver`: Virtualization driver ("docker")
- `kubernetesVersion`: K8s version (1.28+)
- `cpus`: Allocated CPU cores (4)
- `memory`: Allocated RAM in MB (8192)
- `nodes`: Number of nodes (1)
- `addons`: Enabled addons (["ingress"])

**Relationships**:
- HOSTS Kubernetes resources (Deployments, Services, Ingress, Secrets, Pods)
- RUNS Docker images
- PROVIDES Ingress controller

**Validation Rules**:
- Must have sufficient resources (4GB RAM, 2 CPU minimum)
- Ingress addon must be enabled
- Cluster must be in Running state
- kubectl must be able to connect

**States**:
- `stopped`: Cluster not running
- `starting`: Cluster initializing
- `running`: Cluster operational
- `paused`: Cluster paused
- `failed`: Cluster error

## Entity Relationships Diagram

```
Minikube Cluster
├── Helm Chart (todo-app)
│   ├── CREATES → Kubernetes Deployment (frontend)
│   │   ├── MANAGES → Kubernetes Pod (frontend-xxx)
│   │   │   └── RUNS → Docker Image (todo-frontend:latest)
│   │   └── USES → Kubernetes Secret (todo-secrets)
│   ├── CREATES → Kubernetes Deployment (backend)
│   │   ├── MANAGES → Kubernetes Pod (backend-xxx)
│   │   │   └── RUNS → Docker Image (todo-backend:latest)
│   │   └── USES → Kubernetes Secret (todo-secrets)
│   ├── CREATES → Kubernetes Service (frontend-service)
│   │   └── ROUTES TO → Kubernetes Pod (frontend-xxx)
│   ├── CREATES → Kubernetes Service (backend-service)
│   │   └── ROUTES TO → Kubernetes Pod (backend-xxx)
│   ├── CREATES → Kubernetes Ingress (todo-ingress)
│   │   ├── ROUTES TO → Kubernetes Service (frontend-service)
│   │   └── ROUTES TO → Kubernetes Service (backend-service)
│   └── CREATES → Kubernetes Secret (todo-secrets)
└── EXTERNAL → Neon PostgreSQL Database
```

## Infrastructure Lifecycle

1. **Build Phase**: Docker Images created from application code
2. **Package Phase**: Helm Chart generated with templates and values
3. **Deploy Phase**: Helm Chart installed to Minikube Cluster
4. **Runtime Phase**: Kubernetes manages Pods, Services, Ingress
5. **Scale Phase**: Deployments adjusted via kubectl-ai
6. **Monitor Phase**: kagent analyzes cluster health
7. **Update Phase**: Helm upgrade with new image tags
8. **Teardown Phase**: Helm uninstall removes all resources

## Notes

- All entities are infrastructure components, not application data models
- Entities follow Kubernetes API conventions and naming
- Relationships enforce proper dependency ordering during deployment
- State transitions enable validation at each lifecycle phase
- External database (Neon) is not managed by Kubernetes
