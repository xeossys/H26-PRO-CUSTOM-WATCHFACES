
const GITHUB_USER = "xeossys";
const pathRepo = window.location.pathname.split("/").filter(Boolean)[0];
const GITHUB_REPO = pathRepo || "H26-PRO-CUSTOM-WATCHFACES";
const RELEASE_TAG = "v1";

const gallery = document.getElementById("gallery");
const searchInput = document.getElementById("searchInput");
const countBadge = document.getElementById("countBadge");
const globalModeBtns = document.querySelectorAll(".global-mode-btn");

const modal = document.getElementById("inspectModal");
const modalImg = document.getElementById("modalImg");
const modalTitle = document.getElementById("modalTitle");
const modalFile = document.getElementById("modalFile");
const modalDownload = document.getElementById("modalDownload");
const modalClose = document.getElementById("modalClose");

let watchfaceItems = [];
let globalMode = "tb";

function getResFilename(id) {
  return id.toLowerCase().endsWith("_res") ? id : `${id}_res`;
}

function getCleanTitle(id) {
  return id.replace(/_res$/i, "").replace(/[-_]/g, " ");
}

function renderSkeletons(count = 8) {
  gallery.innerHTML = Array.from({ length: count }).map(() => `
    <div class="skeleton-card">
      <div class="skel-box skel-chassis"></div>
      <div class="skel-box skel-pill"></div>
      <div class="skel-box skel-title"></div>
      <div class="skel-box skel-btn"></div>
    </div>
  `).join("");
}

function buildItemsFromFiles(files) {
  const fileSet = new Set(files.map(f => f.name.toLowerCase()));
  const idMap = new Map();

  files.forEach(f => {
    const lower = f.name.toLowerCase();
    if (lower.endsWith("tb.png")) {
      const id = f.name.slice(0, -6);
      idMap.set(id, {
        id,
        hasGif: fileSet.has(`${id.toLowerCase()}.gif`)
      });
    } else if (lower.endsWith(".gif")) {
      const id = f.name.slice(0, -4);
      if (!idMap.has(id)) {
        idMap.set(id, { id, hasGif: true });
      }
    }
  });

  return Array.from(idMap.values());
}

async function loadWatchfaces() {
  renderSkeletons();
  try {
    // Reads directly from your static GitHub Pages CDN — zero API rate limits
    const res = await fetch(`./manifest.json?t=${Date.now()}`);
    if (!res.ok) {
      throw new Error("Waiting for manifest.json to build. Check the Actions tab in your repo.");
    }

    const files = await res.json();
    watchfaceItems = buildItemsFromFiles(files);
    countBadge.textContent = `${watchfaceItems.length} ${watchfaceItems.length === 1 ? "Face" : "Faces"}`;
    render();
  } catch (err) {
    gallery.innerHTML = `<div class="empty-state">${err.message}</div>`;
  }
}

function getActivePreviewUrl(item) {
  return item.hasGif ? `./previews/${item.id}.gif` : `./previews/${item.id}tb.png`;
}

function openInspect(item, currentView) {
  const displayName = getCleanTitle(item.id);
  const resFilename = getResFilename(item.id);
  const activeUrl = getActivePreviewUrl(item);
  const imgUrl = currentView === "aod" ? `./previews/${item.id}aod.png` : activeUrl;
  const resUrl = `https://github.com/${GITHUB_USER}/${GITHUB_REPO}/releases/download/${RELEASE_TAG}/${resFilename}`;

  modalImg.src = imgUrl;
  modalImg.alt = displayName;
  modalTitle.textContent = displayName;
  modalFile.textContent = `${resFilename} • ${
    currentView === "aod"
      ? "AOD Preview"
      : item.hasGif
        ? "Animated Preview"
        : "Active Preview"
  }`;
  modalDownload.href = resUrl;
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
}

function closeInspect() {
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
}

modalClose.addEventListener("click", closeInspect);
modal.addEventListener("click", (e) => {
  if (e.target === modal) closeInspect();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeInspect();
});

function render() {
  const query = searchInput.value.trim().toLowerCase();
  gallery.innerHTML = "";

  const filtered = watchfaceItems.filter(item => item.id.toLowerCase().includes(query));
  if (!filtered.length) {
    gallery.innerHTML = `<div class="empty-state">No watchfaces match "${searchInput.value}".</div>`;
    return;
  }

  filtered.forEach((item, index) => {
    const displayName = getCleanTitle(item.id);
    const resFilename = getResFilename(item.id);
    const activeUrl = getActivePreviewUrl(item);
    const aodUrl = `./previews/${item.id}aod.png`;
    const resUrl = `https://github.com/${GITHUB_USER}/${GITHUB_REPO}/releases/download/${RELEASE_TAG}/${resFilename}`;

    const card = document.createElement("article");
    card.className = "card";
    card.dataset.view = globalMode;
    card.style.animationDelay = `${Math.min(index * 45, 450)}ms`;

    card.innerHTML = `
      <div class="watch-stage" title="Click to inspect">
        <div class="h26-chassis">
          <span class="h26-crown"></span>
          <span class="h26-side-btn"></span>
          <div class="h26-bezel">
            <div class="h26-screen">
              <img class="img-tb" src="${activeUrl}" alt="${displayName} Active" loading="lazy" />
              <img class="img-aod" src="${aodUrl}" alt="${displayName} AOD" loading="lazy" onerror="this.src='${activeUrl}'" />
              <div class="h26-glass"></div>
            </div>
          </div>
        </div>
      </div>

      <div class="segmented" role="group" aria-label="Display state">
        <span class="seg-indicator"></span>
        <button class="seg-btn" data-mode="tb">Active</button>
        <button class="seg-btn" data-mode="aod">AOD</button>
      </div>

      <div class="card-info">
        <h2 class="card-title">${displayName}</h2>
        <p class="card-file">${resFilename}${item.hasGif ? " &bull; Animated" : ""}</p>
      </div>

      <a class="dl-btn" href="${resUrl}">
        <svg viewBox="0 0 24 24" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
          <polyline points="7 10 12 15 17 10"></polyline>
          <line x1="12" y1="15" x2="12" y2="3"></line>
        </svg>
        Download
      </a>
    `;

    card.querySelectorAll(".seg-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        card.dataset.view = btn.dataset.mode;
      });
    });

    card.querySelector(".watch-stage").addEventListener("click", () => {
      openInspect(item, card.dataset.view);
    });

    gallery.appendChild(card);
  });
}

globalModeBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    globalModeBtns.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    globalMode = btn.dataset.globalMode;
    document.querySelectorAll(".card").forEach(card => {
      card.dataset.view = globalMode;
    });
  });
});

searchInput.addEventListener("input", render);
loadWatchfaces();
