import net from "node:net";

const GARMENT_CATEGORIES = new Set(["full_body", "upper_body", "lower_body"]);
const REACTIONS = new Set(["positive", "uncertain", "avoid"]);
const CONCERNS = new Set(["coverage", "silhouette", "occasion"]);
const VERIFIED_SAMPLE = Object.freeze({
  shopperUrl: "https://plugins-media.makeupar.com/strapi/assets/clothes_03_cccd5d4803.jpeg",
  garmentUrl: "https://plugins-media.makeupar.com/strapi/assets/clothes_reference_full_body_01_5a000d999f.png",
  garmentCategory: "full_body",
});

export function validateHttpsImageUrl(raw, fieldName) {
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new Error(`${fieldName} must be a valid URL`);
  }

  if (url.protocol !== "https:") {
    throw new Error(`${fieldName} must use HTTPS`);
  }

  const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (hostname === "localhost" || hostname.endsWith(".localhost") || hostname.endsWith(".local")) {
    throw new Error(`${fieldName} cannot target a local host`);
  }

  const ipVersion = net.isIP(hostname);
  if (ipVersion && isPrivateIp(hostname)) {
    throw new Error(`${fieldName} cannot target a private or reserved address`);
  }

  if (!/\.(?:jpe?g|png)(?:$|[?#])/i.test(url.pathname + url.search + url.hash)) {
    throw new Error(`${fieldName} must point to a JPG or PNG image`);
  }

  return url.toString();
}

function isPrivateIp(hostname) {
  if (hostname === "::1" || hostname === "::" || hostname.startsWith("fc") || hostname.startsWith("fd") || hostname.startsWith("fe8") || hostname.startsWith("fe9") || hostname.startsWith("fea") || hostname.startsWith("feb")) {
    return true;
  }

  if (!hostname.includes(".")) return false;
  const parts = hostname.split(".").map(Number);
  const [a, b] = parts;
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    a >= 224
  );
}

export function normalizeTryOnInput(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("Request body must be an object");
  }

  const shopperUrl = validateHttpsImageUrl(input.shopperUrl, "shopperUrl");
  const garmentUrl = validateHttpsImageUrl(input.garmentUrl, "garmentUrl");
  const garmentCategory = input.garmentCategory || "full_body";
  if (!GARMENT_CATEGORIES.has(garmentCategory)) {
    throw new Error("garmentCategory is not supported");
  }

  return { shopperUrl, garmentUrl, garmentCategory };
}

export function toYouCamPayload(input) {
  const normalized = normalizeTryOnInput(input);
  return {
    src_file_url: normalized.shopperUrl,
    ref_file_url: normalized.garmentUrl,
    garment_category: normalized.garmentCategory,
  };
}

export function buildDecisionReceipt(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("Decision body must be an object");
  }

  const reaction = input.reaction;
  if (!REACTIONS.has(reaction)) throw new Error("reaction is not supported");

  const concerns = Array.isArray(input.concerns) ? [...new Set(input.concerns)] : [];
  if (concerns.some((concern) => !CONCERNS.has(concern))) {
    throw new Error("concerns contains an unsupported value");
  }

  const checks = {
    sizeConfirmed: input.sizeConfirmed === true,
    returnPolicyAccepted: input.returnPolicyAccepted === true,
    fabricKnown: input.fabricKnown === true,
  };
  const purchaseChecksComplete = Object.values(checks).every(Boolean);

  let decision = "compare";
  if (reaction === "avoid") decision = "skip";
  if (reaction === "positive" && purchaseChecksComplete) decision = "buy";

  const visibleEvidence = concerns.map((concern) => ({
    concern,
    source: "shopper-selected observation from an AI-generated preview",
  }));

  const unresolvedRisks = [];
  if (!checks.sizeConfirmed) unresolvedRisks.push("Physical size and fit are not confirmed by the generated image.");
  if (!checks.fabricKnown) unresolvedRisks.push("Fabric feel, weight and comfort are not visible in the generated image.");
  if (!checks.returnPolicyAccepted) unresolvedRisks.push("Return cost and eligibility have not been accepted.");

  return {
    decision,
    reaction,
    visibleEvidence,
    unresolvedRisks,
    checks,
    disclosure: "The preview is AI-generated and does not prove physical fit, comfort or fabric behavior.",
    generatedAt: new Date().toISOString(),
  };
}

export function demoTryOnResult(input) {
  const normalized = normalizeTryOnInput(input);

  if (
    normalized.shopperUrl === VERIFIED_SAMPLE.shopperUrl &&
    normalized.garmentUrl === VERIFIED_SAMPLE.garmentUrl &&
    normalized.garmentCategory === VERIFIED_SAMPLE.garmentCategory
  ) {
    return {
      mode: "verified-sample",
      status: "success",
      resultUrl: "/evidence/mirrorproof-youcam-result.jpg",
      proofUrl: "/evidence/live-proof.json",
      input: normalized,
      disclosure: "Replay of a verified AI-generated YouCam result. No new API request was made and no API units were spent.",
    };
  }

  return {
    mode: "demo",
    status: "synthetic",
    resultUrl: null,
    input: normalized,
    disclosure: "Synthetic interface demonstration. No YouCam API request was made and no try-on image was generated.",
  };
}
