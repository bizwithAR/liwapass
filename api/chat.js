const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const DEFAULT_MODEL = "openai/gpt-oss-120b";
const MAX_MESSAGES = 20;
const MAX_MESSAGE_CHARS = 6000;
const MAX_TOTAL_CHARS = 32000;

function sendJson(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

function parseBody(body) {
  if (body && typeof body === "object") return body;
  if (typeof body === "string") return JSON.parse(body);
  return {};
}

async function readRequestBody(req) {
  if (req.body !== undefined) return parseBody(req.body);
  let raw = "";
  for await (const chunk of req) {
    raw += chunk.toString();
    if (raw.length > 65536) throw new Error("Request is too large.");
  }
  return parseBody(raw || "{}");
}

function cleanList(items, mapper, limit) {
  return (Array.isArray(items) ? items : [])
    .filter((item) => item && item.published !== false)
    .slice(0, limit)
    .map(mapper)
    .filter(Boolean);
}

async function fetchPublishedLiwaContext() {
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const publishableKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!supabaseUrl || !publishableKey) return "";

  try {
    const url = new URL("/rest/v1/site_config?id=eq.main&select=config&limit=1", supabaseUrl);
    const headers = { apikey: publishableKey, Accept: "application/json" };
    if (publishableKey.startsWith("eyJ")) headers.Authorization = `Bearer ${publishableKey}`;
    const response = await fetch(url, { headers, signal: AbortSignal.timeout(5000) });
    if (!response.ok) return "";
    const rows = await response.json();
    const config = rows?.[0]?.config;
    if (!config || typeof config !== "object") return "";
    const businessesUrl = new URL("/rest/v1/public_businesses?select=name,category,short_description,description,address,area,emirate&limit=25", supabaseUrl);
    const businessesResponse = await fetch(businessesUrl, { headers, signal: AbortSignal.timeout(5000) }).catch(() => null);
    const businessRows = businessesResponse?.ok ? await businessesResponse.json().catch(() => []) : [];
    const text = (value, max) => typeof value === "string" ? value.trim().slice(0, max) : "";

    const producers = cleanList(config.producers, (item) => ({
      name: text(item.name, 120),
      type: text(item.typeKey, 80),
      location: text(item.location, 180),
      description: text(item.description, 500),
      products: (Array.isArray(item.products) ? item.products : []).slice(0, 4).map((p) => ({ name: text(p.name, 100), description: text(p.description, 250) })),
      experiences: (Array.isArray(item.experiences) ? item.experiences : []).slice(0, 4).map((e) => ({ name: text(e.title, 100), description: text(e.description, 250) })),
    }), 24);
    const experiences = cleanList(config.experiences, (item) => ({ name: text(item.title, 120), description: text(item.detail, 500) }), 16);
    const categories = cleanList(config.categories, (item) => ({ name: text(item.name, 120), description: text(item.description, 400) }), 10);
    const partnerBusinesses = (Array.isArray(businessRows) ? businessRows : []).slice(0, 25).map((item) => ({
      name: text(item.name, 120), category: text(item.category, 80), description: text(item.short_description || item.description, 500),
      location: [item.address, item.area, item.emirate].map((part) => text(part, 100)).filter(Boolean).join(", "),
    })).filter((item) => item.name);
    const data = { publishedLiwaPassListings: producers, publishedPartnerBusinesses: partnerBusinesses, publishedExperiences: experiences, categories };
    let serialized = JSON.stringify(data);
    while (serialized.length > 14000 && (data.publishedPartnerBusinesses.length || data.publishedLiwaPassListings.length || data.publishedExperiences.length || data.categories.length)) {
      (data.publishedPartnerBusinesses.length ? data.publishedPartnerBusinesses : data.publishedLiwaPassListings.length ? data.publishedLiwaPassListings : data.publishedExperiences.length ? data.publishedExperiences : data.categories).pop();
      serialized = JSON.stringify(data);
    }
    return serialized;
  } catch {
    return "";
  }
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return sendJson(res, 405, { error: "Use POST to send a chat message." });
  }

  const groqKey = process.env.GROQ_API_KEY;
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const publishableKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!groqKey) return sendJson(res, 503, { error: "Liwa AI is not configured yet. Add GROQ_API_KEY to the server environment." });
  if (!supabaseUrl || !publishableKey) return sendJson(res, 503, { error: "Supabase is not configured for this deployment." });

  const authHeader = req.headers.authorization || "";
  const accessToken = authHeader.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!accessToken) return sendJson(res, 401, { error: "Sign in to use Liwa AI." });

  try {
    const authResponse = await fetch(new URL("/auth/v1/user", supabaseUrl), {
      headers: { apikey: publishableKey, Authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(8000),
    });
    if (!authResponse.ok) return sendJson(res, 401, { error: "Your session expired. Sign in again to continue." });
  } catch {
    return sendJson(res, 503, { error: "Could not verify your session. Please try again." });
  }

  let body;
  try {
    body = await readRequestBody(req);
  } catch {
    return sendJson(res, 400, { error: "The chat request could not be read." });
  }

  if (!Array.isArray(body.messages)) return sendJson(res, 400, { error: "A message history is required." });
  const messages = body.messages.slice(-MAX_MESSAGES).map((message) => {
    if (!message || !["user", "assistant"].includes(message.role) || typeof message.content !== "string") return null;
    const content = message.content.trim();
    return content && content.length <= MAX_MESSAGE_CHARS ? { role: message.role, content } : null;
  });
  if (messages.some((message) => !message) || !messages.length || messages[messages.length - 1].role !== "user") {
    return sendJson(res, 400, { error: "Messages must be valid user and assistant turns, ending with your message." });
  }
  if (messages.reduce((sum, message) => sum + message.content.length, 0) > MAX_TOTAL_CHARS) {
    return sendJson(res, 413, { error: "That conversation is too long for one request. Start a new chat and try again." });
  }

  const publishedContext = await fetchPublishedLiwaContext();
  const systemPrompt = [
    "You are Liwa AI, the concise, friendly travel guide for Liwa Pass. Help with general UAE and international travel, with particular care for Liwa, Al Dhafra and the surrounding UAE region.",
    "Give useful recommendations and briefly explain why they fit. Ask a short clarifying question only when it materially improves the answer. Be honest about uncertainty and distinguish general knowledge from information verified in the Liwa Pass listings below.",
    "Never invent businesses, prices, opening hours, bookings, availability, or local facts. The supplied listings are the only Liwa Pass details verified for this response; do not claim that they establish current opening hours or prices. If a detail is not present or may have changed, say so and suggest checking directly before travel.",
    "Keep answers focused and reasonably brief. Do not claim to book, search live inventory, or contact providers. No maps, flight/hotel searches, or third-party integrations are available.",
    publishedContext ? `Current published Liwa Pass data (public configuration): ${publishedContext}` : "No published Liwa Pass listing data could be loaded for this request; do not make specific claims about listed local businesses or experiences.",
  ].join("\n\n");

  const abortController = new AbortController();
  res.on("close", () => { if (!res.writableEnded) abortController.abort(); });

  let groqResponse;
  try {
    groqResponse = await fetch(GROQ_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${groqKey}`, "Content-Type": "application/json", Accept: "text/event-stream" },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || DEFAULT_MODEL,
        messages: [{ role: "system", content: systemPrompt }, ...messages],
        stream: true,
        temperature: 0.4,
        max_completion_tokens: 1100,
      }),
      signal: abortController.signal,
    });
  } catch {
    return sendJson(res, 502, { error: "Liwa AI could not reach Groq. Please try again in a moment." });
  }

  if (!groqResponse.ok) {
    const upstream = await groqResponse.json().catch(() => ({}));
    if (groqResponse.status === 429) {
      const retryAfter = groqResponse.headers.get("retry-after");
      if (retryAfter) res.setHeader("Retry-After", retryAfter);
      return sendJson(res, 429, { error: "Liwa AI is busy right now. Please wait a moment and try again." });
    }
    console.error("Groq chat request failed", groqResponse.status, upstream?.error?.code || "upstream_error");
    return sendJson(res, 502, { error: "Liwa AI could not complete that response. Please try again." });
  }

  if (!groqResponse.body) return sendJson(res, 502, { error: "Groq returned an empty response stream." });
  res.statusCode = 200;
  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  try {
    for await (const chunk of groqResponse.body) res.write(chunk);
    res.end();
  } catch {
    if (!res.writableEnded) res.end();
  }
}
