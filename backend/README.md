# Live AI demo backend — Cloudflare Worker

The homepage demo can accept visitor-typed tasks and run them through Claude.
This Worker holds the API key, restricts requests to your domains, rate-limits
visitors, and caps total daily runs so a bot can't run up your bill.

## One-time setup (~15 minutes)

1. **Cloudflare account** — free at dash.cloudflare.com.

2. **Anthropic API key** — console.anthropic.com → API Keys → create.
   IMPORTANT: also set a monthly spending limit there (Settings → Limits,
   e.g. $25/month). This is your hard backstop.

3. **Create the Worker**
   - Cloudflare dashboard → Workers & Pages → Create → Worker
   - Name it `ai-demo`, deploy the hello-world, then Edit Code
   - Paste the contents of `worker.js`, Save & Deploy

4. **Add the API key secret**
   - Worker → Settings → Variables and Secrets → Add
   - Type: Secret · Name: `ANTHROPIC_API_KEY` · Value: your key

5. **Rate limiting (recommended)**
   - Workers & Pages → KV → Create namespace, name it `RATE`
   - Worker → Settings → Bindings → Add → KV Namespace
     Variable name: `RATE` · Namespace: the one you created
   - Without this binding the Worker still works but only the Anthropic
     spending limit protects you.

6. **Wire the site**
   - Your Worker URL looks like `https://ai-demo.<your-subdomain>.workers.dev`
   - In `index.html`, find `const AI_DEMO_ENDPOINT=''` and put the URL
     between the quotes. Push.

## Tuning

- `PER_IP_PER_HOUR` / `GLOBAL_PER_DAY` at the top of worker.js control limits.
- 400 runs/day on claude-3-5-haiku costs roughly $1-2/day at worst; typical
  traffic will be pennies.
- Allowed origins are pinned to your domains in `ALLOWED_ORIGINS`.

## Cost picture

- Cloudflare Workers free tier: 100,000 requests/day — you will never exceed it.
- Anthropic: pay per call. Haiku ≈ $0.003-0.005 per demo run.
- Hard cap: the monthly spending limit you set in the Anthropic console.
