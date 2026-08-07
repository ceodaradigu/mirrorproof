import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  buildDecisionReceipt,
  demoTryOnResult,
  normalizeTryOnInput,
  toYouCamPayload,
  validateHttpsImageUrl,
} from "../src/mirrorproof.mjs";
import { authorizeLiveJudge } from "../src/live-access.mjs";
import { requestYouCamTryOn } from "../src/youcam-client.mjs";

const validInput = {
  shopperUrl: "https://images.example.com/shopper.png",
  garmentUrl: "https://images.example.com/garment.jpg",
  garmentCategory: "upper_body",
};

test("maps the documented playground fields without inventing an endpoint", () => {
  assert.deepEqual(toYouCamPayload(validInput), {
    src_file_url: validInput.shopperUrl,
    ref_file_url: validInput.garmentUrl,
    garment_category: "upper_body",
  });
});

test("requires HTTPS image URLs and rejects local targets", () => {
  assert.throws(() => validateHttpsImageUrl("http://example.com/a.png", "image"), /HTTPS/);
  assert.throws(() => validateHttpsImageUrl("https://localhost/a.png", "image"), /local host/);
  assert.throws(() => validateHttpsImageUrl("https://127.0.0.1/a.png", "image"), /private or reserved/);
  assert.throws(() => validateHttpsImageUrl("https://10.0.0.2/a.jpg", "image"), /private or reserved/);
});

test("allows only supported image types and garment categories", () => {
  assert.throws(() => normalizeTryOnInput({ ...validInput, shopperUrl: "https://example.com/a.svg" }), /JPG or PNG/);
  assert.throws(() => normalizeTryOnInput({ ...validInput, garmentCategory: "hat" }), /not supported/);
  assert.equal(normalizeTryOnInput({ ...validInput, garmentCategory: undefined }).garmentCategory, "full_body");
});

test("demo output cannot be mistaken for a YouCam result", () => {
  const result = demoTryOnResult(validInput);
  assert.equal(result.mode, "demo");
  assert.equal(result.status, "synthetic");
  assert.equal(result.resultUrl, null);
  assert.match(result.disclosure, /No YouCam API request was made/);
});

test("safe mode replays only the exact verified sample without spending API units", () => {
  const result = demoTryOnResult({
    shopperUrl: "https://plugins-media.makeupar.com/strapi/assets/clothes_03_cccd5d4803.jpeg",
    garmentUrl: "https://plugins-media.makeupar.com/strapi/assets/clothes_reference_full_body_01_5a000d999f.png",
    garmentCategory: "full_body",
  });

  assert.equal(result.mode, "verified-sample");
  assert.equal(result.status, "success");
  assert.equal(result.resultUrl, "/evidence/mirrorproof-youcam-result.jpg");
  assert.equal(result.proofUrl, "/evidence/live-proof.json");
  assert.match(result.disclosure, /No new API request was made/);

  const changedInput = demoTryOnResult({ ...validInput, garmentCategory: "lower_body" });
  assert.equal(changedInput.mode, "demo");
  assert.equal(changedInput.resultUrl, null);
});

test("a positive preview remains compare until independent purchase checks pass", () => {
  const receipt = buildDecisionReceipt({
    reaction: "positive",
    concerns: ["coverage", "silhouette"],
    sizeConfirmed: false,
    fabricKnown: true,
    returnPolicyAccepted: true,
  });
  assert.equal(receipt.decision, "compare");
  assert.equal(receipt.unresolvedRisks.length, 1);
  assert.match(receipt.disclosure, /does not prove physical fit/);
});

test("buy requires all independent checks and skip follows an avoid reaction", () => {
  const buy = buildDecisionReceipt({
    reaction: "positive",
    concerns: ["occasion"],
    sizeConfirmed: true,
    fabricKnown: true,
    returnPolicyAccepted: true,
  });
  assert.equal(buy.decision, "buy");
  assert.deepEqual(buy.unresolvedRisks, []);

  const skip = buildDecisionReceipt({ reaction: "avoid", concerns: [] });
  assert.equal(skip.decision, "skip");
});

test("starts the documented V3 task and polls until YouCam succeeds", async () => {
  const calls = [];
  const responses = [
    { status: 200, data: { task_id: "task/with/slashes" } },
    { status: 200, data: { task_status: "running" } },
    { status: 200, data: { task_status: "success", results: { url: "https://cdn.example.com/result.jpg?token=short" } } },
  ];
  const fetchImpl = async (url, init) => {
    calls.push({ url, method: init.method, authorization: init.headers.authorization });
    return new Response(JSON.stringify(responses.shift()), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };

  const result = await requestYouCamTryOn(toYouCamPayload(validInput), {
    apiKey: "private-test-key",
    fetchImpl,
    pollIntervalMs: 1,
    maxPollAttempts: 3,
    sleep: async () => {},
  });

  assert.equal(result.mode, "youcam");
  assert.equal(result.status, "success");
  assert.equal(result.resultUrl, "https://cdn.example.com/result.jpg?token=short");
  assert.deepEqual(calls.map(({ method }) => method), ["POST", "GET", "GET"]);
  assert.match(calls[1].url, /task%2Fwith%2Fslashes$/);
  assert.ok(calls.every(({ authorization }) => authorization === "Bearer private-test-key"));
});

test("does not call YouCam without an API key", async () => {
  let called = false;
  await assert.rejects(
    requestYouCamTryOn(toYouCamPayload(validInput), {
      fetchImpl: async () => {
        called = true;
      },
    }),
    /not configured/,
  );
  assert.equal(called, false);
});

test("publishes a redacted, successful live-integration evidence record", async () => {
  const proof = JSON.parse(await readFile(new URL("../public/evidence/live-proof.json", import.meta.url), "utf8"));
  assert.equal(proof.http_status, 200);
  assert.equal(proof.api_status, 200);
  assert.equal(proof.task_status, "success");
  assert.equal(proof.poll_attempts, 1);
  assert.match(proof.output_sha256, /^[A-F0-9]{64}$/);
  assert.equal("api_key" in proof, false);
  assert.equal("signed_result_url" in proof, false);
  assert.equal("task_id" in proof, false);
});

test("live judge mode fails closed without both server secrets", () => {
  assert.deepEqual(
    authorizeLiveJudge({ apiKey: "private-key", expectedToken: "", suppliedToken: "" }),
    { allowed: false, statusCode: 503, error: "Live judge mode is not configured" },
  );
});

test("live judge mode rejects the wrong token and accepts an exact token", () => {
  const configured = { apiKey: "private-key", expectedToken: "judge-only" };
  assert.equal(authorizeLiveJudge({ ...configured, suppliedToken: "wrong" }).statusCode, 403);
  assert.deepEqual(authorizeLiveJudge({ ...configured, suppliedToken: "judge-only" }), {
    allowed: true,
    statusCode: 200,
  });
});
