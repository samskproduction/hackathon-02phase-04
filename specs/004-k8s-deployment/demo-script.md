# Demo Walkthrough Script - Kubernetes Deployment

**Feature**: 004-k8s-deployment
**Date**: 2026-02-08
**Target Duration**: 10-15 minutes
**Status**: Backend MVP Complete

## Overview

This demo showcases a production-ready Kubernetes deployment of the Todo AI Chatbot application using Docker, Helm, and Minikube.

## Demo Environment

- **Kubernetes**: Minikube 1.38.0 (local cluster)
- **Container Runtime**: Docker
- **Package Manager**: Helm 4.1.0
- **Orchestration**: kubectl 1.35.0
- **Application**: FastAPI backend with Cohere AI integration

## Pre-Demo Checklist

- [ ] Minikube cluster running (`minikube status`)
- [ ] Docker daemon configured for Minikube (`eval $(minikube docker-env)`)
- [ ] Backend image built (`docker images | grep todo-backend`)
- [ ] Helm chart validated (`helm lint infra/helm/todo-app/`)
- [ ] Secrets prepared (DATABASE_URL, COHERE_API_KEY, BETTER_AUTH_SECRET)

## Demo Script

### Part 1: Infrastructure Overview (2 minutes)

**Talking Points**:
- Cloud-native architecture with Kubernetes orchestration
- Production-ready patterns: health checks, resource limits, rolling updates
- Infrastructure as Code using Helm charts
- External PostgreSQL database (Neon)

**Commands**:
```bash
# Show cluster status
minikube status

# Show cluster resources
kubectl cluster-info

# Show enabled addons
minikube addons list | grep enabled
```

**Expected Output**:
- Minikube running with 4 CPUs, 8GB RAM
- Ingress addon enabled
- Kubernetes control plane accessible

---

### Part 2: Deployment Architecture (3 minutes)

**Talking Points**:
- Helm chart structure with templates for Deployments, Services, Ingress, Secrets
- Multi-replica backend deployment (2 pods for high availability)
- Service discovery with ClusterIP services
- Ingress routing with nginx controller
- Secure secret management

**Commands**:
```bash
# Show Helm chart structure
tree infra/helm/todo-app/

# Show Helm releases
helm list

# Show all Kubernetes resources
kubectl get all -l app.kubernetes.io/name=todo-app
```

**Expected Output**:
- Helm chart with organized templates
- todo-app release deployed
- 2 backend pods running, 1 service, 1 deployment, 1 ingress

---

### Part 3: Backend Deployment (3 minutes)

**Talking Points**:
- Python 3.11-slim base image (431MB optimized)
- Non-root user for security (UID 1001)
- Resource limits: 300m CPU, 512Mi memory
- Health checks: liveness and readiness probes
- Zero downtime with rolling updates

**Commands**:
```bash
# Show backend pods
kubectl get pods -l app.kubernetes.io/component=backend

# Show pod details
kubectl describe pod -l app.kubernetes.io/component=backend | grep -A 10 "Containers:"

# Show resource configuration
kubectl get deployment todo-app-backend -o jsonpath='{.spec.template.spec.containers[0].resources}' | jq

# Show health check configuration
kubectl get deployment todo-app-backend -o jsonpath='{.spec.template.spec.containers[0].livenessProbe}' | jq
```

**Expected Output**:
- 2/2 pods running and healthy
- Resource limits configured
- Health probes operational (15s liveness, 10s readiness)
- Zero restarts (stable deployment)

---

### Part 4: Service Discovery & Networking (2 minutes)

**Talking Points**:
- ClusterIP service for internal communication
- Service endpoints automatically managed
- Ingress routing for external access
- DNS-based service discovery

**Commands**:
```bash
# Show services
kubectl get svc -l app.kubernetes.io/name=todo-app

# Show service endpoints
kubectl get endpoints todo-app-backend

# Show ingress configuration
kubectl get ingress todo-app -o yaml | grep -A 10 "spec:"

# Test internal connectivity
kubectl run test-pod --rm -i --image=busybox --restart=Never -- \
  wget -qO- http://todo-app-backend:8000/health
```

**Expected Output**:
- Service on port 8000
- 2 endpoints (one per pod)
- Ingress routing todo.local to backend
- Health check returns: `{"status":"healthy","service":"backend"}`

---

### Part 5: Observability & Monitoring (2 minutes)

**Talking Points**:
- Structured logging with clean output
- Health check endpoints for monitoring
- Pod status and event tracking
- Resource usage monitoring (when metrics-server enabled)

**Commands**:
```bash
# Show pod logs
kubectl logs -l app.kubernetes.io/component=backend --tail=20

# Check pod health
kubectl get pods -l app.kubernetes.io/name=todo-app -o wide

# Show recent events
kubectl get events --sort-by='.lastTimestamp' | tail -10

# Show deployment status
kubectl rollout status deployment/todo-app-backend
```

**Expected Output**:
- Clean, structured logs
- All pods healthy (1/1 Ready)
- No error events
- Deployment fully rolled out

---

### Part 6: Operational Excellence (2 minutes)

**Talking Points**:
- One-command deployment with Helm
- Easy scaling and updates
- Rollback capability
- Secret management with Kubernetes Secrets

**Commands**:
```bash
# Scale deployment
kubectl scale deployment/todo-app-backend --replicas=3

# Wait for scaling
kubectl wait --for=condition=ready pod -l app.kubernetes.io/component=backend --timeout=60s

# Show scaled deployment
kubectl get pods -l app.kubernetes.io/component=backend

# Scale back
kubectl scale deployment/todo-app-backend --replicas=2

# Show Helm upgrade capability
helm upgrade todo-app infra/helm/todo-app/ --dry-run
```

**Expected Output**:
- Deployment scales to 3 replicas
- New pod starts and becomes ready
- Scales back to 2 replicas gracefully
- Helm upgrade shows what would change

---

### Part 7: Performance & Reliability (1 minute)

**Talking Points**:
- Sub-second response times (20ms measured)
- Zero downtime deployments
- Automatic pod recovery
- Resource efficiency

**Commands**:
```bash
# Test response time
time kubectl run perf-test --rm -i --image=busybox --restart=Never -- \
  wget -qO- http://todo-app-backend:8000/health

# Show pod uptime
kubectl get pods -l app.kubernetes.io/component=backend -o jsonpath='{range .items[*]}{.metadata.name}{"\t"}{.status.startTime}{"\n"}{end}'

# Show restart count
kubectl get pods -l app.kubernetes.io/component=backend -o jsonpath='{range .items[*]}{.metadata.name}{"\t"}{.status.containerStatuses[0].restartCount}{"\n"}{end}'
```

**Expected Output**:
- Response time: ~20ms
- Pods running for extended period
- Zero recent restarts

---

## Closing Summary (1 minute)

**Key Achievements**:
- ✅ Production-ready Kubernetes deployment
- ✅ High availability with 2 replicas
- ✅ Comprehensive health checks and monitoring
- ✅ Secure secret management
- ✅ Infrastructure as Code with Helm
- ✅ Sub-second response times
- ✅ Zero downtime operations

**Architecture Highlights**:
- Docker containerization with optimized images
- Kubernetes orchestration with Minikube
- Helm package management for reproducibility
- Nginx ingress for routing
- External Neon PostgreSQL database
- Non-root containers for security

**Deployment Metrics**:
- Backend image size: 431MB
- Pod startup time: ~30 seconds
- Response time: 20ms (p95 < 2s requirement)
- Resource usage: 300m CPU, 512Mi memory per pod
- Availability: 2/2 pods healthy

---

## Q&A Preparation

### Common Questions

**Q: Why is the frontend not deployed?**
A: The Phase III application code has missing npm dependencies (`@better-auth/drizzle-adapter`). The infrastructure is ready; this is an application code issue, not an infrastructure limitation.

**Q: How do you handle secrets?**
A: Kubernetes Secrets with base64 encoding. Secrets are mounted as environment variables and never committed to git. Production would use external secret managers (AWS Secrets Manager, HashiCorp Vault).

**Q: What about scaling?**
A: Horizontal scaling via `kubectl scale` or Helm values. Can add Horizontal Pod Autoscaler (HPA) for automatic scaling based on CPU/memory metrics.

**Q: How do you handle updates?**
A: Rolling updates with `maxSurge=1, maxUnavailable=0` ensures zero downtime. Helm tracks releases and supports rollback.

**Q: What about monitoring in production?**
A: Current setup uses kubectl and logs. Production would add Prometheus for metrics, Grafana for dashboards, and ELK/Loki for log aggregation.

**Q: Why Minikube instead of cloud?**
A: Local development and demo purposes. The same Helm chart works on any Kubernetes cluster (EKS, GKE, AKS) with minimal changes.

---

## Troubleshooting During Demo

### Pod Not Ready
```bash
kubectl describe pod <pod-name>
kubectl logs <pod-name>
```

### Service Not Accessible
```bash
kubectl get endpoints
kubectl get svc
```

### Ingress Issues
```bash
kubectl get ingress
kubectl describe ingress todo-app
```

---

## Cleanup After Demo

```bash
# Uninstall application
helm uninstall todo-app

# Stop Minikube
minikube stop

# Optional: Delete cluster
minikube delete
```

---

## Demo Variations

### Quick Demo (5 minutes)
- Part 1: Infrastructure Overview
- Part 3: Backend Deployment
- Part 4: Service Discovery
- Part 7: Performance

### Technical Deep Dive (20 minutes)
- All parts plus:
  - Helm chart template walkthrough
  - Dockerfile optimization discussion
  - Security best practices
  - Production deployment considerations

### AI Tools Showcase (if available)
- Gordon AI for Dockerfile optimization
- kubectl-ai for operational tasks
- kagent for cluster analysis

---

## Success Criteria

- [ ] All commands execute successfully
- [ ] Pods show 1/1 Ready status
- [ ] Health checks return healthy status
- [ ] Response time under 2 seconds
- [ ] No error messages in logs
- [ ] Scaling demonstration works
- [ ] Audience understands cloud-native architecture

---

## Notes

- Practice the demo at least once before presenting
- Have backup terminal windows ready
- Keep Minikube running throughout demo
- Monitor pod status before starting
- Have troubleshooting commands ready
- Time each section to stay within 15 minutes
