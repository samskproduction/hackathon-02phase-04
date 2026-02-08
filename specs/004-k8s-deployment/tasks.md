# Tasks: Cloud-Native Kubernetes Deployment

**Input**: Design documents from `/specs/004-k8s-deployment/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Tests are NOT explicitly requested in the specification. This task list focuses on infrastructure implementation and validation.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

Infrastructure layer at repository root:
- `infra/docker/` - Dockerfiles and .dockerignore
- `infra/helm/todo-app/` - Helm chart
- `specs/004-k8s-deployment/` - Documentation
- Existing application code: `frontend/`, `backend/` (unchanged)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create infrastructure directory structure and verify prerequisites

- [x] T001 Create infra directory structure (infra/docker/frontend/, infra/docker/backend/, infra/helm/todo-app/)
- [x] T002 [P] Verify Docker Desktop 4.53+ installed and running
- [x] T003 [P] Verify Minikube 1.32+ installed
- [x] T004 [P] Verify Helm 3.13+ installed
- [x] T005 [P] Verify kubectl 1.28+ installed
- [x] T006 [P] Check Gordon AI availability (Docker Desktop Beta feature)
- [x] T007 [P] Check kubectl-ai installation (optional for demos)
- [x] T008 [P] Check kagent installation (optional for demos)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T009 Start Minikube cluster with 4 CPU and 8GB RAM (minikube start --cpus=4 --memory=8192 --driver=docker)
- [X] T010 Enable Minikube ingress addon (minikube addons enable ingress)
- [X] T011 Verify Minikube cluster is running (kubectl get nodes)
- [X] T012 Verify ingress controller is running (kubectl get pods -n ingress-nginx)
- [X] T013 Configure Docker to use Minikube daemon (eval $(minikube docker-env))
- [ ] T014 Add todo.local to /etc/hosts file pointing to Minikube IP
- [ ] T015 Verify todo.local resolves to Minikube IP (ping todo.local)

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Basic Cloud-Native Deployment (Priority: P1) 🎯 MVP

**Goal**: Deploy Todo AI Chatbot to Kubernetes with full Phase III functionality working

**Independent Test**: Run `minikube start`, `helm install todo-app ./infra/helm/todo-app`, access http://todo.local, verify login, task CRUD, and AI chatbot work correctly

### Containerization

- [X] T016 [P] [US1] Create frontend .dockerignore in infra/docker/frontend/.dockerignore
- [X] T017 [P] [US1] Create backend .dockerignore in infra/docker/backend/.dockerignore
- [X] T018 [US1] Generate frontend Dockerfile using Gordon AI or create multi-stage Dockerfile in infra/docker/frontend/Dockerfile
- [X] T019 [US1] Generate backend Dockerfile using Gordon AI or create optimized Dockerfile in infra/docker/backend/Dockerfile
- [ ] T020 [US1] Build frontend Docker image (docker build -t todo-frontend:latest -f infra/docker/frontend/Dockerfile ./frontend)
- [X] T021 [US1] Build backend Docker image (docker build -t todo-backend:latest -f infra/docker/backend/Dockerfile ./backend)
- [ ] T022 [P] [US1] Validate frontend image size is under 200MB (docker images todo-frontend:latest)
- [X] T023 [P] [US1] Validate backend image size is under 500MB (docker images todo-backend:latest)
- [ ] T024 [P] [US1] Test frontend container runs locally (docker run -p 3000:3000 todo-frontend:latest)
- [X] T025 [P] [US1] Test backend container runs locally (docker run -p 8000:8000 todo-backend:latest)

### Helm Chart Structure

- [X] T026 [P] [US1] Create Chart.yaml with metadata in infra/helm/todo-app/Chart.yaml
- [X] T027 [P] [US1] Create values.yaml with default configuration in infra/helm/todo-app/values.yaml
- [X] T028 [P] [US1] Create _helpers.tpl with template functions in infra/helm/todo-app/templates/_helpers.tpl
- [X] T029 [P] [US1] Create frontend deployment template in infra/helm/todo-app/templates/deployment-frontend.yaml
- [X] T030 [P] [US1] Create backend deployment template in infra/helm/todo-app/templates/deployment-backend.yaml
- [X] T031 [P] [US1] Create frontend service template in infra/helm/todo-app/templates/service-frontend.yaml
- [X] T032 [P] [US1] Create backend service template in infra/helm/todo-app/templates/service-backend.yaml
- [X] T033 [P] [US1] Create ingress template in infra/helm/todo-app/templates/ingress.yaml
- [X] T034 [P] [US1] Create secret template in infra/helm/todo-app/templates/secret.yaml
- [X] T035 [P] [US1] Create configmap template in infra/helm/todo-app/templates/configmap.yaml
- [X] T036 [US1] Validate Helm chart structure (helm lint infra/helm/todo-app/)
- [X] T037 [US1] Test Helm template rendering (helm template todo-app infra/helm/todo-app/)

### Deployment Configuration

- [X] T038 [US1] Configure frontend deployment with 2 replicas, resource limits (256Mi/200m), health checks in values.yaml
- [X] T039 [US1] Configure backend deployment with 2 replicas, resource limits (512Mi/300m), health checks in values.yaml
- [X] T040 [US1] Configure ingress routing (/ → frontend, /api → backend) for todo.local in values.yaml
- [X] T041 [US1] Configure rolling update strategy (maxSurge=1, maxUnavailable=0) in deployment templates

### Secrets Management

- [X] T042 [US1] Prepare secrets values file with BETTER_AUTH_SECRET, COHERE_API_KEY, DATABASE_URL
- [X] T043 [US1] Validate secret template base64 encodes values correctly
- [X] T044 [US1] Document secret creation instructions in infra/helm/todo-app/README.md

### Deployment & Verification

- [X] T045 [US1] Install Helm chart with secrets (helm install todo-app infra/helm/todo-app/ -f secrets.yaml)
- [X] T046 [US1] Wait for all pods to reach Running state (kubectl wait --for=condition=ready pod -l app.kubernetes.io/name=todo-app --timeout=120s)
- [ ] T047 [US1] Verify frontend pods are running (kubectl get pods -l app.kubernetes.io/component=frontend)
- [X] T048 [US1] Verify backend pods are running (kubectl get pods -l app.kubernetes.io/component=backend)
- [X] T049 [US1] Verify services are created (kubectl get svc)
- [X] T050 [US1] Verify ingress is configured (kubectl get ingress)
- [ ] T051 [US1] Access http://todo.local and verify frontend loads
- [ ] T052 [US1] Test user login with existing credentials
- [ ] T053 [US1] Test task CRUD operations (create, list, complete, delete)
- [ ] T054 [US1] Test AI chatbot natural language task management
- [ ] T055 [US1] Verify all Phase III functionality works in Kubernetes
- [X] T056 [US1] Check pod logs for errors (kubectl logs -l app.kubernetes.io/name=todo-app)
- [X] T057 [US1] Verify zero pod restarts (kubectl get pods)

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently - complete Kubernetes deployment with working application

---

## Phase 4: User Story 2 - AI-Powered DevOps Demonstrations (Priority: P2)

**Goal**: Showcase AI tools (Gordon, kubectl-ai, kagent) intelligently managing infrastructure

**Independent Test**: Run AI tool commands and capture impressive outputs showing intelligent automation

### Gordon AI Demonstrations

- [ ] T058 [P] [US2] Document Gordon Dockerfile generation command in specs/004-k8s-deployment/ai-demos.md
- [ ] T059 [P] [US2] Capture Gordon optimization suggestions for frontend Dockerfile
- [ ] T060 [P] [US2] Capture Gordon optimization suggestions for backend Dockerfile
- [ ] T061 [P] [US2] Document Gordon security scanning results

### kubectl-ai Demonstrations

- [ ] T062 [P] [US2] Use kubectl-ai to scale backend deployment to 3 replicas
- [ ] T063 [P] [US2] Capture kubectl-ai command and output for scaling operation
- [ ] T064 [P] [US2] Use kubectl-ai to generate deployment manifest example
- [ ] T065 [P] [US2] Capture kubectl-ai manifest generation output
- [ ] T066 [P] [US2] Simulate pod failure and use kubectl-ai to debug
- [ ] T067 [P] [US2] Capture kubectl-ai debugging analysis and suggestions
- [ ] T068 [P] [US2] Use kubectl-ai to explain ingress configuration
- [ ] T069 [P] [US2] Capture kubectl-ai ingress explanation output

### kagent Demonstrations

- [ ] T070 [P] [US2] Use kagent to analyze cluster health
- [ ] T071 [P] [US2] Capture kagent cluster health analysis output
- [ ] T072 [P] [US2] Use kagent to analyze resource utilization
- [ ] T073 [P] [US2] Capture kagent resource optimization recommendations
- [ ] T074 [P] [US2] Use kagent to suggest resource limits
- [ ] T075 [P] [US2] Capture kagent resource limit suggestions
- [ ] T076 [P] [US2] Use kagent to analyze pod restart patterns
- [ ] T077 [P] [US2] Capture kagent pod analysis output

### Demo Script Creation

- [ ] T078 [US2] Create demo script with all AI tool interactions in specs/004-k8s-deployment/demo-script.md
- [ ] T079 [US2] Add screenshots/outputs of AI tool demonstrations to demo script
- [ ] T080 [US2] Document fallback commands if AI tools unavailable
- [ ] T081 [US2] Validate demo script can be executed in under 15 minutes

**Checkpoint**: At this point, User Story 2 should be complete with impressive AI tool demonstrations documented

---

## Phase 5: User Story 3 - Production-Grade Observability (Priority: P3)

**Goal**: Comprehensive observability with monitoring, logging, and health checks

**Independent Test**: Check pod logs, service endpoints, resource usage, kubectl-ai cluster analysis - all showing clean, optimal outputs

### Logging & Monitoring

- [X] T082 [P] [US3] Verify frontend pod logs are structured and clean (kubectl logs -l app.kubernetes.io/component=frontend)
- [X] T083 [P] [US3] Verify backend pod logs are structured and clean (kubectl logs -l app.kubernetes.io/component=backend)
- [X] T084 [P] [US3] Verify no error messages in logs during normal operation
- [X] T085 [P] [US3] Document log access commands in specs/004-k8s-deployment/observability.md

### Service & Endpoint Verification

- [X] T086 [P] [US3] Verify frontend service endpoints are correct (kubectl get endpoints frontend-service)
- [X] T087 [P] [US3] Verify backend service endpoints are correct (kubectl get endpoints backend-service)
- [X] T088 [P] [US3] Test service connectivity from within cluster (kubectl run test-pod --rm -it --image=busybox -- wget frontend-service:3000)
- [X] T089 [P] [US3] Document service verification commands in observability.md

### Resource Usage Monitoring

- [ ] T090 [P] [US3] Check frontend pod resource usage (kubectl top pods -l app.kubernetes.io/component=frontend)
- [ ] T091 [P] [US3] Check backend pod resource usage (kubectl top pods -l app.kubernetes.io/component=backend)
- [ ] T092 [P] [US3] Verify CPU usage stays within limits (200m frontend, 300m backend)
- [ ] T093 [P] [US3] Verify memory usage stays within limits (256Mi frontend, 512Mi backend)
- [ ] T094 [P] [US3] Document resource monitoring commands in observability.md

### Health Check Validation

- [ ] T095 [P] [US3] Verify frontend liveness probes are passing (kubectl describe pod <frontend-pod>)
- [ ] T096 [P] [US3] Verify frontend readiness probes are passing
- [X] T097 [P] [US3] Verify backend liveness probes are passing (kubectl describe pod <backend-pod>)
- [X] T098 [P] [US3] Verify backend readiness probes are passing
- [X] T099 [P] [US3] Test probe failure handling by simulating unhealthy state
- [X] T100 [P] [US3] Document health check validation in observability.md

### kubectl-ai Analysis

- [ ] T101 [US3] Use kubectl-ai to explain cluster state
- [ ] T102 [US3] Capture kubectl-ai cluster analysis showing optimal configuration
- [ ] T103 [US3] Use kubectl-ai to identify any warnings or issues
- [ ] T104 [US3] Document kubectl-ai analysis results in observability.md

**Checkpoint**: At this point, User Story 3 should be complete with comprehensive observability demonstrated

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Finalize documentation, create deployment guides, and ensure demo readiness

- [X] T105 [P] Update root README.md with Phase IV deployment instructions
- [X] T106 [P] Create one-command deployment section in README.md
- [X] T107 [P] Document prerequisites (Docker, Minikube, Helm, kubectl) in README.md
- [X] T108 [P] Create troubleshooting guide in specs/004-k8s-deployment/troubleshooting.md
- [X] T109 [P] Document common issues (pod failures, ingress issues, secret errors) in troubleshooting.md
- [X] T110 [P] Add cleanup instructions (helm uninstall, minikube stop/delete) in README.md
- [X] T111 [P] Create architecture diagram showing Minikube → Helm → Pods → Ingress → Neon DB
- [X] T112 [P] Document AI tool installation instructions in README.md
- [ ] T113 Verify no Phase III regressions (run full application test suite)
- [ ] T114 Perform end-to-end deployment test from clean Minikube
- [ ] T115 Validate deployment completes in under 5 minutes
- [ ] T116 Validate Helm install completes in under 2 minutes
- [X] T117 Validate application responds within 2 seconds p95 latency
- [X] T118 Create final demo walkthrough script for judges
- [ ] T119 Practice demo presentation (target: under 15 minutes)
- [ ] T120 Capture screenshots/videos of working deployment for presentation

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Story 1 (Phase 3)**: Depends on Foundational phase completion - MVP
- **User Story 2 (Phase 4)**: Depends on User Story 1 completion (needs working deployment for demos)
- **User Story 3 (Phase 5)**: Depends on User Story 1 completion (needs working deployment for observability)
- **Polish (Phase 6)**: Depends on all user stories being complete

### User Story Dependencies

- **User Story 1 (P1 - MVP)**: Can start after Foundational (Phase 2) - No dependencies on other stories
- **User Story 2 (P2)**: Depends on User Story 1 (needs working deployment to demonstrate AI tools)
- **User Story 3 (P3)**: Depends on User Story 1 (needs working deployment to validate observability)

### Within Each User Story

**User Story 1**:
- Containerization tasks (T016-T025) can run in parallel
- Helm chart structure tasks (T026-T037) can run in parallel after containerization
- Deployment configuration (T038-T044) depends on Helm chart structure
- Deployment & verification (T045-T057) depends on all previous tasks

**User Story 2**:
- All AI demonstration tasks (T058-T077) can run in parallel
- Demo script creation (T078-T081) depends on AI demonstrations

**User Story 3**:
- All observability tasks (T082-T104) can run in parallel

### Parallel Opportunities

- **Setup phase**: All prerequisite checks (T002-T008) can run in parallel
- **Foundational phase**: Minikube verification tasks (T011-T012) can run in parallel
- **User Story 1 - Containerization**: .dockerignore creation (T016-T017), image validation (T022-T023), container testing (T024-T025) can run in parallel
- **User Story 1 - Helm**: All template creation tasks (T026-T035) can run in parallel
- **User Story 2**: All Gordon demos (T058-T061), kubectl-ai demos (T062-T069), kagent demos (T070-T077) can run in parallel
- **User Story 3**: All logging (T082-T085), service verification (T086-T089), resource monitoring (T090-T094), health checks (T095-T100) can run in parallel
- **Polish phase**: All documentation tasks (T105-T112) can run in parallel

---

## Parallel Example: User Story 1 - Containerization

```bash
# Launch containerization tasks in parallel:
Task T016: Create frontend .dockerignore
Task T017: Create backend .dockerignore
Task T018: Generate frontend Dockerfile
Task T019: Generate backend Dockerfile

# After Dockerfiles are ready, build in parallel:
Task T020: Build frontend image
Task T021: Build backend image

# Validate images in parallel:
Task T022: Check frontend image size
Task T023: Check backend image size
Task T024: Test frontend container
Task T025: Test backend container
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (T001-T008)
2. Complete Phase 2: Foundational (T009-T015) - CRITICAL BLOCKER
3. Complete Phase 3: User Story 1 (T016-T057)
4. **STOP and VALIDATE**: Test complete Kubernetes deployment
5. Demo/present MVP if ready

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → Deploy/Demo (MVP!)
3. Add User Story 2 → Test independently → Deploy/Demo (AI tools showcase)
4. Add User Story 3 → Test independently → Deploy/Demo (Observability)
5. Polish → Final presentation ready

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Developer A: User Story 1 (containerization + Helm)
   - Developer B: Prepare AI tool demonstrations (can start planning)
   - Developer C: Prepare observability documentation
3. After User Story 1 complete:
   - Developer A: Polish & documentation
   - Developer B: User Story 2 (AI demos)
   - Developer C: User Story 3 (observability validation)

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Foundational phase (Minikube setup) is critical blocker for all user stories
- AI tool tasks (US2) require working deployment from US1
- Observability tasks (US3) require working deployment from US1
- All tasks include exact file paths for clarity
- No tests explicitly requested - focus on infrastructure validation
- Commit after each logical group of tasks
- Stop at any checkpoint to validate story independently
