# AI Gateway — Progress Tracker

Tracks implementation against [Instructions.md](./Instructions.md).  
**Last updated:** 2026-05-30 · **Version in repo:** `1.0.0` (package.json)

## Summary

| Area | Status |
|------|--------|
| Phase 1 — Core gateway (Weeks 1–4) | Complete |
| Phase 2 — DevOps & observability (Weeks 5–8) | Complete in code · verification pending |
| Phase 3 — Intelligence & polish (Weeks 9–12) | Complete in code · load test + release pending |
| Local smoke test (Steps 1.1–1.6) | **Done** |
| **Next up** | Step 2 — `npm run verify` (see below) |

---

## Local smoke test (Steps 1.1–1.6) — DONE

- [x] **1.1** Ollama running with `llama3` pulled
- [x] **1.2** `npm run compose:infra` (Postgres + Redis)
- [x] **1.3** `.env` configured + `npm install` + `npm run db:generate` + `npm run db:migrate`
- [x] **1.4** Gateway running (`npm run dev`) + API key created via `POST /keys`
- [x] **1.5** Chat completion — non-stream + stream (Groq via `llama3` → mapped to `llama-3.1-8b-instant`)
- [x] **1.6** Dashboard — `npm run dashboard:dev` (http://localhost:5173)
- [x] Cache hit observed on repeated similar prompt (`X-Gateway-Cache: HIT` / `"cached":true`)

### Session fixes applied (2026-05-30)

- Prisma generator switched to `prisma-client-js` (CommonJS `client.js` for `require()`)
- `postinstall` + `db:migrate` now run `prisma generate`
- Per-provider model mapping: client sends `llama3` → Groq gets `GROQ_MODEL`, Ollama gets `OLLAMA_MODEL`
- Groq HTTP errors now trigger fallback to Ollama

---

## Next steps (pick up here)

When you ask “what’s next?”, start from **Step 2**.

### Step 2 — Automated tests (~5 min)

```bash
npm run verify
```

Fix any lint or Jest failures before moving on.

### Step 3 — Full Docker stack (Week 5 verify)

```bash
cd infra
GROQ_API_KEY=your_key docker compose up --build
```

| Service | URL |
|---------|-----|
| Gateway | http://localhost:3000 |
| Prometheus | http://localhost:9090 |
| Grafana | http://localhost:3001 (admin/admin) |

Repeat a chat completion against the containerized gateway.

### Step 4 — Kubernetes / Minikube (Week 6 verify)

```bash
minikube start
eval $(minikube docker-env)
docker build -f infra/Dockerfile -t ai-gateway:local .
kubectl apply -f infra/k8s/
kubectl get pods
```

### Step 5 — GitHub branch protection (Week 7)

Repo → **Settings** → **Branches** → rule on `main`: require PR + CI status checks.

### Step 6 — k6 load test (Week 12)

```bash
k6 run -e BASE_URL=http://localhost:3000 -e API_KEY=$API_KEY tests/load/chat.js
```

Target: ~100 req/s. Watch Prometheus/Grafana for bottlenecks.

### Step 7 — Release tag (Week 12)

```bash
git tag v1.0.0
git push origin v1.0.0
```

Triggers GHCR image build via `deploy.yml`.

---

## Phase 1 — Core Gateway

### Week 1 — Basic proxy
- [x] Express app (`src/app.js`, `src/index.js`)
- [x] `POST /v1/chat/completions` (OpenAI-compatible)
- [x] Streaming from Ollama
- [x] `GET /health`
- [x] Jest + supertest

### Week 2 — Auth & rate limiting
- [x] Prisma schema: `ApiKey`, `UsageLog`
- [x] `POST /keys`, `GET /keys`
- [x] Bearer auth middleware
- [x] Redis sliding-window rate limiter
- [x] Tests: `tests/keys.test.js`, `tests/rateLimiter.test.js`

### Week 3 — Semantic caching
- [x] `pgvector` + `PromptCache`
- [x] Local embeddings (`@xenova/transformers`)
- [x] Cache lookup + store
- [x] Tests: `tests/cache.test.js`

### Week 4 — Multi-provider & fallbacks
- [x] Groq, OpenAI, Anthropic, Ollama providers
- [x] Shared provider interface
- [x] Fallback chain via `getProvider`
- [x] Tests: `tests/proxy.test.js`, `tests/fallback.test.js`, `tests/providers.test.js`

---

## Phase 2 — DevOps & Cloud

### Week 5 — Docker
- [x] Multi-stage `infra/Dockerfile`
- [x] `infra/docker-compose.yml`
- [ ] **Verify locally:** full stack `docker compose -f infra/docker-compose.yml up --build`

### Week 6 — Kubernetes
- [x] K8s manifests + HPA
- [ ] **Verify locally:** Minikube build + `kubectl apply -f infra/k8s/`

### Week 7 — CI/CD
- [x] `ci.yml`, `deploy.yml`
- [ ] **Manual (GitHub):** branch protection on `main`

### Week 8 — Observability
- [x] Prometheus metrics, OpenTelemetry, Grafana dashboards

---

## Phase 3 — AI Intelligence

### Week 9 — Smart model routing
- [x] Complexity-based routing (OpenAI/Anthropic for complex prompts when keys set)
- [x] Monthly budget caps
- [x] Tests: `tests/router.test.js`

### Week 10 — Prompt guard
- [x] Local PII scrubbing + optional Presidio
- [x] Toxicity blocking + audit logs
- [x] Presidio service in compose (`npm run compose:presidio`)
- [x] Tests: `tests/guard.test.js`

### Week 11 — Cost dashboard
- [x] Usage logging + analytics API
- [x] React dashboard
- [x] Tests: `tests/analytics.test.js`

### Week 12 — Polish & load test
- [x] k6 script (`tests/load/chat.js`)
- [x] README + `npm run verify` script
- [x] Terraform outputs for cloud wiring (`infra/terraform/main.tf`)
- [ ] **Run k6** at target load (100 req/s) against a live gateway
- [ ] **Tag release:** `git tag v1.0.0 && git push origin v1.0.0`

---

## Manual verification checklist

- [x] Ollama running with `llama3` pulled
- [x] `npm run compose:infra`
- [x] `cp .env.example .env` + API keys
- [x] `npm install && npm run db:migrate`
- [x] Create API key via `POST /keys`
- [x] Chat completion (non-stream + stream)
- [x] Confirm cache hit on repeated similar prompt
- [ ] `npm run verify`
- [ ] Full stack: `docker compose -f infra/docker-compose.yml up --build`
- [x] Dashboard: `npm run dashboard:dev`
- [ ] k6: `k6 run -e BASE_URL=... -e API_KEY=... tests/load/chat.js`

---

## How to update this file

When you finish a task, check the item, update **Last updated**, and note any new issues below.
