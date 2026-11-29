import { getConfig } from "./db.js";
import { nowSeconds } from "./http.js";

function buildShortenerUrl(apiUrl, apiKey, destUrl) {
  try {
    const url = new URL(apiUrl);
    url.searchParams.set("api", apiKey);
    url.searchParams.set("url", destUrl);
    return url.toString();
  } catch {
    return "";
  }
}

function redactApiKey(url) {
  try {
    const parsed = new URL(url);
    if (parsed.searchParams.has("api")) {
      parsed.searchParams.set("api", "***REDACTED***");
    }
    return parsed.toString();
  } catch {
    return String(url).replace(/([?&]api=)[^&]+/g, "$1***REDACTED***");
  }
}

async function fetchShortener(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(url, { method: "GET", signal: controller.signal });
    const text = await response.text();
    return { ok: response.ok, status: response.status, text };
  } catch (error) {
    return { ok: false, status: 0, text: `ERROR: ${error.message}` };
  } finally {
    clearTimeout(timeout);
  }
}

async function logShortener(env, kind, requestUrl, responseText) {
  await env.DB.prepare(
    "INSERT INTO debug_logs(created_at, kind, request_url, response_text) VALUES (?1, ?2, ?3, ?4)"
  ).bind(nowSeconds(), kind, redactApiKey(requestUrl), String(responseText || "").slice(0, 4000)).run();
}

export async function shortenUrl(env, destUrl) {
  if (env.DISABLE_SHORTENER === "1") return null;

  const config = await getConfig(env);
  const apiUrl = String(config.shortenerApiUrl || "").trim();
  const apiKey = String(config.shortenerApiKey || "").trim();
  if (!apiUrl || !apiKey) return null;

  const requestUrl = buildShortenerUrl(apiUrl, apiKey, destUrl);
  if (!requestUrl) return null;

  const result = await fetchShortener(requestUrl);
  const logPayload = result.status && !result.ok ? `HTTP ${result.status}: ${result.text}` : result.text;
  await logShortener(env, "json", requestUrl, logPayload);

  if (!result.ok) return null;

  try {
    const data = JSON.parse(result.text);
    if (!data || data.status === "error") return null;
    const candidate = String(data.shortenedUrl || "").trim();
    if (data.status === "success" && /^https?:\/\//i.test(candidate)) {
      return candidate;
    }
    const fallback = String(data.shortenedUrl || data.short_url || data.shorturl || data.url || "").trim();
    if (/^https?:\/\//i.test(fallback)) return fallback;
  } catch {
    return null;
  }

  return null;
}

export async function readDebugLog(env) {
  const rows = await env.DB.prepare(
    "SELECT created_at, kind, request_url, response_text FROM debug_logs ORDER BY id DESC LIMIT 30"
  ).all();

  return (rows.results || []).map((row) => {
    const created = new Date(Number(row.created_at) * 1000).toISOString();
    return `${created} [${row.kind}]\nREQUEST: ${row.request_url}\nRESPONSE: ${row.response_text}`;
  }).join("\n\n");
}

