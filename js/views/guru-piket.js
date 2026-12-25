/* Modul Laporan Guru Piket: Upload Foto, Data Siswa Izin, Data Guru Tidak Hadir, Sinkron, & PDF */
(function (global) {
  "use strict";

  const KET_IZIN_OPTIONS = ["Izin Masuk", "Izin Meninggalkan Pelajaran", "Izin Pulang"];
  const KET_TIDAK_HADIR_OPTIONS = ["Sakit", "Kepentingan Keluarga", "Dinas Luar"];
  const WEEK_OPTIONS = ["pertama", "kedua", "ketiga", "ke empat"];

  function openGuruPiketFormModal(ctx, editItem) {
    const U = global.JurnalUtils;
    const profile = ctx.state.profile || {};
    const draft = editItem
      ? JSON.parse(JSON.stringify(editItem))
      : {
          id: "gp_" + Date.now(),
          dateIso: U.todayIso(),
          dateFormatted: U.formatIsoToIndonesian(U.todayIso()),
          weekOfMonth: U.weekLabelFromDateIso(U.todayIso()),
          photoDriveUrl: "",
          photoPreview: "",
          studentPermits: [],
          absentTeachers: []
        };

    const modal = U.openModal(
      `
        <div class="modal-header">
          <div class="modal-title">${editItem ? "Edit Laporan Guru Piket" : "Tambah Laporan Guru Piket"}</div>
          <button type="button" class="icon-btn" id="btn-gp-close">${U.ICONS.close}</button>
        </div>
        <div class="modal-body" id="gp-body"></div>
        <div class="modal-footer">
          <button type="button" class="btn" id="btn-gp-cancel">Batal</button>
          <button type="button" class="btn btn-primary" style="flex:1;" id="btn-gp-save">Simpan Laporan</button>
        </div>
      `,
      { fullscreen: true }
    );
    if (!modal) return;
    const bodyEl = modal.querySelector("#gp-body");

    function renderForm() {
      bodyEl.innerHTML = `
        <div class="form-row">
          <div class="field">
            <label class="field-label">Tanggal Piket</label>
            <input type="date" class="input" id="gp-date" value="${U.escapeHtml(draft.dateIso)}" />
          </div>
          <div class="field">
            <label class="field-label">Minggu Ke-</label>
            <select class="select" id="gp-week">
              ${WEEK_OPTIONS.map((w) => `<option value="${w}" ${draft.weekOfMonth === w ? "selected" : ""}>Minggu ${w}</option>`).join("")}
            </select>
          </div>
        </div>

        <div class="field">
          <label class="field-label">Foto Dokumentasi Piket</label>
          <label class="photo-slot" style="min-height:110px;">
            ${draft.photoPreview || draft.photoDriveUrl ? `<img src="${U.escapeHtml(draft.photoPreview || draft.photoDriveUrl)}" alt="Foto Piket" />` : `${U.ICONS.camera}<span>Pilih / Ambil Foto Piket</span>`}
            <input type="file" accept="image/*" id="gp-photo-inp" class="hidden" />
          </label>
        </div>

        <div class="row-between" style="margin:10px 0 6px;">
          <div class="section-title" style="margin:0;">Siswa Izin (${draft.studentPermits.length})</div>
          <button type="button" class="btn btn-sm btn-primary" id="btn-gp-add-st">${U.ICONS.plus} Siswa</button>
        </div>
        <div style="display:flex; flex-direction:column; gap:8px; margin-bottom:14px;">
          ${draft.studentPermits.map((s, i) => `
            <div class="card-subtle">
              <div class="row-between" style="margin-bottom:6px;">
                <span class="badge badge-blue">Siswa #${i + 1}</span>
                <button type="button" class="btn btn-sm btn-danger" data-gp-delst="${i}">${U.ICONS.trash}</button>
              </div>
              <div class="form-row">
                <input class="input" placeholder="Nama Siswa" data-gp-st="namaMurid" data-i="${i}" value="${U.escapeHtml(s.namaMurid || "")}" />
                <input class="input" placeholder="Kelas" data-gp-st="kelas" data-i="${i}" value="${U.escapeHtml(s.kelas || "")}" />
              </div>
              <div class="form-row" style="margin-top:6px;">
                <input class="input" placeholder="Jam Ke-" data-gp-st="jamKe" data-i="${i}" value="${U.escapeHtml(s.jamKe || "")}" />
                <select class="select" data-gp-st="ketIzin" data-i="${i}">
                  ${KET_IZIN_OPTIONS.map((o) => `<option value="${o}" ${s.ketIzin === o ? "selected" : ""}>${o}</option>`).join("")}
                </select>
              </div>
              <input class="input" style="margin-top:6px;" placeholder="Alasan izin..." data-gp-st="alasanIzin" data-i="${i}" value="${U.escapeHtml(s.alasanIzin || "")}" />
            </div>
          `).join("") || `<div class="card-subtle" style="font-size:12px; color:var(--text-secondary); text-align:center;">Belum ada catatan siswa izin.</div>`}
        </div>

        <div class="row-between" style="margin:10px 0 6px;">
          <div class="section-title" style="margin:0;">Guru Tidak Hadir (${draft.absentTeachers.length})</div>
          <button type="button" class="btn btn-sm btn-primary" id="btn-gp-add-gt">${U.ICONS.plus} Guru</button>
        </div>
        <div style="display:flex; flex-direction:column; gap:8px;">
          ${draft.absentTeachers.map((t, i) => `
            <div class="card-subtle">
              <div class="row-between" style="margin-bottom:6px;">
                <span class="badge badge-amber">Guru #${i + 1}</span>
                <button type="button" class="btn btn-sm btn-danger" data-gp-delgt="${i}">${U.ICONS.trash}</button>
              </div>
              <div class="form-row">
                <input class="input" placeholder="Nama Guru" data-gp-gt="namaGuru" data-i="${i}" value="${U.escapeHtml(t.namaGuru || "")}" />
                <select class="select" data-gp-gt="ketTidakHadir" data-i="${i}">
                  ${KET_TIDAK_HADIR_OPTIONS.map((o) => `<option value="${o}" ${t.ketTidakHadir === o ? "selected" : ""}>${o}</option>`).join("")}
                </select>
              </div>
              <div class="form-row" style="margin-top:6px;">
                <input class="input" placeholder="Kelas ditinggalkan" data-gp-gt="kelasDitinggalkan" data-i="${i}" value="${U.escapeHtml(t.kelasDitinggalkan || "")}" />
                <input class="input" placeholder="Tugas kelas" data-gp-gt="tugasKelas" data-i="${i}" value="${U.escapeHtml(t.tugasKelas || "")}" />
              </div>
            </div>
          `).join("") || `<div class="card-subtle" style="font-size:12px; color:var(--text-secondary); text-align:center;">Belum ada catatan guru tidak hadir.</div>`}
        </div>
      `;

      bodyEl.querySelector("#gp-date").addEventListener("change", (e) => {
        draft.dateIso = e.target.value;
        draft.dateFormatted = U.formatIsoToIndonesian(e.target.value);
        draft.weekOfMonth = U.weekLabelFromDateIso(e.target.value);
        renderForm();
      });
      bodyEl.querySelector("#gp-week").addEventListener("change", (e) => { draft.weekOfMonth = e.target.value; });
      bodyEl.querySelector("#gp-photo-inp").addEventListener("change", async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        U.showLoading("Mengunggah Foto...", "Menyimpan foto dokumentasi Guru Piket...");
        try {
          const comp = await U.compressImageToBase64(file, 1280, 0.78);
          const res = await global.JurnalApi.uploadGuruPiketPhoto(comp.base64, `GuruPiket_${Date.now()}.jpg`, comp.mimeType);
          if (!res.success || !res.fileUrl) throw new Error(res.error || "Gagal unggah foto.");
          draft.photoDriveUrl = res.fileUrl;
          draft.photoPreview = comp.dataUrl;
          U.showToast("Foto dokumentasi piket tersimpan.", "success");
          renderForm();
        } catch (err) {
          U.showToast(err.message || "Gagal mengunggah foto.", "error");
        } finally {
          U.hideLoading();
        }
      });

      bodyEl.querySelector("#btn-gp-add-st").addEventListener("click", () => {
        draft.studentPermits.push({ id: "sp_" + Date.now(), namaMurid: "", kelas: "", jamKe: "", ketIzin: KET_IZIN_OPTIONS[0], alasanIzin: "" });
        renderForm();
      });
      bodyEl.querySelector("#btn-gp-add-gt").addEventListener("click", () => {
        draft.absentTeachers.push({ id: "at_" + Date.now(), namaGuru: "", ketTidakHadir: KET_TIDAK_HADIR_OPTIONS[0], kelasDitinggalkan: "", tugasKelas: "" });
        renderForm();
      });
      bodyEl.querySelectorAll("[data-gp-delst]").forEach((b) => b.addEventListener("click", () => { draft.studentPermits.splice(Number(b.getAttribute("data-gp-delst")), 1); renderForm(); }));
      bodyEl.querySelectorAll("[data-gp-delgt]").forEach((b) => b.addEventListener("click", () => { draft.absentTeachers.splice(Number(b.getAttribute("data-gp-delgt")), 1); renderForm(); }));
      bodyEl.querySelectorAll("[data-gp-st]").forEach((el) => {
        el.addEventListener("input", (e) => { draft.studentPermits[Number(el.getAttribute("data-i"))][el.getAttribute("data-gp-st")] = e.target.value; });
        el.addEventListener("change", (e) => { draft.studentPermits[Number(el.getAttribute("data-i"))][el.getAttribute("data-gp-st")] = e.target.value; });
      });
      bodyEl.querySelectorAll("[data-gp-gt]").forEach((el) => {
        el.addEventListener("input", (e) => { draft.absentTeachers[Number(el.getAttribute("data-i"))][el.getAttribute("data-gp-gt")] = e.target.value; });
        el.addEventListener("change", (e) => { draft.absentTeachers[Number(el.getAttribute("data-i"))][el.getAttribute("data-gp-gt")] = e.target.value; });
      });
    }

    renderForm();
    modal.querySelector("#btn-gp-close").addEventListener("click", () => modal._close());
    modal.querySelector("#btn-gp-cancel").addEventListener("click", () => modal._close());
    modal.querySelector("#btn-gp-save").addEventListener("click", async () => {
      const saved = Object.assign({}, draft, { updatedAtMillis: Date.now() });
      saved.fullJson = JSON.stringify(saved);
      const list = (ctx.state.guruPiket || []).slice();
      const idx = list.findIndex((x) => x.id === saved.id);
      if (idx >= 0) list[idx] = saved;
      else list.unshift(saved);

      ctx.state.guruPiket = list;
      global.JurnalStore.saveGuruPiket(profile.email, list);
      modal._close();
      ctx.render();

      U.showLoading("Menyimpan Guru Piket...", "Menyinkronkan laporan piket...");
      try {
        await global.JurnalApi.syncGuruPiketReports(profile, list, list.length === 0);
        U.showToast("Laporan Guru Piket berhasil disimpan.", "success");
      } catch (err) {
        U.showToast("Tersimpan lokal: " + err.message, "warn");
      } finally {
        U.hideLoading();
      }
    });
  }

  function renderGuruPiketView(rootEl, ctx) {
    const U = global.JurnalUtils;
    const profile = ctx.state.profile || {};
    const list = ctx.state.guruPiket || [];

    rootEl.innerHTML = `
      <header class="top-header">
        <div class="header-brand">
          <button type="button" class="icon-btn" id="btn-gpl-back">${U.ICONS.back}</button>
          <div>
            <div class="brand-title">Guru Piket</div>
            <div class="brand-sub">${list.length} Laporan Piket</div>
          </div>
        </div>
        <div class="header-actions">
          <button type="button" class="icon-btn" id="btn-gpl-add">${U.ICONS.plus}</button>
        </div>
      </header>
      <main class="page-body">
        <button type="button" class="btn btn-primary btn-block" id="btn-gpl-add-main">${U.ICONS.plus} Buat Laporan Guru Piket</button>
        ${
          list.length
            ? list.map((r) => `
                <div class="card">
                  <div class="row-between" style="margin-bottom:5px;">
                    <span class="badge badge-blue">${U.escapeHtml(r.dateFormatted || r.dateIso)}</span>
                    <span class="badge">Minggu ${U.escapeHtml(r.weekOfMonth || "pertama")}</span>
                  </div>
                  <div style="font-size:12.5px; color:var(--text-secondary); margin:4px 0 8px;">
                    Siswa Izin: <strong>${(r.studentPermits || []).length}</strong> • Guru Tidak Hadir: <strong>${(r.absentTeachers || []).length}</strong>
                  </div>
                  <div class="row-gap">
                    <button type="button" class="btn btn-blue btn-sm" style="flex:1;" data-gp-pdf="${U.escapeHtml(r.id)}">${U.ICONS.download} PDF</button>
                    <button type="button" class="btn btn-sm" data-gp-edit="${U.escapeHtml(r.id)}">${U.ICONS.edit} Edit</button>
                    <button type="button" class="btn btn-sm btn-danger" data-gp-del="${U.escapeHtml(r.id)}">${U.ICONS.trash}</button>
                  </div>
                </div>
              `).join("")
            : `<div class="card" style="text-align:center; padding:24px; color:var(--text-secondary);">Belum ada laporan Guru Piket.</div>`
        }
      </main>
    `;

    rootEl.querySelector("#btn-gpl-back").addEventListener("click", () => ctx.navigate("dashboard"));
    rootEl.querySelector("#btn-gpl-add").addEventListener("click", () => openGuruPiketFormModal(ctx, null));
    rootEl.querySelector("#btn-gpl-add-main").addEventListener("click", () => openGuruPiketFormModal(ctx, null));
    rootEl.querySelectorAll("[data-gp-pdf]").forEach((b) => b.addEventListener("click", () => {
      const r = list.find((x) => x.id === b.getAttribute("data-gp-pdf"));
      if (r) global.JurnalPdfExporter.previewGuruPiketPdf(profile, r);
    }));
    rootEl.querySelectorAll("[data-gp-edit]").forEach((b) => b.addEventListener("click", () => {
      const r = list.find((x) => x.id === b.getAttribute("data-gp-edit"));
      if (r) openGuruPiketFormModal(ctx, r);
    }));
    rootEl.querySelectorAll("[data-gp-del]").forEach((b) => b.addEventListener("click", async () => {
      const id = b.getAttribute("data-gp-del");
      if (!window.confirm("Hapus laporan Guru Piket ini?")) return;
      const next = list.filter((x) => x.id !== id);
      ctx.state.guruPiket = next;
      global.JurnalStore.saveGuruPiket(profile.email, next);
      ctx.render();
      try {
        await global.JurnalApi.syncGuruPiketReports(profile, next, next.length === 0);
        U.showToast("Laporan Guru Piket dihapus.", "success");
      } catch (err) {
        U.showToast("Dihapus lokal: " + err.message, "warn");
      }
    }));
  }

  global.JurnalViewGuruPiket = { render: renderGuruPiketView };
})(typeof window !== "undefined" ? window : globalThis);
