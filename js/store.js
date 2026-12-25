/* Penyimpanan lokal (localStorage) per akun guru untuk akses cepat & offline-first di iOS */
(function (global) {
  "use strict";

  const PREFIX = "ejurnal_ios_v1_";

  function safeKey(email) {
    return String(email || "guest")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "_") || "guest";
  }

  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (_) {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch (_) {}
  }

  function removeKey(key) {
    try {
      localStorage.removeItem(PREFIX + key);
    } catch (_) {}
  }

  const Store = {
    getThemePrefs() {
      return readJson("theme_prefs", {
        darkMode: true,
        flatMode: false,
        lightBtnColor: "",
        lightIconColor: "",
        lightTextColor: "",
        darkBtnColor: "",
        darkIconColor: "",
        darkTextColor: ""
      });
    },
    saveThemePrefs(prefs) {
      writeJson("theme_prefs", prefs);
    },

    getSession() {
      return readJson("auth_session", null);
    },
    saveSession(session) {
      writeJson("auth_session", session);
    },
    clearSession() {
      removeKey("auth_session");
    },

    getProfile(email) {
      return readJson(`profile_${safeKey(email)}`, null);
    },
    saveProfile(email, profile) {
      writeJson(`profile_${safeKey(email)}`, profile);
    },

    getJournals(email) {
      return readJson(`journals_${safeKey(email)}`, []);
    },
    saveJournals(email, list) {
      writeJson(`journals_${safeKey(email)}`, Array.isArray(list) ? list : []);
    },

    getSchedule(email) {
      return readJson(`schedule_${safeKey(email)}`, []);
    },
    saveSchedule(email, sessions) {
      writeJson(`schedule_${safeKey(email)}`, Array.isArray(sessions) ? sessions : []);
    },

    getNotes(email) {
      return readJson(`notes_${safeKey(email)}`, { classNotes: [], generalNotes: [] });
    },
    saveNotes(email, bundle) {
      writeJson(`notes_${safeKey(email)}`, bundle || { classNotes: [], generalNotes: [] });
    },

    getPenilaianDaftar(email) {
      return readJson(`penilaian_${safeKey(email)}`, []);
    },
    savePenilaianDaftar(email, list) {
      writeJson(`penilaian_${safeKey(email)}`, Array.isArray(list) ? list : []);
    },

    getStudents() {
      return readJson("student_database", { classes: [], students: [] });
    },
    saveStudents(data) {
      writeJson("student_database", data || { classes: [], students: [] });
    },

    getGuruWali(email) {
      return readJson(`guru_wali_${safeKey(email)}`, []);
    },
    saveGuruWali(email, list) {
      writeJson(`guru_wali_${safeKey(email)}`, Array.isArray(list) ? list : []);
    },

    getWaliKelas(email) {
      return readJson(`wali_kelas_${safeKey(email)}`, []);
    },
    saveWaliKelas(email, list) {
      writeJson(`wali_kelas_${safeKey(email)}`, Array.isArray(list) ? list : []);
    },

    getGuruPiket(email) {
      return readJson(`guru_piket_${safeKey(email)}`, []);
    },
    saveGuruPiket(email, list) {
      writeJson(`guru_piket_${safeKey(email)}`, Array.isArray(list) ? list : []);
    },

    getUtilitasLinks() {
      return readJson("utilitas_links", []);
    },
    saveUtilitasLinks(items) {
      writeJson("utilitas_links", Array.isArray(items) ? items : []);
    }
  };

  global.JurnalStore = Store;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = Store;
  }
})(typeof window !== "undefined" ? window : globalThis);
