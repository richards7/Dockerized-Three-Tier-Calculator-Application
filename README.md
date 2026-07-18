# Dockerized Three-Tier Calculator Application

A production-grade Cloud & DevOps portfolio project demonstrating full-stack development, containerization, reverse proxying, and deployment best practices.

---

## Architecture

```
                    ┌─────────────────────────┐
                    │      User (Browser)     │
                    └────────────┬────────────┘
                                 │ :80
                    ┌────────────▼────────────┐
                    │   Nginx Reverse Proxy   │
                    │  Security │ Rate Limit  │
                    │  Gzip     │ Logging     │
                    └──────┬──────────┬───────┘
                           │          │
               /           │          │  /api/*
        ┌──────────────────▼┐   ┌────▼──────────────┐
        │  Frontend (Nginx) │   │  Backend (Node.js) │
        │  React SPA        │   │  Express REST API   │
        └───────────────────┘   └─────────┬──────────┘
                                          │
                                ┌─────────▼──────────┐
                                │  MongoDB Database  │
                                │  Data Persistence  │
                                └────────────────────┘
```

### Containers

| Container           | Technology         | Role                     |
|---------------------|--------------------|--------------------------|
| calculator-proxy    | Nginx Alpine       | Reverse proxy, security  |
| calculator-frontend | React + Vite + Nginx | SPA static file server |
| calculator-backend  | Node.js 18 + Express | REST API, business logic |
| calculator-db       | MongoDB 6          | Data persistence         |

---

## Features

- **Calculator**: Add, subtract, multiply, divide with MongoDB persistence
- **Calculation History**: Reverse-chronological display of all operations
- **System Status**: Real-time backend health monitoring
- **Reverse Proxy**: Nginx entry point with security headers and rate limiting
- **Structured Logging**: JSON logs to stdout + file with log levels and request IDs
- **Health Checks**: Docker-native health checks for backend and database
- **Graceful Shutdown**: Clean SIGTERM/SIGINT handling with connection draining
- **PWA Support**: Service worker, manifest, and app icons

---

## Tech Stack

| Layer      | Technology                                            |
|------------|-------------------------------------------------------|
| Frontend   | React 18, TypeScript, Vite, Tailwind CSS              |
| Backend    | Node.js 18, Express 4, Helmet, Morgan, Rate-Limit     |
| Database   | MongoDB 6 with Mongoose ODM                           |
| Proxy      | Nginx (standalone reverse proxy)                      |
| DevOps     | Docker, Docker Compose, multi-stage builds             |

---

## Quick Start

```bash
# Clone the repository
git clone https://github.com/your-username/Dockerized-Three-Tier-Calculator-Application.git
cd Dockerized-Three-Tier-Calculator-Application

# Copy environment files
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env

# Build and start
docker-compose up --build -d

# Open in browser
open http://localhost
```

---

## API Reference

### POST /api/calculate

```bash
curl -X POST http://localhost/api/calculate \
  -H "Content-Type: application/json" \
  -d '{"operation":"add","a":5,"b":3}'
```

**Response:** `{"operation":"add","result":8,"saved":true}`

### GET /api/history

```bash
curl http://localhost/api/history
```

### GET /api/health

```bash
curl http://localhost/api/health
```

**Response:** `{"status":"UP","service":"calculator-backend","database":"CONNECTED","uptime":3600.5,"timestamp":"..."}`

---

## Security

| Layer          | Protection                                              |
|----------------|----------------------------------------------------------|
| Reverse Proxy  | X-Frame-Options, X-Content-Type-Options, CSP, rate limiting |
| Backend        | Helmet, express-rate-limit, input validation, CORS       |
| Database       | Internal-only networking (not exposed to host)           |
| Networking     | Bridge network, single external entry point              |

---

## Environment Variables

Copy `.env.example` files before starting:

| Variable       | Default                        | Description              |
|----------------|--------------------------------|--------------------------|
| PROXY_PORT     | 80                             | Host port for proxy      |
| BACKEND_PORT   | 5000                           | Backend internal port    |
| MONGO_URI      | mongodb://db:27017/calculator  | MongoDB connection URI   |
| NODE_ENV       | production                     | Node environment         |
| LOG_LEVEL      | info                           | Log level threshold      |

---

## Useful Commands

```bash
# View container statuses
docker-compose ps

# View backend logs (real-time)
docker-compose logs -f backend

# View proxy logs
docker-compose logs -f nginx

# View all logs
docker-compose logs -f

# Stop all containers
docker-compose down

# Stop and remove volumes
docker-compose down -v

# Rebuild a single service
docker-compose build backend
```

---

## Viewing Stored Data

```bash
# Connect to MongoDB container
docker exec -it calculator-db mongosh

# Query calculations
use calculator
db.calcs.find().sort({createdAt: -1}).pretty()
```

---

## Project Documentation

| File              | Purpose                                    |
|-------------------|--------------------------------------------|
| PROJECT_GSD.md    | Single source of truth (architecture, API) |
| PROJECT_STATUS.md | Current sprint status and progress         |
| README.md         | This file — quick start and reference      |

---

## Roadmap

| Version | Milestone                            | Status    |
|---------|--------------------------------------|-----------|
| v1.0    | Initial Docker Calculator            | ✅ Done   |
| v2.0    | React UI + Four Operations           | ✅ Done   |
| v3.0    | Reverse Proxy + Production Hardening | ✅ Done   |
| v4.0    | AWS Deployment                       | 📋 Planned |
| v5.0    | CI/CD Pipeline                       | 📋 Planned |
| v6.0    | Monitoring & Observability           | 📋 Planned |

---

## Author

Aashish Richard J
