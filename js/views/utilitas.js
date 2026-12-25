/* Modul Utilitas: Tombol 2 baris (Judul 22px = 2x Keterangan 11px, tanpa link, tanpa pencarian) */
(function (global) {
  "use strict";

  function normalizeLinkUrl(raw) {
    const clean = String(raw || "").trim();
    if (!clean) return "";
    if (/^https?:\/\//i.test(clean)) return clean;
    if (/^\d{1,3}(\.\d{1,3}){3}(:\d+)?(\/.*)?$/.test(clean)) return "http://" + clean;
    return "https://" + clean;
  }

  function shouldOpenDirectInSafari(item) {
    const url = normalizeLinkUrl(item.link).toLowerCase();
    const meta = `${item.judul || ""} ${item.keterangan || ""}`.toLowerCase();
    // Di iOS Safari / PWA:
    // 1. Halaman http:// (seperti e-Rapor IP) diblokir oleh mixed-content di dalam iframe HTTPS -> buka langsung di tab Safari
    // 2. Layanan Login Google / belajar.id / LMS Merdeka / Google Drive wajib dibuka langsung di Safari agar popup & sesi normal
    if (url.startsWith("http://")) return true;
    if (
      url.includes("d12ksbt.github.io/lms-merdeka") ||
      url.includes("accounts.google.com") ||
      url.includes("drive.google.com") ||
      url.includes("docs.google.com") ||
      url.includes("classroom.google.com") ||
      url.includes("script.google.com") ||
      url.includes("belajar.id") ||
      url.endsWith("#customtab")
    ) {
      return true;
    }
    return (
      meta.includes("belajar.id") ||
      meta.includes("lms merdeka") ||
      meta.includes("google drive") ||
      meta.includes("login google")
    );
  }

  function openInAppFrameModal(item) {
    const U = global.JurnalUtils;
    const url = normalizeLinkUrl(item.link).replace(/#customtab$/i, "");
    const modal = U.openModal(
      `
        <div class="modal-header" style="padding:8px 10px;">
          <div class="row-gap" style="flex:1; min-width:0;">
            <button type="button" class="icon-btn" id="btn-uf-back" title="Kembali">${U.ICONS.back}</button>
            <button type="button" class="btn btn-sm" id="btn-uf-refresh">${U.ICONS.refresh} Refresh</button>
            <button type="button" class="btn btn-sm btn-blue" id="btn-uf-safari">Buka di Safari</button>
          </div>
          <button type="button" class="icon-btn" id="btn-uf-close">${U.ICONS.close}</button>
        </div>
        <div style="position:relative; flex:1; background:var(--bg); display:flex; flex-direction:column;">
          <div id="uf-loading" style="position:absolute; inset:0; z-index:5; display:flex; align-items:center; justify-content:center; background:var(--bg); padding:24px;">
            <div class="loading-card">
              <div class="loading-ring-wrap">
                <div class="loading-ring-track"></div>
                <div class="loading-ring-arc"></div>
                <div class="loading-ring-dot"></div>
              </div>
              <div class="loading-title">${U.escapeHtml(item.judul)}</div>
              <div class="loading-message">Memuat halaman layanan...</div>
            </div>
          </div>
          <iframe
            id="uf-iframe"
            src="${U.escapeHtml(url)}"
            allow="microphone; autoplay; clipboard-read; clipboard-write"
            style="width:100%; height:100%; border:none; flex:1; background:#FFF;"
          ></iframe>
        </div>
      `,
      { fullscreen: true }
    );
    if (!modal) return;

    const iframe = modal.querySelector("#uf-iframe");
    const loadingEl = modal.querySelector("#uf-loading");
    const hideLoad = () => { if (loadingEl) loadingEl.classList.add("hidden"); };
    const fallbackTimer = setTimeout(hideLoad, 6500);
    iframe.addEventListener("load", () => {
      clearTimeout(fallbackTimer);
      hideLoad();
    });

    modal.querySelector("#btn-uf-back").addEventListener("click", () => modal._close());
    modal.querySelector("#btn-uf-close").addEventListener("click", () => modal._close());
    modal.querySelector("#btn-uf-refresh").addEventListener("click", () => {
      if (loadingEl) loadingEl.classList.remove("hidden");
      iframe.src = url;
    });
    modal.querySelector("#btn-uf-safari").addEventListener("click", () => {
      window.open(url, "_blank", "noopener");
    });
  }

  function renderUtilitasView(rootEl, ctx) {
    const U = global.JurnalUtils;
    const items = ctx.state.utilitasLinks || [];

    rootEl.innerHTML = `
      <header class="top-header">
        <div class="header-brand">
          <button type="button" class="icon-btn" id="btn-util-back">${U.ICONS.back}</button>
          <div>
            <div class="brand-title">Utilitas</div>
            <div class="brand-sub">${items.length ? `${items.length} Menu Tersedia` : "Layanan Web App"}</div>
          </div>
        </div>
        <div class="header-actions">
          <button type="button" class="icon-btn" id="btn-util-refresh">${U.ICONS.refresh}</button>
        </div>
      </header>
      <main class="page-body">
        ${
          items.length
            ? items.map((it, idx) => `
                <button type="button" class="utilitas-card" data-util-idx="${idx}">
                  <div style="flex:1; min-width:0;">
                    <div class="utilitas-judul">${U.escapeHtml(it.judul)}</div>
                    ${it.keterangan ? `<div class="utilitas-ket">${U.escapeHtml(it.keterangan)}</div>` : ""}
                  </div>
                  <span style="color:var(--accent-icon); flex-shrink:0;">${U.ICONS.chevronRight}</span>
                </button>
              `).join("")
            : `<div class="card" style="text-align:center; padding:26px 16px; color:var(--text-secondary);">
                 Belum ada menu Utilitas. Tekan tombol Muat Ulang di kanan atas untuk memeriksa kembali.
               </div>`
        }
      </main>
    `;

    rootEl.querySelector("#btn-util-back").addEventListener("click", () => ctx.navigate("dashboard"));
    rootEl.querySelector("#btn-util-refresh").addEventListener("click", async () => {
      U.showLoading("Memuat Utilitas...", "Mengambil daftar menu terbaru...");
      try {
        const res = await global.JurnalApi.getWebViewLinks();
        ctx.state.utilitasLinks = (res && res.items) || [];
        global.JurnalStore.saveUtilitasLinks(ctx.state.utilitasLinks);
      } catch (err) {
        U.showToast(err.message || "Gagal memuat daftar utilitas.", "error");
      } finally {
        U.hideLoading();
        ctx.render();
      }
    });

    rootEl.querySelectorAll("[data-util-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = items[Number(btn.getAttribute("data-util-idx"))];
        if (!item) return;
        const cleanUrl = normalizeLinkUrl(item.link).replace(/#customtab$/i, "");
        if (!cleanUrl) return;
        if (shouldOpenDirectInSafari(item)) {
          window.open(cleanUrl, "_blank", "noopener");
        } else {
          openInAppFrameModal(item);
        }
      });
    });
  }

  global.JurnalViewUtilitas = {
    render: renderUtilitasView,
    shouldOpenDirectInSafari: shouldOpenDirectInSafari
  };
})(typeof window !== "undefined" ? window : globalThis);
