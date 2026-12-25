/* Modul Catatan Penilaian: Tab 1 Daftar Penilaian + Input Nilai Cepat + XLSX/PDF | Tab 2 Rekap Tanggungan + WA */
(function (global) {
  "use strict";

  let activeTab = "daftar";
  let filterClass = "";
  let filterMapel = "";
  let rekapMode = "saya"; // "saya" | "binaan"
  let rekapItems = [];
  let isLoadingRekap = false;

  function getScheduleClassesOnly(ctx) {
    const map = new Map();
    (ctx.state.schedule || []).forEach((s) => {
      const k = global.JurnalUtils.normalizeClassKey(s.className);
      if (k && !map.has(k)) map.set(k, String(s.className).trim());
    });
    return Array.from(map.values()).sort();
  }

  function getGuidedClasses(ctx) {
    const set = new Map();
    (ctx.state.guruWali || []).forEach((r) => {
      (r.guidedStudents || []).forEach((st) => {
        const k = global.JurnalUtils.normalizeClassKey(st.kelas);
        if (k && !set.has(k)) set.set(k, String(st.kelas).trim());
      });
    });
    (ctx.state.waliKelas || []).forEach((r) => {
      const k = global.JurnalUtils.normalizeClassKey(r.className);
      if (k && !set.has(k)) set.set(k, String(r.className).trim());
    });
    return Array.from(set.values()).sort();
  }

  function mergeClassRosterWithDetails(ctx, penilaian, serverDetails) {
    const U = global.JurnalUtils;
    const classKey = U.normalizeClassKey(penilaian.kelas);
    const roster = ((ctx.state.students && ctx.state.students.students) || []).filter(
      (s) => U.normalizeClassKey(s.kelas) === classKey
    );

    const byKey = new Map();
    const keyOf = (nis, nama) => {
      const n = String(nis || "").trim().toLowerCase();
      return n ? `nis:${n}` : `nama:${String(nama || "").trim().toLowerCase().replace(/\s+/g, " ")}`;
    };

    (serverDetails || []).forEach((d) => {
      byKey.set(keyOf(d.nis_siswa, d.nama_siswa), d);
    });

    const merged = [];
    const seen = new Set();

    roster.forEach((st) => {
      const k = keyOf(st.noInduk, st.namaMurid);
      seen.add(k);
      const hit = byKey.get(k) || byKey.get(`nama:${String(st.namaMurid || "").trim().toLowerCase().replace(/\s+/g, " ")}`);
      merged.push({
        nis_siswa: st.noInduk || (hit && hit.nis_siswa) || "",
        nama_siswa: st.namaMurid || (hit && hit.nama_siswa) || "",
        kelas: st.kelas || penilaian.kelas,
        nilai: hit && hit.nilai !== "" && hit.nilai != null ? String(hit.nilai) : "",
        status: (hit && hit.status) || "Belum",
        catatan: (hit && hit.catatan) || ""
      });
    });

    (serverDetails || []).forEach((d) => {
      const k = keyOf(d.nis_siswa, d.nama_siswa);
      if (!seen.has(k)) {
        seen.add(k);
        merged.push({
          nis_siswa: d.nis_siswa || "",
          nama_siswa: d.nama_siswa || "",
          kelas: d.kelas || penilaian.kelas,
          nilai: d.nilai !== "" && d.nilai != null ? String(d.nilai) : "",
          status: d.status || "Belum",
          catatan: d.catatan || ""
        });
      }
    });

    return merged;
  }

  function computeSummary(rows) {
    let tuntas = 0;
    let remedial = 0;
    let belum = 0;
    let sum = 0;
    let cnt = 0;
    (rows || []).forEach((r) => {
      if (r.status === "Tuntas") tuntas++;
      else if (r.status === "Remedial") remedial++;
      else belum++;
      const n = global.JurnalUtils.parseNilaiInput(r.nilai);
      if (n !== null && !Number.isNaN(n)) {
        sum += n;
        cnt++;
      }
    });
    return {
      tuntas: tuntas,
      remedial: remedial,
      belum: belum,
      avgText: cnt > 0 ? (Math.round((sum / cnt) * 10) / 10).toString() : "-"
    };
  }

  function openAddPenilaianModal(ctx) {
    const U = global.JurnalUtils;
    const profile = ctx.state.profile || {};
    const scheduleClasses = getScheduleClassesOnly(ctx);
    const subjects = profile.subjects || [];

    const classFieldHtml = scheduleClasses.length
      ? `<select class="select" name="kelas" required>
           ${scheduleClasses.map((c) => `<option value="${U.escapeHtml(c)}">${U.escapeHtml(c)}</option>`).join("")}
         </select>`
      : `<div class="card-subtle" style="background:var(--amber-bg); border-color:var(--amber-border); color:var(--amber-ink); font-size:12px;">
           Belum ada kelas di <strong>Jadwal Mengajar</strong>. Silakan tambahkan jadwal kelas yang Anda ampu terlebih dahulu di menu <strong>Jadwal Mengajar</strong>.
         </div>`;

    const modal = U.openModal(`
      <div class="modal-header">
        <div class="modal-title">Tambah Penilaian Baru</div>
        <button type="button" class="icon-btn" id="btn-padd-close">${U.ICONS.close}</button>
      </div>
      <form id="penilaian-add-form" class="modal-body">
        <div class="field">
          <label class="field-label">Kelas yang Diampu (dari Jadwal Mengajar) *</label>
          ${classFieldHtml}
        </div>
        <div class="field">
          <label class="field-label">Mata Pelajaran *</label>
          <input class="input" name="mapel" list="dl-pen-mapel" value="${U.escapeHtml(subjects[0] || "")}" required />
          <datalist id="dl-pen-mapel">${subjects.map((s) => `<option value="${U.escapeHtml(s)}"></option>`).join("")}</datalist>
        </div>
        <div class="field">
          <label class="field-label">Judul Penilaian *</label>
          <input class="input" name="judul" required placeholder="Contoh: Tugas 1 / UH Bab 2 / Praktik 1" />
        </div>
        <div class="form-row">
          <div class="field">
            <label class="field-label">Jenis</label>
            <select class="select" name="jenis">
              <option value="Tugas">Tugas</option>
              <option value="Praktik">Praktik</option>
              <option value="Ulangan">Ulangan</option>
            </select>
          </div>
          <div class="field">
            <label class="field-label">KKTP / KKM</label>
            <input type="number" min="0" max="100" class="input" name="kkm" value="75" required />
          </div>
        </div>
        <div class="field">
          <label class="field-label">Tanggal</label>
          <input type="date" class="input" name="tanggal" value="${U.todayIso()}" required />
        </div>
        <div style="display:flex; gap:8px;">
          <button type="button" class="btn" id="btn-padd-cancel">Batal</button>
          <button type="submit" class="btn btn-primary" style="flex:1;" ${scheduleClasses.length ? "" : "disabled"}>Buat &amp; Input Nilai</button>
        </div>
      </form>
    `);
    if (!modal) return;
    modal.querySelector("#btn-padd-close").addEventListener("click", () => modal._close());
    modal.querySelector("#btn-padd-cancel").addEventListener("click", () => modal._close());

    modal.querySelector("#penilaian-add-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!scheduleClasses.length) return;
      const fd = new FormData(e.target);
      const kkmVal = Math.max(0, Math.min(100, parseInt(fd.get("kkm"), 10) || 75));
      const payload = {
        id_guru: profile.email,
        nama_guru: profile.fullNameWithTitle,
        kelas: String(fd.get("kelas") || "").trim(),
        mapel: String(fd.get("mapel") || "").trim(),
        judul: String(fd.get("judul") || "").trim(),
        jenis: String(fd.get("jenis") || "Tugas").trim(),
        kkm: kkmVal,
        tanggal: String(fd.get("tanggal") || U.todayIso()).trim()
      };
      modal._close();
      U.showLoading("Menyimpan Penilaian...", "Membuat daftar penilaian baru...");
      try {
        const res = await global.JurnalApi.simpanPenilaian(profile, payload);
        if (!res.success || !res.penilaian) throw new Error(res.message || "Gagal menyimpan penilaian.");
        const created = Object.assign(
          { jumlah_tuntas: 0, jumlah_remedial: 0, jumlah_belum: 0, jumlah_siswa: 0, rata_rata: "" },
          res.penilaian
        );
        ctx.state.penilaianDaftar = [created].concat(ctx.state.penilaianDaftar || []);
        global.JurnalStore.savePenilaianDaftar(profile.email, ctx.state.penilaianDaftar);
        U.hideLoading();
        ctx.render();
        openInputNilaiModal(ctx, created);
      } catch (err) {
        U.hideLoading();
        U.showToast(err.message || "Gagal membuat penilaian.", "error");
      }
    });
  }

  async function loadDetailAndRun(ctx, penilaian, callback) {
    const U = global.JurnalUtils;
    const profile = ctx.state.profile || {};
    U.showLoading("Memuat Nilai Siswa...", `${penilaian.judul} — ${penilaian.kelas}`);
    try {
      const res = await global.JurnalApi.getDetailPenilaian(profile, { idPenilaian: penilaian.id_penilaian });
      const rows = mergeClassRosterWithDetails(ctx, penilaian, (res && res.detail) || []);
      U.hideLoading();
      callback(rows);
    } catch (err) {
      U.hideLoading();
      U.showToast(err.message || "Gagal memuat detail nilai siswa.", "error");
    }
  }

  function openInputNilaiModal(ctx, penilaian) {
    loadDetailAndRun(ctx, penilaian, (rows) => {
      const U = global.JurnalUtils;
      const profile = ctx.state.profile || {};
      const kkm = Number(penilaian.kkm) || 75;

      const modal = U.openModal(
        `
          <div class="modal-header">
            <div style="min-width:0;">
              <div class="modal-title">${U.escapeHtml(penilaian.judul)}</div>
              <div style="font-size:11px; color:var(--text-secondary);">
                ${U.escapeHtml(penilaian.kelas)} • ${U.escapeHtml(penilaian.mapel || "-")} • KKM ${kkm}
              </div>
            </div>
            <button type="button" class="icon-btn" id="btn-in-close">${U.ICONS.close}</button>
          </div>
          <div class="modal-body" id="in-body"></div>
          <div class="modal-footer">
            <button type="button" class="btn btn-sm" id="btn-in-xlsx">${U.ICONS.download} .XLSX</button>
            <button type="button" class="btn btn-sm btn-blue" id="btn-in-pdf">${U.ICONS.download} .PDF</button>
            <button type="button" class="btn btn-primary" style="flex:1;" id="btn-in-save">Simpan Nilai</button>
          </div>
        `,
        { fullscreen: true }
      );
      if (!modal) return;

      const bodyEl = modal.querySelector("#in-body");

      function renderRows() {
        const sum = computeSummary(rows);
        bodyEl.innerHTML = `
          <div class="stats-grid-4" style="margin-bottom:10px;">
            <div class="stat-box"><div class="stat-num" style="color:var(--green-ink);">${sum.tuntas}</div><div class="stat-lbl">Tuntas</div></div>
            <div class="stat-box"><div class="stat-num" style="color:var(--amber-ink);">${sum.remedial}</div><div class="stat-lbl">Remedial</div></div>
            <div class="stat-box"><div class="stat-num" style="color:var(--red-ink);">${sum.belum}</div><div class="stat-lbl">Belum</div></div>
            <div class="stat-box"><div class="stat-num">${U.escapeHtml(sum.avgText)}</div><div class="stat-lbl">Rata-rata</div></div>
          </div>
          <div class="row-between" style="margin-bottom:10px;">
            <span style="font-size:11.5px; color:var(--text-secondary);">${rows.length} Siswa</span>
            <button type="button" class="btn btn-sm btn-primary" id="btn-mark-all-tuntas">Tandai Semua Tuntas</button>
          </div>
          <div style="display:flex; flex-direction:column; gap:8px;">
            ${
              rows.length
                ? rows.map((r, i) => `
                    <div class="grade-row" data-grow="${i}">
                      <div class="row-between">
                        <div style="font-size:13px; font-weight:800;">${i + 1}. ${U.escapeHtml(r.nama_siswa)}</div>
                        <button type="button" class="btn btn-sm" data-note-idx="${i}" title="Catatan opsional">
                          ${r.catatan ? "Catatan ✓" : "+ Catatan"}
                        </button>
                      </div>
                      ${r.catatan ? `<div style="font-size:11px; color:var(--amber-ink);">${U.escapeHtml(r.catatan)}</div>` : ""}
                      <div class="grade-controls">
                        <input type="text" inputmode="decimal" class="nilai-input" data-nilai-idx="${i}" value="${U.escapeHtml(r.nilai)}" placeholder="0-100" />
                        <div class="status-pill-group">
                          <button type="button" class="status-tap ${r.status === "Tuntas" ? "active-tuntas" : ""}" data-st-idx="${i}" data-st-val="Tuntas">Tuntas</button>
                          <button type="button" class="status-tap ${r.status === "Remedial" ? "active-remedial" : ""}" data-st-idx="${i}" data-st-val="Remedial">Remedial</button>
                          <button type="button" class="status-tap ${r.status === "Belum" ? "active-belum" : ""}" data-st-idx="${i}" data-st-val="Belum">Belum</button>
                        </div>
                      </div>
                    </div>
                  `).join("")
                : `<div class="card" style="text-align:center; color:var(--text-secondary);">Belum ada daftar siswa untuk kelas ${U.escapeHtml(penilaian.kelas)}.</div>`
            }
          </div>
        `;

        bodyEl.querySelector("#btn-mark-all-tuntas").addEventListener("click", () => {
          rows.forEach((r) => { r.status = "Tuntas"; });
          renderRows();
        });

        bodyEl.querySelectorAll("[data-nilai-idx]").forEach((inp) => {
          inp.addEventListener("input", (ev) => {
            const idx = Number(inp.getAttribute("data-nilai-idx"));
            const val = ev.target.value;
            rows[idx].nilai = val;
            const parsed = U.parseNilaiInput(val);
            if (parsed !== null && !Number.isNaN(parsed)) {
              rows[idx].status = U.statusFromNilai(parsed, kkm);
              const rowEl = bodyEl.querySelector(`[data-grow="${idx}"]`);
              if (rowEl) {
                rowEl.querySelectorAll(".status-tap").forEach((b) => {
                  const st = b.getAttribute("data-st-val");
                  b.className = "status-tap " + (rows[idx].status === st ? `active-${st.toLowerCase()}` : "");
                });
              }
            }
          });
          inp.addEventListener("blur", () => {
            const idx = Number(inp.getAttribute("data-nilai-idx"));
            const parsed = U.parseNilaiInput(rows[idx].nilai);
            if (Number.isNaN(parsed)) {
              U.showToast("Nilai harus berada pada rentang 0 sampai 100.", "error");
              rows[idx].nilai = "";
            }
            renderRows();
          });
        });

        bodyEl.querySelectorAll("[data-st-idx]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const idx = Number(btn.getAttribute("data-st-idx"));
            rows[idx].status = btn.getAttribute("data-st-val");
            renderRows();
          });
        });

        bodyEl.querySelectorAll("[data-note-idx]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const idx = Number(btn.getAttribute("data-note-idx"));
            const nextNote = window.prompt(`Catatan untuk ${rows[idx].nama_siswa} (misal: Sakit, susulan Kamis):`, rows[idx].catatan || "");
            if (nextNote !== null) {
              rows[idx].catatan = nextNote.trim();
              renderRows();
            }
          });
        });
      }

      renderRows();

      modal.querySelector("#btn-in-close").addEventListener("click", () => modal._close());
      modal.querySelector("#btn-in-xlsx").addEventListener("click", () => {
        global.JurnalXlsxExporter.downloadOrShareXlsx(penilaian, rows, computeSummary(rows));
      });
      modal.querySelector("#btn-in-pdf").addEventListener("click", () => {
        global.JurnalPdfExporter.previewPenilaianPdf(profile, penilaian, rows, computeSummary(rows));
      });
      modal.querySelector("#btn-in-save").addEventListener("click", async () => {
        for (let i = 0; i < rows.length; i++) {
          const p = U.parseNilaiInput(rows[i].nilai);
          if (Number.isNaN(p)) {
            U.showToast(`Nilai tidak valid pada siswa ${rows[i].nama_siswa} (wajib 0–100).`, "error");
            return;
          }
        }
        U.showLoading("Menyimpan Nilai...", "Mengirim pembaruan batch ke server...");
        try {
          const payloadItems = rows.map((r) => {
            const n = U.parseNilaiInput(r.nilai);
            return {
              nis_siswa: r.nis_siswa,
              nama_siswa: r.nama_siswa,
              kelas: r.kelas,
              nilai: n === null ? "" : n,
              status: r.status,
              catatan: r.catatan || ""
            };
          });
          await global.JurnalApi.updateDetailPenilaian(profile, penilaian.id_penilaian, payloadItems);
          const sum = computeSummary(rows);
          const updatedDaftar = (ctx.state.penilaianDaftar || []).map((p) =>
            p.id_penilaian === penilaian.id_penilaian
              ? Object.assign({}, p, {
                  jumlah_tuntas: sum.tuntas,
                  jumlah_remedial: sum.remedial,
                  jumlah_belum: sum.belum,
                  jumlah_siswa: rows.length,
                  rata_rata: sum.avgText === "-" ? "" : sum.avgText
                })
              : p
          );
          ctx.state.penilaianDaftar = updatedDaftar;
          global.JurnalStore.savePenilaianDaftar(profile.email, updatedDaftar);
          U.hideLoading();
          U.showToast("Nilai & status siswa berhasil disimpan.", "success");
          modal._close();
          ctx.render();
        } catch (err) {
          U.hideLoading();
          U.showToast(err.message || "Gagal menyimpan nilai siswa.", "error");
        }
      });
    });
  }

  function groupRekapByStudent(items) {
    const groups = new Map();
    (items || []).forEach((it) => {
      const k = `${String(it.kelas || "").trim().toUpperCase()}|${String(it.nama_siswa || "").trim().toLowerCase()}`;
      if (!groups.has(k)) {
        groups.set(k, {
          nama_siswa: it.nama_siswa || "-",
          kelas: it.kelas || "-",
          belum: [],
          remedial: []
        });
      }
      const g = groups.get(k);
      const label = it.judul || it.jenis || "Tugas";
      const mapelTag = it.mapel ? ` [${it.mapel}]` : "";
      if (it.status === "Remedial") {
        const nilaiTxt = it.nilai !== "" && it.nilai != null ? ` (Nilai: ${it.nilai})` : "";
        g.remedial.push(`${label}${mapelTag}${nilaiTxt}`);
      } else {
        g.belum.push(`${label}${mapelTag}`);
      }
    });
    return Array.from(groups.values()).sort((a, b) =>
      `${a.kelas}|${a.nama_siswa}`.localeCompare(`${b.kelas}|${b.nama_siswa}`)
    );
  }

  function buildRekapWhatsappText(groups, headerLabel) {
    const lines = [`*REKAP TANGGUNGAN PENILAIAN SISWA*`, headerLabel ? `_${headerLabel}_` : "", ""];
    groups.forEach((g, idx) => {
      lines.push(`${idx + 1}. *${g.nama_siswa} (${g.kelas})*`);
      const sub = [];
      if (g.belum.length) sub.push(`Belum: ${g.belum.join(", ")}`);
      if (g.remedial.length) sub.push(`Remedial: ${g.remedial.join(", ")}`);
      lines.push(`   ${sub.join(" | ")}`);
    });
    lines.push("", "_Mohon segera melengkapi/remedial kepada guru pengampu. Terima kasih._");
    return lines.filter((x, i) => !(i === 1 && !x)).join("\n");
  }

  async function fetchRekapTanggungan(ctx) {
    const profile = ctx.state.profile || {};
    isLoadingRekap = true;
    ctx.render();
    try {
      const params = { mode: "rekap", mapel: filterMapel };
      if (rekapMode === "binaan") {
        const guided = getGuidedClasses(ctx);
        params.idGuru = "";
        if (filterClass) params.kelas = filterClass;
        else if (guided.length) params.classes = guided;
        else {
          rekapItems = [];
          isLoadingRekap = false;
          ctx.render();
          return;
        }
      } else {
        params.idGuru = profile.email;
        if (filterClass) params.kelas = filterClass;
      }
      const res = await global.JurnalApi.getDetailPenilaian(profile, params);
      rekapItems = (res && res.detail) || [];
    } catch (err) {
      global.JurnalUtils.showToast(err.message || "Gagal memuat rekap tanggungan.", "error");
    } finally {
      isLoadingRekap = false;
      ctx.render();
    }
  }

  function renderPenilaianView(rootEl, ctx) {
    const U = global.JurnalUtils;
    const profile = ctx.state.profile || {};
    const daftar = ctx.state.penilaianDaftar || [];
    const guidedClasses = getGuidedClasses(ctx);
    const allClassFilters = Array.from(
      new Set(
        daftar.map((p) => p.kelas).concat(getScheduleClassesOnly(ctx)).concat(guidedClasses).filter(Boolean)
      )
    ).sort();
    const allMapelFilters = Array.from(new Set(daftar.map((p) => p.mapel).filter(Boolean))).sort();

    const filteredDaftar = daftar.filter((p) => {
      if (filterClass && U.normalizeClassKey(p.kelas) !== U.normalizeClassKey(filterClass)) return false;
      if (filterMapel && String(p.mapel || "").toLowerCase() !== filterMapel.toLowerCase()) return false;
      return true;
    });

    const groupedRekap = groupRekapByStudent(rekapItems);

    rootEl.innerHTML = `
      <header class="top-header">
        <div class="header-brand">
          <button type="button" class="icon-btn" id="btn-pen-back">${U.ICONS.back}</button>
          <div>
            <div class="brand-title">Catatan Penilaian</div>
            <div class="brand-sub">${daftar.length} Penilaian Tercatat</div>
          </div>
        </div>
        <div class="header-actions">
          <button type="button" class="icon-btn" id="btn-pen-refresh">${U.ICONS.refresh}</button>
          <button type="button" class="icon-btn" id="btn-pen-add">${U.ICONS.plus}</button>
        </div>
      </header>

      <main class="page-body">
        <div class="tabs-bar">
          <button type="button" class="tab-btn ${activeTab === "daftar" ? "active" : ""}" id="tab-pen-daftar">Daftar Penilaian</button>
          <button type="button" class="tab-btn ${activeTab === "rekap" ? "active" : ""}" id="tab-pen-rekap">Rekap Tanggungan</button>
        </div>

        <div class="card-subtle form-row">
          <div class="field" style="margin:0;">
            <label class="field-label">Filter Kelas</label>
            <select class="select" id="sel-pen-cls">
              <option value="">Semua Kelas</option>
              ${allClassFilters.map((c) => `<option value="${U.escapeHtml(c)}" ${filterClass === c ? "selected" : ""}>${U.escapeHtml(c)}</option>`).join("")}
            </select>
          </div>
          <div class="field" style="margin:0;">
            <label class="field-label">Filter Mapel</label>
            <select class="select" id="sel-pen-mpl">
              <option value="">Semua Mapel</option>
              ${allMapelFilters.map((m) => `<option value="${U.escapeHtml(m)}" ${filterMapel === m ? "selected" : ""}>${U.escapeHtml(m)}</option>`).join("")}
            </select>
          </div>
        </div>

        ${
          activeTab === "daftar"
            ? `
              <button type="button" class="btn btn-primary btn-block" id="btn-pen-add-main">${U.ICONS.plus} Tambah Penilaian Baru</button>
              ${
                filteredDaftar.length
                  ? filteredDaftar.map((p) => `
                      <div class="card">
                        <div class="row-between" style="margin-bottom:5px;">
                          <span class="badge badge-blue">${U.escapeHtml(p.jenis || "Tugas")} • ${U.escapeHtml(p.kelas)}</span>
                          <span style="font-size:11px; color:var(--text-secondary);">KKM ${p.kkm || 75} • ${U.escapeHtml(p.tanggal || "-")}</span>
                        </div>
                        <div style="font-size:15px; font-weight:800;">${U.escapeHtml(p.judul)}</div>
                        <div style="font-size:12px; color:var(--text-secondary); margin-bottom:8px;">${U.escapeHtml(p.mapel || "-")}</div>
                        <div class="wrap-chips" style="margin-bottom:10px;">
                          <span class="badge badge-green">Tuntas: ${p.jumlah_tuntas || 0}</span>
                          <span class="badge badge-amber">Remedial: ${p.jumlah_remedial || 0}</span>
                          <span class="badge badge-red">Belum: ${p.jumlah_belum || 0}</span>
                          <span class="badge">Rata-rata: ${p.rata_rata !== "" && p.rata_rata != null ? p.rata_rata : "-"}</span>
                        </div>
                        <div class="row-gap">
                          <button type="button" class="btn btn-primary btn-sm" style="flex:1;" data-pinput="${U.escapeHtml(p.id_penilaian)}">Input Nilai</button>
                          <button type="button" class="btn btn-sm" data-pxlsx="${U.escapeHtml(p.id_penilaian)}">.XLSX</button>
                          <button type="button" class="btn btn-sm btn-blue" data-ppdf="${U.escapeHtml(p.id_penilaian)}">.PDF</button>
                          <button type="button" class="btn btn-sm btn-danger" data-pdel="${U.escapeHtml(p.id_penilaian)}">${U.ICONS.trash}</button>
                        </div>
                      </div>
                    `).join("")
                  : `<div class="card" style="text-align:center; padding:24px; color:var(--text-secondary);">
                       Belum ada daftar penilaian. Ketuk <strong>Tambah Penilaian Baru</strong> untuk memulai.
                     </div>`
              }
            `
            : `
              ${
                guidedClasses.length
                  ? `<div class="row-gap">
                       <button type="button" class="chip ${rekapMode === "saya" ? "active" : ""}" id="chip-rek-saya">Penilaian Saya</button>
                       <button type="button" class="chip ${rekapMode === "binaan" ? "active" : ""}" id="chip-rek-binaan">Pantauan Binaan (Read-Only)</button>
                     </div>`
                  : ""
              }
              <div class="row-gap">
                <button type="button" class="btn btn-primary" style="flex:1;" id="btn-rek-copy">${U.ICONS.share} Salin / Bagikan WA</button>
                <button type="button" class="btn" id="btn-rek-reload">${U.ICONS.refresh} Muat</button>
              </div>
              ${
                isLoadingRekap
                  ? `<div class="card" style="text-align:center; padding:22px; color:var(--text-secondary);">Memuat rekap tanggungan siswa...</div>`
                  : groupedRekap.length
                    ? groupedRekap.map((g) => `
                        <div class="card-subtle">
                          <div style="font-size:14px; font-weight:800;">${U.escapeHtml(g.nama_siswa)} <span class="badge">${U.escapeHtml(g.kelas)}</span></div>
                          ${g.belum.length ? `<div style="font-size:12px; color:var(--red-ink); margin-top:4px;"><strong>Belum:</strong> ${U.escapeHtml(g.belum.join(", "))}</div>` : ""}
                          ${g.remedial.length ? `<div style="font-size:12px; color:var(--amber-ink); margin-top:3px;"><strong>Remedial:</strong> ${U.escapeHtml(g.remedial.join(", "))}</div>` : ""}
                        </div>
                      `).join("")
                    : `<div class="card" style="text-align:center; padding:24px; color:var(--green-ink);">
                         Semua siswa sudah tuntas (tidak ada tanggungan Belum / Remedial).
                       </div>`
              }
            `
        }
      </main>
    `;

    rootEl.querySelector("#btn-pen-back").addEventListener("click", () => ctx.navigate("dashboard"));
    rootEl.querySelector("#btn-pen-add").addEventListener("click", () => openAddPenilaianModal(ctx));
    const addMain = rootEl.querySelector("#btn-pen-add-main");
    if (addMain) addMain.addEventListener("click", () => openAddPenilaianModal(ctx));

    rootEl.querySelector("#btn-pen-refresh").addEventListener("click", async () => {
      U.showLoading("Memuat Penilaian...", "Menyinkronkan daftar penilaian...");
      try {
        const res = await global.JurnalApi.getDaftarPenilaian(profile, {});
        ctx.state.penilaianDaftar = (res && res.penilaian) || [];
        global.JurnalStore.savePenilaianDaftar(profile.email, ctx.state.penilaianDaftar);
        if (activeTab === "rekap") await fetchRekapTanggungan(ctx);
      } catch (err) {
        U.showToast(err.message || "Gagal memuat penilaian.", "error");
      } finally {
        U.hideLoading();
        ctx.render();
      }
    });

    rootEl.querySelector("#tab-pen-daftar").addEventListener("click", () => {
      activeTab = "daftar";
      ctx.render();
    });
    rootEl.querySelector("#tab-pen-rekap").addEventListener("click", () => {
      activeTab = "rekap";
      fetchRekapTanggungan(ctx);
    });

    rootEl.querySelector("#sel-pen-cls").addEventListener("change", (e) => {
      filterClass = e.target.value;
      if (activeTab === "rekap") fetchRekapTanggungan(ctx);
      else ctx.render();
    });
    rootEl.querySelector("#sel-pen-mpl").addEventListener("change", (e) => {
      filterMapel = e.target.value;
      if (activeTab === "rekap") fetchRekapTanggungan(ctx);
      else ctx.render();
    });

    rootEl.querySelectorAll("[data-pinput]").forEach((b) => {
      b.addEventListener("click", () => {
        const p = daftar.find((x) => x.id_penilaian === b.getAttribute("data-pinput"));
        if (p) openInputNilaiModal(ctx, p);
      });
    });
    rootEl.querySelectorAll("[data-pxlsx]").forEach((b) => {
      b.addEventListener("click", () => {
        const p = daftar.find((x) => x.id_penilaian === b.getAttribute("data-pxlsx"));
        if (p) loadDetailAndRun(ctx, p, (rows) => global.JurnalXlsxExporter.downloadOrShareXlsx(p, rows, computeSummary(rows)));
      });
    });
    rootEl.querySelectorAll("[data-ppdf]").forEach((b) => {
      b.addEventListener("click", () => {
        const p = daftar.find((x) => x.id_penilaian === b.getAttribute("data-ppdf"));
        if (p) loadDetailAndRun(ctx, p, (rows) => global.JurnalPdfExporter.previewPenilaianPdf(profile, p, rows, computeSummary(rows)));
      });
    });
    rootEl.querySelectorAll("[data-pdel]").forEach((b) => {
      b.addEventListener("click", async () => {
        const id = b.getAttribute("data-pdel");
        if (!window.confirm("Hapus penilaian ini beserta seluruh nilai siswanya?")) return;
        U.showLoading("Menghapus Penilaian...", "Menghapus data penilaian...");
        try {
          await global.JurnalApi.hapusPenilaian(profile, id);
          ctx.state.penilaianDaftar = daftar.filter((x) => x.id_penilaian !== id);
          global.JurnalStore.savePenilaianDaftar(profile.email, ctx.state.penilaianDaftar);
          U.showToast("Penilaian berhasil dihapus.", "success");
        } catch (err) {
          U.showToast(err.message || "Gagal menghapus penilaian.", "error");
        } finally {
          U.hideLoading();
          ctx.render();
        }
      });
    });

    const chipSaya = rootEl.querySelector("#chip-rek-saya");
    if (chipSaya) chipSaya.addEventListener("click", () => { rekapMode = "saya"; fetchRekapTanggungan(ctx); });
    const chipBinaan = rootEl.querySelector("#chip-rek-binaan");
    if (chipBinaan) chipBinaan.addEventListener("click", () => { rekapMode = "binaan"; fetchRekapTanggungan(ctx); });
    const btnReload = rootEl.querySelector("#btn-rek-reload");
    if (btnReload) btnReload.addEventListener("click", () => fetchRekapTanggungan(ctx));
    const btnCopy = rootEl.querySelector("#btn-rek-copy");
    if (btnCopy) {
      btnCopy.addEventListener("click", async () => {
        if (!groupedRekap.length) {
          U.showToast("Tidak ada data tanggungan untuk disalin.", "warn");
          return;
        }
        const label = [filterClass || "Semua Kelas", filterMapel || ""].filter(Boolean).join(" • ");
        const text = buildRekapWhatsappText(groupedRekap, label);
        if (navigator.share) {
          try {
            await navigator.share({ title: "Rekap Tanggungan Siswa", text: text });
            return;
          } catch (e) {
            if (e && e.name === "AbortError") return;
          }
        }
        const ok = await U.copyText(text);
        U.showToast(ok ? "Rekap tanggungan disalin! Siap ditempel ke WhatsApp." : "Gagal menyalin teks.", ok ? "success" : "error");
      });
    }
  }

  global.JurnalViewPenilaian = {
    render: renderPenilaianView,
    groupRekapByStudent: groupRekapByStudent,
    buildRekapWhatsappText: buildRekapWhatsappText
  };
})(typeof window !== "undefined" ? window : globalThis);
