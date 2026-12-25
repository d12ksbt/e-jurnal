/* Utilitas umum SPA iOS: tanggal Indonesia, validasi belajar.id, kompresi foto, tema, modal, toast, ikon SVG */
(function (global) {
  "use strict";

  const MONTHS_ID = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];
  const DAYS_ID = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  const SCHEDULE_DAYS = ["SENIN", "SELASA", "RABU", "KAMIS", "JUMAT", "SABTU"];

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function isBelajarIdEmail(email) {
    const clean = String(email || "").trim().toLowerCase();
    const at = clean.indexOf("@");
    if (at <= 0) return false;
    const domain = clean.slice(at + 1);
    return (
      domain === "belajar.id" ||
      domain.endsWith(".belajar.id") ||
      domain === "madrasah.kemenag.go.id" ||
      domain.endsWith(".madrasah.kemenag.go.id")
    );
  }

  function pad2(n) {
    return String(Number(n) || 0).padStart(2, "0");
  }

  function nowWibDate() {
    const now = new Date();
    const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
    return new Date(utcMs + 7 * 3600000);
  }

  function todayIso() {
    const d = nowWibDate();
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }

  function currentMonth() {
    return nowWibDate().getMonth() + 1;
  }

  function currentYear() {
    return nowWibDate().getFullYear();
  }

  function getMonthName(m) {
    const idx = Number(m) - 1;
    return MONTHS_ID[idx] || MONTHS_ID[0];
  }

  function buildMonthTabKey(monthNumber, yearNumber) {
    const m = Number(monthNumber) || currentMonth();
    const y = Number(yearNumber) || currentYear();
    const semester = m >= 7 ? "Ganjil" : "Genap";
    return `${semester}-${getMonthName(m)}-${y}`;
  }

  function parseMonthTabKey(tabKey) {
    const m = String(tabKey || "").match(/^(Ganjil|Genap)-([A-Za-z]+)-(\d{4})$/i);
    if (!m) return { monthNumber: currentMonth(), yearNumber: currentYear() };
    const idx = MONTHS_ID.findIndex((x) => x.toLowerCase() === m[2].toLowerCase());
    return {
      monthNumber: idx >= 0 ? idx + 1 : currentMonth(),
      yearNumber: parseInt(m[3], 10) || currentYear()
    };
  }

  function formatIsoToIndonesian(isoStr) {
    const m = String(isoStr || "").trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return String(isoStr || "").trim();
    const y = parseInt(m[1], 10);
    const mo = parseInt(m[2], 10);
    const da = parseInt(m[3], 10);
    const dt = new Date(Date.UTC(y, mo - 1, da));
    const dayName = DAYS_ID[dt.getUTCDay()] || "";
    return `${dayName}, ${da} ${getMonthName(mo)} ${y}`;
  }

  function parseIndonesianDateToIso(text) {
    const clean = String(text || "").trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(clean)) return clean.slice(0, 10);
    const m = clean.match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
    if (m) {
      const idx = MONTHS_ID.findIndex((x) => x.toLowerCase() === m[2].toLowerCase());
      if (idx >= 0) return `${m[3]}-${pad2(idx + 1)}-${pad2(m[1])}`;
    }
    const dm = clean.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/);
    if (dm) return `${dm[3]}-${pad2(dm[2])}-${pad2(dm[1])}`;
    return todayIso();
  }

  function triwulanFromMonth(monthNumber) {
    const m = Number(monthNumber) || currentMonth();
    if (m <= 3) return "I";
    if (m <= 6) return "II";
    if (m <= 9) return "III";
    return "IV";
  }

  function monthsForTriwulan(triwulan) {
    const t = String(triwulan || "I").trim().toUpperCase();
    if (t === "I" || t === "1") return [1, 2, 3];
    if (t === "II" || t === "2") return [4, 5, 6];
    if (t === "III" || t === "3") return [7, 8, 9];
    return [10, 11, 12];
  }

  function weekLabelFromDateIso(isoStr) {
    const parts = String(isoStr || "").split("-");
    const day = parseInt(parts[2] || "1", 10) || 1;
    if (day <= 7) return "pertama";
    if (day <= 14) return "kedua";
    if (day <= 21) return "ketiga";
    return "ke empat";
  }

  function formatAbsentDetails(alphaNames, sickNames, permitNames) {
    const a = (alphaNames || []).filter(Boolean);
    const s = (sickNames || []).filter(Boolean);
    const p = (permitNames || []).filter(Boolean);
    const parts = [];
    if (a.length) parts.push(`Alpa: ${a.join(", ")}`);
    if (s.length) parts.push(`Sakit: ${s.join(", ")}`);
    if (p.length) parts.push(`Izin: ${p.join(", ")}`);
    return parts.length ? parts.join(" | ") : "Nihil (Hadir Semua)";
  }

  function parseAbsentDetails(text) {
    const raw = String(text || "").trim();
    const res = { alpha: [], sick: [], permit: [] };
    if (!raw || raw.toLowerCase().includes("nihil")) return res;
    raw.split("|").forEach((seg) => {
      const s = seg.trim();
      if (/^alpa\s*:/i.test(s)) {
        res.alpha = s.replace(/^alpa\s*:/i, "").split(",").map((x) => x.trim()).filter(Boolean);
      } else if (/^sakit\s*:/i.test(s)) {
        res.sick = s.replace(/^sakit\s*:/i, "").split(",").map((x) => x.trim()).filter(Boolean);
      } else if (/^izin\s*:/i.test(s)) {
        res.permit = s.replace(/^izin\s*:/i, "").split(",").map((x) => x.trim()).filter(Boolean);
      }
    });
    return res;
  }

  function defaultWaktuRangeForKbm(day, startJam, endJam) {
    const isFriday = String(day || "").toUpperCase().includes("JUMAT");
    const slots = isFriday
      ? [
          ["07:00", "07:35"], ["07:35", "08:10"], ["08:10", "08:45"], ["08:45", "09:20"],
          ["09:35", "10:10"], ["10:10", "10:45"], ["10:45", "11:20"], ["11:20", "11:55"]
        ]
      : [
          ["07:00", "07:45"], ["07:45", "08:30"], ["08:30", "09:15"], ["09:15", "10:00"],
          ["10:15", "11:00"], ["11:00", "11:45"], ["12:15", "13:00"], ["13:00", "13:45"],
          ["13:45", "14:30"], ["14:30", "15:15"]
        ];
    const sIdx = Math.max(0, Math.min(slots.length - 1, (Number(startJam) || 1) - 1));
    const eIdx = Math.max(sIdx, Math.min(slots.length - 1, (Number(endJam) || sIdx + 1) - 1));
    return `${slots[sIdx][0]} - ${slots[eIdx][1]}`;
  }

  function normalizeClassKey(cls) {
    return String(cls || "").trim().replace(/\s+/g, " ").toUpperCase();
  }

  function parseNilaiInput(raw) {
    const clean = String(raw == null ? "" : raw).trim().replace(",", ".");
    if (!clean) return null;
    const num = Number(clean);
    if (!Number.isFinite(num) || num < 0 || num > 100) return NaN;
    return Math.round(num * 10) / 10;
  }

  function statusFromNilai(nilai, kkm) {
    if (nilai === null || nilai === "" || Number.isNaN(Number(nilai))) return "Belum";
    return Number(nilai) >= (Number(kkm) || 75) ? "Tuntas" : "Remedial";
  }

  function compressImageToBase64(file, maxDim, quality) {
    const limit = maxDim || 1280;
    const q = quality || 0.78;
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Gagal membaca file foto."));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Format foto tidak didukung."));
        img.onload = () => {
          let w = img.width;
          let h = img.height;
          if (w > limit || h > limit) {
            const ratio = Math.min(limit / w, limit / h);
            w = Math.round(w * ratio);
            h = Math.round(h * ratio);
          }
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          const dataUrl = canvas.toDataURL("image/jpeg", q);
          const base64 = dataUrl.split(",")[1] || "";
          resolve({ base64: base64, dataUrl: dataUrl, mimeType: "image/jpeg" });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function showLoading(title, message) {
    const el = document.getElementById("loading-overlay");
    if (!el) return;
    const tEl = document.getElementById("loading-title");
    const mEl = document.getElementById("loading-message");
    if (tEl) tEl.textContent = title || "Memproses Sinkronisasi Database...";
    if (mEl) mEl.textContent = message || "Mohon tunggu sebentar...";
    el.classList.remove("hidden");
  }

  function hideLoading() {
    const el = document.getElementById("loading-overlay");
    if (el) el.classList.add("hidden");
  }

  function showToast(message, type) {
    const root = document.getElementById("toast-root");
    if (!root) return;
    const item = document.createElement("div");
    item.className = `toast-item ${type || ""}`;
    item.textContent = String(message || "");
    root.appendChild(item);
    setTimeout(() => {
      item.style.opacity = "0";
      item.style.transition = "opacity 0.25s ease";
      setTimeout(() => item.remove(), 260);
    }, 3200);
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_) {}
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch (_) {
      return false;
    }
  }

  function openModal(html, opts) {
    const root = document.getElementById("modal-root");
    if (!root) return null;
    const backdrop = document.createElement("div");
    backdrop.className = "modal-backdrop";
    backdrop.innerHTML = `<div class="modal-sheet ${opts && opts.fullscreen ? "fullscreen" : ""}">${html}</div>`;
    const close = () => {
      backdrop.remove();
      if (opts && typeof opts.onClose === "function") opts.onClose();
    };
    if (!(opts && opts.preventBackdropClose)) {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) close();
      });
    }
    backdrop._close = close;
    root.appendChild(backdrop);
    return backdrop;
  }

  function closeAllModals() {
    const root = document.getElementById("modal-root");
    if (root) root.innerHTML = "";
  }

  function applyThemePreferences(prefs) {
    const p = prefs || {};
    const dark = p.darkMode !== false;
    const flat = Boolean(p.flatMode);
    const html = document.documentElement;
    html.setAttribute("data-theme", dark ? "dark" : "light");
    html.setAttribute("data-ui", flat ? "flat" : "neu");

    const meta = document.getElementById("meta-theme-color");
    if (meta) meta.setAttribute("content", dark ? "#1E222A" : "#E6EBF2");

    const customBtn = dark ? p.darkBtnColor : p.lightBtnColor;
    const customIcon = dark ? p.darkIconColor : p.lightIconColor;
    const customText = dark ? p.darkTextColor : p.lightTextColor;

    if (customBtn) {
      html.style.setProperty("--custom-btn-surface", `color-mix(in srgb, ${customBtn} 22%, var(--surface-white))`);
      html.style.setProperty("--custom-btn-solid", customBtn);
    } else {
      html.style.removeProperty("--custom-btn-surface");
      html.style.removeProperty("--custom-btn-solid");
    }
    if (customIcon) html.style.setProperty("--custom-icon", customIcon);
    else html.style.removeProperty("--custom-icon");
    if (customText) html.style.setProperty("--custom-text", customText);
    else html.style.removeProperty("--custom-text");
  }

  function bindLongPress(el, onLongPress, onClick) {
    if (!el) return;
    let timer = null;
    let fired = false;
    const start = () => {
      fired = false;
      timer = setTimeout(() => {
        fired = true;
        if (typeof onLongPress === "function") onLongPress();
      }, 850);
    };
    const cancel = () => {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    };
    el.addEventListener("touchstart", start, { passive: true });
    el.addEventListener("touchend", () => {
      cancel();
      if (!fired && typeof onClick === "function") onClick();
    });
    el.addEventListener("touchcancel", cancel);
    el.addEventListener("mousedown", start);
    el.addEventListener("mouseup", () => {
      cancel();
      if (!fired && typeof onClick === "function") onClick();
    });
    el.addEventListener("mouseleave", cancel);
  }

  const ICONS = {
    back: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M15 18l-6-6 6-6"/></svg>`,
    close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 6L6 18M6 6l12 12"/></svg>`,
    refresh: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>`,
    more: `<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>`,
    plus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 5v14M5 12h14"/></svg>`,
    book: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
    calendar: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>`,
    note: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/></svg>`,
    grade: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>`,
    users: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    shield: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
    apps: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>`,
    sun: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`,
    moon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`,
    palette: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="13.5" cy="6.5" r=".8"/><circle cx="17.5" cy="10.5" r=".8"/><circle cx="8.5" cy="7.5" r=".8"/><circle cx="6.5" cy="12.5" r=".8"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.6-.7 1.6-1.6 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.7-1.6 1.6-1.6H16c3.3 0 6-2.7 6-6 0-4.9-4.5-8.6-10-8.6z"/></svg>`,
    download: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5M12 15V3"/></svg>`,
    trash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>`,
    edit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>`,
    sparkles: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/></svg>`,
    chevronRight: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M9 18l6-6-6-6"/></svg>`,
    logout: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5M21 12H9"/></svg>`,
    share: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>`,
    camera: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>`
  };

  const Utils = {
    MONTHS_ID: MONTHS_ID,
    DAYS_ID: DAYS_ID,
    SCHEDULE_DAYS: SCHEDULE_DAYS,
    ICONS: ICONS,
    escapeHtml: escapeHtml,
    isBelajarIdEmail: isBelajarIdEmail,
    pad2: pad2,
    todayIso: todayIso,
    currentMonth: currentMonth,
    currentYear: currentYear,
    getMonthName: getMonthName,
    buildMonthTabKey: buildMonthTabKey,
    parseMonthTabKey: parseMonthTabKey,
    formatIsoToIndonesian: formatIsoToIndonesian,
    parseIndonesianDateToIso: parseIndonesianDateToIso,
    triwulanFromMonth: triwulanFromMonth,
    monthsForTriwulan: monthsForTriwulan,
    weekLabelFromDateIso: weekLabelFromDateIso,
    formatAbsentDetails: formatAbsentDetails,
    parseAbsentDetails: parseAbsentDetails,
    defaultWaktuRangeForKbm: defaultWaktuRangeForKbm,
    normalizeClassKey: normalizeClassKey,
    parseNilaiInput: parseNilaiInput,
    statusFromNilai: statusFromNilai,
    compressImageToBase64: compressImageToBase64,
    showLoading: showLoading,
    hideLoading: hideLoading,
    showToast: showToast,
    copyText: copyText,
    openModal: openModal,
    closeAllModals: closeAllModals,
    applyThemePreferences: applyThemePreferences,
    bindLongPress: bindLongPress
  };

  global.JurnalUtils = Utils;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = Utils;
  }
})(typeof window !== "undefined" ? window : globalThis);
