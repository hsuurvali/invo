# AI AGENT

Next.js platform with English and Estonian product pages. The original Estonian finance library is still available at its established paths. The old invoice preview link and both new localized Finance preview routes work without credentials. Samples use fixed numbers in the browser. The contact, access, demo and partnership forms open email drafts.

## Development

Use Node 22 or newer and run `npm ci`, then `npm run dev`. Run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build` before release. Start the production build on port 3187 with `npm start -- -p 3187` and run `node tests/routes.mjs` to check the sitemap, internal navigation, anchors, brand and headings. A different origin can be passed as the last argument.

## Service boundary

The public site runs on Vercel without secrets. Set the server-only AGENT_SERVICE_URL to a trusted HTTPS origin reachable through a private gateway from the Next.js server to enable login, price lookup and workspace actions. The gateway only needs /v1/platform/* for the website. Keep PostgreSQL, Redis, SMTP, model ports and machine credentials private. Default Compose ingress listens on loopback. Provision and secure connectivity separately.

See [AI Server](ai-server/README.md) for private deployment, backup and billing operations. Apply schema.sql with the init service on upgrades before starting the API. Existing /v1/invoices, /v1/open and worker integrations retain their scopes. The same service is mounted at /v1/finance/invoices and /v1/finance/open. Both namespaces use the same tenant checks, invoices and delivery reservations. Active Finance account owners can see the last 50 balances, receipt check timestamps and mail stages. SMTP acceptance does not verify delivery or payment. Cancelling workspace access leaves independent invoice schedules intact. Pause an invoice with the billing API to stop sending. Scheduling approved invoices and supplying authoritative receipt snapshots still require separate service credentials. This site cannot transfer money or submit tax filings.

## Pilot access

Use the existing db.py issue and revoke commands with a company, a unique actor and a scope. An owner requests or cancels product subscriptions, approves model requests, and controls age-specific family exercises. A member shares the tenant's task history and proposes text drafts. An admin grants access to requested plans across tenants and changes global prices and task limits. Keep administrator keys separate. Use only a dedicated family tenant for family exercises. Never distribute workspace keys to children.

Login exchanges a personal key for an opaque one-hour session. Redis stores the association with the credential digest. Revocation is checked on each call. There is no self-registration, automated billing or payment processor. Prices are blank until configured at /admin. Package names live in lib/agents.ts. The database seeds two tiers per product with editable pilot limits. Requesting a new tier leaves active access in place until an admin grants the change. Admins can decline requests. Quota is reserved once at approval, including later failures or cancellations, and resets by UTC month. Switching tiers does not reset usage. AI Kids exercises run without model calls or inference charges.

## Product subscriptions

Each of the seven products has two independently priced plans. Sign in at /admin with an administrator key. Save the monthly EUR price and usage limit for each tier. An empty field requests a quote, while an explicit zero publishes a free plan. No legacy INVO prices are imported. The product pages, pricing selector, access form and dashboard read the same catalog. Without a service connection the site shows proposed limits and prices on request.

Visitors can assemble a selection at /pricing and review it at /start. Only product and tier identifiers are stored in the URL. The public form prepares an email. It does not activate subscriptions. Owners can request up to seven plans in one transaction at /dashboard via POST /v1/platform/bundle. The request accepts a plans list of product and tier pairs. One plan per product is allowed. Admins approve or decline each product separately. Active totals exclude pending and cancelled plans. Estimates use the current catalog in integer cents and flag outstanding quotes. No bundle discount, automatic charge or payment collection is applied.

## Agent execution

Apply the idempotent schema before upgrading the API and worker together. The Compose API uses AGENT_EXECUTION=queue. The inference service claims approved requests from PostgreSQL with row locks. Scale the number of workers with `docker compose up -d --scale inference=2` as measured capacity permits. Each worker handles one request at a time. Standalone API deployments retain synchronous execution by default. Use queue mode for slow models.

Supply identical AGENT_ROUTES JSON to the API and inference workers via protected configuration. Each product maps to a model deployment. This example assumes that the named models are already served.

```json
{
  "office": {"url":"http://vllm:8000/v1/chat/completions","model":"invo","pool":"gpu","max_tokens":900},
  "advanced": {"url":"http://ollama:11434/api/chat","model":"research","protocol":"ollama","pool":"gpu","timeout":60},
  "finance": {"url":"https://gateway.internal/v1/chat/completions","model":"finance","pool":"external"}
}
```

OpenAI-compatible Chat Completions is the default protocol. Set protocol to ollama for native non-streaming chat. Optional key supplies bearer authentication. Prefer gateway-managed credentials. Both services stay on the internal core network. Route external inference through a restricted internal HTTPS gateway with approved outbound access. Protect model traffic and keep secrets out of URLs and the repository. No automatic provider fallback is allowed.

Set AGENT_POOL_LIMITS on all workers to the same JSON, for example `{"gpu":1,"external":2}`. Each pool defaults to one concurrent request across tenants. Products sharing a GPU should use the same pool. Invalid limits block dispatch. Output limits and timeouts are per deployment. Monitor the ai_agent_tasks gauge by product and state, and inspect tenant history in the dashboard. No prompts, keys or tenant identifiers are exported as metric labels.

Owners review the exact prompt, destination host and model. Older unbound proposals or changed routes require a fresh proposal. Owners may reject queued tasks until a worker claims them. Running calls cannot be recalled. Workers mark interrupted runs unknown after five minutes and never retry automatically. Check the provider before resubmitting. Provider token counts are reported only when supplied.

No routes are enabled by default. AI Kids never calls a model. Other products have individual system instructions, output budgets, deployment choices and usage limits. Owner approval authorizes a single text request. Responses are drafts and have no tool privileges. A user must explicitly approve sending data to the configured endpoint. Requests and results are stored in the workspace database. Review retention, privacy, access policy, recovery, monitoring and gateway configuration before onboarding customers. Automated third-party actions, open child chat, payroll, filing and banking remain unavailable.

Run the private integration tests with a disposable PostgreSQL database set as TEST_DATABASE_URL and the dependencies in ai-server/requirements-test.txt. Run `python -m pytest -q` inside ai-server. No live model or mail account is needed.

For the signed-in end-to-end test, run `npm run build` first and set TEST_WORKSPACE=1 when running pytest. It uses loopback ports 3189 and 8191, disposable credentials and the isolated test database. It makes no external model calls.
