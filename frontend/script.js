const API_BASE = "http://localhost:5000";

// ── DOM refs ──────────────────────────────────────────────────────────────────
const dropZone         = document.getElementById("dropZone");
const fileInput        = document.getElementById("fileInput");
const previewWrap      = document.getElementById("previewWrap");
const previewImg       = document.getElementById("previewImg");
const clearBtn         = document.getElementById("clearBtn");
const runBtn           = document.getElementById("runBtn");
const errorBox         = document.getElementById("errorBox");

const resultsPlaceholder = document.getElementById("resultsPlaceholder");
const resultsContent     = document.getElementById("resultsContent");
const loadingEl          = document.getElementById("loading");
const verdictEl          = document.getElementById("verdict");
const barsEl             = document.getElementById("bars");

let selectedFile = null;

// ── File selection ─────────────────────────────────────────────────────────
function setFile(file) {
  if (!file || !file.type.startsWith("image/")) {
    showError("Please upload a PNG or JPG image.");
    return;
  }
  selectedFile = file;
  const url = URL.createObjectURL(file);
  previewImg.src = url;
  previewWrap.classList.remove("hidden");
  dropZone.classList.add("hidden");
  runBtn.disabled = false;
  hideError();
  resetResults();
}

function clearFile() {
  selectedFile = null;
  previewImg.src = "";
  previewWrap.classList.add("hidden");
  dropZone.classList.remove("hidden");
  runBtn.disabled = true;
  hideError();
  resetResults();
}

// ── Drag & drop ────────────────────────────────────────────────────────────
dropZone.addEventListener("click", () => fileInput.click());

dropZone.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropZone.classList.add("drag-over");
});

dropZone.addEventListener("dragleave", () => {
  dropZone.classList.remove("drag-over");
});

dropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropZone.classList.remove("drag-over");
  const file = e.dataTransfer.files[0];
  if (file) setFile(file);
});

fileInput.addEventListener("change", () => {
  if (fileInput.files[0]) setFile(fileInput.files[0]);
});

clearBtn.addEventListener("click", clearFile);

// ── Run inference ──────────────────────────────────────────────────────────
runBtn.addEventListener("click", async () => {
  if (!selectedFile) return;

  setLoading(true);
  hideError();

  const formData = new FormData();
  formData.append("image", selectedFile);

  try {
    const resp = await fetch(`${API_BASE}/predict`, {
      method: "POST",
      body: formData,
    });

    if (!resp.ok) {
      const err = await resp.json();
      throw new Error(err.error || `Server error: ${resp.status}`);
    }

    const data = await resp.json();
    renderResults(data);

  } catch (err) {
    if (err.message.includes("Failed to fetch")) {
      showError("Cannot reach backend. Make sure app.py is running on port 5000.");
    } else {
      showError(err.message);
    }
    resetResults();
  } finally {
    setLoading(false);
  }
});

// ── Render results ─────────────────────────────────────────────────────────
function renderResults(data) {
  const { predictions, finding_detected, top_finding } = data;

  // Verdict
  if (finding_detected) {
    verdictEl.className = "verdict positive";
    verdictEl.innerHTML = `
      <div class="verdict-label">Top Finding</div>
      <div class="verdict-value">⚠ ${top_finding}</div>
    `;
  } else {
    verdictEl.className = "verdict negative";
    verdictEl.innerHTML = `
      <div class="verdict-label">Assessment</div>
      <div class="verdict-value">✓ No Significant Finding</div>
    `;
  }

  // Probability bars
  barsEl.innerHTML = "";
  predictions.forEach(({ label, probability }) => {
    const pct     = (probability * 100).toFixed(1);
    const isPos   = probability >= 0.30;
    const fillClass = probability >= 0.6 ? "high"
                    : probability >= 0.3 ? "medium"
                    : "low";

    const row = document.createElement("div");
    row.className = "bar-row";
    row.innerHTML = `
      <span class="bar-label ${isPos ? "positive" : ""}">${label}</span>
      <div class="bar-track">
        <div class="bar-fill ${fillClass}" style="width: 0%"
             data-target="${probability * 100}%"></div>
      </div>
      <span class="bar-pct ${isPos ? "positive" : ""}">${pct}%</span>
    `;
    barsEl.appendChild(row);
  });

  // Animate bars on next frame
  requestAnimationFrame(() => {
    document.querySelectorAll(".bar-fill").forEach((el) => {
      el.style.width = el.dataset.target;
    });
  });

  resultsPlaceholder.classList.add("hidden");
  resultsContent.classList.remove("hidden");
}

// ── UI state helpers ───────────────────────────────────────────────────────
function setLoading(on) {
  runBtn.disabled = on;
  runBtn.textContent = on ? "Running…" : "Run Diagnosis";

  if (on) {
    resultsPlaceholder.classList.add("hidden");
    resultsContent.classList.add("hidden");
    loadingEl.classList.remove("hidden");
  } else {
    loadingEl.classList.add("hidden");
  }
}

function resetResults() {
  resultsContent.classList.add("hidden");
  loadingEl.classList.add("hidden");
  resultsPlaceholder.classList.remove("hidden");
  barsEl.innerHTML = "";
}

function showError(msg) {
  errorBox.textContent = msg;
  errorBox.classList.remove("hidden");
}

function hideError() {
  errorBox.classList.add("hidden");
}