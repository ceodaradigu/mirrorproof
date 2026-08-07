# MirrorProof — YouCam API competition brief

Status: qualified; transparent demo deployed; Devpost registration complete; live YouCam Clothes V3 integration verified

## Cash opportunity

- Competition: YouCam API Skin AI & Apparel VTO Hackathon
- Official deadline: 2026-08-17 17:45 Europe/Madrid
- Entry cost: $0
- Cash prizes: $5,000 first place; $1,000 second place
- Current public competition: 1,026 participants
- Eligibility: age of majority; individuals, teams and organizations; Spain is not excluded
- Build rule: a new project or a pre-existing project with a significant update made during the submission period
- Required evidence: working YouCam integration, repository, screenshots, public 1–3 minute demo video, free judge access

## Product thesis

Fashion virtual try-on still leaves the buyer with an unresolved question: “Is this preview strong enough evidence to buy, or am I likely to return it?” MirrorProof turns a generated try-on into a decision card rather than stopping at the image.

The user supplies a shopper photo and a garment image. The YouCam Apparel VTO API produces the rendered try-on. MirrorProof then collects three explicit buyer concerns (coverage, silhouette and occasion), records the input constraints, and presents:

1. the generated try-on;
2. evidence that is visible in the result;
3. unresolved risks the image cannot prove, such as physical fit, comfort and fabric feel;
4. a reversible `buy`, `compare` or `skip` decision;
5. a short, source-linked decision receipt the shopper can save.

This is intentionally not a claim that an AI image proves physical fit. The differentiator is calibrated purchase confidence, which should reduce avoidable returns and increase trust.

## Public evidence

- Public source: https://github.com/ceodaradigu/mirrorproof
- Transparent demo: https://daradigu.com/mirrorproof
- Hosting fallback: https://relaunch-dept.daradigu.chatgpt.site/mirrorproof
- The public interactive flow remains a no-billing safe demo, while the page and repository now show the separately verified, visibly labelled YouCam result and its redacted evidence record.
- The route returned HTTP 200 from both public URLs after RELAUNCH DEPT. version 13 was deployed on 2026-08-07.

## Smallest credible MVP

- One responsive web flow.
- Shopper and garment image inputs with format and size validation.
- Server-only Bearer authentication to the YouCam REST API.
- Async result polling and an explicit processing state.
- Three concern selectors and one occasion field.
- Decision card with observed evidence, unknowns and recommendation.
- “Compare another garment” path using the same shopper image.
- Ephemeral processing by default; no permanent storage of uploaded photos.
- Visible AI-generated-image label and AI-assistance disclosure.

## Business test

Primary buyer: small apparel shops with high return rates and no in-house computer-vision team.

Potential post-competition offer: a hosted widget plus a weekly report showing try-ons, comparisons, decision-card saves and checkout handoffs. No pricing or revenue claim will be made before a working demo and real buyer validation.

## Measurement

- Competition: registration, eligible submission, judge-access checks, finalist status, award, payment.
- Product: completed try-ons, API failures, comparison rate, decision-card saves, checkout handoffs.
- Commercial: retailer conversations, pilots, paid deployments, collected revenue.

## External gates

1. Devpost registration is complete and 1,000 free hackathon API units are active through 5 November 2026; the redemption code is not stored in the repository.
2. The YouCam account is recovered and has an active private key expiring 5 November 2026. The key remains server-side and is not committed.
3. YouCam's documented AI Clothes V3 start-task and status-polling flow completed successfully with the official sample assets. Twelve focused tests pass, and the redacted live record plus hashed output are under `public/evidence/`.

Google Cloud pay-as-you-go must not be activated. The EUR 263 free-trial balance may be used only if deployment materially helps judging and remains within the existing no-charge trial.

## Rejected alternatives from this screen

- Hacksocial 2026: students only.
- Impact Forge Summer 2026: students only and core development restricted to its 48-hour window.
- Caspian Buildathon: students only and all code restricted to its event window.
- NextStep Hacks 2026: students only.
- GatewayHacks 2026: students only.
- TikTok TechJam 2026: limited to Singapore university students.
- Galuxium Nexus V2: professional participation is allowed, but its rules require original work inside the event and prior roster registration before the build phase; current eligibility is too ambiguous to risk a submission.
