# Troubleshooting Guide - Kubernetes Deployment

**Feature**: 004-k8s-deployment
**Date**: 2026-02-08

## Common Issues and Solutions

### 1. Pods Not Starting

**Symptoms**:
- Pods stuck in `Pending`, `ContainerCreating`, or `CrashLoopBackOff` state
- `kubectl get pods` shows 0/1 Ready

**Diagnosis**:
```bash
kubectl get pods -l app.kubernetes.io/name=todo-app
kubectl describe pod <pod-name>
kubectl logs <pod-name>
```

**Common Causes**:

#### Missing Dependencies
**Error**: `ModuleNotFoundError: No module named 'pydantic_settings'`

**Solution**: Update requirements.txt and rebuild image
```bash
# Add missing package to requirements.txt
echo "pydantic-settings==2.1.0" >> backend/requirements.txt

# Rebuild image
eval $(minikube docker-env)
docker build -t todo-backend:latest -f infra/docker/backend/Dockerfile ./backend

# Restart deployment
kubectl rollout restart deployment/todo-app-backend
```

#### Image Pull Errors
**Error**: `ImagePullBackOff` or `ErrImagePull`

**Solution**: Ensure Docker is using Minikube daemon
```bash
eval $(minikube docker-env)
docker images | grep todo  # Verify images exist
```

#### Resource Constraints
**Error**: `Insufficient cpu` or `Insufficient memory`

**Solution**: Adjust resource limits in values.yaml
```yaml
backend:
  resources:
    limits:
      cpu: 200m      # Reduce from 300m
      memory: 256Mi  # Reduce from 512Mi
```

### 2. Health Check Failures

**Symptoms**:
- Pods restarting frequently
- `Readiness probe failed` or `Liveness probe failed` in events

**Diagnosis**:
```bash
kubectl describe pod <pod-name> | grep -A 10 "Events"
kubectl logs <pod-name>
```

**Solutions**:

#### Increase Probe Delays
```yaml
livenessProbe:
  initialDelaySeconds: 30  # Increase from 15
  periodSeconds: 15        # Increase from 10
```

#### Check Health Endpoint
```bash
kubectl exec -it <pod-name> -- wget -qO- http://localhost:8000/health
```

### 3. Service Not Accessible

**Symptoms**:
- Cannot connect to service from within cluster
- `Connection refused` errors

**Diagnosis**:
```bash
kubectl get svc
kubectl get endpoints
kubectl describe svc todo-app-backend
```

**Solutions**:

#### Verify Service Selector
```bash
kubectl get pods --show-labels
kubectl describe svc todo-app-backend | grep Selector
```

#### Test Internal Connectivity
```bash
kubectl run test-pod --rm -i --image=busybox --restart=Never -- \
  wget -qO- http://todo-app-backend:8000/health
```

### 4. Ingress Not Working

**Symptoms**:
- Cannot access application via todo.local
- `Connection refused` or timeout errors

**Diagnosis**:
```bash
kubectl get ingress
kubectl describe ingress todo-app
kubectl logs -n ingress-nginx -l app.kubernetes.io/name=ingress-nginx
```

**Solutions**:

#### Verify Ingress Controller
```bash
kubectl get pods -n ingress-nginx
minikube addons list | grep ingress
```

#### Enable Ingress Addon
```bash
minikube addons enable ingress
kubectl wait --namespace ingress-nginx \
  --for=condition=ready pod \
  --selector=app.kubernetes.io/component=controller \
  --timeout=120s
```

#### Configure Hosts File
```bash
# Get Minikube IP
minikube ip

# Add to /etc/hosts (requires admin)
echo "192.168.49.2 todo.local" >> /etc/hosts
```

#### Test Ingress
```bash
curl -H "Host: todo.local" http://192.168.49.2/health
```

### 5. Secret Configuration Issues

**Symptoms**:
- Pods failing with authentication errors
- Environment variables not set

**Diagnosis**:
```bash
kubectl get secrets
kubectl describe secret todo-app-secrets
kubectl exec -it <pod-name> -- env | grep DATABASE_URL
```

**Solutions**:

#### Update Secrets
```bash
# Update values.yaml with correct secrets
helm upgrade todo-app infra/helm/todo-app/ \
  --set secrets.databaseUrl="postgresql://..." \
  --set secrets.cohereApiKey="..." \
  --set secrets.betterAuthSecret="..."
```

#### Verify Secret Mounting
```bash
kubectl describe pod <pod-name> | grep -A 5 "Environment"
```

### 6. Helm Chart Issues

**Symptoms**:
- `helm install` fails
- Template rendering errors

**Diagnosis**:
```bash
helm lint infra/helm/todo-app/
helm template todo-app infra/helm/todo-app/
```

**Solutions**:

#### Validate Chart Structure
```bash
helm lint infra/helm/todo-app/
```

#### Test Template Rendering
```bash
helm template todo-app infra/helm/todo-app/ --debug
```

#### Uninstall and Reinstall
```bash
helm uninstall todo-app
helm install todo-app infra/helm/todo-app/
```

### 7. Minikube Issues

**Symptoms**:
- Cluster not responding
- `kubectl` commands timing out

**Diagnosis**:
```bash
minikube status
kubectl cluster-info
```

**Solutions**:

#### Restart Minikube
```bash
minikube stop
minikube start --cpus=4 --memory=8192
```

#### Delete and Recreate
```bash
minikube delete
minikube start --cpus=4 --memory=8192 --driver=docker
minikube addons enable ingress
```

#### Check Docker Daemon
```bash
eval $(minikube docker-env)
docker ps
```

### 8. Frontend Build Failures

**Symptoms**:
- Frontend Docker build fails
- `Module not found` errors

**Known Issue**: Phase III application has missing dependencies

**Workaround**: Deploy backend only
```yaml
# In values.yaml
frontend:
  enabled: false
```

**Fix** (when Phase III is updated):
```bash
# Install missing packages
cd frontend
npm install @better-auth/drizzle-adapter

# Rebuild image
eval $(minikube docker-env)
docker build -t todo-frontend:latest -f infra/docker/frontend/Dockerfile ./frontend
```

## Quick Diagnostic Commands

### Check Everything
```bash
kubectl get all -l app.kubernetes.io/name=todo-app
kubectl get ingress
kubectl get secrets
kubectl get configmaps
```

### Check Pod Health
```bash
kubectl get pods -l app.kubernetes.io/name=todo-app
kubectl describe pod -l app.kubernetes.io/component=backend
kubectl logs -l app.kubernetes.io/component=backend --tail=50
```

### Check Networking
```bash
kubectl get svc
kubectl get endpoints
kubectl get ingress
```

### Check Events
```bash
kubectl get events --sort-by='.lastTimestamp' | tail -20
```

## Getting Help

### View Logs
```bash
# Pod logs
kubectl logs <pod-name>
kubectl logs <pod-name> --previous  # Previous container

# Ingress controller logs
kubectl logs -n ingress-nginx -l app.kubernetes.io/name=ingress-nginx
```

### Describe Resources
```bash
kubectl describe pod <pod-name>
kubectl describe svc <service-name>
kubectl describe ingress <ingress-name>
```

### Interactive Debugging
```bash
# Shell into pod
kubectl exec -it <pod-name> -- /bin/sh

# Run test pod
kubectl run debug-pod --rm -i --image=busybox --restart=Never -- sh
```

## Prevention Best Practices

1. **Always validate Helm charts before deploying**:
   ```bash
   helm lint infra/helm/todo-app/
   helm template todo-app infra/helm/todo-app/
   ```

2. **Test Docker images locally first**:
   ```bash
   docker run -p 8000:8000 todo-backend:latest
   ```

3. **Use proper resource limits**:
   - Set appropriate CPU and memory limits
   - Monitor resource usage

4. **Configure health checks properly**:
   - Set appropriate initial delays
   - Test health endpoints before deploying

5. **Keep secrets secure**:
   - Never commit secrets to git
   - Use Kubernetes Secrets for sensitive data

6. **Monitor pod logs regularly**:
   ```bash
   kubectl logs -l app.kubernetes.io/name=todo-app -f
   ```
