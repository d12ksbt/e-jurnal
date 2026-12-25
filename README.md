# e-Jurnal Mengajar — Web App SPA & PWA Khusus iOS

Aplikasi web **Single Page Application (SPA) + PWA** khusus perangkat **iOS (iPhone & iPad)** dengan fitur lengkap setara APK Android SMK Negeri 1 Mondokan dan terhubung langsung ke backend `Code.gs` yang sama.

## Fitur Utama
- **Pengunci Perangkat Khusus iOS:**
  - Dibuka di **Android** → menampilkan notifikasi blokir: *"Web Jurnal Mengajar hanya bisa di akses melalui perangkat iOS, gunakan APK android untuk mengakses Jurnal Mengajar"*.
  - Dibuka di **PC/Laptop** → diblokir khusus untuk perangkat iOS.
- **Kartu Mengambang Instal Aplikasi Jurnal Mengajar (iOS):**
  - Muncul otomatis saat dibuka melalui Safari iOS, memandu pemasangan ke **Layar Utama (Add to Home Screen)** dengan ikon resmi sekolah, dan otomatis tersembunyi ketika sudah dibuka dari Layar Utama (*mode standalone*).
- **Fitur Guru & Admin Lengkap:**
  - Login resmi **Google Sign-In** (`.belajar.id` / `@madrasah.kemenag.go.id`), registrasi profil guru, dan alur persetujuan Admin (`Approve`).
  - **Jurnal Mengajar Bulanan** (+ absensi murid kelas & cetak/simpan **PDF** berkop 2 logo resmi).
  - **Jadwal Mengajar KBM** (Siklus 1 & 2 + **Tabel Shortcut Jadwal** berwarna per kelas).
  - **Catatan Penilaian** (Daftar Penilaian khusus kelas dari Jadwal, input nilai cepat 0–100 + status one-tap *Tuntas / Remedial / Belum*, ekspor **`.XLSX`** & **`.PDF`**, serta **Rekap Tanggungan** + salin/bagikan WhatsApp).
  - **Catatan Umum**, **Guru Wali** (checklist murid lintas kelas + AI Gemini + 2 foto + PDF), **Wali Kelas** (materi pembinaan + absensi 3 bulan + PDF), **Guru Piket** (foto + siswa izin + guru tidak hadir + PDF), dan **Utilitas** (tombol 2 baris tanpa link).
  - **Panel Admin** (tekan lama ikon buku / logo) dengan verifikasi password langsung di server.
  - **Tema Dark/Light, Neumorphic/Flat, & Warna Tampilan Kustom**.

## Cara Deploy ke GitHub Pages (Tanpa Build)
1. Upload / push seluruh isi folder `AppWeb_Ios/` ke repository GitHub Pages Anda (misalnya ke cabang `main` atau folder `/docs`, atau repo terpisah).
2. Aktifkan **Settings → Pages** di GitHub hingga mendapatkan URL `https://<username>.github.io/<nama-repo>/`.
3. **Wajib — Daftarkan Domain GitHub Pages ke Google Cloud Console** agar tombol *Masuk dengan Google* bekerja:
   - Buka **Google Cloud Console → APIs & Services → Credentials**.
   - Edit **OAuth 2.0 Client ID (Web client)**: `582070269779-ad45etf8i5ugvjck08sgl58g806op46b.apps.googleusercontent.com`.
   - Pada bagian **Authorized JavaScript origins**, tambahkan `https://<username>.github.io`.
   - Pada bagian **Authorized redirect URIs**, tambahkan URL lengkap SPA iOS Anda (misalnya `https://<username>.github.io/<nama-repo>/` dan `https://<username>.github.io/<nama-repo>/index.html`).
   - Klik **Save**.
4. **Update Deployment `Code.gs`:**
   - Salin `Code.gs` terbaru ke Apps Script proyek Master, lalu klik **Deploy → Manage deployments → Edit → New version → Deploy** agar verifikasi aman Google ID Token & `verifyAdminAccess` aktif.
