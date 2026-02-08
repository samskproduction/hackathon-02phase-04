# Quick Start Guide: Cloud-Native Kubernetes Deployment

**Feature**: 004-k8s-deployment | **Date**: 2026-02-08
**Purpose**: Step-by-step guide for deploying Todo AI Chatbot to local Minikube

## Prerequisites

Before starting, ensure you have:

- [ ] Docker Desktop 4.53+ installed (with Gordon AI Beta enabled, optional)
- [ ] Minikube 1.32+ installed
- [ ] Helm 3.13+ installed
- [ ] kubectl 1.28+ installed
- [ ] kubectl-ai installed (optional, for AI demos)
- [ ] kagent installed (optional, for AI demos)
- [ ] 8GB RAM available for Minikube
- [ ] 4 CPU cores available for Minikube
- [ ] Phase III application code (frontend + backend)
- [ ] Neon PostgreSQL database credentials
- [ ] Better Auth secret
- [ ] Cohere API key

## One-Command Deployment

For experienced users, the complete deployment can be done with:

```bash
# Start Minikube
minikube start --cpus=4 --memory=8192 --driver=docker

# Enable ingress
minikube addons enable ingress

# Configure Docker to use Minikube
eval $(minikube docker-env)

# Build images
docker build -t todo-frontend:latest -f infra/docker/frontend/Dockerfile ./frontend
docker build -t todo-backend:latest -f infra/docker/backend/Dockerfile ./backend

# Add hosts entry (manual step required)
echo "$(minikube ip) todo.local" | sudo tee -a /etc/hosts

# Install Helm chart
helm install todo-app ./infra/helm/todo-app \
  --set secrets.betterAuthSecret="YOUR_SECRET" \
  --set secrets.cohereApiKey="YOUR_API_KEY" \
  --set secrets.databaseUrl="YOUR_DATABASE_URL"

# Wait for pods
kubectl wait --for=condition=ready pod -l app.kubernetes.io/name=todo-app --timeout=120s

# Access application
open http://todo.local
```

## Detailed Step-by-Step Guide

### Step 1: Start Minikube Cluster

Start Minikube with appropriate resources:

```bash
minikube start --cpus=4 --memory=8192 --driver=docker
```

**Expected Output**:
```
😄  minikube v1.32.0 on Darwin 13.0
✨  Using the docker driver based on user configuration
👍  Starting control plane node minikube in cluster minikube
🚜  Pulling base image ...
🔥  Creating docker container (CPUs=4, Memory=8192MB) ...
🐳  Preparing Kubernetes v1.28.3 on Docker 24.0.7 ...
🔗  Configuring bridge CNI (Container Networking Interface) ...
🔎  Verifying Kubernetes components...
🌟  Enabled addons: storage-provisioner, default-storageclass
🏄  Done! kubectl is now configured to use "minikube" cluster and "default" namespace by default
```

**Validation**:
```bash
kubectl get nodes
# Should show: minikube   Ready   control-plane   1m   v1.28.3
```

### Step 2: Enable Ingress Addon

Enable the nginx ingress controller:

```bash
minikube addons enable ingress
```

**Expected Output**:
```
💡  ingress is an addon maintained by Kubernetes. For any concerns contact minikube on GitHub.
    ▪ Using image registry.k8s.io/ingress-nginx/controller:v1.9.4
    ▪ Using image registry.k8s.io/ingress-nginx/kube-webhook-certgen:v20231011-8b53cabe0
🔎  Verifying ingress addon...
🌟  The 'ingress' addon is enabled
```

**Validation**:
```bash
kubectl get pods -n ingress-nginx
# Should show ingress-nginx-controller pod in Running state
```

### Step 3: Configure Hosts File

Add todo.local to your hosts file:

**macOS/Linux**:
```bash
echo "$(minikube ip) todo.local" | sudo tee -a /etc/hosts
```

**Windows** (PowerShell as Administrator):
```powershell
Add-Content -Path C:\Windows\System32\drivers\etc\hosts -Value "$(minikube ip) todo.local"
```

**Validation**:
```bash
ping todo.local
# Should resolve to Minikube IP
```

### Step 4: Configure Docker for Minikube

Point Docker CLI to Minikube's Docker daemon:

```bash
eval $(minikube docker-env)
```

**Windows PowerShell**:
```powershell
& minikube -p minikube docker-env --shell powershell | Invoke-Expression
```

**Validation**:
```bash
docker ps
# Should show Minikube containers
```

### Step 5: Build Docker Images

Build frontend and backend images inside Minikube:

**Frontend**:
```bash
docker build -t todo-frontend:latest -f infra/docker/frontend/Dockerfile ./frontend
```

**Backend**:
```bash
docker build -t todo-backend:latest -f infra/docker/backend/Dockerfile ./backend
```

**Alternative: Using Gordon AI** (if available):
```bash
docker ai build --tag todo-frontend:latest -f infra/docker/frontend/Dockerfile ./frontend
docker ai build --tag todo-backend:latest -f infra/docker/backend/Dockerfile ./backend
```

**Validation**:
```bash
docker images | grep todo
# Should show:
# todo-frontend   latest   <image-id>   <time>   <size>
# todo-backend    latest   <image-id>   <time>   <size>
```

### Step 6: Prepare Secrets

Create a values file with your secrets:

```bash
cat > my-secrets.yaml <<EOF
secrets:
  betterAuthSecret: "your-better-auth-secret-here"
  cohereApiKey: "your-cohere-api-key-here"
  databaseUrl: "postgresql://user:password@host.neon.tech/dbname?sslmode=require"
EOF
```

**Security Note**: Never commit this file to version control!

### Step 7: Install Helm Chart

Install the todo-app Helm chart:

```bash
helm install todo-app ./infra/helm/todo-app -f my-secrets.yaml
```

**Alternative: Using --set flags**:
```bash
helm install todo-app ./infra/helm/todo-app \
  --set secrets.betterAuthSecret="YOUR_SECRET" \
  --set secrets.cohereApiKey="YOUR_API_KEY" \
  --set secrets.databaseUrl="YOUR_DATABASE_URL"
```

**Expected Output**:
```
NAME: todo-app
LAST DEPLOYED: <timestamp>
NAMESPACE: default
STATUS: deployed
REVISION: 1
TEST SUITE: None
```

### Step 8: Wait for Pods to be Ready

Wait for all pods to reach Running state:

```bash
kubectl wait --for=condition=ready pod -l app.kubernetes.io/name=todo-app --timeout=120s
```

**Monitor Progress**:
```bash
kubectl get pods -w
# Watch pods transition from Pending → ContainerCreating → Running
```

**Validation**:
```bash
kubectl get pods
# Should show:
# NAME                                    READY   STATUS    RESTARTS   AGE
# todo-app-frontend-xxxxxxxxxx-xxxxx     1/1     Running   0          1m
# todo-app-frontend-xxxxxxxxxx-xxxxx     1/1     Running   0          1m
# todo-app-backend-xxxxxxxxxx-xxxxx      1/1     Running   0          1m
# todo-app-backend-xxxxxxxxxx-xxxxx      1/1     Running   0          1m
```

### Step 9: Verify Services and Ingress

Check that services and ingress are created:

```bash
kubectl get svc
kubectl get ingress
```

**Expected Output**:
```
# Services
NAME                    TYPE        CLUSTER-IP      EXTERNAL-IP   PORT(S)    AGE
todo-app-frontend       ClusterIP   10.96.xxx.xxx   <none>        3000/TCP   1m
todo-app-backend        ClusterIP   10.96.xxx.xxx   <none>        8000/TCP   1m

# Ingress
NAME       CLASS   HOSTS        ADDRESS          PORTS   AGE
todo-app   nginx   todo.local   192.168.xx.xx    80      1m
```

### Step 10: Access Application

Open the application in your browser:

```bash
# macOS
open http://todo.local

# Linux
xdg-open http://todo.local

# Windows
start http://todo.local
```

**Validation**:
- [ ] Frontend loads successfully
- [ ] Can log in with existing credentials
- [ ] Can create, view, update, delete tasks
- [ ] AI chatbot responds to natural language
- [ ] All Phase III functionality works

## AI Tool Demonstrations

### Using kubectl-ai

Scale backend deployment:
```bash
kubectl-ai "scale backend deployment to 3 replicas"
```

Debug pod issues:
```bash
kubectl-ai "explain why pod todo-app-backend-xxx is crashing"
```

Create resources:
```bash
kubectl-ai "create a service for frontend on port 3000"
```

### Using kagent

Analyze cluster health:
```bash
kagent "check cluster health"
```

Optimize resources:
```bash
kagent "suggest resource limits for frontend deployment"
```

Debug high CPU:
```bash
kagent "why is backend pod using high CPU?"
```

## Troubleshooting

### Pods Not Starting

**Check pod status**:
```bash
kubectl describe pod <pod-name>
```

**Check logs**:
```bash
kubectl logs <pod-name>
```

**Common Issues**:
- Image pull errors: Ensure images are built in Minikube Docker
- Secret errors: Verify secrets are created correctly
- Resource limits: Check if Minikube has sufficient resources

### Ingress Not Working

**Check ingress controller**:
```bash
kubectl get pods -n ingress-nginx
```

**Check hosts file**:
```bash
cat /etc/hosts | grep todo.local
```

**Check ingress resource**:
```bash
kubectl describe ingress todo-app
```

### Database Connection Issues

**Check secret**:
```bash
kubectl get secret todo-app-secrets -o yaml
```

**Test connection from pod**:
```bash
kubectl exec -it <backend-pod> -- env | grep DATABASE_URL
```

## Cleanup

To remove the deployment:

```bash
# Uninstall Helm chart
helm uninstall todo-app

# Stop Minikube
minikube stop

# Delete Minikube cluster (optional)
minikube delete
```

## Next Steps

After successful deployment:

1. Run `/sp.tasks` to generate detailed implementation tasks
2. Use AI tools (Gordon, kubectl-ai, kagent) for demonstrations
3. Test all Phase III functionality in Kubernetes environment
4. Prepare demo script for hackathon judges
5. Document all AI tool interactions for presentation

## Quick Reference

**Useful Commands**:
```bash
# View all resources
kubectl get all

# View logs
kubectl logs -f <pod-name>

# Execute command in pod
kubectl exec -it <pod-name> -- /bin/sh

# Port forward (for debugging)
kubectl port-forward svc/todo-app-frontend 3000:3000

# Restart deployment
kubectl rollout restart deployment/todo-app-frontend

# View Helm releases
helm list

# Upgrade Helm release
helm upgrade todo-app ./infra/helm/todo-app -f my-secrets.yaml
```

**Minikube Commands**:
```bash
# Get Minikube IP
minikube ip

# SSH into Minikube
minikube ssh

# View Minikube dashboard
minikube dashboard

# Check Minikube status
minikube status
```
