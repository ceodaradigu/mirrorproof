import { createReadStream, promises as fs } from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildDecisionReceipt,
  demoTryOnResult,
  normalizeTryOnInput,
  toYouCamPayload,
} from "./mirrorproof.mjs";
import { authorizeLiveJudge } from "./live-access.mjs";
import { requestYouCamTryOn } from "./youcam-client.mjs";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(currentDir, "../public");
const port = Number(process.env.PORT || 8787);

const server = http.createServer(async (request, response) => {
  try {
    setSecurityHeaders(response);

    if (request.method === "POST" && request.url === "/api/try-on") {
      const input = normalizeTryOnInput(await readJson(request));
      const demoMode = process.env.MIRRORPROOF_DEMO !== "false";
      const apiKey = process.env.YOUCAM_API_KEY?.trim();

      if (demoMode) return sendJson(response, 200, demoTryOnResult(input));
      const expectedToken = process.env.MIRRORPROOF_JUDGE_TOKEN?.trim();
      const suppliedToken = request.headers["x-mirrorproof-judge-token"]?.trim();
      const access = authorizeLiveJudge({ apiKey, expectedToken, suppliedToken });
      if (!access.allowed) {
        return sendJson(response, access.statusCode, {
          error: access.error,
          disclosure: "No external API request was made.",
        });
      }

      const result = await requestYouCamTryOn(toYouCamPayload(input), {
        apiKey,
        pollIntervalMs: positiveInteger(process.env.YOUCAM_POLL_INTERVAL_MS, 2_000),
        maxPollAttempts: positiveInteger(process.env.YOUCAM_MAX_POLL_ATTEMPTS, 45),
      });
      return sendJson(response, 200, result);
    }

    if (request.method === "POST" && request.url === "/api/decision") {
      return sendJson(response, 200, buildDecisionReceipt(await readJson(request)));
    }

    if (request.method === "GET" || request.method === "HEAD") {
      return serveStatic(request, response);
    }

    return sendJson(response, 405, { error: "Method not allowed" });
  } catch (error) {
    return sendJson(response, error.statusCode || 400, {
      error: error.message,
      ...(error.code ? { code: error.code } : {}),
    });
  }
});

server.listen(port, "127.0.0.1", () => {
  console.log(`MirrorProof listening on http://127.0.0.1:${port}`);
});

async function readJson(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > 32_768) throw new Error("Request body is too large");
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

async function serveStatic(request, response) {
  const url = new URL(request.url, "http://mirrorproof.local");
  const pathname = url.pathname === "/" ? "/index.html" : url.pathname;
  const target = path.resolve(publicDir, `.${pathname}`);
  if (!target.startsWith(`${publicDir}${path.sep}`)) return sendJson(response, 404, { error: "Not found" });

  try {
    const stat = await fs.stat(target);
    if (!stat.isFile()) throw new Error("Not a file");
  } catch {
    return sendJson(response, 404, { error: "Not found" });
  }

  const types = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8" };
  response.statusCode = 200;
  response.setHeader("content-type", types[path.extname(target)] || "application/octet-stream");
  response.setHeader("cache-control", "no-store");
  if (request.method === "HEAD") return response.end();
  createReadStream(target).pipe(response);
}

function sendJson(response, status, body) {
  if (response.writableEnded) return;
  response.statusCode = status;
  response.setHeader("content-type", "application/json; charset=utf-8");
  response.setHeader("cache-control", "no-store");
  response.end(JSON.stringify(body));
}

function setSecurityHeaders(response) {
  response.setHeader("content-security-policy", "default-src 'self'; img-src 'self' https: data:; style-src 'self'; script-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
  response.setHeader("referrer-policy", "no-referrer");
  response.setHeader("x-content-type-options", "nosniff");
  response.setHeader("permissions-policy", "camera=(), microphone=(), geolocation=()");
}

function positiveInteger(raw, fallback) {
  const value = Number(raw);
  return Number.isSafeInteger(value) && value > 0 ? value : fallback;
}
