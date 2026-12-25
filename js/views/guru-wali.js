/* Modul Laporan Guru Wali: Checklist Murid Lintas Kelas, Generate Narasi AI (Gemini), Upload 2 Foto, & PDF */
(function (global) {
  "use strict";

  function studentUniqueKey(s) {
    const cls = global.JurnalUtils.normalizeClassKey(s.kelas);
    const nis = String(s.noInduk || "").trim().toLowerCase();
    const nama = String(s.namaMurid || "").trim().toLowerCase().replace(/\s+/g, " ");
    return `${cls}|${nis}|${nama}`;
  }

  function summarizeClassesFromStudents(students) {
    const map = new Map();
    (students || []).forEach((s) => {
      const k = global.JurnalUtils.normalizeClassKey(s.kelas);
      if (k && !map.has(k)) map.set(k, String(s.kelas).trim());
    });
    return Array.from(map.values()).sort().join(", ");
  }

  function openGuruWaliFormModal(ctx, editItem) {
    const U = global.JurnalUtils;
    const profile = ctx.state.profile || {};
    const allStudents = (ctx.state.students && ctx.state.students.students) || [];
    const allClasses = (ctx.state.students && ctx.state.students.classes) || [];

    const draft = editItem
      ? JSON.parse(JSON.stringify(editItem))
      : {
          id: "gw_" + Date.now(),
          triwulan: U.triwulanFromMonth(U.currentMonth()),
          yearNumber: U.currentYear(),
          dateIso: U.todayIso(),
          dateFormatted: U.formatIsoToIndonesian(U.todayIso()),
          tempat: "SMK Negeri 1 Mondokan",
          waktu: "09:00 - 10:00 WIB",
          kehadiran: "Hadir Semua",
          className: "",
          themePrompt: "",
          pendahuluan: "",
          pelaksanaan: "",
          hasil: "",
          guidedStudents: [],
          photo1DriveUrl: "",
          photo2DriveUrl: "",
          photo1Preview: "",
          photo2Preview: ""
        };

    const selectedMap = new Map();
    (draft.guidedStudents || []).forEach((st) => selectedMap.set(studentUniqueKey(st), st));
    let filterKelas = "";
    let searchQuery = "";
    let quotaText = "Memeriksa kuota AI harian...";

    const modal = U.openModal(
      `
        <div class="modal-header">
          <div class="modal-title">${editItem ? "Edit Laporan Guru Wali" : "Tambah Laporan Guru Wali"}</div>
          <button type="button" class="icon-btn" id="btn-gw-close">${U.ICONS.close}</button>
        </div>
        <div class="modal-body" id="gw-form-body">
          <div class="form-row">
            <div class="field">
              <label class="field-label">Triwulan</label>
              <select class="select" id="gw-triwulan">
                ${["I", "II", "III", "IV"].map((t) => `<option value="${t}" ${draft.triwulan === t ? "selected" : ""}>Triwulan ${t}</option>`).join("")}
              </select>
            </div>
            <div class="field">
              <label class="field-label">Tanggal Kegiatan</label>
              <input type="date" class="input" id="gw-date" value="${U.escapeHtml(draft.dateIso)}" />
            </div>
          </div>
          <div class="form-row">
            <div class="field">
              <label class="field-label">Tempat</label>
              <input class="input" id="gw-tempat" value="${U.escapeHtml(draft.tempat)}" />
            </div>
            <div class="field">
              <label class="field-label">Waktu</label>
              <input class="input" id="gw-waktu" value="${U.escapeHtml(draft.waktu)}" />
            </div>
          </div>
          <div class="field">
            <label class="field-label">Kehadiran</label>
            <input class="input" id="gw-kehadiran" value="${U.escapeHtml(draft.kehadiran)}" placeholder="Contoh: 10 dari 10 siswa hadir" />
          </div>

          <!-- Checklist Murid Binaan LINTAS KELAS -->
          <div class="card-subtle" style="margin-bottom:12px;">
            <div class="row-between" style="margin-bottom:6px;">
              <div style="font-size:12.5px; font-weight:800;">Murid Binaan (Lintas Kelas)</div>
              <span class="badge badge-green" id="gw-sel-count">${selectedMap.size} Dipilih</span>
            </div>
            <div id="gw-sel-classes" style="font-size:11px; color:var(--text-secondary); margin-bottom:8px;">
              Kelas terpilih: ${U.escapeHtml(summarizeClassesFromStudents(Array.from(selectedMap.values())) || "-")}
            </div>
            <div class="form-row" style="margin-bottom:6px;">
              <select class="select" id="gw-filter-cls" style="padding:8px;">
                <option value="">Semua Kelas</option>
                ${allClasses.map((c) => `<option value="${U.escapeHtml(c)}">${U.escapeHtml(c)}</option>`).join("")}
              </select>
              <input class="input" id="gw-search-st" placeholder="Cari nama siswa..." style="padding:8px;" />
            </div>
            <div class="checklist-box" id="gw-student-checklist"></div>
          </div>

          <!-- Tema & Generate AI -->
          <div class="card-subtle" style="margin-bottom:12px;">
            <div class="field" style="margin-bottom:8px;">
              <label class="field-label">Tema / Topik Bimbingan *</label>
              <input class="input" id="gw-theme" value="${U.escapeHtml(draft.themePrompt)}" placeholder="Contoh: Pembinaan kedisiplinan & kesiapan PKL" />
            </div>
            <div id="gw-quota-note" style="font-size:11px; color:var(--text-secondary); margin-bottom:8px;">${U.escapeHtml(quotaText)}</div>
            <button type="button" class="btn btn-blue btn-block btn-sm" id="btn-gw-ai">
              ${U.ICONS.sparkles} Susun Narasi Otomatis dengan AI
            </button>
          </div>

          <div class="field">
            <label class="field-label">1. Pendahuluan</label>
            <textarea class="textarea" id="gw-pendahuluan">${U.escapeHtml(draft.pendahuluan)}</textarea>
          </div>
          <div class="field">
            <label class="field-label">2. Pelaksanaan</label>
            <textarea class="textarea" id="gw-pelaksanaan">${U.escapeHtml(draft.pelaksanaan)}</textarea>
          </div>
          <div class="field">
            <label class="field-label">3. Hasil &amp; Tindak Lanjut</label>
            <textarea class="textarea" id="gw-hasil">${U.escapeHtml(draft.hasil)}</textarea>
          </div>

          <!-- Upload 2 Foto Dokumentasi -->
          <div class="field">
            <label class="field-label">Dokumentasi Foto (Maks. 2 Foto)</label>
            <div class="photo-grid">
              <label class="photo-slot" id="gw-photo1-slot">
                ${draft.photo1Preview || draft.photo1DriveUrl ? `<img src="${U.escapeHtml(draft.photo1Preview || draft.photo1DriveUrl)}" alt="Foto 1" />` : `${U.ICONS.camera}<span>Pilih Foto 1</span>`}
                <input type="file" accept="image/*" id="gw-photo1-inp" class="hidden" />
              </label>
              <label class="photo-slot" id="gw-photo2-slot">
                ${draft.photo2Preview || draft.photo2DriveUrl ? `<img src="${U.escapeHtml(draft.photo2Preview || draft.photo2DriveUrl)}" alt="Foto 2" />` : `${U.ICONS.camera}<span>Pilih Foto 2</span>`}
                <input type="file" accept="image/*" id="gw-photo2-inp" class="hidden" />
              </label>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn" id="btn-gw-cancel">Batal</button>
          <button type="button" class="btn btn-primary" style="flex:1;" id="btn-gw-save">Simpan Laporan</button>
        </div>
      `,
      { fullscreen: true }
    );
    if (!modal) return;

    const checklistEl = modal.querySelector("#gw-student-checklist");
    const countBadge = modal.querySelector("#gw-sel-count");
    const classesSummaryEl = modal.querySelector("#gw-sel-classes");

    function renderChecklist() {
      const q = searchQuery.trim().toLowerCase();
      const fk = U.normalizeClassKey(filterKelas);
      const visible = allStudents.filter((s) => {
        if (fk && U.normalizeClassKey(s.kelas) !== fk) return false;
        if (q && !String(s.namaMurid || "").toLowerCase().includes(q) && !String(s.kelas || "").toLowerCase().includes(q)) return false;
        return true;
      }).slice(0, 120);

      countBadge.textContent = `${selectedMap.size} Dipilih`;
      classesSummaryEl.textContent = `Kelas terpilih: ${summarizeClassesFromStudents(Array.from(selectedMap.values())) || "-"}`;

      checklistEl.innerHTML = visible.length
        ? visible.map((st, i) => {
            const k = studentUniqueKey(st);
            const checked = selectedMap.has(k);
            return `
              <label class="checklist-row">
                <input type="checkbox" data-gw-st="${i}" ${checked ? "checked" : ""} />
                <div style="flex:1; min-width:0;">
                  <div style="font-size:12.5px; font-weight:700;">${U.escapeHtml(st.namaMurid)}</div>
                  <div style="font-size:10.5px; color:var(--text-secondary);">${U.escapeHtml(st.kelas)} ${st.noInduk ? `• ${U.escapeHtml(st.noInduk)}` : ""}</div>
                </div>
              </label>
            `;
          }).join("")
        : `<div style="padding:10px; font-size:12px; color:var(--text-secondary); text-align:center;">Tidak ada siswa ditemukan.</div>`;

      checklistEl.querySelectorAll("[data-gw-st]").forEach((cb) => {
        cb.addEventListener("change", () => {
          const st = visible[Number(cb.getAttribute("data-gw-st"))];
          if (!st) return;
          const k = studentUniqueKey(st);
          if (cb.checked) selectedMap.set(k, { noInduk: st.noInduk || "", namaMurid: st.namaMurid, kelas: st.kelas });
          else selectedMap.delete(k);
          countBadge.textContent = `${selectedMap.size} Dipilih`;
          classesSummaryEl.textContent = `Kelas terpilih: ${summarizeClassesFromStudents(Array.from(selectedMap.values())) || "-"}`;
        });
      });
    }

    renderChecklist();

    global.JurnalApi.getGuruWaliQuota()
      .then((q) => {
        const el = modal.querySelector("#gw-quota-note");
        if (el && q && q.message) el.textContent = q.message;
      })
      .catch(() => {});

    modal.querySelector("#gw-filter-cls").addEventListener("change", (e) => { filterKelas = e.target.value; renderChecklist(); });
    modal.querySelector("#gw-search-st").addEventListener("input", (e) => { searchQuery = e.target.value; renderChecklist(); });

    async function handlePhotoUpload(file, slotNum) {
      if (!file) return;
      U.showLoading("Mengunggah Foto...", "Mengompresi & menyimpan foto dokumentasi...");
      try {
        const comp = await U.compressImageToBase64(file, 1280, 0.78);
        const res = await global.JurnalApi.uploadGuruWaliPhoto(comp.base64, `GuruWali_${Date.now()}_${slotNum}.jpg`, comp.mimeType);
        if (!res.success || !res.fileUrl) throw new Error(res.error || "Gagal mengunggah foto.");
        if (slotNum === 1) {
          draft.photo1DriveUrl = res.fileUrl;
          draft.photo1Preview = comp.dataUrl;
          modal.querySelector("#gw-photo1-slot").innerHTML = `<img src="${comp.dataUrl}" alt="Foto 1" /><input type="file" accept="image/*" id="gw-photo1-inp" class="hidden" />`;
          modal.querySelector("#gw-photo1-inp").addEventListener("change", (ev) => handlePhotoUpload(ev.target.files[0], 1));
        } else {
          draft.photo2DriveUrl = res.fileUrl;
          draft.photo2Preview = comp.dataUrl;
          modal.querySelector("#gw-photo2-slot").innerHTML = `<img src="${comp.dataUrl}" alt="Foto 2" /><input type="file" accept="image/*" id="gw-photo2-inp" class="hidden" />`;
          modal.querySelector("#gw-photo2-inp").addEventListener("change", (ev) => handlePhotoUpload(ev.target.files[0], 2));
        }
        U.showToast(`Foto ${slotNum} berhasil diunggah.`, "success");
      } catch (err) {
        U.showToast(err.message || "Gagal mengunggah foto.", "error");
      } finally {
        U.hideLoading();
      }
    }

    modal.querySelector("#gw-photo1-inp").addEventListener("change", (ev) => handlePhotoUpload(ev.target.files[0], 1));
    modal.querySelector("#gw-photo2-inp").addEventListener("change", (ev) => handlePhotoUpload(ev.target.files[0], 2));

    modal.querySelector("#btn-gw-ai").addEventListener("click", async () => {
      const theme = modal.querySelector("#gw-theme").value.trim();
      if (!theme) {
        U.showToast("Isi Tema / Topik Bimbingan terlebih dahulu.", "warn");
        return;
      }
      const dateIso = modal.querySelector("#gw-date").value || U.todayIso();
      const selStudents = Array.from(selectedMap.values());
      U.showLoading("Menyusun Narasi AI...", "Menghasilkan Pendahuluan, Pelaksanaan, dan Hasil...");
      try {
        const res = await global.JurnalApi.generateGuruWaliReport({
          teacherName: profile.fullNameWithTitle || "Guru Wali",
          className: summarizeClassesFromStudents(selStudents) || "-",
          dateFormatted: U.formatIsoToIndonesian(dateIso),
          monthYearLabel: `${U.getMonthName(parseInt(dateIso.split("-")[1], 10) || U.currentMonth())} ${dateIso.split("-")[0]}`,
          tempat: modal.querySelector("#gw-tempat").value.trim(),
          waktu: modal.querySelector("#gw-waktu").value.trim(),
          kehadiran: modal.querySelector("#gw-kehadiran").value.trim(),
          studentCount: selStudents.length,
          themePrompt: theme
        });
        if (!res.success) throw new Error(res.message || res.error || "Gagal menyusun narasi AI.");
        modal.querySelector("#gw-pendahuluan").value = res.pendahuluan || "";
        modal.querySelector("#gw-pelaksanaan").value = res.pelaksanaan || "";
        modal.querySelector("#gw-hasil").value = res.hasil || "";
        if (res.message) modal.querySelector("#gw-quota-note").textContent = res.message;
        U.showToast("Narasi laporan berhasil disusun AI.", "success");
      } catch (err) {
        U.showToast(err.message || "Gagal generate AI.", "error");
      } finally {
        U.hideLoading();
      }
    });

    modal.querySelector("#btn-gw-close").addEventListener("click", () => modal._close());
    modal.querySelector("#btn-gw-cancel").addEventListener("click", () => modal._close());
    modal.querySelector("#btn-gw-save").addEventListener("click", async () => {
      const dateIso = modal.querySelector("#gw-date").value || U.todayIso();
      const selStudents = Array.from(selectedMap.values());
      const saved = {
        id: draft.id,
        triwulan: modal.querySelector("#gw-triwulan").value,
        yearNumber: parseInt(dateIso.split("-")[0], 10) || U.currentYear(),
        dateIso: dateIso,
        dateFormatted: U.formatIsoToIndonesian(dateIso),
        tempat: modal.querySelector("#gw-tempat").value.trim(),
        waktu: modal.querySelector("#gw-waktu").value.trim(),
        kehadiran: modal.querySelector("#gw-kehadiran").value.trim(),
        className: summarizeClassesFromStudents(selStudents) || "-",
        themePrompt: modal.querySelector("#gw-theme").value.trim(),
        pendahuluan: modal.querySelector("#gw-pendahuluan").value.trim(),
        pelaksanaan: modal.querySelector("#gw-pelaksanaan").value.trim(),
        hasil: modal.querySelector("#gw-hasil").value.trim(),
        guidedStudents: selStudents,
        guidedStudentsJson: JSON.stringify(selStudents),
        photo1DriveUrl: draft.photo1DriveUrl || "",
        photo2DriveUrl: draft.photo2DriveUrl || ""
      };
      if (!saved.themePrompt) {
        U.showToast("Tema bimbingan wajib diisi.", "warn");
        return;
      }

      const list = (ctx.state.guruWali || []).slice();
      const idx = list.findIndex((x) => x.id === saved.id);
      if (idx >= 0) list[idx] = saved;
      else list.unshift(saved);

      ctx.state.guruWali = list;
      global.JurnalStore.saveGuruWali(profile.email, list);
      modal._close();
      ctx.render();

      U.showLoading("Menyimpan Guru Wali...", "Menyinkronkan laporan ke server...");
      try {
        await global.JurnalApi.syncGuruWaliReports(profile, list, list.length === 0);
        U.showToast("Laporan Guru Wali berhasil disimpan.", "success");
      } catch (err) {
        U.showToast("Tersimpan lokal: " + err.message, "warn");
      } finally {
        U.hideLoading();
      }
    });
  }

  function renderGuruWaliView(rootEl, ctx) {
    const U = global.JurnalUtils;
    const profile = ctx.state.profile || {};
    const list = ctx.state.guruWali || [];

    rootEl.innerHTML = `
      <header class="top-header">
        <div class="header-brand">
          <button type="button" class="icon-btn" id="btn-gwl-back">${U.ICONS.back}</button>
          <div>
            <div class="brand-title">Guru Wali</div>
            <div class="brand-sub">${list.length} Laporan Pembinaan</div>
          </div>
        </div>
        <div class="header-actions">
          <button type="button" class="icon-btn" id="btn-gwl-add">${U.ICONS.plus}</button>
        </div>
      </header>
      <main class="page-body">
        <button type="button" class="btn btn-primary btn-block" id="btn-gwl-add-main">${U.ICONS.plus} Buat Laporan Guru Wali</button>
        ${
          list.length
            ? list.map((r) => `
                <div class="card">
                  <div class="row-between" style="margin-bottom:5px;">
                    <span class="badge badge-green">Triwulan ${U.escapeHtml(r.triwulan || "I")} • ${U.escapeHtml(r.yearNumber || "")}</span>
                    <span style="font-size:11px; color:var(--text-secondary);">${U.escapeHtml(r.dateFormatted || r.dateIso)}</span>
                  </div>
                  <div style="font-size:14.5px; font-weight:800;">${U.escapeHtml(r.themePrompt || "-")}</div>
                  <div style="font-size:12px; color:var(--text-secondary); margin:4px 0;">
                    Kelas Binaan: ${U.escapeHtml(r.className || "-")} (${(r.guidedStudents || []).length} siswa)
                  </div>
                  <div class="row-gap" style="margin-top:8px;">
                    <button type="button" class="btn btn-blue btn-sm" style="flex:1;" data-gw-pdf="${U.escapeHtml(r.id)}">${U.ICONS.download} PDF</button>
                    <button type="button" class="btn btn-sm" data-gw-edit="${U.escapeHtml(r.id)}">${U.ICONS.edit} Edit</button>
                    <button type="button" class="btn btn-sm btn-danger" data-gw-del="${U.escapeHtml(r.id)}">${U.ICONS.trash}</button>
                  </div>
                </div>
              `).join("")
            : `<div class="card" style="text-align:center; padding:24px; color:var(--text-secondary);">Belum ada laporan Guru Wali.</div>`
        }
      </main>
    `;

    rootEl.querySelector("#btn-gwl-back").addEventListener("click", () => ctx.navigate("dashboard"));
    rootEl.querySelector("#btn-gwl-add").addEventListener("click", () => openGuruWaliFormModal(ctx, null));
    rootEl.querySelector("#btn-gwl-add-main").addEventListener("click", () => openGuruWaliFormModal(ctx, null));

    rootEl.querySelectorAll("[data-gw-pdf]").forEach((b) => {
      b.addEventListener("click", () => {
        const r = list.find((x) => x.id === b.getAttribute("data-gw-pdf"));
        if (r) global.JurnalPdfExporter.previewGuruWaliPdf(profile, r);
      });
    });
    rootEl.querySelectorAll("[data-gw-edit]").forEach((b) => {
      b.addEventListener("click", () => {
        const r = list.find((x) => x.id === b.getAttribute("data-gw-edit"));
        if (r) openGuruWaliFormModal(ctx, r);
      });
    });
    rootEl.querySelectorAll("[data-gw-del]").forEach((b) => {
      b.addEventListener("click", async () => {
        const id = b.getAttribute("data-gw-del");
        if (!window.confirm("Hapus laporan Guru Wali ini?")) return;
        const next = list.filter((x) => x.id !== id);
        ctx.state.guruWali = next;
        global.JurnalStore.saveGuruWali(profile.email, next);
        ctx.render();
        try {
          await global.JurnalApi.syncGuruWaliReports(profile, next, next.length === 0);
          U.showToast("Laporan dihapus.", "success");
        } catch (err) {
          U.showToast("Dihapus lokal: " + err.message, "warn");
        }
      });
    });
  }

  global.JurnalViewGuruWali = { render: renderGuruWaliView };
})(typeof window !== "undefined" ? window : globalThis);
