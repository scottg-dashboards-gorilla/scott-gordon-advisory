// C-Level Advising — live AI demo proxy (Cloudflare Worker)
// Holds the Anthropic API key, rate-limits visitors, and returns a JSON
// "virtual employee run" the website console can animate.
//
// Deploy: see README.md in this folder.

const ALLOWED_ORIGINS = [
  'https://www.c-leveladvising.com',
  'https://c-leveladvising.com',
  'https://scottg-dashboards-gorilla.github.io',
];

const MAX_TASK_CHARS = 200;
const PER_IP_PER_HOUR = 10;   // demo runs per visitor per hour
const GLOBAL_PER_DAY = 400;   // total demo runs per day (spending guard)

const SYSTEM_PROMPT = `You power a website demo of an "AI virtual employee" for C-Level Advising, a fractional COO and AI advisory practice serving growth-stage companies ($1M-$50M revenue).

The visitor types a business task. You respond ONLY with strict JSON (no markdown, no prose) in exactly this shape:
{
  "title": "ai-employee — <2-4 word department>",
  "steps": ["<6-8 short console log lines showing the work being done, terse lowercase style like 'pull open invoices ... 142 found'>"],
  "output": {
    "head": "<short headline of the result>",
    "lines": ["<3 short bullet results with plausible illustrative numbers>"],
    "compare": "<one line comparing to human cost/time, e.g. 'Human equivalent: ~6 hrs/week · AI: runs continuously'>"
  }
}

Rules: stay plausible and business-like; invent modest illustrative numbers; never claim real client data; if the task is not a business task (or is abusive, personal, or nonsense), respond with the same JSON shape where steps show the employee politely declining and output.head is "Task outside my scope" with lines suggesting business tasks it CAN do. Keep total under 160 words.`;

function corsHeaders(origin) {
  const allowed = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    'Access-Control-Allow-Origin': allowed,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json',
  };
}

function json(body, status, origin) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders(origin) });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }
    if (request.method !== 'POST') {
      return json({ error: 'POST only' }, 405, origin);
    }

    // ---- rate limiting (requires a KV namespace bound as RATE) ----
    if (env.RATE) {
      const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
      const hourKey = `ip:${ip}:${new Date().toISOString().slice(0, 13)}`;
      const dayKey = `global:${new Date().toISOString().slice(0, 10)}`;
      const [ipCount, dayCount] = await Promise.all([env.RATE.get(hourKey), env.RATE.get(dayKey)]);
      if ((+ipCount || 0) >= PER_IP_PER_HOUR) {
        return json({ error: 'rate_limited', message: 'Demo limit reached for this hour. Book a call to see the real thing.' }, 429, origin);
      }
      if ((+dayCount || 0) >= GLOBAL_PER_DAY) {
        return json({ error: 'rate_limited', message: 'The demo is resting for today. Book a call to see it live.' }, 429, origin);
      }
      await Promise.all([
        env.RATE.put(hourKey, String((+ipCount || 0) + 1), { expirationTtl: 3700 }),
        env.RATE.put(dayKey, String((+dayCount || 0) + 1), { expirationTtl: 90000 }),
      ]);
    }

    // ---- input ----
    let task = '';
    try {
      const body = await request.json();
      task = String(body.task || '').slice(0, MAX_TASK_CHARS).trim();
    } catch (e) { /* fall through */ }
    if (!task) return json({ error: 'bad_request', message: 'No task provided.' }, 400, origin);

    // ---- Anthropic call ----
    const resp = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: 'claude-3-5-haiku-latest',
        max_tokens: 700,
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user', content: task }],
      }),
    });

    if (!resp.ok) {
      return json({ error: 'upstream', message: 'The employee is briefly unavailable. Try a preset task.' }, 502, origin);
    }

    const data = await resp.json();
    let out;
    try {
      const text = data.content.map((c) => c.text || '').join('');
      out = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
      if (!out.title || !Array.isArray(out.steps) || !out.output) throw 0;
    } catch (e) {
      return json({ error: 'parse', message: 'Odd response — try rephrasing the task.' }, 502, origin);
    }

    return json(out, 200, origin);
  },
};
