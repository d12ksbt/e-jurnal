/* Modul Catatan Umum Guru (per Hari, Tambah/Edit/Hapus, Sinkron Otomatis) */
(function (global) {
  "use strict";

  const NOTE_DAYS = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];

  function openNoteModal(ctx, editItem) {
    const U = global.JurnalUtils;
    const profile = ctx.state.profile || {};
    const modal = U.openModal(`
      <div class="modal-header">
        <div class="modal-title">${editItem ? "Edit Catatan Umum" : "Tambah Catatan Umum"}</div>
        <button type="button" class="icon-btn" id="btn-gn-close">${U.ICONS.close}</button>
      </div>
      <form id="gn-form" class="modal-body">
        <div class="field">
          <label class="field-label">Hari</label>
          <select class="select" name="dayName">
            ${NOTE_DAYS.map((d) => `<option value="${d}" ${(editItem ? editItem.dayName : NOTE_DAYS[0]) === d ? "selected" : ""}>${d}</option>`).join("")}
          </select>
        </div>
        <div class="field">
          <label class="field-label">Isi Catatan *</label>
          <textarea class="textarea" name="note" required placeholder="Tuliskan pengingat atau catatan penting...">${U.escapeHtml(editItem ? editItem.note : "")}</textarea>
        </div>
        <div style="display:flex; gap:8px;">
          <button type="button" class="btn" id="btn-gn-cancel">Batal</button>
          <button type="submit" class="btn btn-primary" style="flex:1;">Simpan Catatan</button>
        </div>
      </form>
    `);
    if (!modal) return;
    modal.querySelector("#btn-gn-close").addEventListener("click", () => modal._close());
    modal.querySelector("#btn-gn-cancel").addEventListener("click", () => modal._close());

    modal.querySelector("#gn-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const item = {
        id: (editItem && editItem.id) || ("gn_" + Date.now()),
        dayName: String(fd.get("dayName") || "Senin").trim(),
        note: String(fd.get("note") || "").trim()
      };
      const bundle = ctx.state.notes || { classNotes: [], generalNotes: [] };
      const list = (bundle.generalNotes || []).slice();
      const idx = list.findIndex((x) => x.id === item.id);
      if (idx >= 0) list[idx] = item;
      else list.unshift(item);

      ctx.state.notes = { classNotes: bundle.classNotes || [], generalNotes: list };
      global.JurnalStore.saveNotes(profile.email, ctx.state.notes);
      modal._close();
      ctx.render();

      U.showLoading("Menyimpan Catatan...", "Menyinkronkan catatan umum...");
      try {
        await global.JurnalApi.syncTeacherNotes(profile, bundle.classNotes || [], list, list.length === 0);
        U.showToast("Catatan umum tersimpan.", "success");
      } catch (err) {
        U.showToast("Tersimpan lokal: " + err.message, "warn");
      } finally {
        U.hideLoading();
      }
    });
  }

  function renderNotesView(rootEl, ctx) {
    const U = global.JurnalUtils;
    const profile = ctx.state.profile || {};
    const bundle = ctx.state.notes || { classNotes: [], generalNotes: [] };
    const list = bundle.generalNotes || [];

    rootEl.innerHTML = `
      <header class="top-header">
        <div class="header-brand">
          <button type="button" class="icon-btn" id="btn-notes-back">${U.ICONS.back}</button>
          <div>
            <div class="brand-title">Catatan Umum</div>
            <div class="brand-sub">${list.length} Catatan Tersimpan</div>
          </div>
        </div>
        <div class="header-actions">
          <button type="button" class="icon-btn" id="btn-notes-add">${U.ICONS.plus}</button>
        </div>
      </header>
      <main class="page-body">
        <button type="button" class="btn btn-primary btn-block" id="btn-notes-add-main">${U.ICONS.plus} Tambah Catatan Umum</button>
        ${
          list.length
            ? list.map((n) => `
                <div class="card">
                  <div class="row-between" style="margin-bottom:6px;">
                    <span class="badge badge-blue">${U.escapeHtml(n.dayName || "-")}</span>
                    <div class="row-gap">
                      <button type="button" class="btn btn-sm" data-gn-edit="${U.escapeHtml(n.id)}">${U.ICONS.edit}</button>
                      <button type="button" class="btn btn-sm btn-danger" data-gn-del="${U.escapeHtml(n.id)}">${U.ICONS.trash}</button>
                    </div>
                  </div>
                  <div style="font-size:13.5px; white-space:pre-wrap;">${U.escapeHtml(n.note)}</div>
                </div>
              `).join("")
            : `<div class="card" style="text-align:center; padding:24px; color:var(--text-secondary);">Belum ada catatan umum.</div>`
        }
      </main>
    `;

    rootEl.querySelector("#btn-notes-back").addEventListener("click", () => ctx.navigate("dashboard"));
    rootEl.querySelector("#btn-notes-add").addEventListener("click", () => openNoteModal(ctx, null));
    rootEl.querySelector("#btn-notes-add-main").addEventListener("click", () => openNoteModal(ctx, null));

    rootEl.querySelectorAll("[data-gn-edit]").forEach((b) => {
      b.addEventListener("click", () => {
        const target = list.find((x) => x.id === b.getAttribute("data-gn-edit"));
        if (target) openNoteModal(ctx, target);
      });
    });

    rootEl.querySelectorAll("[data-gn-del]").forEach((b) => {
      b.addEventListener("click", async () => {
        const id = b.getAttribute("data-gn-del");
        if (!window.confirm("Hapus catatan ini?")) return;
        const next = list.filter((x) => x.id !== id);
        ctx.state.notes = { classNotes: bundle.classNotes || [], generalNotes: next };
        global.JurnalStore.saveNotes(profile.email, ctx.state.notes);
        ctx.render();
        try {
          await global.JurnalApi.syncTeacherNotes(profile, bundle.classNotes || [], next, next.length === 0);
          U.showToast("Catatan dihapus.", "success");
        } catch (err) {
          U.showToast("Dihapus lokal: " + err.message, "warn");
        }
      });
    });
  }

  global.JurnalViewNotes = { render: renderNotesView };
})(typeof window !== "undefined" ? window : globalThis);
