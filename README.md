# Todo AI Chatbot - Cloud-Native Kubernetes Deployment

A full-stack Todo application with AI-powered chatbot, deployed on Kubernetes using Helm.

## Project Overview

This project demonstrates a complete cloud-native deployment of a Todo application with:
- **Backend**: FastAPI with Cohere AI chatbot integration
- **Frontend**: Next.js with Better Auth (Phase III - in progress)
- **Database**: External Neon PostgreSQL
- **Infrastructure**: Docker + Kubernetes + Helm
- **Deployment**: Local Minikube cluster

## Quick Start

### Prerequisites

- Docker Desktop 4.53+ (or Docker Engine)
- Minikube 1.32+
- Helm 3.13+
- kubectl 1.28+

### One-Command Deployment

```bash
# 1. Start Minikube
minikube start --cpus=4 --memory=8192 --driver=docker

# 2. Enable ingress
minikube addons enable ingress

# 3. Configure Docker to use Minikube
eval $(minikube docker-env)

# 4. Build backend image
docker build -t todo-backend:latest -f infra/docker/backend/Dockerfile ./backend

# 5. Install Helm chart
helm install todo-app infra/helm/todo-app/ \
  --set secrets.databaseUrl="your-database-url" \
  --set secrets.cohereApiKey="your-cohere-api-key" \
  --set secrets.betterAuthSecret="your-jwt-secret"

# 6. Verify deployment
kubectl get pods -l app.kubernetes.io/name=todo-app
```

### Access the Application

**Internal Access** (from within cluster):
```bash
kubectl run test-pod --rm -i --image=busybox --restart=Never -- \
  wget -qO- http://todo-app-backend:8000/health
```

**External Access** (via Ingress):
```bash
# Add to /etc/hosts (requires admin)
echo "$(minikube ip) todo.local" >> /etc/hosts

# Access the application
curl http://todo.local/health
```

## Project Structure

```
.
├── backend/                    # FastAPI backend application
│   ├── api/                   # API routes
│   ├── models/                # Database models
│   ├── services/              # Business logic
│   └── requirements.txt       # Python dependencies
│
├── frontend/                   # Next.js frontend application
│   ├── app/                   # Next.js App Router
│   ├── components/            # React components
│   └── package.json           # Node dependencies
│
├── infra/                     # Infrastructure as Code
│   ├── docker/                # Dockerfiles
│   │   ├── backend/
│   │   │   ├── Dockerfile
│   │   │   └── .dockerignore
│   │   └── frontend/
│   │       ├── Dockerfile
│   │       └── .dockerignore
│   │
│   └── helm/                  # Helm charts
│       └── todo-app/
│           ├── Chart.yaml
│           ├── values.yaml
│           ├── templates/
│           └── README.md
│
└── specs/                     # Feature specifications
    └── 004-k8s-deployment/
        ├── spec.md
        ├── plan.md
        ├── tasks.md
        ├── DEPLOYMENT-SUMMARY.md
        ├── troubleshooting.md
        └── observability.md
```

## Phase IV: Kubernetes Deployment

### Current Status

✅ **Backend Deployment**: Fully operational
- 2 backend pods running and healthy
- Service discovery configured
- Ingress routing operational
- Health checks passing
- Resource limits configured

⚠️ **Frontend Deployment**: Blocked by Phase III application dependencies
- Docker build fails due to missing npm packages
- Infrastructure is ready when application code is fixed

### Deployment Architecture

```
┌─────────────────────────────────────────────────┐
│              Minikube Cluster                    │
│                                                  │
│  ┌──────────────────────────────────────────┐  │
│  │         Ingress (nginx)                   │  │
│  │         todo.local → Backend              │  │
│  └──────────────────────────────────────────┘  │
│                      │                          │
│  ┌──────────────────────────────────────────┐  │
│  │      Backend Service (ClusterIP)         │  │
│  │            Port: 8000                     │  │
│  └──────────────────────────────────────────┘  │
│                      │                          │
│  ┌─────────────┐  ┌─────────────┐             │
│  │  Backend    │  │  Backend    │             │
│  │  Pod 1      │  │  Pod 2      │             │
│  │  (Running)  │  │  (Running)  │             │
│  └─────────────┘  └─────────────┘             │
│         │                 │                     │
│  ┌──────────────────────────────────────────┐  │
│  │    Secrets & ConfigMaps                  │  │
│  │    - Database URL                        │  │
│  │    - API Keys                            │  │
│  │    - Environment Config                  │  │
│  └──────────────────────────────────────────┘  │
└─────────────────────────────────────────────────┘
                      │
                      ▼
            External Neon PostgreSQL
```

## Documentation

### Deployment Documentation
- [Deployment Summary](specs/004-k8s-deployment/DEPLOYMENT-SUMMARY.md) - Complete deployment status
- [Helm Chart README](infra/helm/todo-app/README.md) - Chart configuration and usage
- [Troubleshooting Guide](specs/004-k8s-deployment/troubleshooting.md) - Common issues and solutions
- [Observability Guide](specs/004-k8s-deployment/observability.md) - Monitoring and logging

### Specification Documents
- [Feature Spec](specs/004-k8s-deployment/spec.md) - Requirements and user stories
- [Implementation Plan](specs/004-k8s-deployment/plan.md) - Architecture and design decisions
- [Task List](specs/004-k8s-deployment/tasks.md) - Implementation tasks and progress

## Common Operations

### Check Deployment Status
```bash
# View all resources
kubectl get all -l app.kubernetes.io/name=todo-app

# Check pod status
kubectl get pods -l app.kubernetes.io/name=todo-app

# View logs
kubectl logs -l app.kubernetes.io/component=backend -f
```

### Scale Deployment
```bash
# Scale backend to 3 replicas
kubectl scale deployment/todo-app-backend --replicas=3

# Or use Helm
helm upgrade todo-app infra/helm/todo-app/ --set backend.replicaCount=3
```

### Update Configuration
```bash
# Update secrets
helm upgrade todo-app infra/helm/todo-app/ \
  --set secrets.databaseUrl="new-database-url"

# Update resource limits
helm upgrade todo-app infra/helm/todo-app/ \
  --set backend.resources.limits.memory="1Gi"
```

### Cleanup
```bash
# Uninstall application
helm uninstall todo-app

# Stop Minikube
minikube stop

# Delete Minikube cluster
minikube delete
```

## Troubleshooting

### Pods Not Starting
```bash
kubectl describe pod <pod-name>
kubectl logs <pod-name>
```

### Service Not Accessible
```bash
kubectl get svc
kubectl get endpoints
```

### Ingress Issues
```bash
kubectl get ingress
kubectl describe ingress todo-app
```

For detailed troubleshooting, see [troubleshooting.md](specs/004-k8s-deployment/troubleshooting.md).

## Development

### Build Docker Images
```bash
# Configure Docker for Minikube
eval $(minikube docker-env)

# Build backend
docker build -t todo-backend:latest -f infra/docker/backend/Dockerfile ./backend

# Build frontend (when dependencies are fixed)
docker build -t todo-frontend:latest -f infra/docker/frontend/Dockerfile ./frontend
```

### Test Helm Chart
```bash
# Lint chart
helm lint infra/helm/todo-app/

# Test template rendering
helm template todo-app infra/helm/todo-app/

# Dry run installation
helm install todo-app infra/helm/todo-app/ --dry-run --debug
```

## Technology Stack

### Application
- **Backend**: Python 3.11, FastAPI, SQLModel, Cohere AI
- **Frontend**: Next.js 16, React 19, TypeScript, Better Auth
- **Database**: PostgreSQL (Neon)

### Infrastructure
- **Containerization**: Docker
- **Orchestration**: Kubernetes (Minikube)
- **Package Management**: Helm 3
- **Ingress**: Nginx Ingress Controller

### DevOps
- **CI/CD**: (To be implemented)
- **Monitoring**: kubectl, pod logs
- **Secret Management**: Kubernetes Secrets

## Known Issues

1. **Frontend Build**: Phase III application has missing dependencies
   - Missing: `@better-auth/drizzle-adapter`
   - Workaround: Backend-only deployment

2. **Hosts File**: Requires manual configuration for external access
   - Requires admin privileges on Windows
   - Command: `echo "192.168.49.2 todo.local" >> /etc/hosts`

3. **Metrics**: Metrics Server not installed by default
   - Enable: `minikube addons enable metrics-server`

## Contributing

1. Follow the Spec-Driven Development (SDD) process
2. Create feature specifications in `specs/`
3. Update documentation as you implement
4. Test deployments in Minikube before production

## License

ISC

## Support

For issues and questions:
- Check [troubleshooting.md](specs/004-k8s-deployment/troubleshooting.md)
- Review [DEPLOYMENT-SUMMARY.md](specs/004-k8s-deployment/DEPLOYMENT-SUMMARY.md)
- See [observability.md](specs/004-k8s-deployment/observability.md)
#   h a c k a t h o n - 0 2 _ p h a s e - 0 4  
 