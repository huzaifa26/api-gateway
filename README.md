# AI Gateway

OpenAI-compatible LLM gateway with multi-provider routing, semantic caching, rate limiting, prompt guard, and observability.

**Stack:** Node.js · Express · Ollama · Groq · Postgres + pgvector · Redis · Docker · Kubernetes · GitHub Actions · Prometheus · Grafana

## Features

| Phase | Feature |
|-------|---------|
| Week 1 | OpenAI-compatible proxy, streaming, health check |
| Week 2 | API keys (hashed), Bearer auth, Redis sliding-window rate limit |
| Week 3 | Semantic cache with `@xenova/transformers` + pgvector |
| Week 4 | Groq provider, fallback chain `groq → ollama` (+ optional OpenAI/Anthropic) |
| Week 5–6 | Docker Compose, Kubernetes manifests + HPA |
| Week 7–8 | GitHub Actions CI/CD, Prometheus metrics, OpenTelemetry |
| Week 9 | Smart routing by complexity, monthly budget caps |
| Week 10 | PII scrubbing (Presidio optional), toxicity blocking |
| Week 11 | Cost/usage analytics API + React dashboard |
| Week 12 | k6 load test script |

## Quick start (local)

### Prerequisites

- Node.js 20+
- [Ollama](https://ollama.com) with `llama3` pulled
- Docker (for Postgres + Redis)

### 1. Start infrastructure

```bash
cd infra
docker compose up -d postgres redis
```

### 2. Configure & migrate

```bash
cp .env.example .env
# Add GROQ_API_KEY from https://console.groq.com

npm install
npm run db:migrate
```

### 3. Create an API key

```bash
curl -X POST http://localhost:3000/keys \
  -H "X-Admin-Key: change-me-admin-key" \
  -H "Content-Type: application/json" \
  -d '{"name":"dev","monthlyBudgetUsd":10}'
```

Save the returned `key` value.

### 4. Run the gateway

```bash
npm run dev
```

### 5. Chat completion

```bash
export API_KEY=gw_your_key_here

curl http://localhost:3000/v1/chat/completions \
  -H "Authorization: Bearer $API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "llama3",
    "messages": [{"role":"user","content":"Say hi in one word"}]
  }'
```

Streaming:

```bash
curl http://localhost:3000/v1/chat/completions \
  -H "Authorization: Bearer $API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "llama3",
    "stream": true,
    "messages": [{"role":"user","content":"Count to 3"}]
  }'
```

## Full stack (Docker)

```bash
cd infra
GROQ_API_KEY=your_key docker compose up --build
```

| Service | URL |
|---------|-----|
| Gateway | http://localhost:3000 |
| Prometheus | http://localhost:9090 |
| Grafana | http://localhost:3001 (admin/admin) |

## Analytics dashboard

```bash
npm run dashboard:dev
```

Open http://localhost:5173, paste your API key, and load cost/usage charts.

## API reference

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/health` | — | Health check |
| GET | `/metrics` | — | Prometheus metrics |
| POST | `/keys` | `X-Admin-Key` | Create API key |
| GET | `/keys` | Bearer | List keys for tenant |
| POST | `/v1/chat/completions` | Bearer | Chat (OpenAI-compatible) |
| GET | `/analytics/cost` | Bearer | Cost breakdown |
| GET | `/analytics/usage` | Bearer | Daily usage stats |

Response headers: `X-Gateway-Provider`, `X-Gateway-Cache` (on cache hit).

## Kubernetes (Minikube)

```bash
eval $(minikube docker-env)
docker build -f infra/Dockerfile -t ai-gateway:local .
kubectl apply -f infra/k8s/
kubectl get pods
```

## Load testing (k6)

```bash
k6 run -e BASE_URL=http://localhost:3000 -e API_KEY=$API_KEY tests/load/chat.js
```

## Optional: Presidio PII analyzer

```bash
npm run compose:presidio
# Set PRESIDIO_URL=http://localhost:5002 in .env
```

## Tests

```bash
npm test
npm run lint
npm run verify
```

## Environment variables

See [.env.example](.env.example).

## Project structure

```
src/
  routes/       proxy, keys, analytics, health
  services/     router, cache, rateLimiter, guard, fallback, usage, embedder
  providers/    ollama, groq, openai, anthropic
  middleware/   auth, metrics, telemetry
  db/           Prisma + Redis clients
infra/          Docker, K8s, Terraform stub
observability/  Prometheus + Grafana
dashboard/      React + Recharts
tests/          Jest + k6
```

## Release

```bash
git tag v1.0.0
git push origin v1.0.0
```

Triggers GHCR image build via `.github/workflows/deploy.yml`.

## License

MIT
