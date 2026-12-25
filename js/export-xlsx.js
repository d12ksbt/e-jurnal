/* Generator file .XLSX (OpenXML ZIP murni JS tanpa library eksternal — 100% offline di iOS Safari) */
(function (global) {
  "use strict";

  const CRC_TABLE = (() => {
    const tbl = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) {
        c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      }
      tbl[i] = c >>> 0;
    }
    return tbl;
  })();

  function crc32(bytes) {
    let crc = 0xFFFFFFFF;
    for (let i = 0; i < bytes.length; i++) {
      crc = CRC_TABLE[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
    }
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }

  function utf8Bytes(str) {
    return new TextEncoder().encode(String(str));
  }

  function escapeXml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  }

  function colLetter(index0) {
    let n = index0 + 1;
    let out = "";
    while (n > 0) {
      const rem = (n - 1) % 26;
      out = String.fromCharCode(65 + rem) + out;
      n = Math.floor((n - 1) / 26);
    }
    return out;
  }

  function buildStoredZip(entries) {
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    for (let i = 0; i < entries.length; i++) {
      const nameBytes = utf8Bytes(entries[i].name);
      const dataBytes = entries[i].data;
      const crc = crc32(dataBytes);
      const size = dataBytes.length;

      const localHeader = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(localHeader.buffer);
      lv.setUint32(0, 0x04034B50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
      lv.setUint16(8, 0, true);      // STORE (no compression)
      lv.setUint16(10, 0, true);
      lv.setUint16(12, 0, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, size, true);
      lv.setUint32(22, size, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      localHeader.set(nameBytes, 30);

      localParts.push(localHeader, dataBytes);

      const centralHeader = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(centralHeader.buffer);
      cv.setUint32(0, 0x02014B50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, 0, true);
      cv.setUint16(14, 0, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, size, true);
      cv.setUint32(24, size, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      centralHeader.set(nameBytes, 46);

      centralParts.push(centralHeader);
      offset += localHeader.length + dataBytes.length;
    }

    const centralOffset = offset;
    let centralSize = 0;
    centralParts.forEach((p) => { centralSize += p.length; });

    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054B50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, centralOffset, true);
    ev.setUint16(20, 0, true);

    const totalLen = centralOffset + centralSize + eocd.length;
    const out = new Uint8Array(totalLen);
    let pos = 0;
    localParts.forEach((p) => { out.set(p, pos); pos += p.length; });
    centralParts.forEach((p) => { out.set(p, pos); pos += p.length; });
    out.set(eocd, pos);
    return out;
  }

  function buildPenilaianXlsxBytes(penilaian, rows, summary) {
    const sheetRowsXml = [];
    const pushRow = (rNum, cells) => {
      const cellsXml = cells.map((cell, cIdx) => {
        const ref = `${colLetter(cIdx)}${rNum}`;
        const styleAttr = cell.s ? ` s="${cell.s}"` : "";
        if (cell.type === "n" && cell.v !== "" && cell.v != null && !Number.isNaN(Number(cell.v))) {
          return `<c r="${ref}"${styleAttr}><v>${Number(cell.v)}</v></c>`;
        }
        return `<c r="${ref}" t="inlineStr"${styleAttr}><is><t>${escapeXml(cell.v)}</t></is></c>`;
      }).join("");
      sheetRowsXml.push(`<row r="${rNum}">${cellsXml}</row>`);
    };

    pushRow(1, [{ v: "REKAP CATATAN PENILAIAN — SMK NEGERI 1 MONDOKAN", s: 1 }]);
    pushRow(2, [{ v: "Judul" }, { v: penilaian.judul || "-" }, { v: "Jenis" }, { v: penilaian.jenis || "-" }]);
    pushRow(3, [{ v: "Kelas" }, { v: penilaian.kelas || "-" }, { v: "Mapel" }, { v: penilaian.mapel || "-" }]);
    pushRow(4, [{ v: "Guru" }, { v: penilaian.nama_guru || "-" }, { v: "KKM / Tanggal" }, { v: `${penilaian.kkm || 75} | ${penilaian.tanggal || "-"}` }]);
    pushRow(6, [
      { v: "No", s: 2 },
      { v: "NIS", s: 2 },
      { v: "Nama Siswa", s: 2 },
      { v: "Kelas", s: 2 },
      { v: "Nilai", s: 2 },
      { v: "Status", s: 2 },
      { v: "Catatan", s: 2 }
    ]);

    (rows || []).forEach((r, idx) => {
      const hasNum = r.nilai !== "" && r.nilai !== null && r.nilai !== undefined && !Number.isNaN(Number(r.nilai));
      pushRow(7 + idx, [
        { v: idx + 1, type: "n", s: 3 },
        { v: r.nis_siswa || "-", s: 3 },
        { v: r.nama_siswa || "-", s: 3 },
        { v: r.kelas || penilaian.kelas || "-", s: 3 },
        hasNum ? { v: Number(r.nilai), type: "n", s: 3 } : { v: "", s: 3 },
        { v: r.status || "Belum", s: 3 },
        { v: r.catatan || "", s: 3 }
      ]);
    });

    const sumRow = 8 + (rows ? rows.length : 0);
    pushRow(sumRow, [
      { v: "Ringkasan", s: 1 },
      { v: `Tuntas: ${summary.tuntas || 0}` },
      { v: `Remedial: ${summary.remedial || 0}` },
      { v: `Belum: ${summary.belum || 0}` },
      { v: `Rata-rata: ${summary.avgText || "-"}` }
    ]);

    const sheetXml =
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
      `<cols>` +
      `<col min="1" max="1" width="6" customWidth="1"/>` +
      `<col min="2" max="2" width="14" customWidth="1"/>` +
      `<col min="3" max="3" width="32" customWidth="1"/>` +
      `<col min="4" max="4" width="14" customWidth="1"/>` +
      `<col min="5" max="5" width="10" customWidth="1"/>` +
      `<col min="6" max="6" width="14" customWidth="1"/>` +
      `<col min="7" max="7" width="30" customWidth="1"/>` +
      `</cols>` +
      `<sheetData>${sheetRowsXml.join("")}</sheetData>` +
      `</worksheet>`;

    const stylesXml =
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
      `<fonts count="3">` +
      `<font><sz val="11"/><name val="Calibri"/></font>` +
      `<font><b/><sz val="12"/><name val="Calibri"/></font>` +
      `<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>` +
      `</fonts>` +
      `<fills count="3">` +
      `<fill><patternFill patternType="none"/></fill>` +
      `<fill><patternFill patternType="gray125"/></fill>` +
      `<fill><patternFill patternType="solid"><fgColor rgb="FF1E3A5F"/><bgColor indexed="64"/></patternFill></fill>` +
      `</fills>` +
      `<borders count="2">` +
      `<border><left/><right/><top/><bottom/><diagonal/></border>` +
      `<border><left style="thin"/><right style="thin"/><top style="thin"/><bottom style="thin"/><diagonal/></border>` +
      `</borders>` +
      `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>` +
      `<cellXfs count="4">` +
      `<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>` +
      `<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>` +
      `<xf numFmtId="0" fontId="2" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>` +
      `<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"/>` +
      `</cellXfs>` +
      `</styleSheet>`;

    const workbookXml =
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
      `<sheets><sheet name="Penilaian" sheetId="1" r:id="rId1"/></sheets>` +
      `</workbook>`;

    const workbookRelsXml =
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
      `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>` +
      `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
      `</Relationships>`;

    const relsXml =
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
      `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>` +
      `</Relationships>`;

    const contentTypesXml =
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
      `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
      `<Default Extension="xml" ContentType="application/xml"/>` +
      `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
      `<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.worksheet+xml"/>` +
      `<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>` +
      `</Types>`;

    return buildStoredZip([
      { name: "[Content_Types].xml", data: utf8Bytes(contentTypesXml) },
      { name: "_rels/.rels", data: utf8Bytes(relsXml) },
      { name: "xl/workbook.xml", data: utf8Bytes(workbookXml) },
      { name: "xl/_rels/workbook.xml.rels", data: utf8Bytes(workbookRelsXml) },
      { name: "xl/styles.xml", data: utf8Bytes(stylesXml) },
      { name: "xl/worksheets/sheet1.xml", data: utf8Bytes(sheetXml) }
    ]);
  }

  async function downloadOrShareXlsx(penilaian, rows, summary) {
    const bytes = buildPenilaianXlsxBytes(penilaian, rows, summary);
    const safeTitle = String(`${penilaian.judul || "Penilaian"}_${penilaian.kelas || ""}`)
      .replace(/[^a-zA-Z0-9._-]+/g, "_")
      .replace(/^_+|_+$/g, "");
    const fileName = `${safeTitle || "Catatan_Penilaian"}.xlsx`;
    const mime = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    const blob = new Blob([bytes], { type: mime });

    // Di iOS 15+, navigator.share dengan File memungkinkan langsung Simpan ke Files / Kirim ke WhatsApp
    try {
      const file = new File([blob], fileName, { type: mime });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: fileName
        });
        return;
      }
    } catch (err) {
      if (err && err.name === "AbortError") return;
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  const XlsxExporter = {
    buildPenilaianXlsxBytes: buildPenilaianXlsxBytes,
    downloadOrShareXlsx: downloadOrShareXlsx
  };

  global.JurnalXlsxExporter = XlsxExporter;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = XlsxExporter;
  }
})(typeof window !== "undefined" ? window : globalThis);
