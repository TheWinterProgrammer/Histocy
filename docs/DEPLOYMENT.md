# Deployment Guide - Histocy

This guide covers deploying Histocy to various environments.

## Table of Contents

1. [Local Development](#local-development)
2. [Docker](#docker)
3. [Production](#production)
4. [Environment Configuration](#environment-configuration)
5. [Monitoring & Observability](#monitoring--observability)

---

## Local Development

### Prerequisites

- Node.js 18+
- npm/yarn
- Docker (optional, for PostgreSQL in v0.2.0)

### Setup

```bash
# Clone repository
git clone https://github.com/TheWinterProgrammer/Histocy.git
cd Histocy

# Install dependencies
npm install

# Create environment file
cp .env.example .env.development

# Configure environment variables
nano .env.development
```

### Running Locally

```bash
# Development server (watches for changes)
npm run dev

# Server runs on http://localhost:3000
# API available at http://localhost:3000/api

# Run tests
npm test

# Run API test suite
npm run test:api
```

### Docker Compose (Local PostgreSQL - v0.2.0+)

```bash
# Start services
docker-compose up -d

# Run migrations
docker-compose exec api npm run migrate:up

# Seed database (optional)
docker-compose exec api npm run seed:db

# View logs
docker-compose logs -f api

# Stop services
docker-compose down
```

---

## Docker

### Building Docker Image

```bash
# Build image
docker build -t histocy:latest .

# Build specific version
docker build -t histocy:v0.1.0 .

# Build with BuildKit (faster, better caching)
docker buildx build -t histocy:latest .
```

### Running Container

```bash
# Basic run
docker run -p 3000:3000 \
  -e NODE_ENV=production \
  -e ANTHROPIC_API_KEY=sk-... \
  histocy:latest

# With volume for logs
docker run -p 3000:3000 \
  -v $(pwd)/logs:/app/logs \
  -e NODE_ENV=production \
  -e ANTHROPIC_API_KEY=sk-... \
  histocy:latest

# With resource limits
docker run -p 3000:3000 \
  --memory=512m \
  --cpus=0.5 \
  -e NODE_ENV=production \
  -e ANTHROPIC_API_KEY=sk-... \
  histocy:latest
```

### Docker Registry

```bash
# Login to registry
docker login ghcr.io

# Tag image
docker tag histocy:latest ghcr.io/TheWinterProgrammer/Histocy:latest

# Push to registry
docker push ghcr.io/TheWinterProgrammer/Histocy:latest

# Deploy from registry
docker pull ghcr.io/TheWinterProgrammer/Histocy:latest
docker run -p 3000:3000 ghcr.io/TheWinterProgrammer/Histocy:latest
```

---

## Production

### AWS ECS

```yaml
# ECS task definition (ecs-task-definition.json)
{
  "family": "histocy",
  "networkMode": "awsvpc",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "256",
  "memory": "512",
  "containerDefinitions": [
    {
      "name": "histocy",
      "image": "ghcr.io/TheWinterProgrammer/Histocy:latest",
      "portMappings": [
        {
          "containerPort": 3000,
          "hostPort": 3000,
          "protocol": "tcp"
        }
      ],
      "environment": [
        {
          "name": "NODE_ENV",
          "value": "production"
        }
      ],
      "secrets": [
        {
          "name": "ANTHROPIC_API_KEY",
          "valueFrom": "arn:aws:secretsmanager:region:account:secret:histocy-api-key"
        }
      ],
      "logConfiguration": {
        "logDriver": "awslogs",
        "options": {
          "awslogs-group": "/ecs/histocy",
          "awslogs-region": "us-east-1",
          "awslogs-stream-prefix": "ecs"
        }
      }
    }
  ]
}
```

### Deploy to ECS

```bash
# Build and push image
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin <account-id>.dkr.ecr.us-east-1.amazonaws.com
docker tag histocy:latest <account-id>.dkr.ecr.us-east-1.amazonaws.com/histocy:latest
docker push <account-id>.dkr.ecr.us-east-1.amazonaws.com/histocy:latest

# Register task definition
aws ecs register-task-definition --cli-input-json file://ecs-task-definition.json

# Update service
aws ecs update-service --cluster histocy-cluster --service histocy-service --force-new-deployment
```

### Railway

```bash
# Install Railway CLI
npm install -g @railway/cli

# Login to Railway
railway login

# Initialize project
railway init

# Link to Railway project
railway link

# Deploy
railway up

# View logs
railway logs

# Open in browser
railway open
```

### Vercel (Frontend only, v0.2.0+)

```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
vercel

# Production deployment
vercel --prod

# Environment variables
vercel env pull .env.local
vercel env add NEXT_PUBLIC_API_URL
```

### Heroku

```bash
# Login to Heroku
heroku login

# Create app
heroku create histocy

# Set environment variables
heroku config:set NODE_ENV=production
heroku config:set ANTHROPIC_API_KEY=sk-...

# Deploy from GitHub
# (Connect GitHub repository in Heroku dashboard)

# View logs
heroku logs --tail

# Scale dynos
heroku ps:scale web=2
```

---

## Environment Configuration

### Required Variables

```bash
# Node environment
NODE_ENV=production

# Server
PORT=3000
HOST=0.0.0.0

# Claude API
ANTHROPIC_API_KEY=sk-...

# CORS (production)
CORS_ORIGIN=https://yourdomain.com

# Database (v0.2.0+)
DATABASE_URL=postgresql://user:password@host:5432/histocy
```

### Optional Variables

```bash
# API
API_RATE_LIMIT=100 # requests per minute
API_REQUEST_TIMEOUT=30000 # milliseconds

# Cache (v0.2.0+)
REDIS_URL=redis://localhost:6379
CACHE_TTL=3600 # seconds

# Video (v0.4.0+)
REMOTION_API_KEY=...
VIDEO_OUTPUT_PATH=/app/videos

# Monitoring
SENTRY_DSN=...
LOG_LEVEL=info

# Email (v0.3.0+)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=noreply@histocy.com
SMTP_PASSWORD=...
```

### Example .env.production

```bash
NODE_ENV=production
PORT=3000
HOST=0.0.0.0

# API
ANTHROPIC_API_KEY=sk-ant-v0-...
CORS_ORIGIN=https://histocy.app

# Database
DATABASE_URL=postgresql://histocy:secure-password@db.histocy.app:5432/histocy

# Cache
REDIS_URL=redis://:password@cache.histocy.app:6379/0

# Monitoring
SENTRY_DSN=https://key@sentry.io/project-id
LOG_LEVEL=info

# Email
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASSWORD=SG.key...
```

---

## Monitoring & Observability

### Health Checks

```bash
# Kubernetes/Container health check
curl http://localhost:3000/health

# Check response
{
  "data": {
    "status": "ok",
    "uptime": 1234.5,
    "timestamp": "2026-04-17T02:13:00Z"
  }
}
```

### Logging

Histocy uses structured logging with Winston. Logs include:

- Request/response times
- Error stack traces
- API call metrics
- Cache hit rates
- Database query times (v0.2.0+)

```bash
# View logs
docker logs <container-id>

# Filter logs
docker logs <container-id> | grep ERROR
docker logs <container-id> | grep "duration"
```

### Sentry Integration

```typescript
// src/utils/logger.ts
import * as Sentry from "@sentry/node";

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
  tracesSampleRate: 1.0,
});
```

### Prometheus Metrics (v0.3.0+)

```bash
# Metrics endpoint
GET /metrics

# Prometheus config
scrape_configs:
  - job_name: 'histocy'
    static_configs:
      - targets: ['localhost:3000']
    metrics_path: '/metrics'
```

### Performance Monitoring

Monitor these metrics:

1. **Response Times**: P50, P95, P99 latencies
2. **Error Rate**: 5xx errors, validation errors
3. **Cache Hit Rate**: Scene cache performance
4. **API Usage**: Requests per minute, token usage
5. **Database**: Query times, connection pool usage

---

## Scaling

### Horizontal Scaling

```bash
# Docker Swarm
docker swarm init
docker service create \
  --name histocy \
  --replicas 3 \
  -p 3000:3000 \
  histocy:latest

# Kubernetes
kubectl apply -f k8s/deployment.yaml
kubectl scale deployment histocy --replicas=3
```

### Load Balancing

```nginx
# Nginx configuration
upstream histocy {
    server localhost:3000;
    server localhost:3001;
    server localhost:3002;
}

server {
    listen 80;
    server_name histocy.app;

    location / {
        proxy_pass http://histocy;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

### Database Optimization (v0.2.0+)

1. Add read replicas for scaling
2. Implement connection pooling (PgBouncer)
3. Cache frequently accessed data with Redis
4. Archive old messages monthly

---

## Rollback

```bash
# Docker
docker run -p 3000:3000 histocy:v0.0.9

# ECS
aws ecs update-service \
  --cluster histocy-cluster \
  --service histocy-service \
  --task-definition histocy:5

# Railway
railway down # Stop current deployment
railway up   # Redeploy

# Kubernetes
kubectl rollout undo deployment/histocy
```

---

## Troubleshooting

### High Memory Usage

```bash
# Check Node process memory
node --max-old-space-size=256 dist/api/index.js

# Docker memory limits
docker run --memory=512m histocy:latest
```

### Database Connection Issues

```bash
# Test database connection
npx pg-isready -h db.host -p 5432 -U user

# Check connection pool
SELECT count(*) FROM pg_stat_activity WHERE datname = 'histocy';
```

### API Timeouts

- Increase `API_REQUEST_TIMEOUT` if Claude API calls are slow
- Check rate limiting with `API_RATE_LIMIT`
- Verify ANTHROPIC_API_KEY is valid

### CORS Issues

- Verify `CORS_ORIGIN` matches frontend domain
- Check browser console for error details
- Add origin to `cors()` middleware

---

## Continuous Integration/Deployment

### GitHub Actions

```yaml
# .github/workflows/deploy.yml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Build Docker image
        run: docker build -t histocy:${{ github.sha }} .
      
      - name: Run tests
        run: npm test
      
      - name: Push to registry
        run: |
          docker login -u ${{ secrets.DOCKER_USER }} -p ${{ secrets.DOCKER_PASS }}
          docker push histocy:${{ github.sha }}
      
      - name: Deploy to production
        run: |
          # Deploy script here
```

---

_Last Updated: April 17, 2026_
_Version: v0.1.0_
