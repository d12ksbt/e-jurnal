/* Autentikasi Google Sign-In (.belajar.id / @madrasah.kemenag.go.id), registrasi guru, & layar menunggu Approve */
(function (global) {
  "use strict";

  function decodeJwtPayload(token) {
    try {
      const part = String(token || "").split(".")[1];
      if (!part) return null;
      const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
      const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
      const bin = atob(padded);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const jsonStr = new TextDecoder("utf-8").decode(bytes);
      return JSON.parse(jsonStr);
    } catch (_) {
      return null;
    }
  }

  function consumeOAuthRedirectHash() {
    if (typeof window === "undefined") return null;
    const hash = window.location.hash || "";
    if (!hash.includes("id_token=")) return null;
    const params = new URLSearchParams(hash.replace(/^#/, ""));
    const idToken = params.get("id_token");
    if (!idToken) return null;
    try {
      history.replaceState(null, "", window.location.pathname + window.location.search);
    } catch (_) {}
    return idToken;
  }

  function startOAuthRedirectFallback() {
    const cfg = global.APP_CONFIG || {};
    const redirectUri = window.location.origin + window.location.pathname;
    const nonce = "n_" + Date.now() + "_" + Math.random().toString(36).slice(2, 10);
    const url =
      "https://accounts.google.com/o/oauth2/v2/auth?" +
      new URLSearchParams({
        client_id: cfg.GOOGLE_WEB_CLIENT_ID,
        redirect_uri: redirectUri,
        response_type: "id_token",
        scope: "openid email profile",
        nonce: nonce,
        prompt: "select_account"
      }).toString();
    window.location.href = url;
  }

  function parseIdTokenToSession(idToken) {
    const claims = decodeJwtPayload(idToken);
    if (!claims || !claims.email) {
      return { ok: false, error: "Token login Google tidak valid." };
    }
    const email = String(claims.email).trim().toLowerCase();
    if (!global.JurnalUtils.isBelajarIdEmail(email)) {
      return {
        ok: false,
        error: `Akun "${email}" ditolak. Wajib menggunakan akun resmi berdomain .belajar.id atau @madrasah.kemenag.go.id (bukan Gmail biasa).`
      };
    }
    return {
      ok: true,
      session: {
        email: email,
        name: String(claims.name || email.split("@")[0]).trim(),
        picture: String(claims.picture || ""),
        idToken: idToken,
        exp: Number(claims.exp || 0),
        signedInAt: Date.now()
      }
    };
  }

  function mountGoogleSignInButton(containerEl, onCredential, isStandalonePwa) {
    if (!containerEl) return;
    const cfg = global.APP_CONFIG || {};
    let attempts = 0;

    function tryInit() {
      if (global.google && global.google.accounts && global.google.accounts.id) {
        containerEl.innerHTML = "";
        global.google.accounts.id.initialize({
          client_id: cfg.GOOGLE_WEB_CLIENT_ID,
          callback: (resp) => {
            if (resp && resp.credential) onCredential(resp.credential);
          },
          ux_mode: isStandalonePwa ? "redirect" : "popup",
          auto_select: false
        });
        global.google.accounts.id.renderButton(containerEl, {
          theme: document.documentElement.getAttribute("data-theme") === "dark" ? "filled_black" : "outline",
          size: "large",
          type: "standard",
          shape: "pill",
          text: "signin_with",
          locale: "id",
          width: Math.min(310, Math.max(240, containerEl.clientWidth || 280))
        });
        return;
      }
      attempts++;
      if (attempts < 25) {
        setTimeout(tryInit, 200);
      } else {
        containerEl.innerHTML = `
          <button type="button" class="btn btn-primary btn-block" id="btn-google-fallback">
            Masuk dengan Akun Belajar.id
          </button>
        `;
        const fb = containerEl.querySelector("#btn-google-fallback");
        if (fb) fb.addEventListener("click", startOAuthRedirectFallback);
      }
    }

    tryInit();
  }

  function renderLoginScreen(rootEl, opts) {
    const U = global.JurnalUtils;
    const errMsg = (opts && opts.errorMessage) || "";
    const themePrefs = global.JurnalStore.getThemePrefs();

    rootEl.innerHTML = `
      <div class="center-screen">
        <div class="card" style="width:100%; padding:22px 18px; text-align:center;">
          <div class="row-between" style="margin-bottom:10px;">
            <span class="badge badge-blue">Khusus iOS</span>
            <button type="button" class="icon-btn" id="btn-auth-theme" title="Ganti Tema">
              ${themePrefs.darkMode ? U.ICONS.sun : U.ICONS.moon}
            </button>
          </div>
          <div class="auth-logo-wrap" id="auth-logo-admin-trigger" title="Tekan lama untuk Panel Admin">
            <img src="./assets/logo-smkn1.png" alt="Logo SMK Negeri 1 Mondokan" />
          </div>
          <h1 style="margin:4px 0 2px; font-size:20px; font-weight:900;">e-Jurnal Mengajar</h1>
          <div style="font-size:12px; font-weight:700; color:var(--text-secondary); margin-bottom:6px;">
            SMK NEGERI 1 MONDOKAN
          </div>
          <p style="font-size:12px; color:var(--text-muted); margin:0 0 16px;">
            Masuk menggunakan akun Google resmi <strong>.belajar.id</strong> atau <strong>@madrasah.kemenag.go.id</strong>.
          </p>

          ${
            errMsg
              ? `<div class="blocked-banner" style="margin-bottom:14px; font-size:12.5px; padding:11px;">${U.escapeHtml(errMsg)}</div>`
              : ""
          }

          <div id="gsi-button-container" class="gsi-btn-host"></div>

          <button type="button" class="btn btn-block" id="btn-alt-google-redirect" style="margin-top:10px;">
            Masuk Alternatif (Mode Layar Penuh iOS)
          </button>

          <div style="margin-top:14px; font-size:11px; color:var(--text-muted);">
            Akun @gmail.com biasa tidak dapat digunakan. Data otomatis tersinkron dengan versi Android.
          </div>
        </div>
      </div>
    `;

    rootEl.querySelector("#btn-auth-theme").addEventListener("click", () => {
      if (opts && opts.onToggleTheme) opts.onToggleTheme();
    });

    rootEl.querySelector("#btn-alt-google-redirect").addEventListener("click", startOAuthRedirectFallback);

    U.bindLongPress(
      rootEl.querySelector("#auth-logo-admin-trigger"),
      () => {
        if (opts && opts.onOpenAdmin) opts.onOpenAdmin();
      }
    );

    mountGoogleSignInButton(
      rootEl.querySelector("#gsi-button-container"),
      (credential) => {
        if (opts && opts.onGoogleCredential) opts.onGoogleCredential(credential);
      },
      Boolean(opts && opts.isStandalone)
    );
  }

  function renderRegistrationScreen(rootEl, session, existingProfile, onSubmit, onLogout) {
    const U = global.JurnalUtils;
    const defName = (existingProfile && existingProfile.fullNameWithTitle) || session.name || "";
    const defNip = (existingProfile && existingProfile.nip && existingProfile.nip !== "-") ? existingProfile.nip : "";
    const defSubjects =
      existingProfile && Array.isArray(existingProfile.subjects)
        ? existingProfile.subjects.join(", ")
        : "";

    rootEl.innerHTML = `
      <div class="center-screen" style="justify-content:flex-start; padding-top:calc(var(--safe-top) + 18px);">
        <div class="card" style="width:100%;">
          <div class="row-between" style="margin-bottom:12px;">
            <div>
              <div style="font-size:17px; font-weight:900;">Lengkapi Profil Guru</div>
              <div style="font-size:11.5px; color:var(--text-secondary);">${U.escapeHtml(session.email)}</div>
            </div>
            <button type="button" class="btn btn-sm btn-danger" id="btn-reg-logout">Keluar</button>
          </div>
          <form id="teacher-reg-form">
            <div class="field">
              <label class="field-label">Nama Lengkap &amp; Gelar *</label>
              <input class="input" name="fullName" required placeholder="Contoh: Budi Santoso, S.Pd." value="${U.escapeHtml(defName)}" />
            </div>
            <div class="field">
              <label class="field-label">NIP / NI PPPK (isi "-" jika belum ada)</label>
              <input class="input" name="nip" placeholder="Contoh: 198501012010011001" value="${U.escapeHtml(defNip)}" />
            </div>
            <div class="field">
              <label class="field-label">Mata Pelajaran yang Diampu * (pisahkan dengan koma)</label>
              <input class="input" name="subjects" required placeholder="Contoh: Matematika, Informatika" value="${U.escapeHtml(defSubjects)}" />
            </div>
            <button type="submit" class="btn btn-primary btn-block">Simpan &amp; Daftarkan Akun</button>
          </form>
        </div>
      </div>
    `;

    rootEl.querySelector("#btn-reg-logout").addEventListener("click", onLogout);
    rootEl.querySelector("#teacher-reg-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const fullName = String(fd.get("fullName") || "").trim();
      const nip = String(fd.get("nip") || "").trim() || "-";
      const subjects = String(fd.get("subjects") || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      if (!fullName || !subjects.length) {
        U.showToast("Nama lengkap dan minimal 1 mata pelajaran wajib diisi.", "error");
        return;
      }
      onSubmit({ fullNameWithTitle: fullName, nip: nip, subjects: subjects });
    });
  }

  function renderPendingApprovalScreen(rootEl, session, profile, onRefresh, onLogout, onOpenAdmin) {
    const U = global.JurnalUtils;
    const cfg = global.APP_CONFIG || {};
    const waText = encodeURIComponent(
      `Halo Admin e-Jurnal SMKN 1 Mondokan, mohon persetujuan (Approve) akun saya:\nNama: ${profile.fullNameWithTitle || session.name}\nEmail: ${session.email}`
    );
    const waUrl = `https://wa.me/${cfg.ADMIN_WHATSAPP_INTL}?text=${waText}`;

    rootEl.innerHTML = `
      <div class="center-screen">
        <div class="card" style="width:100%; text-align:center; padding:22px 18px;">
          <div class="auth-logo-wrap" id="pending-logo-admin-trigger">
            <img src="./assets/logo-smkn1.png" alt="Logo" />
          </div>
          <span class="badge badge-amber" style="margin-bottom:8px;">Menunggu Persetujuan Admin</span>
          <h2 style="margin:6px 0 4px; font-size:18px; font-weight:900;">${U.escapeHtml(profile.fullNameWithTitle || session.name)}</h2>
          <div style="font-size:12px; color:var(--text-secondary); margin-bottom:14px;">${U.escapeHtml(session.email)}</div>
          <p style="font-size:12.5px; color:var(--text-secondary); margin:0 0 16px;">
            Akun Anda sudah terdaftar di sistem pusat, namun belum disetujui (<strong>Approve = 0</strong>). Silakan hubungi Admin Sekolah untuk aktivasi, lalu tekan <strong>Cek Status</strong>.
          </p>
          <div style="display:flex; flex-direction:column; gap:8px;">
            <button type="button" class="btn btn-primary btn-block" id="btn-pending-check">
              ${U.ICONS.refresh} Cek Status Persetujuan
            </button>
            <a class="btn btn-blue btn-block" href="${waUrl}" target="_blank" rel="noopener">
              Hubungi Admin via WhatsApp (${U.escapeHtml(cfg.ADMIN_WHATSAPP_DISPLAY)})
            </a>
            <button type="button" class="btn btn-danger btn-block" id="btn-pending-logout">
              Ganti Akun / Keluar
            </button>
          </div>
        </div>
      </div>
    `;

    rootEl.querySelector("#btn-pending-check").addEventListener("click", onRefresh);
    rootEl.querySelector("#btn-pending-logout").addEventListener("click", onLogout);
    U.bindLongPress(rootEl.querySelector("#pending-logo-admin-trigger"), onOpenAdmin);
  }

  global.JurnalAuth = {
    decodeJwtPayload: decodeJwtPayload,
    consumeOAuthRedirectHash: consumeOAuthRedirectHash,
    parseIdTokenToSession: parseIdTokenToSession,
    startOAuthRedirectFallback: startOAuthRedirectFallback,
    renderLoginScreen: renderLoginScreen,
    renderRegistrationScreen: renderRegistrationScreen,
    renderPendingApprovalScreen: renderPendingApprovalScreen
  };
})(typeof window !== "undefined" ? window : globalThis);
