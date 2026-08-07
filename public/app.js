const tryOnForm = document.querySelector("#try-on-form");
const decisionForm = document.querySelector("#decision-form");
const previewState = document.querySelector("#preview-state");
const receipt = document.querySelector("#receipt");

tryOnForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  setBusy(tryOnForm, true);
  const form = new FormData(tryOnForm);
  const payload = Object.fromEntries(form.entries());

  try {
    const result = await postJson("/api/try-on", payload);
    if (result.status === "success" && result.resultUrl) {
      const isVerifiedReplay = result.mode === "verified-sample";
      const proofLink = result.proofUrl
        ? `<p><a class="proof-link" href="${escapeHtml(result.proofUrl)}" target="_blank" rel="noreferrer">Inspect the redacted API evidence</a></p>`
        : "";
      previewState.className = "preview generated";
      previewState.innerHTML = `
        <img class="generated-image" src="${escapeHtml(result.resultUrl)}" alt="AI-generated virtual try-on preview" />
        <div>
          <p class="eyebrow">${isVerifiedReplay ? "AI-generated · verified sample replay" : "AI-generated · live response"}</p>
          <h3>${isVerifiedReplay ? "Verified YouCam result replayed safely" : "YouCam preview ready"}</h3>
          <p>${escapeHtml(result.disclosure)}</p>
          ${proofLink}
        </div>`;
    } else {
      previewState.className = "preview synthetic";
      previewState.innerHTML = `
        <div class="preview-mark">DEMO</div>
        <div>
          <p class="eyebrow">${escapeHtml(result.status)}</p>
          <h3>No AI image was generated</h3>
          <p>${escapeHtml(result.disclosure)}</p>
        </div>`;
    }
    decisionForm.hidden = false;
    receipt.hidden = true;
  } catch (error) {
    previewState.className = "preview error";
    previewState.innerHTML = `<div class="preview-mark">!</div><div><h3>Input needs attention</h3><p>${escapeHtml(error.message)}</p></div>`;
  } finally {
    setBusy(tryOnForm, false);
  }
});

decisionForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  setBusy(decisionForm, true);
  const form = new FormData(decisionForm);
  const payload = {
    concerns: form.getAll("concerns"),
    reaction: form.get("reaction"),
    sizeConfirmed: form.has("sizeConfirmed"),
    fabricKnown: form.has("fabricKnown"),
    returnPolicyAccepted: form.has("returnPolicyAccepted"),
  };

  try {
    const result = await postJson("/api/decision", payload);
    const risks = result.unresolvedRisks.length
      ? `<ul>${result.unresolvedRisks.map((risk) => `<li>${escapeHtml(risk)}</li>`).join("")}</ul>`
      : "<p>Independent size, fabric and return checks are complete.</p>";
    receipt.hidden = false;
    receipt.innerHTML = `
      <p class="eyebrow">Decision receipt</p>
      <div class="decision">${escapeHtml(result.decision)}</div>
      <h3>What remains unresolved</h3>
      ${risks}
      <p class="disclosure">${escapeHtml(result.disclosure)}</p>`;
    receipt.scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (error) {
    receipt.hidden = false;
    receipt.innerHTML = `<h3>Receipt could not be built</h3><p>${escapeHtml(error.message)}</p>`;
  } finally {
    setBusy(decisionForm, false);
  }
});

async function postJson(url, body) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Request failed");
  return result;
}

function setBusy(form, busy) {
  form.querySelector("button").disabled = busy;
  form.setAttribute("aria-busy", String(busy));
}

function escapeHtml(value) {
  const node = document.createElement("span");
  node.textContent = String(value);
  return node.innerHTML;
}
