# Dockerized Three-Tier Calculator Application (v2.0)

A production-grade Cloud & DevOps portfolio project demonstrating full-stack development, containerization, reverse proxying, dynamic DNS (DuckDNS), automated HTTPS (Let's Encrypt), and AWS deployment.

---

## Architecture

```
                    ┌─────────────────────────┐
                    │      User (Browser)     │
                    └──────┬───────────┬──────┘
                       :80 │           │ :443 (TLS/SSL)
                    ┌──────▼───────────▼──────┐
                    │   Nginx Reverse Proxy   │ ◄───┐
                    │  Security │ Rate Limit  │     │ (Shared Volumes)
                    │  Gzip     │ HTTPS Term. │     │
                    └──────┬──────────┬───────┘     │ 
                           │          │         ┌───┴──────────┐
               /           │          │ /api/*  │ Certbot      │
        ┌──────────────────▼┐   ┌────▼──────┐   │ (Auto-renew) │
        │  Frontend (Nginx) │   │  Backend  │   └──────────────┘
        │  React SPA        │   │  Node.js  │
        └───────────────────┘   └─────┬─────┘
                                      │
                                ┌─────▼──────┐
                                │  MongoDB   │
                                └────────────┘
```

### Containers

| Container           | Technology         | Role                     |
|---------------------|--------------------|--------------------------|
| calculator-proxy    | Nginx Alpine       | Reverse proxy, HTTPS     |
| calculator-frontend | React + Vite + Nginx | SPA static file server |
| calculator-backend  | Node.js 18 + Express | REST API, business logic |
| calculator-db       | MongoDB 6          | Data persistence         |
| certbot             | Certbot            | Automated TLS renewal    |

---

## Features

- **Calculator**: Add, subtract, multiply, divide with MongoDB persistence
- **Calculation History**: Reverse-chronological display of all operations
- **Reverse Proxy**: Nginx entry point with security headers and rate limiting
- **HTTPS & TLS**: Automated Let's Encrypt certificates via Certbot
- **Dynamic DNS**: Automated IP tracking using DuckDNS and Cron
- **Structured Logging**: JSON logs to stdout + file with log levels and request IDs
- **Health Checks**: Docker-native health checks for backend and database
- **Graceful Shutdown**: Clean SIGTERM/SIGINT handling with connection draining

---

## Tech Stack

| Layer      | Technology                                            |
|------------|-------------------------------------------------------|
| Frontend   | React 18, TypeScript, Vite, Tailwind CSS              |
| Backend    | Node.js 18, Express 4, Helmet, Morgan, Rate-Limit     |
| Database   | MongoDB 6 with Mongoose ODM                           |
| Proxy      | Nginx (standalone reverse proxy)                      |
| Security   | Let's Encrypt (Certbot), TLS 1.3, Strict-Transport-Security |
| DevOps     | Docker, Docker Compose, multi-stage builds, DuckDNS   |

---

## Quick Start

```bash
# Clone the repository
git clone https://github.com/your-username/Dockerized-Three-Tier-Calculator-Application.git
cd Dockerized-Three-Tier-Calculator-Application

# Copy environment files and configure your domain
cp .env.example .env
nano .env # Set DOMAIN_NAME and LETSENCRYPT_EMAIL

# (Production) Initialize Let's Encrypt Certificates
chmod +x init-letsencrypt.sh
./init-letsencrypt.sh

# (Local/Dev) Build and start without HTTPS
docker-compose up --build -d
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

| Variable          | Default                        | Description                   |
|-------------------|--------------------------------|-------------------------------|
| DOMAIN_NAME       | your-domain.duckdns.org        | Domain for Let's Encrypt      |
| LETSENCRYPT_EMAIL | your-email@example.com         | Email for cert expiry alerts  |
| PROXY_PORT        | 80                             | Host port for HTTP proxy      |
| BACKEND_PORT      | 5000                           | Backend internal port         |
| MONGO_URI         | mongodb://db:27017/calculator  | MongoDB connection URI        |
| NODE_ENV          | production                     | Node environment              |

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
| v2.0    | React UI, Nginx Proxy, AWS, HTTPS    | ✅ Done   |
| v3.0    | CI/CD Pipeline (GitHub Actions)      | 📋 Planned |
| v4.0    | Monitoring & Observability           | 📋 Planned |

---

## Future Implementation: CI/CD Pipeline

To fully automate deployments (v3.0), a **GitHub Actions** pipeline can be added. Instead of manually SSHing into the EC2 instance to pull code, the pipeline would work as follows:

1. **Trigger**: A push or pull request to the `main` branch.
2. **Test Job**: GitHub Actions spins up a temporary runner to build the Docker images and run automated tests (if configured).
3. **Deploy Job**: If tests pass, GitHub Actions uses a secure SSH key (stored in GitHub Secrets) to SSH into the EC2 instance.
4. **Execution**: The runner automatically executes `git pull origin main` and `docker compose up -d --build` on the server, resulting in a zero-touch, fully automated continuous deployment workflow.

---

Hey! I've applied for Off Campus, an evening for India's best student builders by GrowthX, sponsored by AWS. Bengaluru, Sun, 6 Dec. You should apply too, here's my link: https://growthx.club/offcampus?utm_source=referral&utm_medium=offcampus&utm_content=6b005205503b133f4e9a7d73 (or add my code Q298MF after you apply)

---

## Author

Aashish Richard J
