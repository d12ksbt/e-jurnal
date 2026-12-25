/* Modul Laporan Wali Kelas: Triwulan, Materi Pembinaan + Foto, Rekap Absensi 3 Bulan, & PDF */
(function (global) {
  "use strict";

  function buildMonthlyTemplates(triwulan, className, allStudents) {
    const U = global.JurnalUtils;
    const months = U.monthsForTriwulan(triwulan);
    const ck = U.normalizeClassKey(className);
    const roster = (allStudents || []).filter((s) => U.normalizeClassKey(s.kelas) === ck);
    return months.map((m) => ({
      monthNumber: m,
      effectiveDays: 20,
      studentRows: roster.map((st) => ({
        noInduk: st.noInduk || "",
        namaMurid: st.namaMurid,
        gender: "",
        sick: 0,
        permit: 0,
        alpha: 0
      }))
    }));
  }

  function openWaliKelasFormModal(ctx, editItem) {
    const U = global.JurnalUtils;
    const profile = ctx.state.profile || {};
    const allStudents = (ctx.state.students && ctx.state.students.students) || [];
    const allClasses = (ctx.state.students && ctx.state.students.classes) || [];

    const draft = editItem
      ? JSON.parse(JSON.stringify(editItem))
      : {
          id: "wk_" + Date.now(),
          triwulan: U.triwulanFromMonth(U.currentMonth()),
          yearNumber: U.currentYear(),
          className: allClasses[0] || "",
          materiRows: [{ id: "m_" + Date.now(), dateIso: U.todayIso(), dateFormatted: U.formatIsoToIndonesian(U.todayIso()), materi: "", photoDriveUrl: "" }],
          monthlyAttendances: buildMonthlyTemplates(U.triwulanFromMonth(U.currentMonth()), allClasses[0] || "", allStudents)
        };

    let activeMonthTab = 0;

    const modal = U.openModal(
      `
        <div class="modal-header">
          <div class="modal-title">${editItem ? "Edit Laporan Wali Kelas" : "Tambah Laporan Wali Kelas"}</div>
          <button type="button" class="icon-btn" id="btn-wk-close">${U.ICONS.close}</button>
        </div>
        <div class="modal-body" id="wk-body"></div>
        <div class="modal-footer">
          <button type="button" class="btn" id="btn-wk-cancel">Batal</button>
          <button type="button" class="btn btn-primary" style="flex:1;" id="btn-wk-save">Simpan Laporan</button>
        </div>
      `,
      { fullscreen: true }
    );
    if (!modal) return;
    const bodyEl = modal.querySelector("#wk-body");

    function renderForm() {
      const months = draft.monthlyAttendances || [];
      const curMo = months[activeMonthTab] || months[0];
      bodyEl.innerHTML = `
        <div class="form-row">
          <div class="field">
            <label class="field-label">Triwulan</label>
            <select class="select" id="wk-tri">
              ${["I", "II", "III", "IV"].map((t) => `<option value="${t}" ${draft.triwulan === t ? "selected" : ""}>Triwulan ${t}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label class="field-label">Tahun</label>
            <input type="number" class="input" id="wk-year" value="${draft.yearNumber}" />
          </div>
        </div>
        <div class="field">
          <label class="field-label">Kelas Binaan *</label>
          <select class="select" id="wk-cls">
            ${allClasses.map((c) => `<option value="${U.escapeHtml(c)}" ${draft.className === c ? "selected" : ""}>${U.escapeHtml(c)}</option>`).join("")}
            ${!allClasses.length ? `<option value="${U.escapeHtml(draft.className)}">${U.escapeHtml(draft.className || "Belum ada daftar kelas")}</option>` : ""}
          </select>
        </div>

        <div class="row-between" style="margin:8px 0 6px;">
          <div class="section-title" style="margin:0;">Materi Pembinaan (${draft.materiRows.length})</div>
          <button type="button" class="btn btn-sm btn-primary" id="btn-wk-add-materi">${U.ICONS.plus} Pertemuan</button>
        </div>
        <div style="display:flex; flex-direction:column; gap:8px; margin-bottom:14px;">
          ${draft.materiRows.map((m, i) => `
            <div class="card-subtle">
              <div class="row-between" style="margin-bottom:6px;">
                <span class="badge badge-blue">Pertemuan ${i + 1}</span>
                ${draft.materiRows.length > 1 ? `<button type="button" class="btn btn-sm btn-danger" data-wk-delm="${i}">${U.ICONS.trash}</button>` : ""}
              </div>
              <div class="field" style="margin-bottom:6px;">
                <input type="date" class="input" data-wk-mdate="${i}" value="${U.escapeHtml(m.dateIso || U.todayIso())}" />
              </div>
              <div class="field" style="margin-bottom:6px;">
                <textarea class="textarea" style="min-height:60px;" data-wk-mtext="${i}" placeholder="Materi pembinaan siswa...">${U.escapeHtml(m.materi || "")}</textarea>
              </div>
              <label class="btn btn-sm btn-block" style="justify-content:center;">
                ${U.ICONS.camera} ${m.photoDriveUrl ? "Ganti Foto Dokumentasi ✓" : "Unggah Foto Dokumentasi"}
                <input type="file" accept="image/*" class="hidden" data-wk-mphoto="${i}" />
              </label>
            </div>
          `).join("")}
        </div>

        <div class="section-title">Rekapitulasi Absensi (3 Bulan)</div>
        <div class="scroll-x" style="margin-bottom:8px;">
          ${months.map((mo, idx) => `
            <button type="button" class="chip ${activeMonthTab === idx ? "active" : ""}" data-wk-mtab="${idx}">
              ${U.getMonthName(mo.monthNumber)}
            </button>
          `).join("")}
        </div>
        ${
          curMo
            ? `<div class="card-subtle">
                 <div class="field" style="margin-bottom:8px;">
                   <label class="field-label">Hari Efektif Bulan ${U.getMonthName(curMo.monthNumber)}</label>
                   <input type="number" min="1" max="31" class="input" id="wk-he" value="${curMo.effectiveDays || 20}" />
                 </div>
                 <div style="display:flex; flex-direction:column; gap:6px; max-height:240px; overflow-y:auto;">
                   ${(curMo.studentRows || []).map((st, sIdx) => `
                     <div class="checklist-row" style="justify-content:space-between; flex-wrap:wrap;">
                       <div style="font-size:12px; font-weight:700; flex:1; min-width:120px;">${sIdx + 1}. ${U.escapeHtml(st.namaMurid)}</div>
                       <div class="row-gap" style="gap:4px;">
                         <input type="number" min="0" max="31" title="Sakit" placeholder="S" value="${st.sick || 0}" data-wk-s="${sIdx}" style="width:44px;padding:5px;border-radius:8px;background:var(--inset);color:var(--text-primary);border:1px solid var(--border);text-align:center;" />
                         <input type="number" min="0" max="31" title="Izin" placeholder="I" value="${st.permit || 0}" data-wk-i="${sIdx}" style="width:44px;padding:5px;border-radius:8px;background:var(--inset);color:var(--text-primary);border:1px solid var(--border);text-align:center;" />
                         <input type="number" min="0" max="31" title="Alpa" placeholder="A" value="${st.alpha || 0}" data-wk-a="${sIdx}" style="width:44px;padding:5px;border-radius:8px;background:var(--inset);color:var(--text-primary);border:1px solid var(--border);text-align:center;" />
                       </div>
                     </div>
                   `).join("") || `<div style="font-size:12px;color:var(--text-secondary);">Belum ada siswa untuk kelas ini.</div>`}
                 </div>
               </div>`
            : ""
        }
      `;

      bodyEl.querySelector("#wk-tri").addEventListener("change", (e) => {
        draft.triwulan = e.target.value;
        draft.monthlyAttendances = buildMonthlyTemplates(draft.triwulan, draft.className, allStudents);
        activeMonthTab = 0;
        renderForm();
      });
      bodyEl.querySelector("#wk-year").addEventListener("change", (e) => {
        draft.yearNumber = parseInt(e.target.value, 10) || U.currentYear();
      });
      bodyEl.querySelector("#wk-cls").addEventListener("change", (e) => {
        draft.className = e.target.value;
        draft.monthlyAttendances = buildMonthlyTemplates(draft.triwulan, draft.className, allStudents);
        renderForm();
      });
      bodyEl.querySelector("#btn-wk-add-materi").addEventListener("click", () => {
        draft.materiRows.push({ id: "m_" + Date.now(), dateIso: U.todayIso(), dateFormatted: U.formatIsoToIndonesian(U.todayIso()), materi: "", photoDriveUrl: "" });
        renderForm();
      });
      bodyEl.querySelectorAll("[data-wk-delm]").forEach((b) => {
        b.addEventListener("click", () => {
          draft.materiRows.splice(Number(b.getAttribute("data-wk-delm")), 1);
          renderForm();
        });
      });
      bodyEl.querySelectorAll("[data-wk-mdate]").forEach((inp) => {
        inp.addEventListener("change", (e) => {
          const idx = Number(inp.getAttribute("data-wk-mdate"));
          draft.materiRows[idx].dateIso = e.target.value;
          draft.materiRows[idx].dateFormatted = U.formatIsoToIndonesian(e.target.value);
        });
      });
      bodyEl.querySelectorAll("[data-wk-mtext]").forEach((ta) => {
        ta.addEventListener("input", (e) => {
          draft.materiRows[Number(ta.getAttribute("data-wk-mtext"))].materi = e.target.value;
        });
      });
      bodyEl.querySelectorAll("[data-wk-mphoto]").forEach((fi) => {
        fi.addEventListener("change", async (e) => {
          const idx = Number(fi.getAttribute("data-wk-mphoto"));
          const file = e.target.files[0];
          if (!file) return;
          U.showLoading("Mengunggah Foto...", "Menyimpan dokumentasi Wali Kelas...");
          try {
            const comp = await U.compressImageToBase64(file, 1280, 0.78);
            const res = await global.JurnalApi.uploadWaliKelasPhoto(comp.base64, `WaliKelas_${Date.now()}_${idx}.jpg`, comp.mimeType);
            if (!res.success || !res.fileUrl) throw new Error(res.error || "Gagal unggah foto.");
            draft.materiRows[idx].photoDriveUrl = res.fileUrl;
            draft.materiRows[idx].photoPreview = comp.dataUrl;
            U.showToast("Foto berhasil diunggah.", "success");
            renderForm();
          } catch (err) {
            U.showToast(err.message || "Gagal mengunggah foto.", "error");
          } finally {
            U.hideLoading();
          }
        });
      });
      bodyEl.querySelectorAll("[data-wk-mtab]").forEach((b) => {
        b.addEventListener("click", () => { activeMonthTab = Number(b.getAttribute("data-wk-mtab")); renderForm(); });
      });
      const heInp = bodyEl.querySelector("#wk-he");
      if (heInp && curMo) heInp.addEventListener("change", (e) => { curMo.effectiveDays = parseInt(e.target.value, 10) || 20; });
      bodyEl.querySelectorAll("[data-wk-s]").forEach((inp) => inp.addEventListener("change", (e) => { curMo.studentRows[Number(inp.getAttribute("data-wk-s"))].sick = Math.max(0, parseInt(e.target.value, 10) || 0); }));
      bodyEl.querySelectorAll("[data-wk-i]").forEach((inp) => inp.addEventListener("change", (e) => { curMo.studentRows[Number(inp.getAttribute("data-wk-i"))].permit = Math.max(0, parseInt(e.target.value, 10) || 0); }));
      bodyEl.querySelectorAll("[data-wk-a]").forEach((inp) => inp.addEventListener("change", (e) => { curMo.studentRows[Number(inp.getAttribute("data-wk-a"))].alpha = Math.max(0, parseInt(e.target.value, 10) || 0); }));
    }

    renderForm();
    modal.querySelector("#btn-wk-close").addEventListener("click", () => modal._close());
    modal.querySelector("#btn-wk-cancel").addEventListener("click", () => modal._close());
    modal.querySelector("#btn-wk-save").addEventListener("click", async () => {
      if (!draft.className) {
        U.showToast("Pilih kelas binaan terlebih dahulu.", "warn");
        return;
      }
      const cleanReport = Object.assign({}, draft, { updatedAtMillis: Date.now() });
      cleanReport.fullJson = JSON.stringify(cleanReport);
      const list = (ctx.state.waliKelas || []).slice();
      const idx = list.findIndex((x) => x.id === cleanReport.id);
      if (idx >= 0) list[idx] = cleanReport;
      else list.unshift(cleanReport);

      ctx.state.waliKelas = list;
      global.JurnalStore.saveWaliKelas(profile.email, list);
      modal._close();
      ctx.render();

      U.showLoading("Menyimpan Wali Kelas...", "Menyinkronkan laporan ke server...");
      try {
        await global.JurnalApi.syncWaliKelasReports(profile, list, list.length === 0);
        U.showToast("Laporan Wali Kelas berhasil disimpan.", "success");
      } catch (err) {
        U.showToast("Tersimpan lokal: " + err.message, "warn");
      } finally {
        U.hideLoading();
      }
    });
  }

  function renderWaliKelasView(rootEl, ctx) {
    const U = global.JurnalUtils;
    const profile = ctx.state.profile || {};
    const list = ctx.state.waliKelas || [];

    rootEl.innerHTML = `
      <header class="top-header">
        <div class="header-brand">
          <button type="button" class="icon-btn" id="btn-wkl-back">${U.ICONS.back}</button>
          <div>
            <div class="brand-title">Wali Kelas</div>
            <div class="brand-sub">${list.length} Laporan Triwulan</div>
          </div>
        </div>
        <div class="header-actions">
          <button type="button" class="icon-btn" id="btn-wkl-add">${U.ICONS.plus}</button>
        </div>
      </header>
      <main class="page-body">
        <button type="button" class="btn btn-primary btn-block" id="btn-wkl-add-main">${U.ICONS.plus} Buat Laporan Wali Kelas</button>
        ${
          list.length
            ? list.map((r) => `
                <div class="card">
                  <div class="row-between" style="margin-bottom:5px;">
                    <span class="badge badge-green">Triwulan ${U.escapeHtml(r.triwulan || "I")} • ${U.escapeHtml(r.yearNumber || "")}</span>
                    <span class="badge badge-blue">${U.escapeHtml(r.className || "-")}</span>
                  </div>
                  <div style="font-size:12.5px; color:var(--text-secondary); margin:4px 0 8px;">
                    ${(r.materiRows || []).length} Materi Pembinaan • ${(r.monthlyAttendances || []).length} Bulan Absensi
                  </div>
                  <div class="row-gap">
                    <button type="button" class="btn btn-blue btn-sm" style="flex:1;" data-wk-pdf="${U.escapeHtml(r.id)}">${U.ICONS.download} PDF</button>
                    <button type="button" class="btn btn-sm" data-wk-edit="${U.escapeHtml(r.id)}">${U.ICONS.edit} Edit</button>
                    <button type="button" class="btn btn-sm btn-danger" data-wk-del="${U.escapeHtml(r.id)}">${U.ICONS.trash}</button>
                  </div>
                </div>
              `).join("")
            : `<div class="card" style="text-align:center; padding:24px; color:var(--text-secondary);">Belum ada laporan Wali Kelas.</div>`
        }
      </main>
    `;

    rootEl.querySelector("#btn-wkl-back").addEventListener("click", () => ctx.navigate("dashboard"));
    rootEl.querySelector("#btn-wkl-add").addEventListener("click", () => openWaliKelasFormModal(ctx, null));
    rootEl.querySelector("#btn-wkl-add-main").addEventListener("click", () => openWaliKelasFormModal(ctx, null));
    rootEl.querySelectorAll("[data-wk-pdf]").forEach((b) => b.addEventListener("click", () => {
      const r = list.find((x) => x.id === b.getAttribute("data-wk-pdf"));
      if (r) global.JurnalPdfExporter.previewWaliKelasPdf(profile, r);
    }));
    rootEl.querySelectorAll("[data-wk-edit]").forEach((b) => b.addEventListener("click", () => {
      const r = list.find((x) => x.id === b.getAttribute("data-wk-edit"));
      if (r) openWaliKelasFormModal(ctx, r);
    }));
    rootEl.querySelectorAll("[data-wk-del]").forEach((b) => b.addEventListener("click", async () => {
      const id = b.getAttribute("data-wk-del");
      if (!window.confirm("Hapus laporan Wali Kelas ini?")) return;
      const next = list.filter((x) => x.id !== id);
      ctx.state.waliKelas = next;
      global.JurnalStore.saveWaliKelas(profile.email, next);
      ctx.render();
      try {
        await global.JurnalApi.syncWaliKelasReports(profile, next, next.length === 0);
        U.showToast("Laporan Wali Kelas dihapus.", "success");
      } catch (err) {
        U.showToast("Dihapus lokal: " + err.message, "warn");
      }
    }));
  }

  global.JurnalViewWaliKelas = { render: renderWaliKelasView };
})(typeof window !== "undefined" ? window : globalThis);
