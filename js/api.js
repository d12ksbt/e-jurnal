/* Klien API terpadu ke backend Code.gs (kompatibel 100% dengan APK Android) */
(function (global) {
  "use strict";

  async function postAction(action, payload) {
    const cfg = global.APP_CONFIG || {};
    const session = global.JurnalStore ? global.JurnalStore.getSession() : null;
    const body = Object.assign(
      {
        action: action,
        folderId: cfg.DRIVE_FOLDER_ID || ""
      },
      session && session.idToken ? { googleIdToken: session.idToken } : {},
      payload || {}
    );

    const resp = await fetch(cfg.GAS_WEB_APP_URL, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=utf-8"
      },
      body: JSON.stringify(body),
      redirect: "follow"
    });

    const text = await resp.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch (_) {
      throw new Error("Server mengembalikan respons yang tidak dapat dibaca. Coba lagi beberapa saat.");
    }

    if (json && json.status === "unauthorized") {
      if (typeof global.onJurnalTokenExpired === "function") {
        global.onJurnalTokenExpired();
      }
      throw new Error("Sesi login Google Anda telah berakhir. Silakan ketuk Masuk ulang untuk melanjutkan sinkronisasi.");
    }

    if (json && json.status === "forbidden") {
      throw new Error(json.error || json.message || "Akses ditolak.");
    }

    return json || {};
  }

  function teacherIdentity(profile) {
    return {
      email: profile.email || "",
      fullName: profile.fullNameWithTitle || profile.fullName || "",
      nip: profile.nip || "-",
      subjects: Array.isArray(profile.subjects) ? profile.subjects : [],
      spreadsheetId: profile.spreadsheetId || "",
      existingSpreadsheetId: profile.spreadsheetId || ""
    };
  }

  const Api = {
    postAction: postAction,

    checkTeacherAuth(email, spreadsheetId, monthTabKey, profileHint) {
      return postAction("checkTeacherAuth", {
        email: email,
        spreadsheetId: spreadsheetId || "",
        existingSpreadsheetId: spreadsheetId || "",
        monthTabKey: monthTabKey || "",
        fullName: (profileHint && profileHint.fullNameWithTitle) || "",
        nip: (profileHint && profileHint.nip) || "-",
        subjects: (profileHint && profileHint.subjects) || []
      });
    },

    registerTeacher(profile, monthTabKey) {
      return postAction(
        "registerTeacher",
        Object.assign(teacherIdentity(profile), {
          monthTabKey: monthTabKey
        })
      );
    },

    getAllTeacherJournals(profile) {
      return postAction("getAllTeacherJournals", teacherIdentity(profile));
    },

    syncMonthJournals(profile, monthTabKey, entries) {
      return postAction(
        "syncMonthJournals",
        Object.assign(teacherIdentity(profile), {
          monthTabKey: monthTabKey,
          entries: entries
        })
      );
    },

    getTeacherSchedule(profile) {
      return postAction("getTeacherSchedule", teacherIdentity(profile));
    },

    syncTeacherSchedule(profile, sessions, allowClearWhenEmpty) {
      return postAction(
        "syncTeacherSchedule",
        Object.assign(teacherIdentity(profile), {
          sessions: sessions,
          allowClearWhenEmpty: Boolean(allowClearWhenEmpty)
        })
      );
    },

    getTeacherNotes(profile) {
      return postAction("getTeacherNotes", teacherIdentity(profile));
    },

    syncTeacherNotes(profile, classNotes, generalNotes, allowClearGeneral) {
      return postAction(
        "syncTeacherNotes",
        Object.assign(teacherIdentity(profile), {
          classNotes: classNotes || [],
          generalNotes: generalNotes || [],
          allowClearClassNotes: false,
          allowClearGeneralNotes: Boolean(allowClearGeneral)
        })
      );
    },

    getStudentDatabase() {
      return postAction("getStudentDatabase", {});
    },

    getDaftarPenilaian(profile, filters) {
      return postAction(
        "getDaftarPenilaian",
        Object.assign(teacherIdentity(profile), {
          idGuru: (filters && filters.idGuru !== undefined) ? filters.idGuru : (profile.email || ""),
          kelas: (filters && filters.kelas) || "",
          mapel: (filters && filters.mapel) || ""
        })
      );
    },

    simpanPenilaian(profile, penilaian) {
      return postAction(
        "simpanPenilaian",
        Object.assign(teacherIdentity(profile), {
          idGuru: profile.email || "",
          penilaian: penilaian
        })
      );
    },

    getDetailPenilaian(profile, params) {
      return postAction("getDetailPenilaian", Object.assign({ idGuru: profile.email || "" }, params || {}));
    },

    updateDetailPenilaian(profile, idPenilaian, items) {
      return postAction(
        "updateDetailPenilaian",
        Object.assign(teacherIdentity(profile), {
          idGuru: profile.email || "",
          idPenilaian: idPenilaian,
          items: items
        })
      );
    },

    hapusPenilaian(profile, idPenilaian) {
      return postAction(
        "hapusPenilaian",
        Object.assign(teacherIdentity(profile), {
          idGuru: profile.email || "",
          idPenilaian: idPenilaian
        })
      );
    },

    getGuruWaliQuota() {
      return postAction("getGuruWaliQuota", {});
    },

    generateGuruWaliReport(payload) {
      return postAction("generateGuruWaliReport", payload);
    },

    uploadGuruWaliPhoto(base64Image, fileName, mimeType) {
      return postAction("uploadGuruWaliPhoto", {
        base64Image: base64Image,
        fileName: fileName,
        mimeType: mimeType || "image/jpeg",
        photoFolderId: (global.APP_CONFIG && global.APP_CONFIG.GURU_WALI_PHOTO_FOLDER_ID) || ""
      });
    },

    getGuruWaliReports(profile) {
      return postAction("getGuruWaliReports", teacherIdentity(profile));
    },

    syncGuruWaliReports(profile, reports, allowClear) {
      return postAction(
        "syncGuruWaliReports",
        Object.assign(teacherIdentity(profile), {
          reports: reports,
          allowClear: Boolean(allowClear)
        })
      );
    },

    uploadWaliKelasPhoto(base64Image, fileName, mimeType) {
      return postAction("uploadWaliKelasPhoto", {
        base64Image: base64Image,
        fileName: fileName,
        mimeType: mimeType || "image/jpeg",
        photoFolderId: (global.APP_CONFIG && global.APP_CONFIG.WALI_KELAS_PHOTO_FOLDER_ID) || ""
      });
    },

    getWaliKelasReports(profile) {
      return postAction("getWaliKelasReports", teacherIdentity(profile));
    },

    syncWaliKelasReports(profile, reports, allowClear) {
      return postAction(
        "syncWaliKelasReports",
        Object.assign(teacherIdentity(profile), {
          reports: reports,
          allowClear: Boolean(allowClear)
        })
      );
    },

    uploadGuruPiketPhoto(base64Image, fileName, mimeType) {
      return postAction("uploadGuruPiketPhoto", {
        base64Image: base64Image,
        fileName: fileName,
        mimeType: mimeType || "image/jpeg"
      });
    },

    getGuruPiketReports(profile) {
      return postAction("getGuruPiketReports", teacherIdentity(profile));
    },

    syncGuruPiketReports(profile, reports, allowClear) {
      return postAction(
        "syncGuruPiketReports",
        Object.assign(teacherIdentity(profile), {
          reports: reports,
          allowClear: Boolean(allowClear)
        })
      );
    },

    getWebViewLinks() {
      return postAction("getWebViewLinks", {});
    },

    verifyAdminAccess(adminSecret) {
      return postAction("verifyAdminAccess", { adminSecret: adminSecret });
    },

    getMasterGuruList() {
      return postAction("getMasterGuruList", {});
    },

    setApproveStatus(adminSecret, email, approve, extra) {
      return postAction(
        "setApproveStatus",
        Object.assign({ adminSecret: adminSecret, email: email, approve: approve }, extra || {})
      );
    },

    addAllowedEmail(adminSecret, email, fullName, approve) {
      return postAction("addAllowedEmail", {
        adminSecret: adminSecret,
        email: email,
        fullName: fullName || "",
        approve: approve !== undefined ? approve : 1,
        forceOverwriteApprove: true
      });
    },

    removeAllowedEmail(adminSecret, email) {
      return postAction("removeAllowedEmail", {
        adminSecret: adminSecret,
        email: email
      });
    }
  };

  global.JurnalApi = Api;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = Api;
  }
})(typeof window !== "undefined" ? window : globalThis);
