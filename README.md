# MirrorProof

MirrorProof turns an AI apparel preview into a calibrated purchase-decision receipt. It records what the shopper learned from the preview and keeps physical fit, comfort, fabric and return-policy uncertainty visible.

MirrorProof deliberately does **not** calculate a visual-confidence or fit-confidence score. A positive preview remains `compare` until the shopper independently confirms retailer size information, fabric details and return-policy acceptance; only then can the receipt say `buy`.

## Current evidence boundary

The public interaction starts in explicitly labelled safe demo mode, so visitor clicks do **not** spend API units. When the unchanged official sample inputs are submitted, it replays the matching verified result and links its redacted evidence record; changing any sample input falls back to a no-image synthetic explanation instead of reusing evidence for a different request. The live integration itself was verified on 7 August 2026 with YouCam's official sample assets: the Clothes V3 task returned HTTP/API 200, completed with `task_status: success` after one poll, and produced the labelled image in `public/evidence/mirrorproof-youcam-result.jpg`.

The secret key remains private and server-side. The repository contains only a redacted, reproducible evidence record in `public/evidence/live-proof.json`; it never stores the full task identifier, signed result URL, account credential, or API key. The hackathon account has 1,000 free API units with an expiry of 5 November 2026. No paid plan or payment method was activated for this verification.

The request adapter is already limited to the request fields exposed by YouCam's official AI Clothes V3 playground:

- `src_file_url`
- `ref_file_url`
- `garment_category`

The server uses YouCam's documented AI Clothes V3 task endpoint, captures the returned `task_id`, polls the documented task-status endpoint, and exposes a result only after `task_status` is `success`.

## Run locally

```bash
npm test
npm start
```

Open `http://127.0.0.1:8787`.

## Live configuration

Copy `.env.example` to a private environment configuration and provide:

```text
MIRRORPROOF_DEMO=false
YOUCAM_API_KEY=<private key>
YOUCAM_POLL_INTERVAL_MS=2000
YOUCAM_MAX_POLL_ATTEMPTS=45
```

Never commit the key. The successful redacted trace and its output hash are already captured under `public/evidence/`. Demo mode remains the safe default, so missing configuration or ordinary public visits cannot consume API units.

## Privacy and safety

- The demo accepts HTTPS image URLs; it does not persist them.
- Local and literal private/reserved IP targets are rejected.
- The API key is server-side only.
- Browser camera, microphone and geolocation are disabled by policy.
- Every preview and decision receipt remains visibly labelled as AI-generated.
- A generated image cannot prove physical size, fit, comfort or fabric behavior.

## AI disclosure

This project is being developed with AI assistance. The repository distinguishes the one implemented and verified live integration from the public safe-mode demonstration and from any planned work.

## Public demonstration

- Live product: https://daradigu.com/mirrorproof
- Public source: https://github.com/ceodaradigu/mirrorproof
- 2:45 end-to-end video: https://youtu.be/ak7e34FdiZQ

The video is public, identifies AI-assisted production, labels the generated try-on result, shows the verified YouCam evidence boundary and stays within the competition's required one-to-three-minute duration.

## License

MirrorProof is available under the [Apache License 2.0](LICENSE).
