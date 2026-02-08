# Contract: Backend Dockerfile Specification

**Feature**: 004-k8s-deployment | **Date**: 2026-02-08
**Purpose**: Define requirements and structure for backend (FastAPI) Docker image

## Overview

This contract specifies the exact requirements for the backend Dockerfile that containerizes the FastAPI application. The Dockerfile must produce a production-ready, optimized image suitable for Kubernetes deployment.

## Requirements

### Functional Requirements

**FR-1**: Dockerfile MUST use optimized single-stage build
- Base image: `python:3.11-slim`
- Slim variant provides balance between size and functionality

**FR-2**: Python dependencies MUST be installed from requirements.txt
- Only production dependencies
- Use pip with --no-cache-dir for smaller image

**FR-3**: Image MUST run as non-root user
- Create user with UID 1001
- Switch to non-root user before CMD

**FR-4**: Image MUST NOT contain unnecessary files
- No .pyc files, __pycache__ directories
- No test files, development tools

**FR-5**: Image MUST expose port 8000
- Standard FastAPI/uvicorn port
- Matches Kubernetes Service configuration

**FR-6**: .dockerignore MUST exclude unnecessary files
- __pycache__, .venv, .pytest_cache, .env files

**FR-7**: Application MUST start with uvicorn
- Production ASGI server
- Proper worker configuration

### Non-Functional Requirements

**NFR-1**: Image size MUST be under 500MB
- Target: ~400MB with python:3.11-slim
- Measured after build completion

**NFR-2**: Build time SHOULD be under 2 minutes
- On standard development machine
- With warm Docker cache

**NFR-3**: Image MUST pass security scanning
- No critical vulnerabilities
- Slim base reduces attack surface

**NFR-4**: Image MUST support health checks
- FastAPI health endpoint responds
- Kubernetes liveness/readiness probes compatible

## Dockerfile Structure

```dockerfile
FROM python:3.11-slim

WORKDIR /app

# Install system dependencies if needed
RUN apt-get update && apt-get install -y --no-install-recommends \
    && rm -rf /var/lib/apt/lists/*

# Create non-root user
RUN addgroup --system --gid 1001 appuser && \
    adduser --system --uid 1001 --gid 1001 appuser

# Copy requirements and install dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY . .

# Change ownership to non-root user
RUN chown -R appuser:appuser /app

# Switch to non-root user
USER appuser

# Expose port
EXPOSE 8000

# Set environment
ENV PYTHONUNBUFFERED=1
ENV PYTHONDONTWRITEBYTECODE=1

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD python -c "import requests; requests.get('http://localhost:8000/health')"

# Start application with uvicorn
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

## .dockerignore Specification

```
__pycache__
*.pyc
*.pyo
*.pyd
.Python
.venv
venv/
env/
.pytest_cache
.coverage
htmlcov/
.git
.gitignore
.env*
.vscode
.idea
*.log
*.db
*.sqlite
.mypy_cache
.ruff_cache
tests/
docs/
README.md
.DS_Store
```

## Build Commands

**Local Build**:
```bash
docker build -t todo-backend:latest -f infra/docker/backend/Dockerfile ./backend
```

**Minikube Build** (recommended):
```bash
eval $(minikube docker-env)
docker build -t todo-backend:latest -f infra/docker/backend/Dockerfile ./backend
```

**Gordon AI Build** (if available):
```bash
docker ai build --tag todo-backend:latest -f infra/docker/backend/Dockerfile ./backend
```

## Validation Criteria

**Build Validation**:
- [ ] `docker build` completes without errors
- [ ] Image size is under 500MB (`docker images todo-backend:latest`)
- [ ] No critical vulnerabilities (`docker scan todo-backend:latest`)

**Runtime Validation**:
- [ ] Container starts successfully (`docker run -p 8000:8000 todo-backend:latest`)
- [ ] Application responds to HTTP requests (`curl http://localhost:8000/health`)
- [ ] Container runs as non-root user (`docker exec <container> whoami` returns "appuser")
- [ ] Health check passes (`docker inspect <container>` shows healthy status)

**Kubernetes Validation**:
- [ ] Image loads into Minikube (`minikube image load todo-backend:latest`)
- [ ] Pod starts successfully with this image
- [ ] Liveness probe passes
- [ ] Readiness probe passes
- [ ] Can connect to external Neon database

## Environment Variables

Required at runtime (injected by Kubernetes Secret):
- `DATABASE_URL`: Neon PostgreSQL connection string
- `BETTER_AUTH_SECRET`: Better Auth JWT secret
- `COHERE_API_KEY`: Cohere API key for AI chatbot

Optional:
- `PYTHONUNBUFFERED`: Set to "1" (default in Dockerfile)
- `PYTHONDONTWRITEBYTECODE`: Set to "1" (default in Dockerfile)
- `LOG_LEVEL`: Logging level (default: "info")

## Health Check Endpoint

Backend MUST implement `/health` endpoint:

```python
@app.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat()}
```

This endpoint is used by:
- Docker HEALTHCHECK
- Kubernetes liveness probe
- Kubernetes readiness probe

## Notes

- python:3.11-slim provides good balance between size and functionality
- Single-stage build is sufficient (Python doesn't need compilation like Node.js)
- Non-root user follows security best practices
- PYTHONUNBUFFERED ensures logs appear in real-time
- PYTHONDONTWRITEBYTECODE prevents .pyc file creation
- Health check endpoint is critical for Kubernetes orchestration
- uvicorn is production-ready ASGI server for FastAPI
