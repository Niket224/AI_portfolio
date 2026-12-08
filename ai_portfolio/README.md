## Ask My AI backend protection

The chat API enforces a per-client/session rate limit (10 requests per minute),
per-client and per-session concurrency limits (2 each), a global concurrency
limit (8), and a global daily request budget (200). Each request is capped at
1,800 completion tokens and a 120-second upstream timeout. All limits are
server-side and can be overridden with the corresponding `AI_CHAT_*`
environment variables in `backend/chat_security.py`.

Resume parsing has a separate `AI_CHAT_RESUME_PARSE_MAX_COMPLETION_TOKENS`
setting, defaulting to 2,048 tokens. It must be a positive integer no greater
than 65,536 tokens, the selected model's maximum output. This setting does not
change the 1,800-token chat response limit.

Each new chat question uses Groq first. A Groq rate limit permits one Gemini
generation attempt with the same system instructions, complete redacted
documents, question and server-owned history. Both providers disable automatic
retries. Configure `GEMINI_API_KEY` in the existing `ai_portfolio/.env`.
`GEMINI_MODEL` defaults to `gemini-3.8-flash`. Before first use, the backend
checks model metadata for generation support with the configured key.
Completed streaming requests replay from SQLite. Temporary fallback outages
produce a high-demand notice and do not create a completed database turn.

The per-minute limiter counts attempts, including denied requests. The daily
budget counts admitted API requests, including requests that later fail, are
cancelled, or replay a cached answer; it is not a Groq-call, token, or dollar
budget.

The default SQLite state file is `backend/chat_state.sqlite3` and can be moved
with `AI_CHAT_STATE_DB`. It stores opaque browser sessions and completed chat
turns for up to seven days; protect the database
and its backups as user data. It is ignored by Git. SQLite state is intended
for a single host with all workers sharing the same file, not a multi-host
deployment.

The browser session cookie is HttpOnly, SameSite=Lax, and Secure by default.
Set `AI_CHAT_COOKIE_SECURE=false` only for local plain-HTTP development; keep it
true for production, including behind a TLS-terminating proxy. Prefer serving
the frontend and API on the same site, such as through a same-origin reverse proxy.
For a separate frontend origin, set `AI_ALLOWED_ORIGINS` to a comma-separated
list of exact origins; do not use CORS as an abuse-control mechanism.

These safeguards bound request volume and concurrency but do not authenticate
visitors or guarantee protection against a determined attacker who can rotate
client IPs. The public endpoint's global budget can also be exhausted, causing
temporary denial of service. Stronger protection requires an identity or
access-control design.
### Hosting configuration and verification

Set `GROQ_API_KEY` in the backend hosting provider's secret settings. Configure
both `GEMINI_API_KEY` (secret) and `GEMINI_MODEL` (model ID) in the same backend
environment. Local development reads `ai_portfolio/.env`. The adjacent
`.env.example` lists the two Gemini settings. Keep credentials out of the frontend.

Run `python ai_portfolio/backend/gemini_smoke.py` manually from the repository
root with the project's Python environment. It sends one Gemini request with
the text `Reply with OK` and reports a sanitized result. Automated tests use mocks.

The `chat_diagnostic` JSON record identifies the primary and fallback outcomes,
the provider of the completed answer, and generation latency in milliseconds
across provider attempts. A SQLite replay records zero generation latency.
Token counts come from provider responses. Missing usage is null. Gemini
candidate and thinking tokens are reported separately when available.
Unrecognized configurable model names are logged as `custom`.
