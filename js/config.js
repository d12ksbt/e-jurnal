/* Konfigurasi publik SPA iOS — TIDAK memuat secret/password mentah (aman untuk repo GitHub Pages) */
(function (global) {
  "use strict";

  const APP_CONFIG = Object.freeze({
    APP_NAME: "e-Jurnal",
    SCHOOL_NAME: "SMK NEGERI 1 MONDOKAN",
    SCHOOL_ADDRESS: "Jl. Raya Mondokan - Sukodono Km. 1, Kab. Sragen, Jawa Tengah",
    PRINCIPAL_NAME: "Drs. Suyono, M.Pd.",
    PRINCIPAL_NIP: "-",
    GAS_WEB_APP_URL:
      "https://script.google.com/macros/s/AKfycbwTEY7TJgbGSFnuDNPAVAcbPqpw0sgNtcoJFFxxDobHf3HRUpqhcv6B2eLhW34Vd9k0Yw/exec",
    DRIVE_FOLDER_ID: "1x_3OeneRMMi4gg9iAc4cp1AVpwsK7LL8",
    GURU_WALI_PHOTO_FOLDER_ID: "1rNPvm_rzlRLY7huBFUWNy5Ek-6t4v3Oy",
    WALI_KELAS_PHOTO_FOLDER_ID: "1Caj3fe69roAQgkzM2RFYCLHdF2LJ9Lkh",
    GOOGLE_WEB_CLIENT_ID:
      "582070269779-ad45etf8i5ugvjck08sgl58g806op46b.apps.googleusercontent.com",
    DEFAULT_ADMIN_EMAIL: "admin@admin.smk.belajar.id",
    ADMIN_WHATSAPP_INTL: "6285726219997",
    ADMIN_WHATSAPP_DISPLAY: "085726219997",
    APP_VERSION: "6.0-iOS-PWA",
    ANDROID_BLOCK_MESSAGE:
      "Web Jurnal Mengajar hanya bisa di akses melalui perangkat iOS, gunakan APK android untuk mengakses Jurnal Mengajar",
    NON_IOS_BLOCK_MESSAGE:
      "Web Jurnal Mengajar hanya bisa di akses melalui perangkat iOS (iPhone / iPad). Gunakan perangkat iOS atau APK Android untuk mengakses Jurnal Mengajar."
  });

  global.APP_CONFIG = APP_CONFIG;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = APP_CONFIG;
  }
})(typeof window !== "undefined" ? window : globalThis);
