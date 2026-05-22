# AI Gateway — Implementation Plan
**Stack:** Node.js + Express · Ollama · Groq · Postgres + pgvector · Redis · Docker · Kubernetes · GitHub Actions · Grafana

---

## Repo Structure
```
ai-gateway/
├── src/
│   ├── index.js
│   ├── app.js
│   ├── routes/        # proxy, keys, analytics
│   ├── services/      # router, cache, rateLimiter, guard, fallback
│   ├── providers/     # ollama, groq, openai, anthropic
│   ├── middleware/    # auth, logger, telemetry
│   └── db/            # Prisma client + schema
├── infra/
│   ├── docker-compose.yml
│   ├── Dockerfile
│   ├── k8s/
│   └── terraform/
├── observability/     # Prometheus + Grafana configs
├── dashboard/         # React frontend (Phase 3)
├── tests/             # Jest + k6
└── .github/workflows/ # CI/CD
```

---

## Phase 1 — Core Gateway (Month 1)

### Week 1 — Basic Proxy
- Init Express project with `express`, `axios`, `dotenv`, `morgan`
- Install Ollama locally, pull `llama3`
- Create `POST /v1/chat/completions` route (OpenAI-compatible)
- Forward and stream responses from Ollama
- Add `GET /health` endpoint
- Write first Jest unit tests

### Week 2 — Auth & Rate Limiting
- Set up Postgres with Prisma — create `ApiKey` and `UsageLog` tables
- Build `POST /keys` endpoint to generate hashed API keys
- Add `Authorization: Bearer` middleware on all routes
- Set up Redis — implement sliding window rate limiter per key
- Return `429` with `Retry-After` header when limit is hit

### Week 3 — Semantic Caching
- Enable `pgvector` on Postgres
- Add `prompt_cache` table with a `vector(384)` column
- Use `@xenova/transformers` to embed prompts locally (free, no API)
- On each request: search cache for cosine similarity > 0.92
- On cache miss: call LLM, store response + embedding

### Week 4 — Multi-Provider & Fallbacks
- Add Groq provider (free API key at console.groq.com)
- Build a shared interface for all providers
- Implement fallback chain: `[groq → ollama]`
- Expose provider used via `X-Gateway-Provider` response header
- Write integration tests with `supertest`

---

## Phase 2 — DevOps & Cloud (Month 2)

### Week 5 — Docker
- Write multi-stage `Dockerfile` for the gateway
- Write `docker-compose.yml` — gateway, postgres, redis, prometheus, grafana
- Verify full stack runs with `docker-compose up`

### Week 6 — Kubernetes
- Install Minikube, start local cluster
- Write `deployment.yaml`, `service.yaml`, `configmap.yaml`
- Deploy gateway and verify with `kubectl get pods`
- Add Horizontal Pod Autoscaler (HPA) on CPU

### Week 7 — CI/CD
- Write `ci.yml` — ESLint + Jest on every PR
- Write `deploy.yml` — build and push Docker image to GHCR (free)
- Add branch protection rules on `main`

### Week 8 — Observability
- Add Prometheus metrics: token usage, latency, cache hit rate, errors
- Set up OpenTelemetry tracing with the Node.js SDK
- Build Grafana dashboards for all key metrics

---

## Phase 3 — AI Intelligence (Month 3)

### Week 9 — Smart Model Routing
- Route by prompt complexity (token count, code/math detection)
- Add per-tenant monthly budget cap in Postgres
- Auto-fallback to Ollama when budget is exhausted

### Week 10 — Prompt Guard
- Integrate Microsoft Presidio for PII scrubbing
- Add toxicity classifier — block and return `400` on harmful prompts
- Log all detections for audit (without storing actual PII)

### Week 11 — Cost Dashboard
- Log every request: tokens, provider, latency, cached flag
- Build `GET /analytics/cost` and `GET /analytics/usage` endpoints
- Build a small React dashboard with recharts — spend, usage, cache savings

### Week 12 — Polish & Load Test
- Run k6 load tests targeting 100 req/sec
- Fix bottlenecks found during testing
- Write full README with setup instructions
- Tag `v1.0.0` on GitHub 🎉

---

## Free Tools Summary

| What | Tool |
|---|---|
| LLM (local) | Ollama + Llama 3 |
| LLM (cloud) | Groq free tier |
| Postgres | Neon free tier |
| Redis | Upstash free tier or Docker |
| Kubernetes | Minikube (local) |
| CI/CD | GitHub Actions |
| Monitoring | Prometheus + Grafana (self-hosted) |
| Container Registry | GHCR (free) |

**Total cost: $0**

---

> Start with Week 1. Get the proxy streaming from Ollama before touching anything else. Every week builds on the last.