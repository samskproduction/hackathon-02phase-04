# Contract: Kubernetes Resources Specification

**Feature**: 004-k8s-deployment | **Date**: 2026-02-08
**Purpose**: Define requirements and structure for all Kubernetes resources in the Helm chart

## Overview

This contract specifies the exact requirements for all Kubernetes resource templates in the todo-app Helm chart. Each resource must follow Kubernetes best practices and integrate properly with other resources.

## Resource Templates

### 1. Deployment (Frontend)

**File**: `templates/deployment-frontend.yaml`

**Requirements**:
- MUST create Deployment resource for frontend pods
- MUST use rolling update strategy
- MUST include health checks (liveness, readiness)
- MUST specify resource requests and limits
- MUST reference frontend image from values
- MUST inject environment variables from Secret

**Template Structure**:
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: {{ include "todo-app.fullname" . }}-frontend
  labels:
    {{- include "todo-app.labels" . | nindent 4 }}
    app.kubernetes.io/component: frontend
spec:
  replicas: {{ .Values.frontend.replicaCount }}
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0
  selector:
    matchLabels:
      {{- include "todo-app.selectorLabels" . | nindent 6 }}
      app.kubernetes.io/component: frontend
  template:
    metadata:
      labels:
        {{- include "todo-app.selectorLabels" . | nindent 8 }}
        app.kubernetes.io/component: frontend
    spec:
      containers:
      - name: frontend
        image: "{{ .Values.frontend.image.repository }}:{{ .Values.frontend.image.tag }}"
        imagePullPolicy: {{ .Values.frontend.image.pullPolicy }}
        ports:
        - name: http
          containerPort: 3000
          protocol: TCP
        livenessProbe:
          {{- toYaml .Values.frontend.livenessProbe | nindent 10 }}
        readinessProbe:
          {{- toYaml .Values.frontend.readinessProbe | nindent 10 }}
        resources:
          {{- toYaml .Values.frontend.resources | nindent 10 }}
        env:
        - name: NEXT_PUBLIC_API_URL
          value: "http://{{ include "todo-app.fullname" . }}-backend:8000"
        envFrom:
        - secretRef:
            name: {{ include "todo-app.fullname" . }}-secrets
```

### 2. Deployment (Backend)

**File**: `templates/deployment-backend.yaml`

**Requirements**:
- MUST create Deployment resource for backend pods
- MUST use rolling update strategy
- MUST include health checks (liveness, readiness)
- MUST specify resource requests and limits
- MUST reference backend image from values
- MUST inject environment variables from Secret

**Template Structure**: Similar to frontend, with backend-specific configuration

### 3. Service (Frontend)

**File**: `templates/service-frontend.yaml`

**Requirements**:
- MUST create ClusterIP Service
- MUST expose port 3000
- MUST select frontend pods via labels
- MUST be accessible from Ingress

**Template Structure**:
```yaml
apiVersion: v1
kind: Service
metadata:
  name: {{ include "todo-app.fullname" . }}-frontend
  labels:
    {{- include "todo-app.labels" . | nindent 4 }}
    app.kubernetes.io/component: frontend
spec:
  type: {{ .Values.frontend.service.type }}
  ports:
  - port: {{ .Values.frontend.service.port }}
    targetPort: http
    protocol: TCP
    name: http
  selector:
    {{- include "todo-app.selectorLabels" . | nindent 4 }}
    app.kubernetes.io/component: frontend
```

### 4. Service (Backend)

**File**: `templates/service-backend.yaml`

**Requirements**:
- MUST create ClusterIP Service
- MUST expose port 8000
- MUST select backend pods via labels
- MUST be accessible from frontend and Ingress

**Template Structure**: Similar to frontend service, with backend-specific configuration

### 5. Ingress

**File**: `templates/ingress.yaml`

**Requirements**:
- MUST route todo.local to frontend service
- MUST route todo.local/api to backend service
- MUST use nginx ingress class
- MUST support conditional enablement via values

**Template Structure**:
```yaml
{{- if .Values.ingress.enabled -}}
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: {{ include "todo-app.fullname" . }}
  labels:
    {{- include "todo-app.labels" . | nindent 4 }}
  {{- with .Values.ingress.annotations }}
  annotations:
    {{- toYaml . | nindent 4 }}
  {{- end }}
spec:
  ingressClassName: {{ .Values.ingress.className }}
  rules:
  - host: {{ .Values.ingress.host }}
    http:
      paths:
      - path: /api
        pathType: Prefix
        backend:
          service:
            name: {{ include "todo-app.fullname" . }}-backend
            port:
              number: {{ .Values.backend.service.port }}
      - path: /
        pathType: Prefix
        backend:
          service:
            name: {{ include "todo-app.fullname" . }}-frontend
            port:
              number: {{ .Values.frontend.service.port }}
  {{- if .Values.ingress.tls }}
  tls:
    {{- toYaml .Values.ingress.tls | nindent 4 }}
  {{- end }}
{{- end }}
```

### 6. Secret

**File**: `templates/secret.yaml`

**Requirements**:
- MUST create Opaque Secret
- MUST store BETTER_AUTH_SECRET, COHERE_API_KEY, DATABASE_URL
- MUST base64-encode values
- MUST fail if values not provided

**Template Structure**:
```yaml
apiVersion: v1
kind: Secret
metadata:
  name: {{ include "todo-app.fullname" . }}-secrets
  labels:
    {{- include "todo-app.labels" . | nindent 4 }}
type: Opaque
data:
  BETTER_AUTH_SECRET: {{ .Values.secrets.betterAuthSecret | b64enc | quote }}
  COHERE_API_KEY: {{ .Values.secrets.cohereApiKey | b64enc | quote }}
  DATABASE_URL: {{ .Values.secrets.databaseUrl | b64enc | quote }}
```

### 7. ConfigMap

**File**: `templates/configmap.yaml`

**Requirements**:
- MUST create ConfigMap for non-sensitive configuration
- MUST store NODE_ENV, LOG_LEVEL
- MUST be optional (only if config values provided)

**Template Structure**:
```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: {{ include "todo-app.fullname" . }}-config
  labels:
    {{- include "todo-app.labels" . | nindent 4 }}
data:
  NODE_ENV: {{ .Values.config.nodeEnv | quote }}
  LOG_LEVEL: {{ .Values.config.logLevel | quote }}
```

### 8. Helpers

**File**: `templates/_helpers.tpl`

**Requirements**:
- MUST define reusable template functions
- MUST include standard labels
- MUST include selector labels
- MUST include fullname function

**Template Structure**:
```yaml
{{/*
Expand the name of the chart.
*/}}
{{- define "todo-app.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Create a default fully qualified app name.
*/}}
{{- define "todo-app.fullname" -}}
{{- if .Values.fullnameOverride }}
{{- .Values.fullnameOverride | trunc 63 | trimSuffix "-" }}
{{- else }}
{{- $name := default .Chart.Name .Values.nameOverride }}
{{- if contains $name .Release.Name }}
{{- .Release.Name | trunc 63 | trimSuffix "-" }}
{{- else }}
{{- printf "%s-%s" .Release.Name $name | trunc 63 | trimSuffix "-" }}
{{- end }}
{{- end }}
{{- end }}

{{/*
Common labels
*/}}
{{- define "todo-app.labels" -}}
helm.sh/chart: {{ include "todo-app.chart" . }}
{{ include "todo-app.selectorLabels" . }}
{{- if .Chart.AppVersion }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
{{- end }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end }}

{{/*
Selector labels
*/}}
{{- define "todo-app.selectorLabels" -}}
app.kubernetes.io/name: {{ include "todo-app.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end }}

{{/*
Create chart name and version as used by the chart label.
*/}}
{{- define "todo-app.chart" -}}
{{- printf "%s-%s" .Chart.Name .Chart.Version | replace "+" "_" | trunc 63 | trimSuffix "-" }}
{{- end }}
```

## Chart Metadata

**File**: `Chart.yaml`

**Requirements**:
- MUST specify apiVersion v2
- MUST include name, version, appVersion
- MUST include description and maintainers

**Structure**:
```yaml
apiVersion: v2
name: todo-app
description: A Helm chart for Todo AI Chatbot application
type: application
version: 1.0.0
appVersion: "4.0.0"
maintainers:
  - name: Phase IV Team
    email: team@example.com
keywords:
  - todo
  - chatbot
  - kubernetes
  - ai
home: https://github.com/example/todo-app
sources:
  - https://github.com/example/todo-app
```

## Validation Requirements

**Helm Lint**:
- [ ] `helm lint ./infra/helm/todo-app` passes with no errors
- [ ] All templates render without errors
- [ ] All required values are documented

**Template Rendering**:
- [ ] `helm template todo-app ./infra/helm/todo-app` succeeds
- [ ] Generated YAML is valid Kubernetes syntax
- [ ] All placeholders are replaced

**Dry Run**:
- [ ] `helm install --dry-run --debug todo-app ./infra/helm/todo-app` succeeds
- [ ] All resources are created in correct order
- [ ] Dependencies are satisfied

**Installation**:
- [ ] `helm install todo-app ./infra/helm/todo-app` succeeds
- [ ] All pods reach Running state
- [ ] All services are created
- [ ] Ingress is configured correctly

## Resource Dependencies

```
Secret (must exist first)
  ↓
Deployment (references Secret)
  ↓
Pod (created by Deployment)
  ↓
Service (routes to Pods)
  ↓
Ingress (routes to Services)
```

## Labels and Selectors

**Standard Labels** (all resources):
- `app.kubernetes.io/name`: Chart name
- `app.kubernetes.io/instance`: Release name
- `app.kubernetes.io/version`: App version
- `app.kubernetes.io/managed-by`: Helm
- `app.kubernetes.io/component`: frontend or backend

**Selector Labels** (Deployment → Pod, Service → Pod):
- `app.kubernetes.io/name`: Chart name
- `app.kubernetes.io/instance`: Release name
- `app.kubernetes.io/component`: frontend or backend

## Notes

- All templates must use helper functions for consistency
- Resource names must include release name for uniqueness
- Labels must follow Kubernetes recommended labels
- Health checks are critical for proper orchestration
- Resource limits prevent cluster resource exhaustion
- Secrets must be provided at install time (no defaults)
