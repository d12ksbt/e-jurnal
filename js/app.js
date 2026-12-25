/* Entry Router & Orkestrasi SPA e-Jurnal Mengajar Khusus iOS */
(function (global) {
  "use strict";

  const U = global.JurnalUtils;
  const Store = global.JurnalStore;
  const Api = global.JurnalApi;
  const Auth = global.JurnalAuth;

  const state = {
    route: "dashboard",
    routeParams: null,
    session: null,
    profile: null,
    authStage: "login", // "login" | "register" | "pending" | "ready"
    authError: "",
    tokenNeedsRefresh: false,
    activeMonth: U.currentMonth(),
    activeYear: U.currentYear(),
    journals: [],
    schedule: [],
    notes: { classNotes: [], generalNotes: [] },
    penilaianDaftar: [],
    students: { classes: [], students: [] },
    guruWali: [],
    waliKelas: [],
    guruPiket: [],
    utilitasLinks: []
  };

  let deviceInfo = null;

  const ctx = {
    state: state,
    get deviceInfo() {
      return deviceInfo;
    },
    navigate(route, params) {
      state.route = route;
      state.routeParams = params || null;
      window.scrollTo({ top: 0, behavior: "instant" });
      render();
    },
    render: render,
    openAdminModal() {
      global.JurnalViewAdmin.openAdminModal(ctx);
    },
    syncAllData: syncAllData,
    logout: logout
  };

  global.onJurnalTokenExpired = () => {
    state.tokenNeedsRefresh = true;
    render();
  };

  function hydrateLocalCacheForEmail(email) {
    state.profile = Store.getProfile(email);
    state.journals = Store.getJournals(email);
    state.schedule = Store.getSchedule(email);
    state.notes = Store.getNotes(email);
    state.penilaianDaftar = Store.getPenilaianDaftar(email);
    state.students = Store.getStudents();
    state.guruWali = Store.getGuruWali(email);
    state.waliKelas = Store.getWaliKelas(email);
    state.guruPiket = Store.getGuruPiket(email);
    state.utilitasLinks = Store.getUtilitasLinks();
  }

  function normalizeRemoteJournals(entries) {
    return (entries || []).map((e, idx) => {
      const dateIso = U.parseIndonesianDateToIso(e.dateFormatted || e.dateIso);
      const parsedMonth = U.parseMonthTabKey(e.monthTabKey);
      const parsedAbs = U.parseAbsentDetails(e.absentDetails);
      return {
        id: e.id || `srv_${idx}_${dateIso}_${e.className || ""}`,
        dateIso: dateIso,
        dateFormatted: e.dateFormatted || U.formatIsoToIndonesian(dateIso),
        monthKey: e.monthTabKey || U.buildMonthTabKey(parsedMonth.monthNumber, parsedMonth.yearNumber),
        monthNumber: parsedMonth.monthNumber,
        yearNumber: parsedMonth.yearNumber,
        subject: e.subject || "",
        className: e.className || "",
        teachingHours: e.teachingHours || "-",
        roomName: e.roomName || "-",
        material: e.material || "",
        attendanceSummary: e.attendanceSummary || "",
        absentDetails: e.absentDetails || "Nihil (Hadir Semua)",
        alphaCount: parsedAbs.alpha.length,
        sickCount: parsedAbs.sick.length,
        permitCount: parsedAbs.permit.length
      };
    });
  }

  function normalizeRemoteGuruWali(reports) {
    return (reports || []).map((r) => {
      let students = [];
      try {
        students = JSON.parse(r.guidedStudentsJson || "[]");
      } catch (_) {}
      return Object.assign({}, r, { guidedStudents: Array.isArray(students) ? students : [] });
    });
  }

  function normalizeRemoteFullJsonReports(reports) {
    return (reports || []).map((r) => {
      try {
        if (r.fullJson) return Object.assign({}, r, JSON.parse(r.fullJson));
      } catch (_) {}
      return r;
    });
  }

  async function syncAllData(showSpinner) {
    const profile = state.profile;
    if (!profile || !profile.email) return;
    if (showSpinner) U.showLoading("Menyinkronkan Data...", "Memuat jurnal, jadwal, penilaian & database siswa...");
    try {
      const results = await Promise.allSettled([
        Api.getAllTeacherJournals(profile),
        Api.getTeacherSchedule(profile),
        Api.getTeacherNotes(profile),
        Api.getStudentDatabase(),
        Api.getDaftarPenilaian(profile, {}),
        Api.getGuruWaliReports(profile),
        Api.getWaliKelasReports(profile),
        Api.getGuruPiketReports(profile),
        Api.getWebViewLinks()
      ]);

      if (results[0].status === "fulfilled" && results[0].value && Array.isArray(results[0].value.entries)) {
        state.journals = normalizeRemoteJournals(results[0].value.entries);
        Store.saveJournals(profile.email, state.journals);
      }
      if (results[1].status === "fulfilled" && results[1].value && Array.isArray(results[1].value.sessions)) {
        state.schedule = results[1].value.sessions.filter((s) => s && !s.rawRow);
        Store.saveSchedule(profile.email, state.schedule);
      }
      if (results[2].status === "fulfilled" && results[2].value && results[2].value.success) {
        state.notes = {
          classNotes: results[2].value.classNotes || [],
          generalNotes: results[2].value.generalNotes || []
        };
        Store.saveNotes(profile.email, state.notes);
      }
      if (results[3].status === "fulfilled" && results[3].value && Array.isArray(results[3].value.students)) {
        state.students = {
          classes: results[3].value.classes || [],
          students: results[3].value.students || []
        };
        Store.saveStudents(state.students);
      }
      if (results[4].status === "fulfilled" && results[4].value && Array.isArray(results[4].value.penilaian)) {
        state.penilaianDaftar = results[4].value.penilaian;
        Store.savePenilaianDaftar(profile.email, state.penilaianDaftar);
      }
      if (results[5].status === "fulfilled" && results[5].value && Array.isArray(results[5].value.reports)) {
        state.guruWali = normalizeRemoteGuruWali(results[5].value.reports);
        Store.saveGuruWali(profile.email, state.guruWali);
      }
      if (results[6].status === "fulfilled" && results[6].value && Array.isArray(results[6].value.reports)) {
        state.waliKelas = normalizeRemoteFullJsonReports(results[6].value.reports);
        Store.saveWaliKelas(profile.email, state.waliKelas);
      }
      if (results[7].status === "fulfilled" && results[7].value && Array.isArray(results[7].value.reports)) {
        state.guruPiket = normalizeRemoteFullJsonReports(results[7].value.reports);
        Store.saveGuruPiket(profile.email, state.guruPiket);
      }
      if (results[8].status === "fulfilled" && results[8].value && Array.isArray(results[8].value.items)) {
        state.utilitasLinks = results[8].value.items;
        Store.saveUtilitasLinks(state.utilitasLinks);
      }
      state.tokenNeedsRefresh = false;
      if (showSpinner) U.showToast("Seluruh data berhasil disinkronkan.", "success");
    } catch (err) {
      if (showSpinner) U.showToast(err.message || "Sinkronisasi gagal.", "error");
    } finally {
      if (showSpinner) U.hideLoading();
      render();
    }
  }

  async function verifySessionAndProceed(showSpinner) {
    if (!state.session || !state.session.email) {
      state.authStage = "login";
      render();
      return;
    }

    hydrateLocalCacheForEmail(state.session.email);
    const activeTabKey = U.buildMonthTabKey(state.activeMonth, state.activeYear);

    if (showSpinner) U.showLoading("Memverifikasi Akun...", `Memeriksa status akun ${state.session.email}...`);
    try {
      const res = await Api.checkTeacherAuth(
        state.session.email,
        state.profile && state.profile.spreadsheetId,
        activeTabKey,
        state.profile
      );

      if (res && res.removed) {
        U.hideLoading();
        logout("Akun Anda telah dihapus oleh Admin Sekolah.");
        return;
      }

      if (res && res.registered) {
        const subjList = String(res.subjects || "")
          .split(",")
          .map((s) => s.trim())
          .filter((s) => s && s !== "-");
        const nextProfile = {
          email: state.session.email,
          fullNameWithTitle: res.fullName || (state.profile && state.profile.fullNameWithTitle) || state.session.name,
          nip: res.nip || (state.profile && state.profile.nip) || "-",
          subjects: subjList.length ? subjList : ((state.profile && state.profile.subjects) || []),
          spreadsheetId: res.spreadsheetId || (state.profile && state.profile.spreadsheetId) || "",
          spreadsheetName: res.spreadsheetName || "",
          approveStatus: Number(res.approve || 0)
        };
        state.profile = nextProfile;
        Store.saveProfile(state.session.email, nextProfile);

        if (nextProfile.approveStatus === 1) {
          state.authStage = "ready";
          U.hideLoading();
          render();
          syncAllData(false);
        } else {
          state.authStage = "pending";
          U.hideLoading();
          render();
        }
      } else {
        state.authStage = "register";
        U.hideLoading();
        render();
      }
    } catch (err) {
      U.hideLoading();
      // Jika offline tetapi profil sebelumnya sudah Approve = 1, izinkan masuk mode offline
      if (state.profile && Number(state.profile.approveStatus) === 1) {
        state.authStage = "ready";
        U.showToast("Mode offline aktif — menggunakan data tersimpan lokal.", "warn");
        render();
      } else {
        state.authError = err.message || "Gagal menghubungi server verifikasi.";
        state.authStage = "login";
        render();
      }
    }
  }

  async function handleGoogleCredential(idToken) {
    const parsed = Auth.parseIdTokenToSession(idToken);
    if (!parsed.ok) {
      state.authError = parsed.error;
      state.authStage = "login";
      render();
      return;
    }
    state.authError = "";
    state.tokenNeedsRefresh = false;
    state.session = parsed.session;
    Store.saveSession(parsed.session);
    await verifySessionAndProceed(true);
  }

  async function handleRegistrationSubmit(regData) {
    if (!state.session) return;
    const monthTabKey = U.buildMonthTabKey(state.activeMonth, state.activeYear);
    const profilePayload = {
      email: state.session.email,
      fullNameWithTitle: regData.fullNameWithTitle,
      nip: regData.nip,
      subjects: regData.subjects,
      spreadsheetId: (state.profile && state.profile.spreadsheetId) || ""
    };

    U.showLoading("Mendaftarkan Profil...", "Menyiapkan database guru di server...");
    try {
      const res = await Api.registerTeacher(profilePayload, monthTabKey);
      if (!res.success) throw new Error(res.error || res.message || "Gagal mendaftar.");
      const savedProfile = Object.assign({}, profilePayload, {
        spreadsheetId: res.spreadsheetId || "",
        spreadsheetName: res.spreadsheetName || "",
        approveStatus: Number(res.approve || 0)
      });
      state.profile = savedProfile;
      Store.saveProfile(state.session.email, savedProfile);
      U.hideLoading();

      if (savedProfile.approveStatus === 1) {
        state.authStage = "ready";
        render();
        syncAllData(true);
      } else {
        state.authStage = "pending";
        render();
      }
    } catch (err) {
      U.hideLoading();
      U.showToast(err.message || "Gagal mendaftarkan profil guru.", "error");
    }
  }

  function logout(reasonMsg) {
    Store.clearSession();
    state.session = null;
    state.profile = null;
    state.authStage = "login";
    state.route = "dashboard";
    state.authError = reasonMsg || "";
    state.tokenNeedsRefresh = false;
    U.closeAllModals();
    render();
  }

  function render() {
    const rootEl = document.getElementById("app-root");
    if (!rootEl) return;

    // 1. Kunci ketat perangkat khusus iOS (blokir Android & PC/Laptop)
    if (!deviceInfo || !deviceInfo.allowed) {
      global.JurnalDeviceGuard.renderBlockedScreen(rootEl, deviceInfo);
      return;
    }

    // 2. Kartu mengambang Instal Aplikasi Jurnal Mengajar (khusus iOS browser non-standalone)
    global.JurnalInstallBanner.renderFloatingInstallCard(deviceInfo, false);

    // 3. Alur autentikasi / registrasi / pending Approve
    if (state.authStage === "login") {
      Auth.renderLoginScreen(rootEl, {
        errorMessage: state.authError,
        isStandalone: deviceInfo.isStandalone,
        onGoogleCredential: handleGoogleCredential,
        onOpenAdmin: () => ctx.openAdminModal(),
        onToggleTheme: () => {
          const prefs = Store.getThemePrefs();
          prefs.darkMode = !(prefs.darkMode !== false);
          Store.saveThemePrefs(prefs);
          U.applyThemePreferences(prefs);
          render();
        }
      });
      return;
    }

    if (state.authStage === "register") {
      Auth.renderRegistrationScreen(
        rootEl,
        state.session,
        state.profile,
        handleRegistrationSubmit,
        () => logout("")
      );
      return;
    }

    if (state.authStage === "pending") {
      Auth.renderPendingApprovalScreen(
        rootEl,
        state.session,
        state.profile || {},
        () => verifySessionAndProceed(true),
        () => logout(""),
        () => ctx.openAdminModal()
      );
      return;
    }

    // 4. Router SPA Guru
    switch (state.route) {
      case "journal":
        global.JurnalViewJournal.render(rootEl, ctx);
        break;
      case "schedule":
        global.JurnalViewSchedule.render(rootEl, ctx, state.routeParams);
        break;
      case "penilaian":
        global.JurnalViewPenilaian.render(rootEl, ctx);
        break;
      case "notes":
        global.JurnalViewNotes.render(rootEl, ctx);
        break;
      case "guru-wali":
        global.JurnalViewGuruWali.render(rootEl, ctx);
        break;
      case "wali-kelas":
        global.JurnalViewWaliKelas.render(rootEl, ctx);
        break;
      case "guru-piket":
        global.JurnalViewGuruPiket.render(rootEl, ctx);
        break;
      case "utilitas":
        global.JurnalViewUtilitas.render(rootEl, ctx);
        break;
      default:
        global.JurnalViewDashboard.render(rootEl, ctx);
        break;
    }
  }

  function bootstrap() {
    U.applyThemePreferences(Store.getThemePrefs());
    deviceInfo = global.JurnalDeviceGuard.detectCurrentDevice();

    if (!deviceInfo.allowed) {
      render();
      return;
    }

    // Daftarkan Service Worker PWA untuk dukungan offline & ikon Layar Utama iOS
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }

    window.addEventListener("online", () => {
      U.showToast("Koneksi internet kembali tersambung.", "success");
      render();
    });
    window.addEventListener("offline", () => {
      U.showToast("Perangkat sedang offline.", "warn");
      render();
    });

    // Tangani callback OAuth redirect (bila login dari mode Layar Penuh iOS)
    const redirectToken = Auth.consumeOAuthRedirectHash();
    if (redirectToken) {
      handleGoogleCredential(redirectToken);
      return;
    }

    const savedSession = Store.getSession();
    if (savedSession && savedSession.email && U.isBelajarIdEmail(savedSession.email)) {
      state.session = savedSession;
      if (savedSession.exp && savedSession.exp * 1000 <= Date.now()) {
        state.tokenNeedsRefresh = true;
      }
      verifySessionAndProceed(true);
    } else {
      state.authStage = "login";
      render();
    }
  }

  document.addEventListener("DOMContentLoaded", bootstrap);
})(typeof window !== "undefined" ? window : globalThis);
