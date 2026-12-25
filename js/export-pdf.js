/* Generator Pratinjau & Cetak/Simpan PDF Resmi A4 (Kop 2 Logo SMKN 1 Mondokan) untuk iOS */
(function (global) {
  "use strict";

  function kopSekolahHtml(subtitle) {
    return `
      <div class="pdf-kop">
        <img src="./assets/logo-jateng.png" alt="Logo Jawa Tengah" />
        <div class="pdf-kop-center">
          <div style="font-size:10pt; font-weight:bold;">PEMERINTAH PROVINSI JAWA TENGAH</div>
          <div style="font-size:10pt; font-weight:bold;">DINAS PENDIDIKAN DAN KEBUDAYAAN</div>
          <div style="font-size:13pt; font-weight:bold;">SMK NEGERI 1 MONDOKAN</div>
          <div style="font-size:8.5pt;">Jl. Raya Mondokan - Sukodono Km. 1, Kab. Sragen, Jawa Tengah</div>
          <div style="font-size:10.5pt; font-weight:bold; margin-top:4px; text-decoration:underline;">${subtitle}</div>
        </div>
        <img src="./assets/logo-smkn1.png" alt="Logo SMKN 1 Mondokan" />
      </div>
    `;
  }

  function signatureHtml(profile, tanggalLabel) {
    const U = global.JurnalUtils;
    const cfg = global.APP_CONFIG || {};
    return `
      <div class="pdf-sign">
        <div style="width:45%; text-align:center;">
          <div>Mengetahui,</div>
          <div>Kepala SMK Negeri 1 Mondokan</div>
          <div style="height:56px;"></div>
          <div style="font-weight:bold; text-decoration:underline;">${U.escapeHtml(cfg.PRINCIPAL_NAME || "Kepala Sekolah")}</div>
          <div>NIP. ${U.escapeHtml(cfg.PRINCIPAL_NIP || "-")}</div>
        </div>
        <div style="width:45%; text-align:center;">
          <div>Mondokan, ${U.escapeHtml(tanggalLabel || U.formatIsoToIndonesian(U.todayIso()))}</div>
          <div>Guru Mata Pelajaran / Penyusun</div>
          <div style="height:56px;"></div>
          <div style="font-weight:bold; text-decoration:underline;">${U.escapeHtml(profile.fullNameWithTitle || "-")}</div>
          <div>NIP. ${U.escapeHtml(profile.nip || "-")}</div>
        </div>
      </div>
    `;
  }

  function openPdfPreviewAndPrint(title, bodyHtml) {
    const U = global.JurnalUtils;
    const printRoot = document.getElementById("print-root");
    if (printRoot) printRoot.innerHTML = bodyHtml;

    const modal = U.openModal(
      `
        <div class="modal-header">
          <div>
            <div class="modal-title">${U.escapeHtml(title)}</div>
            <div style="font-size:11px; color:var(--text-secondary);">Pratinjau Dokumen PDF (A4)</div>
          </div>
          <button type="button" class="icon-btn" id="btn-pdf-close">${U.ICONS.close}</button>
        </div>
        <div class="modal-body" style="background:#FFFFFF; color:#0F172A; font-family:'Times New Roman', serif;">
          <div style="background:#FEF3C7; color:#92400E; border:1px solid #FBBF24; border-radius:10px; padding:9px 11px; font-family:-apple-system,sans-serif; font-size:11.5px; margin-bottom:12px;">
            <strong>Tip Simpan PDF di iOS:</strong> Ketuk <strong>Cetak / Simpan PDF</strong> di bawah → pada pratinjau cetak iOS, ketuk ikon <strong>Bagikan (Share)</strong> untuk <em>Simpan ke File</em> atau <em>Kirim ke WhatsApp</em>.
          </div>
          <div style="font-size:12px;">${bodyHtml}</div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn" id="btn-pdf-cancel">Tutup</button>
          <button type="button" class="btn btn-primary" style="flex:1;" id="btn-pdf-print">
            ${U.ICONS.download} Cetak / Simpan PDF
          </button>
        </div>
      `,
      { fullscreen: true }
    );

    if (!modal) return;
    modal.querySelector("#btn-pdf-close").addEventListener("click", () => modal._close());
    modal.querySelector("#btn-pdf-cancel").addEventListener("click", () => modal._close());
    modal.querySelector("#btn-pdf-print").addEventListener("click", () => {
      window.print();
    });
  }

  function previewJournalPdf(profile, monthTabKey, entries) {
    const U = global.JurnalUtils;
    const rowsHtml = (entries || []).map((e, i) => `
      <tr>
        <td style="text-align:center;">${i + 1}</td>
        <td>${U.escapeHtml(e.dateFormatted || U.formatIsoToIndonesian(e.dateIso))}</td>
        <td>${U.escapeHtml(e.subject || "-")}</td>
        <td style="text-align:center;">${U.escapeHtml(e.className || "-")}</td>
        <td style="text-align:center;">${U.escapeHtml(e.teachingHours || "-")}</td>
        <td style="text-align:center;">${U.escapeHtml(e.roomName || "-")}</td>
        <td>${U.escapeHtml(e.material || "-")}</td>
        <td>${U.escapeHtml(e.attendanceSummary || `H:${e.presentCount || 0} A:${e.alphaCount || 0} S:${e.sickCount || 0} I:${e.permitCount || 0}`)}</td>
        <td>${U.escapeHtml(e.absentDetails || "Nihil")}</td>
      </tr>
    `).join("") || `<tr><td colspan="9" style="text-align:center;">Belum ada catatan jurnal pada periode ini.</td></tr>`;

    const html = `
      <div class="pdf-page">
        ${kopSekolahHtml("JURNAL MENGAJAR HARIAN GURU")}
        <table style="width:100%; font-size:10pt; margin-bottom:8px;">
          <tr><td style="width:130px;">Nama Guru</td><td>: <strong>${U.escapeHtml(profile.fullNameWithTitle || "-")}</strong></td></tr>
          <tr><td>NIP</td><td>: ${U.escapeHtml(profile.nip || "-")}</td></tr>
          <tr><td>Mata Pelajaran</td><td>: ${U.escapeHtml((profile.subjects || []).join(", ") || "-")}</td></tr>
          <tr><td>Periode Bulan</td><td>: ${U.escapeHtml(monthTabKey)}</td></tr>
        </table>
        <table class="pdf-table">
          <thead>
            <tr>
              <th>No</th><th>Hari / Tanggal</th><th>Mapel</th><th>Kelas</th><th>Jam</th><th>Ruang</th><th>Materi / Kegiatan</th><th>Kehadiran</th><th>Tidak Hadir</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
        ${signatureHtml(profile)}
      </div>
    `;
    openPdfPreviewAndPrint(`PDF Jurnal — ${monthTabKey}`, html);
  }

  function previewPenilaianPdf(profile, penilaian, rows, summary) {
    const U = global.JurnalUtils;
    const rowsHtml = (rows || []).map((r, i) => `
      <tr>
        <td style="text-align:center;">${i + 1}</td>
        <td>${U.escapeHtml(r.nis_siswa || "-")}</td>
        <td>${U.escapeHtml(r.nama_siswa || "-")}</td>
        <td style="text-align:center;">${U.escapeHtml(r.kelas || penilaian.kelas || "-")}</td>
        <td style="text-align:center; font-weight:bold;">${r.nilai !== "" && r.nilai != null ? U.escapeHtml(r.nilai) : "-"}</td>
        <td style="text-align:center;">${U.escapeHtml(r.status || "Belum")}</td>
        <td>${U.escapeHtml(r.catatan || "-")}</td>
      </tr>
    `).join("");

    const html = `
      <div class="pdf-page">
        ${kopSekolahHtml("LAPORAN CATATAN PENILAIAN SISWA")}
        <table style="width:100%; font-size:10pt; margin-bottom:8px;">
          <tr><td style="width:120px;">Judul / Jenis</td><td>: <strong>${U.escapeHtml(penilaian.judul)}</strong> (${U.escapeHtml(penilaian.jenis || "Tugas")})</td></tr>
          <tr><td>Kelas / Mapel</td><td>: ${U.escapeHtml(penilaian.kelas)} — ${U.escapeHtml(penilaian.mapel || "-")}</td></tr>
          <tr><td>KKM / Tanggal</td><td>: ${U.escapeHtml(penilaian.kkm || 75)} | ${U.escapeHtml(penilaian.tanggal || "-")}</td></tr>
          <tr><td>Ringkasan</td><td>: Tuntas: <strong>${summary.tuntas}</strong> | Remedial: <strong>${summary.remedial}</strong> | Belum: <strong>${summary.belum}</strong> | Rata-rata: <strong>${U.escapeHtml(summary.avgText)}</strong></td></tr>
        </table>
        <table class="pdf-table">
          <thead>
            <tr><th>No</th><th>NIS</th><th>Nama Siswa</th><th>Kelas</th><th>Nilai</th><th>Status</th><th>Catatan</th></tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
        ${signatureHtml(profile)}
      </div>
    `;
    openPdfPreviewAndPrint(`PDF Penilaian — ${penilaian.judul}`, html);
  }

  function previewGuruWaliPdf(profile, report) {
    const U = global.JurnalUtils;
    const students = Array.isArray(report.guidedStudents) ? report.guidedStudents : [];
    const studentsRows = students.map((s, idx) => `
      <tr>
        <td style="text-align:center;">${idx + 1}</td>
        <td>${U.escapeHtml(s.noInduk || "-")}</td>
        <td>${U.escapeHtml(s.namaMurid || "-")}</td>
        <td style="text-align:center;">${U.escapeHtml(s.kelas || report.className || "-")}</td>
      </tr>
    `).join("") || `<tr><td colspan="4" style="text-align:center;">Belum ada siswa binaan dipilih.</td></tr>`;

    const photosHtml = [report.photo1Preview || report.photo1DriveUrl, report.photo2Preview || report.photo2DriveUrl]
      .filter(Boolean)
      .map((url) => `<img src="${U.escapeHtml(url)}" alt="Dokumentasi" style="width:48%; max-height:190px; object-fit:cover; border:1px solid #333; border-radius:6px;" />`)
      .join("");

    const html = `
      <div class="pdf-page">
        ${kopSekolahHtml("LAPORAN KEGIATAN GURU WALI")}
        <table style="width:100%; font-size:10pt; margin-bottom:10px;">
          <tr><td style="width:150px;">Nama Guru Wali</td><td>: <strong>${U.escapeHtml(profile.fullNameWithTitle || "-")}</strong></td></tr>
          <tr><td>NIP</td><td>: ${U.escapeHtml(profile.nip || "-")}</td></tr>
          <tr><td>Periode / Tanggal</td><td>: Triwulan ${U.escapeHtml(report.triwulan || "I")} ${U.escapeHtml(report.yearNumber || U.currentYear())} — ${U.escapeHtml(report.dateFormatted || U.formatIsoToIndonesian(report.dateIso))}</td></tr>
          <tr><td>Tempat / Waktu</td><td>: ${U.escapeHtml(report.tempat || "-")} | ${U.escapeHtml(report.waktu || "-")}</td></tr>
          <tr><td>Kelas / Kehadiran</td><td>: ${U.escapeHtml(report.className || "-")} (${U.escapeHtml(report.kehadiran || "-")})</td></tr>
          <tr><td>Tema Bimbingan</td><td>: <strong>${U.escapeHtml(report.themePrompt || "-")}</strong></td></tr>
        </table>
        <div style="margin:8px 0;"><strong>1. Pendahuluan</strong><p style="margin:4px 0; text-align:justify;">${U.escapeHtml(report.pendahuluan || "-")}</p></div>
        <div style="margin:8px 0;"><strong>2. Pelaksanaan Kegiatan</strong><p style="margin:4px 0; text-align:justify;">${U.escapeHtml(report.pelaksanaan || "-")}</p></div>
        <div style="margin:8px 0;"><strong>3. Hasil &amp; Tindak Lanjut</strong><p style="margin:4px 0; text-align:justify;">${U.escapeHtml(report.hasil || "-")}</p></div>
        ${photosHtml ? `<div style="margin:10px 0;"><strong>4. Dokumentasi Kegiatan</strong><div style="display:flex; gap:8px; margin-top:6px;">${photosHtml}</div></div>` : ""}
        <div style="margin:10px 0;">
          <strong>Daftar Siswa Binaan (${students.length} Siswa)</strong>
          <table class="pdf-table">
            <thead><tr><th>No</th><th>NIS</th><th>Nama Murid</th><th>Kelas</th></tr></thead>
            <tbody>${studentsRows}</tbody>
          </table>
        </div>
        ${signatureHtml(profile, report.dateFormatted)}
      </div>
    `;
    openPdfPreviewAndPrint(`PDF Guru Wali — Triwulan ${report.triwulan || "I"}`, html);
  }

  function previewWaliKelasPdf(profile, report) {
    const U = global.JurnalUtils;
    const materiRows = (report.materiRows || []).map((m, idx) => `
      <tr>
        <td style="text-align:center;">${idx + 1}</td>
        <td>${U.escapeHtml(m.dateFormatted || U.formatIsoToIndonesian(m.dateIso))}</td>
        <td>${U.escapeHtml(m.materi || "-")}</td>
        <td style="text-align:center;">${m.photoPreview || m.photoDriveUrl ? `<img src="${U.escapeHtml(m.photoPreview || m.photoDriveUrl)}" style="max-width:110px; max-height:75px; object-fit:cover;"/>` : "-"}</td>
      </tr>
    `).join("") || `<tr><td colspan="4" style="text-align:center;">Belum ada materi pembinaan.</td></tr>`;

    const monthsHtml = (report.monthlyAttendances || []).map((mo) => {
      const he = Number(mo.effectiveDays) || 20;
      const rows = (mo.studentRows || []).map((st, i) => {
        const s = Number(st.sick) || 0;
        const iz = Number(st.permit) || 0;
        const a = Number(st.alpha) || 0;
        const tot = s + iz + a;
        const pct = he > 0 ? Math.max(0, 100 - (tot / he) * 100).toFixed(1) + "%" : "-";
        return `<tr>
          <td style="text-align:center;">${i + 1}</td>
          <td>${U.escapeHtml(st.noInduk || "-")}</td>
          <td>${U.escapeHtml(st.namaMurid || "-")}</td>
          <td style="text-align:center;">${s || "-"}</td>
          <td style="text-align:center;">${iz || "-"}</td>
          <td style="text-align:center;">${a || "-"}</td>
          <td style="text-align:center;">${pct}</td>
        </tr>`;
      }).join("");
      return `
        <div class="pdf-page">
          ${kopSekolahHtml(`REKAPITULASI ABSENSI MURID — ${U.getMonthName(mo.monthNumber).toUpperCase()} ${report.yearNumber}`)}
          <div style="margin-bottom:6px;">Kelas: <strong>${U.escapeHtml(report.className || "-")}</strong> | Hari Efektif: <strong>${he} Hari</strong></div>
          <table class="pdf-table">
            <thead><tr><th>No</th><th>NIS</th><th>Nama Murid</th><th>S</th><th>I</th><th>A</th><th>Kehadiran</th></tr></thead>
            <tbody>${rows || `<tr><td colspan="7" style="text-align:center;">Belum ada data siswa.</td></tr>`}</tbody>
          </table>
          ${signatureHtml(profile)}
        </div>
      `;
    }).join("");

    const html = `
      <div class="pdf-page">
        <div class="pdf-cover">
          <div>
            <div style="font-size:15pt; font-weight:bold;">LAPORAN ADMINISTRASI WALI KELAS</div>
            <div style="font-size:12pt; margin-top:6px;">TRIWULAN ${U.escapeHtml(report.triwulan || "I")} — TAHUN ${U.escapeHtml(report.yearNumber || U.currentYear())}</div>
            <div style="font-size:14pt; font-weight:bold; margin-top:8px;">KELAS ${U.escapeHtml(report.className || "-")}</div>
          </div>
          <img src="./assets/logo-smkn1.png" alt="Logo SMKN 1 Mondokan" style="width:140px; height:140px; object-fit:contain;" />
          <div>
            <div>Disusun Oleh:</div>
            <div style="font-weight:bold; font-size:12pt; margin-top:4px;">${U.escapeHtml(profile.fullNameWithTitle || "-")}</div>
            <div>NIP. ${U.escapeHtml(profile.nip || "-")}</div>
            <div style="margin-top:14px; font-weight:bold;">SMK NEGERI 1 MONDOKAN</div>
          </div>
        </div>
      </div>
      <div class="pdf-page">
        ${kopSekolahHtml(`MATERI PEMBINAAN SISWA KELAS ${U.escapeHtml(report.className || "-")}`)}
        <table class="pdf-table">
          <thead><tr><th>No</th><th>Hari / Tanggal</th><th>Materi Pembinaan</th><th>Dokumentasi</th></tr></thead>
          <tbody>${materiRows}</tbody>
        </table>
        ${signatureHtml(profile)}
      </div>
      ${monthsHtml}
    `;
    openPdfPreviewAndPrint(`PDF Wali Kelas — ${report.className || "Laporan"}`, html);
  }

  function previewGuruPiketPdf(profile, report) {
    const U = global.JurnalUtils;
    const sRows = (report.studentPermits || []).map((s, i) => `
      <tr>
        <td style="text-align:center;">${i + 1}</td>
        <td>${U.escapeHtml(s.namaMurid || "-")}</td>
        <td style="text-align:center;">${U.escapeHtml(s.kelas || "-")}</td>
        <td style="text-align:center;">${U.escapeHtml(s.jamKe || "-")}</td>
        <td>${U.escapeHtml(s.ketIzin || "-")}</td>
        <td>${U.escapeHtml(s.alasanIzin || "-")}</td>
      </tr>
    `).join("") || `<tr><td colspan="6" style="text-align:center;">Nihil</td></tr>`;

    const tRows = (report.absentTeachers || []).map((t, i) => `
      <tr>
        <td style="text-align:center;">${i + 1}</td>
        <td>${U.escapeHtml(t.namaGuru || "-")}</td>
        <td>${U.escapeHtml(t.ketTidakHadir || "-")}</td>
        <td>${U.escapeHtml(t.kelasDitinggalkan || "-")}</td>
        <td>${U.escapeHtml(t.tugasKelas || "-")}</td>
      </tr>
    `).join("") || `<tr><td colspan="5" style="text-align:center;">Nihil</td></tr>`;

    const photo = report.photoPreview || report.photoDriveUrl;
    const html = `
      <div class="pdf-page">
        ${kopSekolahHtml("LAPORAN KEGIATAN GURU PIKET")}
        <table style="width:100%; font-size:10pt; margin-bottom:8px;">
          <tr><td style="width:150px;">Nama Guru Piket</td><td>: <strong>${U.escapeHtml(profile.fullNameWithTitle || "-")}</strong></td></tr>
          <tr><td>NIP</td><td>: ${U.escapeHtml(profile.nip || "-")}</td></tr>
          <tr><td>Hari / Tanggal</td><td>: ${U.escapeHtml(report.dateFormatted || U.formatIsoToIndonesian(report.dateIso))} (Minggu ${U.escapeHtml(report.weekOfMonth || "pertama")})</td></tr>
        </table>
        ${photo ? `<div style="margin:8px 0; text-align:center;"><img src="${U.escapeHtml(photo)}" style="max-width:75%; max-height:190px; object-fit:cover; border:1px solid #333; border-radius:6px;"/></div>` : ""}
        <div style="margin-top:8px;"><strong>Data Siswa yang Izin:</strong></div>
        <table class="pdf-table">
          <thead><tr><th>No</th><th>Nama Siswa</th><th>Kelas</th><th>Jam Ke</th><th>Jenis Izin</th><th>Alasan</th></tr></thead>
          <tbody>${sRows}</tbody>
        </table>
        <div style="margin-top:12px;"><strong>Data Guru yang Tidak Hadir:</strong></div>
        <table class="pdf-table">
          <thead><tr><th>No</th><th>Nama Guru</th><th>Keterangan</th><th>Kelas Ditinggalkan</th><th>Tugas Kelas</th></tr></thead>
          <tbody>${tRows}</tbody>
        </table>
        ${signatureHtml(profile, report.dateFormatted)}
      </div>
    `;
    openPdfPreviewAndPrint(`PDF Guru Piket — ${report.dateFormatted || report.dateIso}`, html);
  }

  global.JurnalPdfExporter = {
    previewJournalPdf: previewJournalPdf,
    previewPenilaianPdf: previewPenilaianPdf,
    previewGuruWaliPdf: previewGuruWaliPdf,
    previewWaliKelasPdf: previewWaliKelasPdf,
    previewGuruPiketPdf: previewGuruPiketPdf
  };
})(typeof window !== "undefined" ? window : globalThis);
