# Contract: Helm Values Schema

**Feature**: 004-k8s-deployment | **Date**: 2026-02-08
**Purpose**: Define the schema and structure for Helm chart values.yaml configuration

## Overview

This contract specifies the complete schema for the `values.yaml` file in the todo-app Helm chart. The values file provides parameterized configuration for all Kubernetes resources.

## Schema Definition

### Root Structure

```yaml
# Global configuration
global:
  environment: production

# Frontend configuration
frontend:
  enabled: true
  replicaCount: 2
  image:
    repository: todo-frontend
    tag: latest
    pullPolicy: IfNotPresent
  service:
    type: ClusterIP
    port: 3000
  resources:
    requests:
      cpu: 100m
      memory: 128Mi
    limits:
      cpu: 200m
      memory: 256Mi
  livenessProbe:
    httpGet:
      path: /
      port: 3000
    initialDelaySeconds: 10
    periodSeconds: 10
    failureThreshold: 3
  readinessProbe:
    httpGet:
      path: /
      port: 3000
    initialDelaySeconds: 5
    periodSeconds: 5
    failureThreshold: 3

# Backend configuration
backend:
  enabled: true
  replicaCount: 2
  image:
    repository: todo-backend
    tag: latest
    pullPolicy: IfNotPresent
  service:
    type: ClusterIP
    port: 8000
  resources:
    requests:
      cpu: 200m
      memory: 256Mi
    limits:
      cpu: 300m
      memory: 512Mi
  livenessProbe:
    httpGet:
      path: /health
      port: 8000
    initialDelaySeconds: 15
    periodSeconds: 10
    failureThreshold: 3
  readinessProbe:
    httpGet:
      path: /health
      port: 8000
    initialDelaySeconds: 10
    periodSeconds: 5
    failureThreshold: 3

# Ingress configuration
ingress:
  enabled: true
  className: nginx
  host: todo.local
  annotations:
    nginx.ingress.kubernetes.io/rewrite-target: /
  tls: []

# Secrets configuration (values provided at install time)
secrets:
  betterAuthSecret: ""  # Set via --set or external secret
  cohereApiKey: ""      # Set via --set or external secret
  databaseUrl: ""       # Set via --set or external secret

# ConfigMap configuration (non-sensitive)
config:
  nodeEnv: production
  logLevel: info
```

## Field Specifications

### Global Configuration

| Field | Type | Required | Default | Description |
|-------|------|----------|---------|-------------|
| `global.environment` | string | No | "production" | Deployment environment |

### Frontend Configuration

| Field | Type | Required | Default | Description |
|-------|------|----------|---------|-------------|
| `frontend.enabled` | boolean | Yes | true | Enable frontend deployment |
| `frontend.replicaCount` | integer | Yes | 2 | Number of frontend replicas |
| `frontend.image.repository` | string | Yes | "todo-frontend" | Frontend image name |
| `frontend.image.tag` | string | Yes | "latest" | Frontend image tag |
| `frontend.image.pullPolicy` | string | Yes | "IfNotPresent" | Image pull policy |
| `frontend.service.type` | string | Yes | "ClusterIP" | Service type |
| `frontend.service.port` | integer | Yes | 3000 | Service port |
| `frontend.resources.requests.cpu` | string | Yes | "100m" | CPU request |
| `frontend.resources.requests.memory` | string | Yes | "128Mi" | Memory request |
| `frontend.resources.limits.cpu` | string | Yes | "200m" | CPU limit |
| `frontend.resources.limits.memory` | string | Yes | "256Mi" | Memory limit |

### Backend Configuration

| Field | Type | Required | Default | Description |
|-------|------|----------|---------|-------------|
| `backend.enabled` | boolean | Yes | true | Enable backend deployment |
| `backend.replicaCount` | integer | Yes | 2 | Number of backend replicas |
| `backend.image.repository` | string | Yes | "todo-backend" | Backend image name |
| `backend.image.tag` | string | Yes | "latest" | Backend image tag |
| `backend.image.pullPolicy` | string | Yes | "IfNotPresent" | Image pull policy |
| `backend.service.type` | string | Yes | "ClusterIP" | Service type |
| `backend.service.port` | integer | Yes | 8000 | Service port |
| `backend.resources.requests.cpu` | string | Yes | "200m" | CPU request |
| `backend.resources.requests.memory` | string | Yes | "256Mi" | Memory request |
| `backend.resources.limits.cpu` | string | Yes | "300m" | CPU limit |
| `backend.resources.limits.memory` | string | Yes | "512Mi" | Memory limit |

### Ingress Configuration

| Field | Type | Required | Default | Description |
|-------|------|----------|---------|-------------|
| `ingress.enabled` | boolean | Yes | true | Enable ingress |
| `ingress.className` | string | Yes | "nginx" | Ingress class |
| `ingress.host` | string | Yes | "todo.local" | Ingress hostname |
| `ingress.annotations` | object | No | {} | Ingress annotations |
| `ingress.tls` | array | No | [] | TLS configuration |

### Secrets Configuration

| Field | Type | Required | Default | Description |
|-------|------|----------|---------|-------------|
| `secrets.betterAuthSecret` | string | Yes | "" | Better Auth JWT secret (must be set at install) |
| `secrets.cohereApiKey` | string | Yes | "" | Cohere API key (must be set at install) |
| `secrets.databaseUrl` | string | Yes | "" | Neon database URL (must be set at install) |

### Config Configuration

| Field | Type | Required | Default | Description |
|-------|------|----------|---------|-------------|
| `config.nodeEnv` | string | No | "production" | Node environment |
| `config.logLevel` | string | No | "info" | Logging level |

## Validation Rules

**Image Configuration**:
- `pullPolicy` must be one of: "Always", "IfNotPresent", "Never"
- `tag` should not be empty (use specific version in production)

**Resource Configuration**:
- `requests` must be less than or equal to `limits`
- CPU format: number + "m" (millicores) or whole number
- Memory format: number + "Mi" or "Gi"

**Replica Configuration**:
- `replicaCount` must be >= 1
- For production, recommend >= 2 for redundancy

**Service Configuration**:
- `type` must be "ClusterIP" (internal only)
- `port` must be valid port number (1-65535)

**Ingress Configuration**:
- `host` must be valid DNS name
- `className` must match available ingress controller

**Secrets Configuration**:
- All secret fields must be provided at install time
- Empty strings will cause deployment failure

## Usage Examples

### Basic Installation

```bash
helm install todo-app ./infra/helm/todo-app \
  --set secrets.betterAuthSecret="your-secret-here" \
  --set secrets.cohereApiKey="your-api-key-here" \
  --set secrets.databaseUrl="postgresql://user:pass@host/db"
```

### Custom Resource Limits

```bash
helm install todo-app ./infra/helm/todo-app \
  --set frontend.resources.limits.memory="512Mi" \
  --set backend.resources.limits.memory="1Gi" \
  --set secrets.betterAuthSecret="..." \
  --set secrets.cohereApiKey="..." \
  --set secrets.databaseUrl="..."
```

### Custom Replica Count

```bash
helm install todo-app ./infra/helm/todo-app \
  --set frontend.replicaCount=3 \
  --set backend.replicaCount=5 \
  --set secrets.betterAuthSecret="..." \
  --set secrets.cohereApiKey="..." \
  --set secrets.databaseUrl="..."
```

### Using Values File

Create `my-values.yaml`:
```yaml
frontend:
  replicaCount: 3
  resources:
    limits:
      memory: 512Mi

backend:
  replicaCount: 5
  resources:
    limits:
      memory: 1Gi

secrets:
  betterAuthSecret: "your-secret"
  cohereApiKey: "your-key"
  databaseUrl: "postgresql://..."
```

Install:
```bash
helm install todo-app ./infra/helm/todo-app -f my-values.yaml
```

## Template Usage

In Helm templates, access values using:

```yaml
# Deployment template
replicas: {{ .Values.frontend.replicaCount }}
image: {{ .Values.frontend.image.repository }}:{{ .Values.frontend.image.tag }}

# Secret template
data:
  BETTER_AUTH_SECRET: {{ .Values.secrets.betterAuthSecret | b64enc | quote }}
  COHERE_API_KEY: {{ .Values.secrets.cohereApiKey | b64enc | quote }}
  DATABASE_URL: {{ .Values.secrets.databaseUrl | b64enc | quote }}
```

## Notes

- All secrets must be provided at install time (no defaults)
- Resource limits are conservative for local Minikube
- Image tags should be specific versions in production (not "latest")
- Health check configurations are tuned for local deployment
- Ingress requires /etc/hosts entry for todo.local
