/* Modul Jadwal Mengajar KBM (Siklus 1 & 2, CRUD, dan Tabel Shortcut Jadwal Berwarna per Kelas) */
(function (global) {
  "use strict";

  const CLASS_COLORS = [
    "#1E40AF", "#0F766E", "#6D28D9", "#B45309", "#BE123C",
    "#0369A1", "#15803D", "#7E22CE", "#C2410C", "#4338CA"
  ];

  function colorForClass(cls) {
    const s = String(cls || "");
    let hash = 0;
    for (let i = 0; i < s.length; i++) hash = (hash * 31 + s.charCodeAt(i)) >>> 0;
    return CLASS_COLORS[hash % CLASS_COLORS.length];
  }

  function openSessionFormModal(ctx, editIdx, defaultCycle) {
    const U = global.JurnalUtils;
    const profile = ctx.state.profile || {};
    const existing = editIdx != null ? ctx.state.schedule[editIdx] : null;
    const classes = (ctx.state.students && ctx.state.students.classes) || [];
    const subjects = profile.subjects || [];

    const modal = U.openModal(`
      <div class="modal-header">
        <div class="modal-title">${existing ? "Edit Jadwal KBM" : "Tambah Jadwal KBM"}</div>
        <button type="button" class="icon-btn" id="btn-sform-close">${U.ICONS.close}</button>
      </div>
      <form id="schedule-form" class="modal-body">
        <div class="form-row">
          <div class="field">
            <label class="field-label">Siklus</label>
            <select class="select" name="cycleNumber">
              <option value="1" ${(existing ? existing.cycleNumber : defaultCycle) === 1 ? "selected" : ""}>Siklus 1</option>
              <option value="2" ${(existing ? existing.cycleNumber : defaultCycle) === 2 ? "selected" : ""}>Siklus 2</option>
            </select>
          </div>
          <div class="field">
            <label class="field-label">Hari *</label>
            <select class="select" name="day">
              ${U.SCHEDULE_DAYS.map((d) => `<option value="${d}" ${(existing ? existing.day : "SENIN").toUpperCase() === d ? "selected" : ""}>${d}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="field">
            <label class="field-label">Jam Mulai *</label>
            <input type="number" min="1" max="12" class="input" name="startJam" value="${existing ? existing.startJam : 1}" required />
          </div>
          <div class="field">
            <label class="field-label">Jam Selesai *</label>
            <input type="number" min="1" max="12" class="input" name="endJam" value="${existing ? existing.endJam : 2}" required />
          </div>
        </div>
        <div class="form-row">
          <div class="field">
            <label class="field-label">Kelas *</label>
            <input class="input" name="className" list="dl-sch-classes" value="${U.escapeHtml(existing ? existing.className : "")}" required placeholder="Contoh: X TKJ 1" />
            <datalist id="dl-sch-classes">${classes.map((c) => `<option value="${U.escapeHtml(c)}"></option>`).join("")}</datalist>
          </div>
          <div class="field">
            <label class="field-label">Ruang / Lab</label>
            <input class="input" name="roomName" value="${U.escapeHtml(existing ? existing.roomName : "-")}" />
          </div>
        </div>
        <div class="field">
          <label class="field-label">Mata Pelajaran *</label>
          <input class="input" name="subjectName" list="dl-sch-subj" value="${U.escapeHtml(existing ? (existing.subjectName || existing.sourceLabel || "") : (subjects[0] || ""))}" required />
          <datalist id="dl-sch-subj">${subjects.map((s) => `<option value="${U.escapeHtml(s)}"></option>`).join("")}</datalist>
        </div>
        <div class="field">
          <label class="field-label">Kode Guru (opsional)</label>
          <input class="input" name="teacherCode" value="${U.escapeHtml(existing ? (existing.teacherCode || "") : "")}" />
        </div>
        <div style="display:flex; gap:8px;">
          <button type="button" class="btn" id="btn-sform-cancel">Batal</button>
          <button type="submit" class="btn btn-primary" style="flex:1;">Simpan Jadwal</button>
        </div>
      </form>
    `);
    if (!modal) return;
    modal.querySelector("#btn-sform-close").addEventListener("click", () => modal._close());
    modal.querySelector("#btn-sform-cancel").addEventListener("click", () => modal._close());

    modal.querySelector("#schedule-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const day = String(fd.get("day") || "SENIN").toUpperCase();
      const startJam = Math.max(1, parseInt(fd.get("startJam"), 10) || 1);
      const endJam = Math.max(startJam, parseInt(fd.get("endJam"), 10) || startJam);
      const subj = String(fd.get("subjectName") || "").trim();
      const session = {
        cycleNumber: parseInt(fd.get("cycleNumber"), 10) === 2 ? 2 : 1,
        day: day,
        startJam: startJam,
        endJam: endJam,
        waktuRange: U.defaultWaktuRangeForKbm(day, startJam, endJam),
        className: String(fd.get("className") || "").trim(),
        roomName: String(fd.get("roomName") || "-").trim(),
        teacherCode: String(fd.get("teacherCode") || "").trim(),
        subjectName: subj,
        sourceLabel: subj
      };

      const list = (ctx.state.schedule || []).slice();
      if (editIdx != null) list[editIdx] = session;
      else list.push(session);
      ctx.state.schedule = list;
      global.JurnalStore.saveSchedule(profile.email, list);
      modal._close();
      ctx.render();

      U.showLoading("Menyimpan Jadwal...", "Menyinkronkan Jadwal KBM...");
      try {
        await global.JurnalApi.syncTeacherSchedule(profile, list, list.length === 0);
        U.showToast("Jadwal mengajar tersimpan & tersinkron.", "success");
      } catch (err) {
        U.showToast("Jadwal tersimpan lokal: " + err.message, "warn");
      } finally {
        U.hideLoading();
      }
    });
  }

  let activeTab = "list";
  let activeCycle = 1;

  function renderScheduleView(rootEl, ctx, params) {
    const U = global.JurnalUtils;
    const profile = ctx.state.profile || {};
    if (params && params.initialTab) activeTab = params.initialTab;
    const all = ctx.state.schedule || [];
    const filtered = all
      .map((s, idx) => ({ s, idx }))
      .filter((x) => Number(x.s.cycleNumber || 1) === activeCycle)
      .sort((a, b) => {
        const da = U.SCHEDULE_DAYS.indexOf(String(a.s.day || "").toUpperCase());
        const db = U.SCHEDULE_DAYS.indexOf(String(b.s.day || "").toUpperCase());
        return da !== db ? da - db : (a.s.startJam || 0) - (b.s.startJam || 0);
      });

    const shortcutHtml = () => {
      const maxJam = Math.max(10, ...filtered.map((x) => Number(x.s.endJam || 1)));
      const rows = [];
      for (let jam = 1; jam <= maxJam; jam++) {
        const cols = U.SCHEDULE_DAYS.slice(0, 5).map((day) => {
          const hit = filtered.find(
            (x) => String(x.s.day || "").toUpperCase() === day && jam >= x.s.startJam && jam <= x.s.endJam
          );
          if (!hit) return `<td style="color:var(--text-muted);">-</td>`;
          const bg = colorForClass(hit.s.className);
          return `<td data-shortcut-idx="${hit.idx}" style="background:${bg}; color:#FFF; font-weight:800; cursor:pointer;">
            <div>${U.escapeHtml(hit.s.className)}</div>
            <div style="font-size:9.5px; opacity:0.9;">${U.escapeHtml(hit.s.roomName || "")}</div>
          </td>`;
        }).join("");
        rows.push(`<tr><td style="font-weight:800;">${jam}</td>${cols}</tr>`);
      }
      return `
        <div style="font-size:11.5px; color:var(--text-secondary); margin-bottom:6px;">
          Ketuk sel kelas berwarna untuk langsung membuat <strong>Jurnal Mengajar</strong> sesuai sesi tersebut.
        </div>
        <div class="schedule-table-wrap">
          <table class="schedule-table">
            <thead><tr><th>Jam</th><th>SENIN</th><th>SELASA</th><th>RABU</th><th>KAMIS</th><th>JUMAT</th></tr></thead>
            <tbody>${rows.join("")}</tbody>
          </table>
        </div>
      `;
    };

    rootEl.innerHTML = `
      <header class="top-header">
        <div class="header-brand">
          <button type="button" class="icon-btn" id="btn-sch-back">${U.ICONS.back}</button>
          <div>
            <div class="brand-title">Jadwal Mengajar</div>
            <div class="brand-sub">${all.length} Total Sesi (Siklus 1 &amp; 2)</div>
          </div>
        </div>
        <div class="header-actions">
          <button type="button" class="icon-btn" id="btn-sch-add">${U.ICONS.plus}</button>
        </div>
      </header>

      <main class="page-body">
        <div class="tabs-bar">
          <button type="button" class="tab-btn ${activeTab === "list" ? "active" : ""}" id="tab-sch-list">Daftar Sesi</button>
          <button type="button" class="tab-btn ${activeTab === "shortcut" ? "active" : ""}" id="tab-sch-short">Tabel Shortcut</button>
        </div>

        <div class="row-between">
          <div class="row-gap">
            <button type="button" class="chip ${activeCycle === 1 ? "active" : ""}" id="chip-cyc-1">Siklus 1</button>
            <button type="button" class="chip ${activeCycle === 2 ? "active" : ""}" id="chip-cyc-2">Siklus 2</button>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-sch-add-2">${U.ICONS.plus} Tambah</button>
        </div>

        ${
          activeTab === "shortcut"
            ? shortcutHtml()
            : filtered.length
              ? filtered.map(({ s, idx }) => `
                  <div class="card">
                    <div class="row-between" style="margin-bottom:5px;">
                      <span class="badge badge-blue">${U.escapeHtml(s.day)} • Jam ${s.startJam}-${s.endJam}</span>
                      <span style="font-size:11px; color:var(--text-secondary);">${U.escapeHtml(s.waktuRange || "-")}</span>
                    </div>
                    <div style="font-size:14.5px; font-weight:800;">${U.escapeHtml(s.className)} — ${U.escapeHtml(s.subjectName || s.sourceLabel || "-")}</div>
                    <div style="font-size:11.5px; color:var(--text-secondary); margin-top:2px;">
                      Ruang: ${U.escapeHtml(s.roomName || "-")} ${s.teacherCode ? `• Kode: ${U.escapeHtml(s.teacherCode)}` : ""}
                    </div>
                    <div class="row-gap" style="margin-top:10px;">
                      <button type="button" class="btn btn-primary btn-sm" style="flex:1;" data-sch-jurnal="${idx}">+ Isi Jurnal</button>
                      <button type="button" class="btn btn-sm" data-sch-edit="${idx}">${U.ICONS.edit}</button>
                      <button type="button" class="btn btn-sm btn-danger" data-sch-del="${idx}">${U.ICONS.trash}</button>
                    </div>
                  </div>
                `).join("")
              : `<div class="card" style="text-align:center; padding:24px; color:var(--text-secondary);">
                   Belum ada jadwal mengajar untuk Siklus ${activeCycle}.
                 </div>`
        }
      </main>
    `;

    rootEl.querySelector("#btn-sch-back").addEventListener("click", () => ctx.navigate("dashboard"));
    rootEl.querySelector("#btn-sch-add").addEventListener("click", () => openSessionFormModal(ctx, null, activeCycle));
    rootEl.querySelector("#btn-sch-add-2").addEventListener("click", () => openSessionFormModal(ctx, null, activeCycle));
    rootEl.querySelector("#tab-sch-list").addEventListener("click", () => { activeTab = "list"; ctx.render(); });
    rootEl.querySelector("#tab-sch-short").addEventListener("click", () => { activeTab = "shortcut"; ctx.render(); });
    rootEl.querySelector("#chip-cyc-1").addEventListener("click", () => { activeCycle = 1; ctx.render(); });
    rootEl.querySelector("#chip-cyc-2").addEventListener("click", () => { activeCycle = 2; ctx.render(); });

    rootEl.querySelectorAll("[data-shortcut-idx]").forEach((td) => {
      td.addEventListener("click", () => {
        const s = all[Number(td.getAttribute("data-shortcut-idx"))];
        if (s) global.JurnalViewJournal.openJournalFormModal(ctx, null, s);
      });
    });
    rootEl.querySelectorAll("[data-sch-jurnal]").forEach((b) => {
      b.addEventListener("click", () => {
        const s = all[Number(b.getAttribute("data-sch-jurnal"))];
        if (s) global.JurnalViewJournal.openJournalFormModal(ctx, null, s);
      });
    });
    rootEl.querySelectorAll("[data-sch-edit]").forEach((b) => {
      b.addEventListener("click", () => openSessionFormModal(ctx, Number(b.getAttribute("data-sch-edit")), activeCycle));
    });
    rootEl.querySelectorAll("[data-sch-del]").forEach((b) => {
      b.addEventListener("click", async () => {
        const idx = Number(b.getAttribute("data-sch-del"));
        if (!window.confirm("Hapus sesi jadwal ini?")) return;
        const next = all.filter((_, i) => i !== idx);
        ctx.state.schedule = next;
        global.JurnalStore.saveSchedule(profile.email, next);
        ctx.render();
        U.showLoading("Menyimpan Jadwal...", "Memperbarui jadwal...");
        try {
          await global.JurnalApi.syncTeacherSchedule(profile, next, next.length === 0);
          U.showToast("Sesi jadwal dihapus.", "success");
        } catch (err) {
          U.showToast("Dihapus lokal: " + err.message, "warn");
        } finally {
          U.hideLoading();
        }
      });
    });
  }

  global.JurnalViewSchedule = {
    render: renderScheduleView
  };
})(typeof window !== "undefined" ? window : globalThis);
