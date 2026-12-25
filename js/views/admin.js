/* Panel Admin: Verifikasi Password di Server (tanpa password di JS) + Approve 1/0 + Whitelist Email */
(function (global) {
  "use strict";

  function openAdminModal(ctx) {
    const U = global.JurnalUtils;
    const modal = U.openModal(
      `
        <div class="modal-header">
          <div>
            <div class="modal-title">Panel Admin Sekolah</div>
            <div style="font-size:11px; color:var(--text-secondary);">Persetujuan Akun Guru &amp; Daftar Email</div>
          </div>
          <button type="button" class="icon-btn" id="btn-adm-close">${U.ICONS.close}</button>
        </div>
        <div class="modal-body" id="adm-body"></div>
      `,
      { fullscreen: true }
    );
    if (!modal) return;
    modal.querySelector("#btn-adm-close").addEventListener("click", () => modal._close());
    const bodyEl = modal.querySelector("#adm-body");

    let verifiedSecret = "";
    let rows = [];
    let searchText = "";

    function renderPasswordGate() {
      bodyEl.innerHTML = `
        <div class="card" style="max-width:420px; margin:24px auto;">
          <div style="font-size:15px; font-weight:800; margin-bottom:6px;">Masukkan Password Admin</div>
          <div style="font-size:12px; color:var(--text-secondary); margin-bottom:12px;">
            Password diverifikasi langsung pada server untuk menjaga keamanan akun sekolah.
          </div>
          <form id="adm-login-form">
            <div class="field">
              <label class="field-label">Password Admin</label>
              <input type="password" class="input" id="adm-pass-inp" required placeholder="Masukkan password admin..." />
            </div>
            <button type="submit" class="btn btn-primary btn-block">Masuk Panel Admin</button>
          </form>
        </div>
      `;
      bodyEl.querySelector("#adm-login-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        const pass = bodyEl.querySelector("#adm-pass-inp").value.trim();
        if (!pass) return;
        U.showLoading("Memverifikasi Admin...", "Memeriksa akses admin di server...");
        try {
          const check = await global.JurnalApi.verifyAdminAccess(pass);
          if (!check.success) throw new Error(check.error || "Password admin tidak valid.");
          verifiedSecret = pass;
          await loadMasterRows();
        } catch (err) {
          U.showToast(err.message || "Password admin salah.", "error");
        } finally {
          U.hideLoading();
        }
      });
    }

    async function loadMasterRows() {
      U.showLoading("Memuat Daftar Guru...", "Mengambil data akun guru dari Master...");
      try {
        const res = await global.JurnalApi.getMasterGuruList();
        rows = (res && res.rows) || [];
        renderAdminList();
      } catch (err) {
        U.showToast(err.message || "Gagal memuat daftar guru.", "error");
      } finally {
        U.hideLoading();
      }
    }

    function renderAdminList() {
      const q = searchText.trim().toLowerCase();
      const filtered = rows.filter((r) => {
        if (!q) return true;
        return (
          String(r.fullName || "").toLowerCase().includes(q) ||
          String(r.email || "").toLowerCase().includes(q) ||
          String(r.nip || "").toLowerCase().includes(q)
        );
      });
      const pendingCount = rows.filter((r) => Number(r.approve) !== 1).length;

      bodyEl.innerHTML = `
        <div class="row-between" style="margin-bottom:10px;">
          <div class="row-gap">
            <span class="badge badge-blue">Total: ${rows.length}</span>
            <span class="badge badge-amber">Menunggu: ${pendingCount}</span>
          </div>
          <button type="button" class="btn btn-sm" id="btn-adm-reload">${U.ICONS.refresh} Muat</button>
        </div>

        <form id="adm-add-form" class="card-subtle" style="margin-bottom:10px;">
          <div style="font-size:12px; font-weight:800; margin-bottom:6px;">Tambah &amp; Setujui Email Guru Baru</div>
          <div class="form-row">
            <input class="input" id="adm-new-email" type="email" required placeholder="guru@guru.smk.belajar.id" />
            <input class="input" id="adm-new-name" placeholder="Nama lengkap (opsional)" />
          </div>
          <button type="submit" class="btn btn-primary btn-sm btn-block" style="margin-top:8px;">+ Tambah &amp; Approve</button>
        </form>

        <div class="field">
          <input class="input" id="adm-search" placeholder="Cari nama, NIP, atau email guru..." value="${U.escapeHtml(searchText)}" />
        </div>

        <div style="display:flex; flex-direction:column; gap:8px;">
          ${
            filtered.map((r) => {
              const isApproved = Number(r.approve) === 1;
              return `
                <div class="card-subtle">
                  <div class="row-between" style="margin-bottom:4px;">
                    <div style="font-size:13.5px; font-weight:800;">${U.escapeHtml(r.fullName || "-")}</div>
                    <span class="badge ${isApproved ? "badge-green" : "badge-amber"}">${isApproved ? "Disetujui (1)" : "Menunggu (0)"}</span>
                  </div>
                  <div style="font-size:11.5px; color:var(--text-secondary);">${U.escapeHtml(r.email)}</div>
                  <div style="font-size:11px; color:var(--text-muted); margin-bottom:8px;">NIP: ${U.escapeHtml(r.nip || "-")} • ${U.escapeHtml(r.subjects || "-")}</div>
                  <div class="row-gap">
                    <button type="button" class="btn btn-sm ${isApproved ? "btn-warn" : "btn-primary"}" style="flex:1;" data-adm-toggle="${U.escapeHtml(r.email)}" data-next="${isApproved ? 0 : 1}">
                      ${isApproved ? "Batalkan Approve (Set 0)" : "Setujui Akun (Approve 1)"}
                    </button>
                    <button type="button" class="btn btn-sm btn-danger" data-adm-del="${U.escapeHtml(r.email)}">${U.ICONS.trash}</button>
                  </div>
                </div>
              `;
            }).join("") || `<div class="card" style="text-align:center; color:var(--text-secondary);">Tidak ada data guru cocok.</div>`
          }
        </div>
      `;

      bodyEl.querySelector("#btn-adm-reload").addEventListener("click", loadMasterRows);
      bodyEl.querySelector("#adm-search").addEventListener("input", (e) => {
        searchText = e.target.value;
        renderAdminList();
      });
      bodyEl.querySelector("#adm-add-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        const em = bodyEl.querySelector("#adm-new-email").value.trim().toLowerCase();
        const nm = bodyEl.querySelector("#adm-new-name").value.trim();
        if (!U.isBelajarIdEmail(em)) {
          U.showToast("Email wajib berdomain .belajar.id atau @madrasah.kemenag.go.id.", "error");
          return;
        }
        U.showLoading("Menambahkan Guru...", em);
        try {
          await global.JurnalApi.addAllowedEmail(verifiedSecret, em, nm, 1);
          U.showToast("Email guru ditambahkan & disetujui.", "success");
          await loadMasterRows();
        } catch (err) {
          U.showToast(err.message || "Gagal menambah guru.", "error");
        } finally {
          U.hideLoading();
        }
      });

      bodyEl.querySelectorAll("[data-adm-toggle]").forEach((b) => {
        b.addEventListener("click", async () => {
          const email = b.getAttribute("data-adm-toggle");
          const nextApprove = Number(b.getAttribute("data-next"));
          U.showLoading("Memperbarui Status...", `${email} → Approve ${nextApprove}`);
          try {
            await global.JurnalApi.setApproveStatus(verifiedSecret, email, nextApprove);
            U.showToast(`Status ${email} diubah menjadi ${nextApprove === 1 ? "Disetujui" : "Menunggu"}.`, "success");
            await loadMasterRows();
          } catch (err) {
            U.showToast(err.message || "Gagal mengubah status.", "error");
          } finally {
            U.hideLoading();
          }
        });
      });

      bodyEl.querySelectorAll("[data-adm-del]").forEach((b) => {
        b.addEventListener("click", async () => {
          const email = b.getAttribute("data-adm-del");
          if (!window.confirm(`Hapus akun ${email} dari daftar guru?`)) return;
          U.showLoading("Menghapus Akun...", email);
          try {
            await global.JurnalApi.removeAllowedEmail(verifiedSecret, email);
            U.showToast("Akun guru dihapus.", "success");
            await loadMasterRows();
          } catch (err) {
            U.showToast(err.message || "Gagal menghapus akun.", "error");
          } finally {
            U.hideLoading();
          }
        });
      });
    }

    renderPasswordGate();
  }

  global.JurnalViewAdmin = { openAdminModal: openAdminModal };
})(typeof window !== "undefined" ? window : globalThis);
