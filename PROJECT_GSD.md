# PROJECT_GSD.md — Single Source of Truth

> **Last Updated:** 2026-07-18
> **Current Version:** v3.0
> **Author:** Aashish Richard J

---

## Project Overview

**Dockerized Three-Tier Calculator Application** — a production-grade Cloud & DevOps portfolio project demonstrating full-stack development, containerization, reverse proxying, and deployment best practices.

The calculator is the sample application. The real project demonstrates professional deployment architecture.

### Technology Stack

| Tier            | Technology                          |
|-----------------|-------------------------------------|
| Reverse Proxy   | Nginx (standalone container)        |
| Frontend        | React 18 + TypeScript + Vite        |
| Backend         | Node.js 18 + Express 4              |
| Database        | MongoDB 6                           |
| Containerization| Docker + Docker Compose             |
| Logging         | Structured JSON (stdout + file)     |

---

## Architecture

```
User → [Nginx Reverse Proxy :80]
          ├── /       → [Frontend Container (Nginx + React SPA)]
          └── /api/*  → [Backend Container (Node.js + Express)]
                              └── [MongoDB Container]
```

### Containers (4)

| Container           | Image          | Internal Port | Exposed Port |
|---------------------|----------------|---------------|--------------|
| calculator-proxy    | nginx:alpine   | 80            | 80 (host)    |
| calculator-frontend | node + nginx   | 80            | — (internal) |
| calculator-backend  | node:18-alpine | 5000          | — (internal) |
| calculator-db       | mongo:6        | 27017         | — (internal) |

### Networking

- All containers on `calculator-network` (bridge driver)
- Only the reverse proxy is exposed to the host
- Frontend and backend are internal-only

### Volumes

- `mongo-data` — MongoDB data persistence
- `shared-logs` — Shared log directory for backend

---

## Version History

### v1.0 — Initial Docker Calculator
- Basic HTML/JS frontend
- Node.js backend with addition endpoint
- MongoDB storage
- Docker Compose with 3 containers
- Console logging

### v2.0 — React UI + Four Operations
- Migrated frontend to React 18 + TypeScript + Vite
- Added subtract, multiply, divide operations
- Unified `/calculate` endpoint (replaces `/add`)
- `/history` endpoint with reverse-chronological sort
- `/health` endpoint for system monitoring
- Calculation history display in UI
- System status indicator with polling
- Structured JSON logging to stdout + `/logs/app.log`
- PWA support (service worker, manifest, icons)
- Nginx reverse proxy inside frontend container (`/api/` → backend)
- Health checks for backend and MongoDB

### v3.0 — Standalone Reverse Proxy + Production Hardening (Current)
- **Standalone Nginx reverse proxy** as single entry point
  - Security headers (X-Frame-Options, X-Content-Type-Options, XSS-Protection, CSP, Referrer-Policy)
  - Rate limiting (10 req/s per IP with burst=20)
  - Gzip compression
  - Request ID propagation via `X-Request-ID`
  - Access/error logging with custom format
  - Proxy timeouts and buffer tuning
  - Server version hidden (`server_tokens off`)
  - Dedicated health endpoint (`/nginx-health`)
- **Backend production hardening**
  - `helmet` — security headers at Express level
  - `morgan` — structured HTTP request logging
  - `express-rate-limit` — API-level rate limiting (100 req/15min)
  - Request ID middleware (reads `X-Request-ID` or generates UUID)
  - Graceful shutdown (SIGTERM/SIGINT with 10s force-exit timeout)
  - Enhanced health check (DB state, uptime, timestamp)
  - Configurable log levels via `LOG_LEVEL` env var
- **Frontend cleanup**
  - Removed `bolt.new` OG meta tags
  - Added proper meta description for SEO
  - Removed `/api/` proxy from frontend Nginx (delegated to reverse proxy)
  - Added static asset cache headers
- **Infrastructure**
  - Root `.dockerignore`
  - `.env.example` files at root, backend, and frontend levels
  - Docker Compose env var substitution for all configuration
  - Removed deprecated `version` key from docker-compose.yml
  - Frontend/backend ports no longer exposed to host

---

## REST API

### POST /calculate
Calculate a mathematical operation.

**Request:**
```json
{
  "operation": "add | subtract | multiply | divide",
  "a": 5,
  "b": 3
}
```

**Response (200):**
```json
{
  "operation": "add",
  "result": 8,
  "saved": true
}
```

**Error (400):**
```json
{
  "error": "Division by zero is not allowed"
}
```

### GET /history
Retrieve calculation history (reverse chronological).

**Response (200):**
```json
[
  {
    "_id": "...",
    "operation": "add",
    "a": 5,
    "b": 3,
    "result": 8,
    "createdAt": "2026-07-18T10:00:00.000Z"
  }
]
```

### GET /health
Backend health check.

**Response (200):**
```json
{
  "status": "UP",
  "service": "calculator-backend",
  "database": "CONNECTED",
  "uptime": 3600.5,
  "timestamp": "2026-07-18T10:00:00.000Z"
}
```

### GET /nginx-health
Proxy health check.

**Response (200):**
```json
{
  "status": "UP",
  "service": "nginx-proxy"
}
```

---

## Environment Variables

### Docker Compose (root `.env`)

| Variable       | Default                              | Description              |
|----------------|--------------------------------------|--------------------------|
| PROXY_PORT     | 80                                   | Host port for proxy      |
| BACKEND_PORT   | 5000                                 | Backend internal port    |
| MONGO_URI      | mongodb://db:27017/calculator        | MongoDB connection URI   |
| NODE_ENV       | production                           | Node environment         |
| LOG_LEVEL      | info                                 | Log level threshold      |

### Backend (backend/.env)

| Variable  | Default                              | Description              |
|-----------|--------------------------------------|--------------------------|
| PORT      | 5000                                 | Express listen port      |
| MONGO_URI | mongodb://db:27017/calculator        | MongoDB connection URI   |
| NODE_ENV  | production                           | Node environment         |
| LOG_LEVEL | info                                 | Log level threshold      |

### Frontend (frontend/.env)

| Variable      | Default                   | Description                    |
|---------------|---------------------------|--------------------------------|
| VITE_API_URL  | http://localhost:5000      | API URL for local dev only     |

---

## File Structure

```
├── docker-compose.yml            # Orchestration (4 services)
├── .dockerignore                 # Root build context filter
├── .env.example                  # Compose env template
├── README.md                     # Project documentation
├── PROJECT_GSD.md                # This file — source of truth
├── PROJECT_STATUS.md             # Sprint status tracker
│
├── nginx/                        # Reverse Proxy (v3.0)
│   ├── Dockerfile
│   └── nginx.conf
│
├── frontend/                     # React SPA
│   ├── dockerfile
│   ├── nginx.conf                # Static file server only
│   ├── .env / .env.example
│   ├── index.html
│   ├── package.json
│   ├── vite.config.ts
│   ├── tsconfig*.json
│   ├── public/
│   │   ├── favicon.ico
│   │   ├── icon-192.png
│   │   ├── icon-512.png
│   │   ├── manifest.json
│   │   └── sw.js
│   └── src/
│       ├── main.tsx
│       ├── App.tsx
│       ├── index.css
│       ├── components/
│       │   ├── Calculator.tsx
│       │   ├── History.tsx
│       │   └── Status.tsx
│       └── services/
│           └── api.ts
│
└── backend/                      # REST API
    ├── Dockerfile
    ├── .dockerignore
    ├── .env / .env.example
    ├── package.json
    ├── server.js
    └── logger.js
```

---

## Completed Sprints

| Sprint | Version | Milestone                                   | Status    |
|--------|---------|---------------------------------------------|-----------|
| 1      | v1.0    | Initial Docker Calculator                   | ✅ Done   |
| 2      | v2.0    | React UI + Four Operations                  | ✅ Done   |
| 3      | v3.0    | Reverse Proxy + Production Hardening        | ✅ Done   |

---

## Pending / Future Roadmap

| Sprint | Version | Milestone                                      | Status    |
|--------|---------|-------------------------------------------------|-----------|
| 4      | v4.0    | AWS Deployment (EC2/ECS, TLS, Domain)           | 📋 Planned |
| 5      | v5.0    | CI/CD Pipeline (GitHub Actions)                 | 📋 Planned |
| 6      | v6.0    | Monitoring & Observability (Prometheus/Grafana) | 📋 Planned |
| 7      | v7.0    | MongoDB Auth + Backup Strategy                  | 📋 Planned |
| 8      | v8.0    | Testing Suite (Unit + Integration + E2E)        | 📋 Planned |

---

## Known Issues

1. **No TLS/HTTPS** — planned for v4.0 (AWS deployment with ACM/Let's Encrypt)
2. **No MongoDB authentication** — planned for v7.0
3. **No automated tests** — planned for v8.0
4. **Backend `package-lock.json` missing** — generated at build time but not committed (non-deterministic across environments)

---

## Security Posture (v3.0)

| Layer          | Protection                                              |
|----------------|----------------------------------------------------------|
| Reverse Proxy  | Security headers, rate limiting, server_tokens off, CSP  |
| Backend        | Helmet, express-rate-limit, input validation, CORS       |
| Database       | Internal-only (not exposed to host), named volumes       |
| Networking     | Bridge network, no direct external access to services    |

---

## How to Run

```bash
# Clone the repository
git clone https://github.com/your-username/Dockerized-Three-Tier-Calculator-Application.git
cd Dockerized-Three-Tier-Calculator-Application

# Copy environment files
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env

# Build and start all containers
docker-compose up --build -d

# Access the application
open http://localhost
```

### Useful Commands

```bash
# View all container statuses
docker-compose ps

# View backend logs (real-time)
docker-compose logs -f backend

# View proxy logs
docker-compose logs -f nginx

# Stop all containers
docker-compose down

# Stop and remove volumes
docker-compose down -v
```