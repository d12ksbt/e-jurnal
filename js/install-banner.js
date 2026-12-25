/* Kartu mengambang "Instal Aplikasi Jurnal Mengajar" khusus iOS (PWA Add to Home Screen) */
(function (global) {
  "use strict";

  const DISMISS_SESSION_KEY = "ejurnal_ios_install_dismissed_session";

  function shouldShowFloatingCard(deviceInfo) {
    if (!deviceInfo || !deviceInfo.isIOS) return false;
    if (deviceInfo.isStandalone) return false;
    try {
      if (sessionStorage.getItem(DISMISS_SESSION_KEY) === "1") return false;
    } catch (_) {}
    return true;
  }

  function openInstallGuideModal(deviceInfo) {
    const modalRoot = document.getElementById("modal-root");
    if (!modalRoot) return;
    const isNonSafari = Boolean(deviceInfo && deviceInfo.isIOSNonSafariBrowser);

    const browserWarning = isNonSafari
      ? `<div class="card-subtle" style="background:var(--amber-bg); border-color:var(--amber-border); color:var(--amber-ink); margin-bottom:12px; font-size:12px; font-weight:700;">
           Anda sedang membuka halaman di browser selain Safari. Untuk menginstal ke Layar Utama iPhone/iPad, silakan salin link lalu buka melalui <strong>Safari iOS</strong>.
         </div>`
      : "";

    const wrapper = document.createElement("div");
    wrapper.className = "modal-backdrop";
    wrapper.id = "ios-install-guide-modal";
    wrapper.innerHTML = `
      <div class="modal-sheet">
        <div class="modal-header">
          <div class="row-gap">
            <img src="./assets/apple-touch-icon.png" alt="Ikon" style="width:30px;height:30px;border-radius:8px;" />
            <div>
              <div class="modal-title">Instal Aplikasi Jurnal Mengajar</div>
              <div style="font-size:11px;color:var(--text-secondary);">Tambahkan ke Layar Utama iPhone / iPad</div>
            </div>
          </div>
          <button type="button" class="icon-btn" id="btn-close-install-guide" aria-label="Tutup">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>
        <div class="modal-body">
          ${browserWarning}
          <div class="install-step-box">
            <div class="install-step-num">1</div>
            <div>
              <div style="font-weight:800; margin-bottom:3px;">Ketuk tombol Bagikan (Share) di Safari</div>
              <div style="font-size:12.5px; color:var(--text-secondary);">
                Cari ikon kotak dengan panah ke atas
                <span style="display:inline-flex;align-items:center;vertical-align:middle;padding:2px 6px;border-radius:6px;background:var(--blue-bg);color:var(--blue-ink);font-weight:800;">
                  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M4 13v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6"/></svg>
                </span>
                di bilah bawah layar Safari iPhone (atau kanan atas pada iPad).
              </div>
            </div>
          </div>

          <div class="install-step-box">
            <div class="install-step-num">2</div>
            <div>
              <div style="font-weight:800; margin-bottom:3px;">Pilih "Tambah ke Layar Utama"</div>
              <div style="font-size:12.5px; color:var(--text-secondary);">
                Gulir daftar menu ke bawah lalu ketuk <strong>Tambah ke Layar Utama</strong> (<em>Add to Home Screen</em>) dengan ikon tanda <strong>[+]</strong>.
              </div>
            </div>
          </div>

          <div class="install-step-box">
            <div class="install-step-num">3</div>
            <div>
              <div style="font-weight:800; margin-bottom:3px;">Ketuk "Tambah" (Add) di pojok kanan atas</div>
              <div style="font-size:12.5px; color:var(--text-secondary);">
                Ikon <strong>e-Jurnal</strong> akan muncul di Layar Utama iOS dan dapat dibuka layar penuh layaknya aplikasi bawaan tanpa bilah alamat browser.
              </div>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-primary btn-block" id="btn-ok-install-guide">Mengerti</button>
        </div>
      </div>
    `;

    const close = () => wrapper.remove();
    wrapper.addEventListener("click", (e) => {
      if (e.target === wrapper) close();
    });
    wrapper.querySelector("#btn-close-install-guide").addEventListener("click", close);
    wrapper.querySelector("#btn-ok-install-guide").addEventListener("click", close);
    modalRoot.appendChild(wrapper);
  }

  function renderFloatingInstallCard(deviceInfo, forceShow) {
    const root = document.getElementById("install-floating-root");
    if (!root) return;
    if (!forceShow && !shouldShowFloatingCard(deviceInfo)) {
      root.innerHTML = "";
      return;
    }

    root.innerHTML = `
      <div class="install-floating-card" role="region" aria-label="Instal Aplikasi Jurnal Mengajar">
        <img src="./assets/apple-touch-icon.png" alt="e-Jurnal" class="install-app-icon" />
        <div style="flex:1; min-width:0;">
          <div style="font-size:13px; font-weight:800; color:var(--text-primary); line-height:1.25;">
            Instal Aplikasi Jurnal Mengajar
          </div>
          <div style="font-size:11px; color:var(--text-secondary); margin-top:2px;">
            Pasang di Layar Utama iOS untuk akses penuh &amp; cepat
          </div>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="btn-floating-install">
          Instal
        </button>
        <button type="button" class="icon-btn" id="btn-floating-install-close" style="width:30px;height:30px;" aria-label="Sembunyikan">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 6L6 18M6 6l12 12"/></svg>
        </button>
      </div>
    `;

    root.querySelector("#btn-floating-install").addEventListener("click", () => {
      openInstallGuideModal(deviceInfo);
    });

    root.querySelector("#btn-floating-install-close").addEventListener("click", () => {
      try {
        sessionStorage.setItem(DISMISS_SESSION_KEY, "1");
      } catch (_) {}
      root.innerHTML = "";
    });
  }

  global.JurnalInstallBanner = {
    shouldShowFloatingCard: shouldShowFloatingCard,
    renderFloatingInstallCard: renderFloatingInstallCard,
    openInstallGuideModal: openInstallGuideModal
  };
})(typeof window !== "undefined" ? window : globalThis);
