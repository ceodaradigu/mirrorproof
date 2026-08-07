import { timingSafeEqual } from "node:crypto";

export function authorizeLiveJudge({ apiKey, expectedToken, suppliedToken }) {
  if (!apiKey?.trim() || !expectedToken?.trim()) {
    return {
      allowed: false,
      statusCode: 503,
      error: "Live judge mode is not configured",
    };
  }

  if (!suppliedToken?.trim() || !safeEqual(suppliedToken.trim(), expectedToken.trim())) {
    return {
      allowed: false,
      statusCode: 403,
      error: "Live judge mode requires a private access token",
    };
  }

  return { allowed: true, statusCode: 200 };
}

function safeEqual(left, right) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}
