/* Tampilan Dashboard Utama Guru, Menu (⋮), Pilihan Catatan, dan Kustomisasi Warna Tampilan */
(function (global) {
  "use strict";

  function openNotesChoiceModal(ctx) {
    const U = global.JurnalUtils;
    const modal = U.openModal(`
      <div class="modal-header">
        <div class="modal-title">Menu Catatan</div>
        <button type="button" class="icon-btn" id="btn-close-notes-choice">${U.ICONS.close}</button>
      </div>
      <div class="modal-body" style="display:flex; flex-direction:column; gap:10px;">
        <button type="button" class="utilitas-card" id="btn-open-penilaian">
          <div>
            <div style="font-size:16px; font-weight:800;">Catatan Penilaian</div>
            <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">
              Input nilai tugas/praktik/ulangan, cek tanggungan siswa, ekspor .XLSX &amp; .PDF
            </div>
          </div>
          <span style="color:var(--accent-icon);">${U.ICONS.chevronRight}</span>
        </button>
        <button type="button" class="utilitas-card" id="btn-open-general-notes">
          <div>
            <div style="font-size:16px; font-weight:800;">Catatan Umum</div>
            <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">
              Catatan harian guru berdasarkan hari (Senin – Minggu) tersinkron ke database
            </div>
          </div>
          <span style="color:var(--accent-icon);">${U.ICONS.chevronRight}</span>
        </button>
      </div>
    `);
    if (!modal) return;
    modal.querySelector("#btn-close-notes-choice").addEventListener("click", () => modal._close());
    modal.querySelector("#btn-open-penilaian").addEventListener("click", () => {
      modal._close();
      ctx.navigate("penilaian");
    });
    modal.querySelector("#btn-open-general-notes").addEventListener("click", () => {
      modal._close();
      ctx.navigate("notes");
    });
  }

  function openAppearanceModal(ctx) {
    const U = global.JurnalUtils;
    const prefs = global.JurnalStore.getThemePrefs();
    const isDark = prefs.darkMode !== false;
    const btnColor = (isDark ? prefs.darkBtnColor : prefs.lightBtnColor) || "#1E9E5A";
    const iconColor = (isDark ? prefs.darkIconColor : prefs.lightIconColor) || "#60A5FA";
    const textColor = (isDark ? prefs.darkTextColor : prefs.lightTextColor) || (isDark ? "#F1F5F9" : "#0F172A");

    const modal = U.openModal(`
      <div class="modal-header">
        <div>
          <div class="modal-title">Warna &amp; Gaya Tampilan</div>
          <div style="font-size:11px; color:var(--text-secondary);">Mode aktif: ${isDark ? "Gelap" : "Terang"} • ${prefs.flatMode ? "Flat" : "Neumorphic"}</div>
        </div>
        <button type="button" class="icon-btn" id="btn-close-app-color">${U.ICONS.close}</button>
      </div>
      <div class="modal-body">
        <div class="form-row" style="margin-bottom:14px;">
          <button type="button" class="btn ${isDark ? "btn-primary" : ""}" id="btn-set-dark">${U.ICONS.moon} Mode Gelap</button>
          <button type="button" class="btn ${!isDark ? "btn-primary" : ""}" id="btn-set-light">${U.ICONS.sun} Mode Terang</button>
        </div>
        <div class="form-row" style="margin-bottom:14px;">
          <button type="button" class="btn ${!prefs.flatMode ? "btn-blue" : ""}" id="btn-set-neu">Neumorphic 3D</button>
          <button type="button" class="btn ${prefs.flatMode ? "btn-blue" : ""}" id="btn-set-flat">Flat Minimalis</button>
        </div>
        <div class="card-subtle" style="display:flex; flex-direction:column; gap:10px;">
          <div style="font-size:12px; font-weight:800;">Warna Kustom (${isDark ? "Mode Gelap" : "Mode Terang"})</div>
          <label class="row-between">
            <span>Warna Aksen Tombol</span>
            <input type="color" id="inp-color-btn" value="${btnColor}" style="width:46px;height:32px;border:none;background:none;" />
          </label>
          <label class="row-between">
            <span>Warna Ikon</span>
            <input type="color" id="inp-color-icon" value="${iconColor}" style="width:46px;height:32px;border:none;background:none;" />
          </label>
          <label class="row-between">
            <span>Warna Teks Utama</span>
            <input type="color" id="inp-color-text" value="${textColor}" style="width:46px;height:32px;border:none;background:none;" />
          </label>
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-danger" id="btn-reset-colors">Reset Bawaan</button>
        <button type="button" class="btn btn-primary" style="flex:1;" id="btn-save-colors">Terapkan Warna</button>
      </div>
    `);
    if (!modal) return;

    const saveAndApply = (next) => {
      global.JurnalStore.saveThemePrefs(next);
      U.applyThemePreferences(next);
      ctx.render();
    };

    modal.querySelector("#btn-close-app-color").addEventListener("click", () => modal._close());
    modal.querySelector("#btn-set-dark").addEventListener("click", () => {
      prefs.darkMode = true;
      saveAndApply(prefs);
      modal._close();
      openAppearanceModal(ctx);
    });
    modal.querySelector("#btn-set-light").addEventListener("click", () => {
      prefs.darkMode = false;
      saveAndApply(prefs);
      modal._close();
      openAppearanceModal(ctx);
    });
    modal.querySelector("#btn-set-neu").addEventListener("click", () => {
      prefs.flatMode = false;
      saveAndApply(prefs);
      modal._close();
      openAppearanceModal(ctx);
    });
    modal.querySelector("#btn-set-flat").addEventListener("click", () => {
      prefs.flatMode = true;
      saveAndApply(prefs);
      modal._close();
      openAppearanceModal(ctx);
    });
    modal.querySelector("#btn-save-colors").addEventListener("click", () => {
      const b = modal.querySelector("#inp-color-btn").value;
      const ic = modal.querySelector("#inp-color-icon").value;
      const tx = modal.querySelector("#inp-color-text").value;
      if (prefs.darkMode !== false) {
        prefs.darkBtnColor = b;
        prefs.darkIconColor = ic;
        prefs.darkTextColor = tx;
      } else {
        prefs.lightBtnColor = b;
        prefs.lightIconColor = ic;
        prefs.lightTextColor = tx;
      }
      saveAndApply(prefs);
      U.showToast("Warna tampilan berhasil disimpan.", "success");
      modal._close();
    });
    modal.querySelector("#btn-reset-colors").addEventListener("click", () => {
      if (prefs.darkMode !== false) {
        prefs.darkBtnColor = "";
        prefs.darkIconColor = "";
        prefs.darkTextColor = "";
      } else {
        prefs.lightBtnColor = "";
        prefs.lightIconColor = "";
        prefs.lightTextColor = "";
      }
      saveAndApply(prefs);
      U.showToast("Warna dikembalikan ke bawaan.", "success");
      modal._close();
    });
  }

  function openOverflowMenu(ctx) {
    const U = global.JurnalUtils;
    const prefs = global.JurnalStore.getThemePrefs();
    const wrap = document.createElement("div");
    wrap.innerHTML = `
      <div class="overflow-menu-backdrop" id="ov-backdrop"></div>
      <div class="overflow-menu" role="menu">
        <button class="overflow-item" data-act="catatan">${U.ICONS.note} Catatan</button>
        <button class="overflow-item" data-act="guru-wali">${U.ICONS.users} Guru Wali</button>
        <button class="overflow-item" data-act="wali-kelas">${U.ICONS.shield} Wali Kelas</button>
        <button class="overflow-item" data-act="guru-piket">${U.ICONS.calendar} Guru Piket</button>
        <button class="overflow-item" data-act="utilitas">${U.ICONS.apps} Utilitas</button>
        <div class="overflow-divider"></div>
        <button class="overflow-item" data-act="appearance">${U.ICONS.palette} Warna &amp; Gaya (${prefs.flatMode ? "Flat" : "Neu"})</button>
        <button class="overflow-item" data-act="install-ios">${U.ICONS.download} Instal Aplikasi iOS</button>
        <button class="overflow-item" data-act="sync-all">${U.ICONS.refresh} Sinkronkan Data</button>
        <div class="overflow-divider"></div>
        <button class="overflow-item" data-act="logout" style="color:var(--red-ink);">${U.ICONS.logout} Keluar Akun</button>
      </div>
    `;
    const close = () => wrap.remove();
    wrap.querySelector("#ov-backdrop").addEventListener("click", close);
    wrap.querySelectorAll(".overflow-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        const act = btn.getAttribute("data-act");
        close();
        if (act === "catatan") openNotesChoiceModal(ctx);
        else if (act === "guru-wali") ctx.navigate("guru-wali");
        else if (act === "wali-kelas") ctx.navigate("wali-kelas");
        else if (act === "guru-piket") ctx.navigate("guru-piket");
        else if (act === "utilitas") ctx.navigate("utilitas");
        else if (act === "appearance") openAppearanceModal(ctx);
        else if (act === "install-ios") global.JurnalInstallBanner.openInstallGuideModal(ctx.deviceInfo);
        else if (act === "sync-all") ctx.syncAllData(true);
        else if (act === "logout") ctx.logout();
      });
    });
    document.body.appendChild(wrap);
  }

  function renderDashboard(rootEl, ctx) {
    const U = global.JurnalUtils;
    const profile = ctx.state.profile || {};
    const prefs = global.JurnalStore.getThemePrefs();
    const activeMonthKey = U.buildMonthTabKey(ctx.state.activeMonth, ctx.state.activeYear);
    const monthJournals = (ctx.state.journals || []).filter((j) => j.monthKey === activeMonthKey);
    const todayDayName = U.DAYS_ID[new Date().getDay()].toUpperCase();
    const todaySessions = (ctx.state.schedule || []).filter(
      (s) => String(s.day || "").toUpperCase() === todayDayName
    );
    const isOnline = typeof navigator === "undefined" ? true : navigator.onLine;

    rootEl.innerHTML = `
      <header class="top-header">
        <div class="header-brand">
          <button type="button" class="brand-icon-btn" id="dash-book-admin-btn" title="Tekan lama untuk Panel Admin">
            ${U.ICONS.book}
          </button>
          <div style="min-width:0;">
            <div class="brand-title">${U.escapeHtml(profile.fullNameWithTitle || "e-Jurnal Mengajar")}</div>
            <div class="brand-sub">
              <span class="status-dot ${isOnline ? "" : "offline"}"></span>
              &nbsp;${isOnline ? "Terhubung" : "Offline"} • ${U.escapeHtml(activeMonthKey)}
            </div>
          </div>
        </div>
        <div class="header-actions">
          <button type="button" class="icon-btn" id="btn-dash-theme" title="Ganti Tema">
            ${prefs.darkMode !== false ? U.ICONS.sun : U.ICONS.moon}
          </button>
          <button type="button" class="icon-btn" id="btn-dash-sync" title="Sinkronkan Data">
            ${U.ICONS.refresh}
          </button>
          <button type="button" class="icon-btn" id="btn-dash-menu" title="Menu Lainnya (⋮)">
            ${U.ICONS.more}
          </button>
        </div>
      </header>

      <main class="page-body">
        ${
          ctx.state.tokenNeedsRefresh
            ? `<div class="card-subtle" style="background:var(--amber-bg); border-color:var(--amber-border); color:var(--amber-ink);">
                 <div style="font-weight:800; font-size:12.5px; margin-bottom:6px;">Sesi Google perlu diperbarui untuk sinkronisasi</div>
                 <button type="button" class="btn btn-primary btn-sm" id="btn-reauth-google">Masuk Ulang Google</button>
               </div>`
            : ""
        }

        <!-- Kartu Identitas & Ringkasan Bulan Aktif -->
        <section class="card">
          <div class="row-between" style="margin-bottom:8px;">
            <div>
              <div style="font-size:15px; font-weight:900;">${U.escapeHtml(profile.fullNameWithTitle || "-")}</div>
              <div style="font-size:11.5px; color:var(--text-secondary);">NIP: ${U.escapeHtml(profile.nip || "-")}</div>
            </div>
            <span class="badge badge-green">Aktif</span>
          </div>
          <div style="font-size:12px; color:var(--text-secondary); margin-bottom:10px;">
            Mapel: <strong>${U.escapeHtml((profile.subjects || []).join(", ") || "-")}</strong>
          </div>
          <div class="stats-grid-4">
            <div class="stat-box">
              <div class="stat-num">${monthJournals.length}</div>
              <div class="stat-lbl">Jurnal Bln Ini</div>
            </div>
            <div class="stat-box">
              <div class="stat-num">${(ctx.state.schedule || []).length}</div>
              <div class="stat-lbl">Sesi Jadwal</div>
            </div>
            <div class="stat-box">
              <div class="stat-num">${(ctx.state.penilaianDaftar || []).length}</div>
              <div class="stat-lbl">Penilaian</div>
            </div>
            <div class="stat-box">
              <div class="stat-num">${(ctx.state.guruWali || []).length}</div>
              <div class="stat-lbl">Guru Wali</div>
            </div>
          </div>
        </section>

        <!-- Aksi Utama -->
        <button type="button" class="btn btn-primary btn-block" id="btn-dash-add-journal" style="padding:14px; font-size:14px;">
          ${U.ICONS.plus} Tambah Jurnal Mengajar
        </button>

        <!-- Grid Menu Utama -->
        <section class="dashboard-grid">
          <button type="button" class="menu-tile" id="tile-journal">
            <div class="menu-tile-icon">${U.ICONS.book}</div>
            <div class="menu-tile-title">Jurnal &amp; PDF</div>
            <div class="menu-tile-sub">Riwayat &amp; laporan bulanan</div>
          </button>
          <button type="button" class="menu-tile" id="tile-schedule">
            <div class="menu-tile-icon">${U.ICONS.calendar}</div>
            <div class="menu-tile-title">Jadwal Mengajar</div>
            <div class="menu-tile-sub">Siklus 1/2 &amp; tabel shortcut</div>
          </button>
          <button type="button" class="menu-tile" id="tile-notes">
            <div class="menu-tile-icon">${U.ICONS.note}</div>
            <div class="menu-tile-title">Catatan</div>
            <div class="menu-tile-sub">Catatan Penilaian &amp; Umum</div>
          </button>
          <button type="button" class="menu-tile" id="tile-utilitas">
            <div class="menu-tile-icon">${U.ICONS.apps}</div>
            <div class="menu-tile-title">Utilitas</div>
            <div class="menu-tile-sub">Layanan web sekolah</div>
          </button>
        </section>

        <!-- Jadwal Hari Ini -->
        <div class="row-between">
          <div class="section-title">Jadwal Hari Ini (${todayDayName})</div>
          <button type="button" class="btn btn-sm" id="btn-shortcut-table">Tabel Shortcut</button>
        </div>
        ${
          todaySessions.length
            ? todaySessions.map((s, idx) => `
                <div class="card-subtle row-between" style="cursor:pointer;" data-today-idx="${idx}">
                  <div>
                    <div style="font-weight:800; font-size:13.5px;">${U.escapeHtml(s.className)} — ${U.escapeHtml(s.subjectName || "-")}</div>
                    <div style="font-size:11.5px; color:var(--text-secondary);">
                      Siklus ${s.cycleNumber} • Jam ${s.startJam}-${s.endJam} (${U.escapeHtml(s.waktuRange || "-")}) • Ruang ${U.escapeHtml(s.roomName || "-")}
                    </div>
                  </div>
                  <span class="badge badge-green">+ Jurnal</span>
                </div>
              `).join("")
            : `<div class="card-subtle" style="font-size:12px; color:var(--text-secondary); text-align:center;">
                 Belum ada sesi jadwal untuk hari ${todayDayName}. Ketuk <strong>Jadwal Mengajar</strong> untuk menambahkan.
               </div>`
        }

        <!-- Ringkasan Jurnal Terbaru -->
        <div class="row-between">
          <div class="section-title">Jurnal Terbaru (${U.escapeHtml(activeMonthKey)})</div>
          <button type="button" class="btn btn-sm" id="btn-dash-pdf">${U.ICONS.download} PDF</button>
        </div>
        ${
          monthJournals.length
            ? monthJournals.slice(0, 5).map((j) => `
                <div class="card-subtle">
                  <div class="row-between" style="margin-bottom:4px;">
                    <span class="badge badge-blue">${U.escapeHtml(j.className)} • Jam ${U.escapeHtml(j.teachingHours || "-")}</span>
                    <span style="font-size:11px; color:var(--text-secondary);">${U.escapeHtml(j.dateFormatted || j.dateIso)}</span>
                  </div>
                  <div style="font-weight:800; font-size:13px;">${U.escapeHtml(j.subject)}</div>
                  <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">${U.escapeHtml(j.material)}</div>
                  <div style="font-size:11px; color:var(--text-muted); margin-top:4px;">${U.escapeHtml(j.attendanceSummary || "")}</div>
                </div>
              `).join("")
            : `<div class="card-subtle" style="font-size:12px; color:var(--text-secondary); text-align:center;">
                 Belum ada catatan jurnal pada periode ${U.escapeHtml(activeMonthKey)}.
               </div>`
        }
      </main>
    `;

    // Bind events
    U.bindLongPress(
      rootEl.querySelector("#dash-book-admin-btn"),
      () => ctx.openAdminModal(),
      () => U.showToast("Tekan tahan ikon buku untuk membuka Panel Admin.", "")
    );

    const reauthBtn = rootEl.querySelector("#btn-reauth-google");
    if (reauthBtn) reauthBtn.addEventListener("click", () => global.JurnalAuth.startOAuthRedirectFallback());

    rootEl.querySelector("#btn-dash-theme").addEventListener("click", () => {
      prefs.darkMode = !(prefs.darkMode !== false);
      global.JurnalStore.saveThemePrefs(prefs);
      U.applyThemePreferences(prefs);
      ctx.render();
    });
    rootEl.querySelector("#btn-dash-sync").addEventListener("click", () => ctx.syncAllData(true));
    rootEl.querySelector("#btn-dash-menu").addEventListener("click", () => openOverflowMenu(ctx));

    rootEl.querySelector("#btn-dash-add-journal").addEventListener("click", () => {
      global.JurnalViewJournal.openJournalFormModal(ctx, null, null);
    });
    rootEl.querySelector("#tile-journal").addEventListener("click", () => ctx.navigate("journal"));
    rootEl.querySelector("#tile-schedule").addEventListener("click", () => ctx.navigate("schedule"));
    rootEl.querySelector("#tile-notes").addEventListener("click", () => openNotesChoiceModal(ctx));
    rootEl.querySelector("#tile-utilitas").addEventListener("click", () => ctx.navigate("utilitas"));
    rootEl.querySelector("#btn-shortcut-table").addEventListener("click", () => {
      ctx.navigate("schedule", { initialTab: "shortcut" });
    });
    rootEl.querySelector("#btn-dash-pdf").addEventListener("click", () => {
      global.JurnalPdfExporter.previewJournalPdf(profile, activeMonthKey, monthJournals);
    });

    rootEl.querySelectorAll("[data-today-idx]").forEach((el) => {
      el.addEventListener("click", () => {
        const s = todaySessions[Number(el.getAttribute("data-today-idx"))];
        if (s) global.JurnalViewJournal.openJournalFormModal(ctx, null, s);
      });
    });
  }

  global.JurnalViewDashboard = {
    render: renderDashboard,
    openNotesChoiceModal: openNotesChoiceModal,
    openAppearanceModal: openAppearanceModal
  };
})(typeof window !== "undefined" ? window : globalThis);
