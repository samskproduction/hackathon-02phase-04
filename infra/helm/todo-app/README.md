# Todo App Helm Chart

A Helm chart for deploying the Todo AI Chatbot application to Kubernetes.

## Overview

This chart deploys a cloud-native Todo application with:
- FastAPI backend with AI chatbot integration
- Kubernetes-native configuration (Secrets, ConfigMaps)
- Ingress routing for external access
- Health checks and resource limits
- Production-ready deployment patterns

## Prerequisites

- Kubernetes 1.28+
- Helm 3.13+
- Minikube (for local deployment)
- Docker images built and available

## Installation

### Quick Start

```bash
# Install with default values
helm install todo-app .

# Install with custom secrets
helm install todo-app . \
  --set secrets.databaseUrl="postgresql://user:pass@host:5432/db" \
  --set secrets.cohereApiKey="your-cohere-api-key" \
  --set secrets.betterAuthSecret="your-jwt-secret"
```

### Using a Values File

Create `my-values.yaml`:
```yaml
backend:
  replicaCount: 3
  resources:
    limits:
      memory: 1Gi

secrets:
  databaseUrl: "postgresql://..."
  cohereApiKey: "..."
  betterAuthSecret: "..."
```

Install:
```bash
helm install todo-app . -f my-values.yaml
```

## Configuration

### Backend Configuration

| Parameter | Description | Default |
|-----------|-------------|---------|
| `backend.enabled` | Enable backend deployment | `true` |
| `backend.replicaCount` | Number of backend replicas | `2` |
| `backend.image.repository` | Backend image name | `todo-backend` |
| `backend.image.tag` | Backend image tag | `latest` |
| `backend.image.pullPolicy` | Image pull policy | `IfNotPresent` |
| `backend.service.type` | Service type | `ClusterIP` |
| `backend.service.port` | Service port | `8000` |
| `backend.resources.requests.cpu` | CPU request | `200m` |
| `backend.resources.requests.memory` | Memory request | `256Mi` |
| `backend.resources.limits.cpu` | CPU limit | `300m` |
| `backend.resources.limits.memory` | Memory limit | `512Mi` |

### Frontend Configuration

| Parameter | Description | Default |
|-----------|-------------|---------|
| `frontend.enabled` | Enable frontend deployment | `false` |
| `frontend.replicaCount` | Number of frontend replicas | `2` |
| `frontend.image.repository` | Frontend image name | `todo-frontend` |
| `frontend.image.tag` | Frontend image tag | `latest` |

**Note**: Frontend is disabled by default due to Phase III application dependency issues.

### Ingress Configuration

| Parameter | Description | Default |
|-----------|-------------|---------|
| `ingress.enabled` | Enable ingress | `true` |
| `ingress.className` | Ingress class | `nginx` |
| `ingress.host` | Ingress hostname | `todo.local` |

### Secrets Configuration

| Parameter | Description | Required |
|-----------|-------------|----------|
| `secrets.betterAuthSecret` | Better Auth JWT secret | Yes |
| `secrets.cohereApiKey` | Cohere API key | Yes |
| `secrets.databaseUrl` | PostgreSQL connection string | Yes |

**Important**: All secrets must be provided at installation time.

## Usage

### Verify Installation

```bash
# Check all resources
kubectl get all -l app.kubernetes.io/name=todo-app

# Check pods
kubectl get pods -l app.kubernetes.io/name=todo-app

# Check services
kubectl get svc -l app.kubernetes.io/name=todo-app

# Check ingress
kubectl get ingress
```

### Access the Application

#### Internal Access (from within cluster)

```bash
kubectl run test-pod --rm -i --image=busybox --restart=Never -- \
  wget -qO- http://todo-app-backend:8000/health
```

#### External Access (via Ingress)

1. Configure hosts file:
   ```bash
   echo "$(minikube ip) todo.local" >> /etc/hosts
   ```

2. Access the application:
   ```bash
   curl http://todo.local/health
   ```

### View Logs

```bash
# Backend logs
kubectl logs -l app.kubernetes.io/component=backend

# Follow logs
kubectl logs -l app.kubernetes.io/component=backend -f
```

### Scale Deployment

```bash
# Scale backend to 3 replicas
helm upgrade todo-app . --set backend.replicaCount=3

# Or use kubectl
kubectl scale deployment/todo-app-backend --replicas=3
```

## Upgrading

```bash
# Upgrade with new values
helm upgrade todo-app . -f my-values.yaml

# Upgrade with inline values
helm upgrade todo-app . --set backend.replicaCount=3
```

## Uninstalling

```bash
helm uninstall todo-app
```

## Troubleshooting

### Pods Not Starting

Check pod status and logs:
```bash
kubectl get pods -l app.kubernetes.io/name=todo-app
kubectl describe pod <pod-name>
kubectl logs <pod-name>
```

### Service Not Accessible

Verify service and endpoints:
```bash
kubectl get svc
kubectl get endpoints
```

### Ingress Not Working

Check ingress configuration:
```bash
kubectl get ingress
kubectl describe ingress todo-app
```

For detailed troubleshooting, see [troubleshooting.md](../../troubleshooting.md).

## Health Checks

The backend includes health check endpoints:

- **Liveness Probe**: `GET /health` (checks if container is alive)
- **Readiness Probe**: `GET /health` (checks if container is ready to serve traffic)

Configuration:
```yaml
livenessProbe:
  httpGet:
    path: /health
    port: 8000
  initialDelaySeconds: 15
  periodSeconds: 10

readinessProbe:
  httpGet:
    path: /health
    port: 8000
  initialDelaySeconds: 10
  periodSeconds: 5
```

## Resource Management

Default resource limits are configured for local Minikube deployment:

**Backend**:
- CPU: 200m request, 300m limit
- Memory: 256Mi request, 512Mi limit

Adjust these values based on your cluster capacity and application needs.

## Security

- Secrets are stored in Kubernetes Secrets (base64 encoded)
- Pods run as non-root users
- Resource limits prevent resource exhaustion
- Health checks ensure only healthy pods receive traffic

## Development

### Testing the Chart

```bash
# Lint the chart
helm lint .

# Test template rendering
helm template todo-app .

# Dry run installation
helm install todo-app . --dry-run --debug
```

### Chart Structure

```
todo-app/
├── Chart.yaml              # Chart metadata
├── values.yaml             # Default configuration
├── templates/
│   ├── _helpers.tpl        # Template helpers
│   ├── deployment-backend.yaml
│   ├── service-backend.yaml
│   ├── ingress.yaml
│   ├── secret.yaml
│   ├── configmap.yaml
│   └── ...
└── README.md              # This file
```

## Support

For issues and questions:
- See [troubleshooting.md](../../troubleshooting.md)
- Check [observability.md](../../observability.md) for monitoring
- Review [DEPLOYMENT-SUMMARY.md](../../DEPLOYMENT-SUMMARY.md) for deployment status

## Version

- Chart Version: 1.0.0
- App Version: 1.0.0
