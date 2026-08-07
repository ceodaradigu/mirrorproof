# MirrorProof

MirrorProof turns an AI apparel preview into a calibrated purchase-decision receipt. It records what the shopper learned from the preview and keeps physical fit, comfort, fabric and return-policy uncertainty visible.

## Current evidence boundary

The repository starts in explicitly labelled demo mode. Demo mode does **not** call YouCam and does **not** generate a try-on image. Live YouCam mode remains unverified until the official hackathon account provides an API key.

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

Never commit the key. Before any live-product or competition-submission claim, capture one successful API trace with inputs redacted and verify the returned status/result contract. Demo mode remains the safe default, so missing configuration cannot consume API units.

## Privacy and safety

- The demo accepts HTTPS image URLs; it does not persist them.
- Local and literal private/reserved IP targets are rejected.
- The API key is server-side only.
- Browser camera, microphone and geolocation are disabled by policy.
- Every preview and decision receipt must remain visibly labelled as AI-generated.
- A generated image cannot prove physical size, fit, comfort or fabric behavior.

## AI disclosure

This project is being developed with AI assistance. All competition statements must distinguish implemented, tested behavior from planned or unverified integration work.
