# AI AGENT

Next.js platform with English and Estonian product pages. The original Estonian finance library is still available at its established paths. The old invoice preview link and both new localized Finance preview routes work without credentials. Samples use fixed numbers in the browser. The contact, access, demo and partnership forms open email drafts.

## Development

Use Node 22 or newer and run `npm ci`, then `npm run dev`. Run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build` before release. Start the production build on port 3187 with `npm start -- -p 3187` and run `node tests/routes.mjs` to check the sitemap, internal navigation, anchors, brand and headings. A different origin can be passed as the last argument.

## Service boundary

The public site runs on Vercel without secrets. Set the server-only AGENT_SERVICE_URL to a trusted HTTPS origin reachable through a private gateway from the Next.js server to enable login, price lookup and workspace actions. The gateway only needs /v1/platform/* for the website. Keep PostgreSQL, Redis, SMTP, model ports and machine credentials private. Default Compose ingress listens on loopback. Provision and secure connectivity separately.

See [AI Server](ai-server/README.md) for private deployment, backup and billing operations. Apply schema.sql with the init service on upgrades before starting the API. Existing /v1/invoices, /v1/open and worker integrations retain their scopes. Active Finance account owners can see recent balances. Scheduling approved invoices and supplying authoritative receipt snapshots still require separate service credentials. This site cannot transfer money or submit tax filings.

## Pilot access

Use the existing db.py issue and revoke commands with a company, a unique actor and a scope. An owner requests or cancels product subscriptions, approves model requests, and controls age-specific family exercises. A member shares the tenant's task history and proposes text drafts. An admin grants access to requested plans across tenants and changes global prices and task limits. Keep administrator keys separate. Use only a dedicated family tenant for family exercises. Never distribute workspace keys to children.

Login exchanges a personal key for an opaque one-hour session. Redis stores the association with the credential digest. Revocation is checked on each call. There is no self-registration, automated billing or payment processor. Prices are blank until configured at /admin. Package names live in lib/agents.ts. The database seeds two tiers per product with editable pilot limits. Changing tier on an active product requires cancellation first. Counters include failed model attempts and reset by UTC month.

## Agent execution

Set AGENT_ROUTES on the private API to a JSON object mapping product ids to OpenAI-compatible chat completion endpoints. Each entry supplies url and model and optionally key. For example, an internal deployment could use `{"office":{"url":"http://vllm:8000/v1/chat/completions","model":"office-model"}}`. Match model aliases to the deployed service. Use a protected secret injector for credentials. The API container only joins the core network. Route external inference through a restricted internal gateway with approved outbound access.

No routes are enabled by default. AI Kids never calls a model. Other products have individual system instructions, output budgets, deployment choices and usage limits. Owner approval authorizes a single text request. Responses are drafts and have no tool privileges. A user must explicitly approve sending data to the configured endpoint. Requests and results are stored in the workspace database. Review retention, privacy, access policy, recovery, monitoring and gateway configuration before onboarding customers. Automated third-party actions, open child chat, payroll, filing and banking remain unavailable.

Run the private integration tests with a disposable PostgreSQL database set as TEST_DATABASE_URL and the dependencies in ai-server/requirements-test.txt. Run `python -m pytest -q` inside ai-server. No live model or mail account is needed.
