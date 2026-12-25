/* Pengunci akses perangkat khusus iOS (iPhone / iPad / iPadOS) */
(function (global) {
  "use strict";

  function detectDevice(userAgent, platform, maxTouchPoints, isStandaloneFlag) {
    const ua = String(userAgent || "");
    const plat = String(platform || "");
    const touches = Number(maxTouchPoints || 0);

    const isAndroid = /android/i.test(ua);
    const isClassicIOS = /iPhone|iPad|iPod/i.test(ua) && !isAndroid;
    // iPadOS 13+ Safari melaporkan desktop UA ("Macintosh") namun memiliki layar sentuh multitouch (>1)
    const isIPadOSDesktopUA =
      !isAndroid &&
      (/Macintosh/i.test(ua) || plat === "MacIntel") &&
      touches > 1;
    const isIOS = isClassicIOS || isIPadOSDesktopUA;

    const isIOSNonSafariBrowser =
      isIOS && /CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo|GSA/i.test(ua);
    const isIOSSafari = isIOS && !isIOSNonSafariBrowser && /Safari/i.test(ua);

    let blockReason = null;
    let blockMessage = "";
    if (isAndroid) {
      blockReason = "android";
      blockMessage =
        (global.APP_CONFIG && global.APP_CONFIG.ANDROID_BLOCK_MESSAGE) ||
        "Web Jurnal Mengajar hanya bisa di akses melalui perangkat iOS, gunakan APK android untuk mengakses Jurnal Mengajar";
    } else if (!isIOS) {
      blockReason = "non-ios";
      blockMessage =
        (global.APP_CONFIG && global.APP_CONFIG.NON_IOS_BLOCK_MESSAGE) ||
        "Web Jurnal Mengajar hanya bisa di akses melalui perangkat iOS (iPhone / iPad). Gunakan perangkat iOS atau APK Android untuk mengakses Jurnal Mengajar.";
    }

    return {
      isIOS: isIOS,
      isAndroid: isAndroid,
      isIPadOSDesktopUA: isIPadOSDesktopUA,
      isIOSSafari: isIOSSafari,
      isIOSNonSafariBrowser: isIOSNonSafariBrowser,
      isStandalone: Boolean(isStandaloneFlag),
      allowed: isIOS && !isAndroid,
      blockReason: blockReason,
      blockMessage: blockMessage
    };
  }

  function detectCurrentDevice() {
    if (typeof navigator === "undefined") {
      return detectDevice("", "", 0, false);
    }
    const standalone =
      Boolean(navigator.standalone) ||
      (typeof window !== "undefined" &&
        typeof window.matchMedia === "function" &&
        window.matchMedia("(display-mode: standalone)").matches);
    return detectDevice(
      navigator.userAgent || "",
      navigator.platform || "",
      navigator.maxTouchPoints || 0,
      standalone
    );
  }

  function renderBlockedScreen(rootEl, info) {
    if (!rootEl) return;
    const isAndroid = info.blockReason === "android";
    const badgeText = isAndroid ? "Khusus Perangkat iOS" : "Akses Terbatas iOS";
    const subHint = isAndroid
      ? "Perangkat Android terdeteksi. Silakan buka aplikasi menggunakan file APK Android resmi sekolah."
      : "Buka tautan ini melalui Safari di iPhone atau iPad untuk menggunakan Web Jurnal Mengajar versi iOS.";

    rootEl.innerHTML = `
      <div class="center-screen">
        <div class="card" style="width:100%; padding:24px 20px; text-align:center;">
          <div class="auth-logo-wrap">
            <img src="./assets/logo-smkn1.png" alt="Logo SMK Negeri 1 Mondokan" />
          </div>
          <span class="badge badge-red" style="margin-bottom:10px;">${badgeText}</span>
          <h1 style="margin:6px 0 4px; font-size:19px; font-weight:800;">e-Jurnal Mengajar</h1>
          <div style="font-size:12px; color:var(--text-secondary); margin-bottom:16px;">
            SMK Negeri 1 Mondokan
          </div>
          <div class="blocked-banner" role="alert">
            ${info.blockMessage}
          </div>
          <p style="font-size:12px; color:var(--text-muted); margin:14px 0 0; line-height:1.5;">
            ${subHint}
          </p>
        </div>
      </div>
    `;
  }

  const DeviceGuard = {
    detectDevice: detectDevice,
    detectCurrentDevice: detectCurrentDevice,
    renderBlockedScreen: renderBlockedScreen
  };

  global.JurnalDeviceGuard = DeviceGuard;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = DeviceGuard;
  }
})(typeof window !== "undefined" ? window : globalThis);
