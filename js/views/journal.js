/* Modul Jurnal Mengajar Bulanan (Daftar, Filter Bulan, Tambah/Edit/Hapus, Absensi Murid, Ekspor PDF) */
(function (global) {
  "use strict";

  function getTeacherClassesPool(ctx) {
    const set = new Map();
    (ctx.state.schedule || []).forEach((s) => {
      const k = global.JurnalUtils.normalizeClassKey(s.className);
      if (k && !set.has(k)) set.set(k, String(s.className).trim());
    });
    ((ctx.state.students && ctx.state.students.classes) || []).forEach((c) => {
      const k = global.JurnalUtils.normalizeClassKey(c);
      if (k && !set.has(k)) set.set(k, String(c).trim());
    });
    return Array.from(set.values()).sort();
  }

  function openJournalFormModal(ctx, editItem, prefillSession) {
    const U = global.JurnalUtils;
    const profile = ctx.state.profile || {};
    const subjects = Array.isArray(profile.subjects) && profile.subjects.length ? profile.subjects : [""];
    const classes = getTeacherClassesPool(ctx);

    const defDate = (editItem && editItem.dateIso) || U.todayIso();
    const defSubject = (editItem && editItem.subject) || (prefillSession && prefillSession.subjectName) || subjects[0] || "";
    const defClass = (editItem && editItem.className) || (prefillSession && prefillSession.className) || classes[0] || "";
    const defHours = (editItem && editItem.teachingHours) || (prefillSession ? `${prefillSession.startJam} - ${prefillSession.endJam}` : "1 - 2");
    const defRoom = (editItem && editItem.roomName) || (prefillSession && prefillSession.roomName) || "-";
    const defMaterial = (editItem && editItem.material) || "";

    const parsedAbs = editItem ? U.parseAbsentDetails(editItem.absentDetails) : { alpha: [], sick: [], permit: [] };
    const statusMap = new Map();
    parsedAbs.alpha.forEach((n) => statusMap.set(n.toLowerCase(), "A"));
    parsedAbs.sick.forEach((n) => statusMap.set(n.toLowerCase(), "S"));
    parsedAbs.permit.forEach((n) => statusMap.set(n.toLowerCase(), "I"));

    const modal = U.openModal(
      `
        <div class="modal-header">
          <div class="modal-title">${editItem ? "Edit Jurnal Mengajar" : "Tambah Jurnal Mengajar"}</div>
          <button type="button" class="icon-btn" id="btn-jform-close">${U.ICONS.close}</button>
        </div>
        <form id="journal-form" class="modal-body">
          <div class="form-row">
            <div class="field">
              <label class="field-label">Tanggal Mengajar *</label>
              <input type="date" class="input" name="dateIso" value="${U.escapeHtml(defDate)}" required />
            </div>
            <div class="field">
              <label class="field-label">Jam Ke- *</label>
              <input class="input" name="teachingHours" value="${U.escapeHtml(defHours)}" placeholder="Contoh: 1 - 2" required />
            </div>
          </div>
          <div class="field">
            <label class="field-label">Mata Pelajaran *</label>
            <input class="input" name="subject" list="dl-subjects" value="${U.escapeHtml(defSubject)}" required />
            <datalist id="dl-subjects">${subjects.map((s) => `<option value="${U.escapeHtml(s)}"></option>`).join("")}</datalist>
          </div>
          <div class="form-row">
            <div class="field">
              <label class="field-label">Kelas *</label>
              <input class="input" name="className" id="jform-class" list="dl-classes" value="${U.escapeHtml(defClass)}" required />
              <datalist id="dl-classes">${classes.map((c) => `<option value="${U.escapeHtml(c)}"></option>`).join("")}</datalist>
            </div>
            <div class="field">
              <label class="field-label">Ruang / Lab</label>
              <input class="input" name="roomName" value="${U.escapeHtml(defRoom)}" placeholder="Contoh: R.12 / Lab" />
            </div>
          </div>
          <div class="field">
            <label class="field-label">Materi / Kegiatan Mengajar *</label>
            <textarea class="textarea" name="material" required placeholder="Tuliskan pokok bahasan atau aktivitas pembelajaran...">${U.escapeHtml(defMaterial)}</textarea>
          </div>

          <div class="card-subtle" style="margin-bottom:12px;">
            <div class="row-between" style="margin-bottom:6px;">
              <div style="font-size:12.5px; font-weight:800;">Kehadiran Murid Kelas</div>
              <span class="badge badge-green" id="jform-att-badge">Hadir Semua</span>
            </div>
            <div style="font-size:11px; color:var(--text-secondary); margin-bottom:8px;">
              Ketuk nama siswa untuk ubah status: Hadir → Alpa (A) → Sakit (S) → Izin (I)
            </div>
            <div id="jform-roster-wrap" class="checklist-box" style="max-height:190px;"></div>
            <div class="field" style="margin-top:8px; margin-bottom:0;">
              <label class="field-label">Jumlah Hadir (otomatis bila siswa kelas tersedia)</label>
              <input type="number" min="0" max="100" class="input" name="presentCount" id="jform-present" value="${editItem ? Number(editItem.presentCount || 0) : 0}" />
            </div>
          </div>

          <div style="display:flex; gap:8px;">
            <button type="button" class="btn" id="btn-jform-cancel">Batal</button>
            <button type="submit" class="btn btn-primary" style="flex:1;">Simpan &amp; Sinkronkan</button>
          </div>
        </form>
      `,
      { fullscreen: true }
    );
    if (!modal) return;

    const classInput = modal.querySelector("#jform-class");
    const rosterWrap = modal.querySelector("#jform-roster-wrap");
    const presentInput = modal.querySelector("#jform-present");
    const attBadge = modal.querySelector("#jform-att-badge");
    let currentRoster = [];

    function refreshRosterUi() {
      const targetKey = U.normalizeClassKey(classInput.value);
      const allStudents = (ctx.state.students && ctx.state.students.students) || [];
      currentRoster = allStudents.filter((s) => U.normalizeClassKey(s.kelas) === targetKey);

      if (!currentRoster.length) {
        rosterWrap.innerHTML = `<div style="font-size:11.5px; color:var(--text-secondary); padding:8px; text-align:center;">
          Daftar siswa untuk kelas ini belum tersedia. Anda tetap dapat mengisi jumlah hadir secara manual di bawah.
        </div>`;
        return;
      }

      let aCount = 0;
      let sCount = 0;
      let iCount = 0;
      rosterWrap.innerHTML = currentRoster.map((st, idx) => {
        const stCode = statusMap.get(st.namaMurid.toLowerCase()) || "H";
        if (stCode === "A") aCount++;
        else if (stCode === "S") sCount++;
        else if (stCode === "I") iCount++;
        const cls = stCode === "A" ? "badge-red" : stCode === "S" ? "badge-amber" : stCode === "I" ? "badge-blue" : "badge-green";
        const lbl = stCode === "A" ? "Alpa" : stCode === "S" ? "Sakit" : stCode === "I" ? "Izin" : "Hadir";
        return `
          <div class="checklist-row" data-ridx="${idx}" style="justify-content:space-between;">
            <span style="font-size:12.5px; font-weight:700;">${idx + 1}. ${U.escapeHtml(st.namaMurid)}</span>
            <span class="badge ${cls}">${lbl}</span>
          </div>
        `;
      }).join("");

      const presentCount = Math.max(0, currentRoster.length - aCount - sCount - iCount);
      presentInput.value = String(presentCount);
      attBadge.textContent = `H:${presentCount} | A:${aCount} S:${sCount} I:${iCount}`;

      rosterWrap.querySelectorAll("[data-ridx]").forEach((rowEl) => {
        rowEl.addEventListener("click", () => {
          const st = currentRoster[Number(rowEl.getAttribute("data-ridx"))];
          if (!st) return;
          const k = st.namaMurid.toLowerCase();
          const cur = statusMap.get(k) || "H";
          const next = cur === "H" ? "A" : cur === "A" ? "S" : cur === "S" ? "I" : "H";
          if (next === "H") statusMap.delete(k);
          else statusMap.set(k, next);
          refreshRosterUi();
        });
      });
    }

    refreshRosterUi();
    classInput.addEventListener("change", refreshRosterUi);
    classInput.addEventListener("blur", refreshRosterUi);

    modal.querySelector("#btn-jform-close").addEventListener("click", () => modal._close());
    modal.querySelector("#btn-jform-cancel").addEventListener("click", () => modal._close());

    modal.querySelector("#journal-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const dateIso = String(fd.get("dateIso") || U.todayIso()).trim();
      const parts = dateIso.split("-");
      const yr = parseInt(parts[0], 10) || U.currentYear();
      const mo = parseInt(parts[1], 10) || U.currentMonth();
      const monthKey = U.buildMonthTabKey(mo, yr);

      const alphaNames = [];
      const sickNames = [];
      const permitNames = [];
      currentRoster.forEach((st) => {
        const code = statusMap.get(st.namaMurid.toLowerCase());
        if (code === "A") alphaNames.push(st.namaMurid);
        else if (code === "S") sickNames.push(st.namaMurid);
        else if (code === "I") permitNames.push(st.namaMurid);
      });

      const presentCount = Math.max(0, parseInt(fd.get("presentCount"), 10) || 0);
      const aCount = alphaNames.length;
      const sCount = sickNames.length;
      const iCount = permitNames.length;
      const attendanceSummary = `Hadir: ${presentCount} | A:${aCount} S:${sCount} I:${iCount}`;
      const absentDetails = U.formatAbsentDetails(alphaNames, sickNames, permitNames);

      const entry = {
        id: (editItem && editItem.id) || ("j_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6)),
        dateIso: dateIso,
        dateFormatted: U.formatIsoToIndonesian(dateIso),
        monthKey: monthKey,
        monthNumber: mo,
        yearNumber: yr,
        subject: String(fd.get("subject") || "").trim(),
        className: String(fd.get("className") || "").trim(),
        teachingHours: String(fd.get("teachingHours") || "-").trim(),
        roomName: String(fd.get("roomName") || "-").trim(),
        material: String(fd.get("material") || "").trim(),
        presentCount: presentCount,
        alphaCount: aCount,
        sickCount: sCount,
        permitCount: iCount,
        attendanceSummary: attendanceSummary,
        absentDetails: absentDetails
      };

      const prevList = (ctx.state.journals || []).slice();
      const oldMonthKey = editItem ? editItem.monthKey : null;
      const idx = prevList.findIndex((x) => x.id === entry.id);
      if (idx >= 0) prevList[idx] = entry;
      else prevList.unshift(entry);
      prevList.sort((a, b) => String(b.dateIso || "").localeCompare(String(a.dateIso || "")));

      ctx.state.journals = prevList;
      ctx.state.activeMonth = mo;
      ctx.state.activeYear = yr;
      global.JurnalStore.saveJournals(profile.email, prevList);

      modal._close();
      ctx.render();

      U.showLoading("Menyimpan Jurnal...", `Menyinkronkan periode ${monthKey}...`);
      try {
        const monthEntries = prevList.filter((x) => x.monthKey === monthKey);
        await global.JurnalApi.syncMonthJournals(profile, monthKey, monthEntries);
        if (oldMonthKey && oldMonthKey !== monthKey) {
          const oldEntries = prevList.filter((x) => x.monthKey === oldMonthKey);
          await global.JurnalApi.syncMonthJournals(profile, oldMonthKey, oldEntries);
        }
        U.showToast("Jurnal mengajar berhasil disimpan & disinkronkan.", "success");
      } catch (err) {
        U.showToast("Tersimpan lokal. Sinkronisasi tertunda: " + (err.message || "cek koneksi"), "warn");
      } finally {
        U.hideLoading();
      }
    });
  }

  function renderJournalView(rootEl, ctx) {
    const U = global.JurnalUtils;
    const profile = ctx.state.profile || {};
    const activeMonthKey = U.buildMonthTabKey(ctx.state.activeMonth, ctx.state.activeYear);
    const list = (ctx.state.journals || []).filter((j) => j.monthKey === activeMonthKey);

    rootEl.innerHTML = `
      <header class="top-header">
        <div class="header-brand">
          <button type="button" class="icon-btn" id="btn-j-back">${U.ICONS.back}</button>
          <div>
            <div class="brand-title">Jurnal Mengajar</div>
            <div class="brand-sub">${U.escapeHtml(activeMonthKey)} • ${list.length} Catatan</div>
          </div>
        </div>
        <div class="header-actions">
          <button type="button" class="icon-btn" id="btn-j-pdf" title="Unduh PDF Bulanan">${U.ICONS.download}</button>
          <button type="button" class="icon-btn" id="btn-j-add" title="Tambah Jurnal">${U.ICONS.plus}</button>
        </div>
      </header>

      <main class="page-body">
        <div class="card-subtle form-row">
          <div class="field" style="margin:0;">
            <label class="field-label">Bulan</label>
            <select class="select" id="sel-j-month">
              ${U.MONTHS_ID.map((m, i) => `<option value="${i + 1}" ${ctx.state.activeMonth === i + 1 ? "selected" : ""}>${m}</option>`).join("")}
            </select>
          </div>
          <div class="field" style="margin:0;">
            <label class="field-label">Tahun</label>
            <input type="number" class="input" id="inp-j-year" value="${ctx.state.activeYear}" min="2020" max="2040" />
          </div>
        </div>

        <div class="row-gap">
          <button type="button" class="btn btn-primary" style="flex:1;" id="btn-j-add-main">${U.ICONS.plus} Tambah Jurnal</button>
          <button type="button" class="btn btn-blue" id="btn-j-pdf-main">${U.ICONS.download} PDF Bulanan</button>
        </div>

        ${
          list.length
            ? list.map((j) => `
                <div class="card">
                  <div class="row-between" style="margin-bottom:6px;">
                    <span class="badge badge-blue">${U.escapeHtml(j.className)} • Jam ${U.escapeHtml(j.teachingHours || "-")}</span>
                    <span style="font-size:11.5px; color:var(--text-secondary);">${U.escapeHtml(j.dateFormatted || j.dateIso)}</span>
                  </div>
                  <div style="font-size:14px; font-weight:800;">${U.escapeHtml(j.subject)}</div>
                  <div style="font-size:12.5px; color:var(--text-secondary); margin:4px 0;">${U.escapeHtml(j.material)}</div>
                  <div style="font-size:11.5px; color:var(--text-muted);">
                    Ruang: ${U.escapeHtml(j.roomName || "-")} • ${U.escapeHtml(j.attendanceSummary || "")}
                  </div>
                  ${
                    j.absentDetails && !j.absentDetails.toLowerCase().includes("nihil")
                      ? `<div style="font-size:11.5px; color:var(--amber-ink); margin-top:4px;">${U.escapeHtml(j.absentDetails)}</div>`
                      : ""
                  }
                  <div class="row-gap" style="margin-top:10px;">
                    <button type="button" class="btn btn-sm" style="flex:1;" data-jedit="${U.escapeHtml(j.id)}">${U.ICONS.edit} Edit</button>
                    <button type="button" class="btn btn-sm btn-danger" data-jdel="${U.escapeHtml(j.id)}">${U.ICONS.trash} Hapus</button>
                  </div>
                </div>
              `).join("")
            : `<div class="card" style="text-align:center; padding:26px 16px; color:var(--text-secondary);">
                 Belum ada jurnal mengajar pada periode <strong>${U.escapeHtml(activeMonthKey)}</strong>.
               </div>`
        }
      </main>
    `;

    rootEl.querySelector("#btn-j-back").addEventListener("click", () => ctx.navigate("dashboard"));
    rootEl.querySelector("#btn-j-add").addEventListener("click", () => openJournalFormModal(ctx, null, null));
    rootEl.querySelector("#btn-j-add-main").addEventListener("click", () => openJournalFormModal(ctx, null, null));
    const exportPdf = () => global.JurnalPdfExporter.previewJournalPdf(profile, activeMonthKey, list);
    rootEl.querySelector("#btn-j-pdf").addEventListener("click", exportPdf);
    rootEl.querySelector("#btn-j-pdf-main").addEventListener("click", exportPdf);

    rootEl.querySelector("#sel-j-month").addEventListener("change", (e) => {
      ctx.state.activeMonth = parseInt(e.target.value, 10) || U.currentMonth();
      ctx.render();
    });
    rootEl.querySelector("#inp-j-year").addEventListener("change", (e) => {
      ctx.state.activeYear = parseInt(e.target.value, 10) || U.currentYear();
      ctx.render();
    });

    rootEl.querySelectorAll("[data-jedit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = list.find((x) => x.id === btn.getAttribute("data-jedit"));
        if (target) openJournalFormModal(ctx, target, null);
      });
    });

    rootEl.querySelectorAll("[data-jdel]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.getAttribute("data-jdel");
        if (!window.confirm("Hapus catatan jurnal ini?")) return;
        const nextList = (ctx.state.journals || []).filter((x) => x.id !== id);
        ctx.state.journals = nextList;
        global.JurnalStore.saveJournals(profile.email, nextList);
        ctx.render();
        U.showLoading("Menghapus Jurnal...", "Memperbarui data bulanan...");
        try {
          const monthEntries = nextList.filter((x) => x.monthKey === activeMonthKey);
          await global.JurnalApi.syncMonthJournals(profile, activeMonthKey, monthEntries);
          U.showToast("Jurnal dihapus & disinkronkan.", "success");
        } catch (err) {
          U.showToast("Dihapus lokal. Sinkronisasi gagal: " + err.message, "warn");
        } finally {
          U.hideLoading();
        }
      });
    });
  }

  global.JurnalViewJournal = {
    render: renderJournalView,
    openJournalFormModal: openJournalFormModal
  };
})(typeof window !== "undefined" ? window : globalThis);
