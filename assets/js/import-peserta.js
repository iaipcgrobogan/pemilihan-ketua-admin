
/* =========================================
   IMPOR PESERTA MASSAL
   PC IAI GROBOGAN
========================================= */

(function () {
  "use strict";

  let selectedRows = [];
  let validRows = [];

  const fileInput = document.getElementById("participantFile");
  const fileInfo = document.getElementById("fileInfo");
  const previewButton = document.getElementById("previewImportButton");
  const confirmButton = document.getElementById("confirmImportButton");
  const previewArea = document.getElementById("importPreview");
  const previewBody = document.getElementById("previewTableBody");
  const messageBox = document.getElementById("importMessage");
  const resultBox = document.getElementById("importResult");

  if (!fileInput) return;

  function showMessage(message, type) {
    messageBox.textContent = message;
    messageBox.className = "import-message " + type;
    messageBox.classList.remove("hidden");
  }

  function clearMessage() {
    messageBox.textContent = "";
    messageBox.className = "import-message hidden";
  }

  function normaliseHeader(value) {
    return String(value || "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");
  }

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, function (char) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
      }[char];
    });
  }

  function getField(row, aliases) {
    const keys = Object.keys(row);

    for (const alias of aliases) {
      const foundKey = keys.find(
        key => normaliseHeader(key) === alias
      );

      if (foundKey !== undefined) {
        return String(row[foundKey] ?? "").trim();
      }
    }

    return "";
  }

  function validateRows(rows) {
    const result = rows.map((row, index) => {
      const id = getField(row, [
        "idpemilih",
        "id",
        "nomorpeserta",
        "kodepemilih"
      ]).toUpperCase();

      const nama = getField(row, [
        "nama",
        "namapeserta",
        "namalengkap"
      ]);

      const pin = getField(row, [
        "pin",
        "pinakses"
      ]);

      const errors = [];

      if (!id) {
        errors.push("ID kosong");
      } else if (!/^[A-Z0-9_-]{3,30}$/.test(id)) {
        errors.push("Format ID tidak valid");
      }

      if (nama.length < 2 || nama.length > 150) {
        errors.push("Nama harus 2–150 karakter");
      }

      if (!/^[0-9]{6}$/.test(pin)) {
        errors.push("PIN harus tepat 6 angka");
      }

      return {
        nomor: index + 1,
        id_pemilih: id,
        nama: nama,
        pin: pin,
        errors: errors
      };
    });

    // Tandai ID yang muncul lebih dari satu kali dalam file
    const idCounts = {};

    result.forEach(item => {
      if (!item.id_pemilih) return;

      idCounts[item.id_pemilih] =
        (idCounts[item.id_pemilih] || 0) + 1;
    });

    result.forEach(item => {
      if (
        item.id_pemilih &&
        idCounts[item.id_pemilih] > 1
      ) {
        item.errors.push("ID ganda dalam file");
      }
    });

    return result;
  }

  function renderPreview() {
    const total = selectedRows.length;

    validRows = selectedRows.filter(
      item => item.errors.length === 0
    );

    const invalidRows = selectedRows.filter(
      item => item.errors.length > 0
    );

    document.getElementById("previewTotal").textContent = total;
    document.getElementById("previewValid").textContent = validRows.length;
    document.getElementById("previewInvalid").textContent = invalidRows.length;

    previewBody.innerHTML = selectedRows.map(item => {
      const valid = item.errors.length === 0;

      return `
        <tr class="${valid ? "" : "row-invalid"}">
          <td>${item.nomor}</td>
          <td>${escapeHTML(item.id_pemilih)}</td>
          <td>${escapeHTML(item.nama)}</td>
          <td>••••••</td>
          <td class="${valid ? "preview-status-valid" : "preview-status-invalid"}">
            ${valid ? "VALID" : escapeHTML(item.errors.join(", "))}
          </td>
        </tr>
      `;
    }).join("");

    previewArea.classList.remove("hidden");

    confirmButton.disabled =
      validRows.length === 0 ||
      invalidRows.length > 0 ||
      total > 500;
  }

  
  // =========================================
  // UNDUH TEMPLATE EXCEL
  // ID PEMILIH = TEXT
  // PIN = NUMBER, FORMAT 6 DIGIT
  // =========================================

  document
    .getElementById("downloadTemplateButton")
    .addEventListener("click", function () {

      // Sheet utama
      const worksheet = XLSX.utils.aoa_to_sheet([
        ["id_pemilih", "nama", "pin"]
      ]);

      // Siapkan format untuk 500 baris kosong
      for (let row = 2; row <= 501; row++) {

        // Kolom A: ID Pemilih sebagai TEXT
        worksheet["A" + row] = {
          t: "s",
  v: "",
  s: { numFmt: "@" }
};

        // Kolom B: Nama sebagai TEXT
        worksheet["B" + row] = {
          t: "s",
  v: "",
  s: { numFmt: "@" }
};

        // Kolom C: PIN sebagai NUMBER, tampil 6 digit
        worksheet["C" + row] = {
          t: "s",
  v: "",
  s: { numFmt: "000000" }
};
      }

      worksheet["!ref"] = "A1:C501";

      worksheet["!cols"] = [
        { wch: 25 },
        { wch: 35 },
        { wch: 15 }
      ];

      // Workbook
      const workbook = XLSX.utils.book_new();

      XLSX.utils.book_append_sheet(
        workbook,
        worksheet,
        "Data Peserta"
      );

      // Sheet petunjuk
      const petunjuk = XLSX.utils.aoa_to_sheet([
        ["PETUNJUK PENGISIAN TEMPLATE PESERTA"],
        [""],
        ["Kolom", "Format", "Ketentuan"],
        ["id_pemilih", "TEXT", "ID Pemilih 3–30 karakter. Untuk ID angka 16 digit, jangan ubah menjadi Number."],
        ["nama", "TEXT", "Nama peserta 2–150 karakter."],
        ["pin", "NUMBER", "PIN 6 digit. Format tampilan 000000, termasuk jika diawali angka 0."],
        [""],
        ["CATATAN:"],
        ["1. Isi data pada sheet Data Peserta, mulai baris 2."],
        ["2. Maksimal 500 peserta dalam satu kali impor."],
        ["3. Jangan mengubah nama kolom pada baris pertama."],
        ["4. Utamakan menyimpan dan mengunggah file dalam format XLSX."],
        ["5. PIN akan dikirim ke backend dan disimpan sebagai hash."]
      ]);

      petunjuk["!cols"] = [
        { wch: 25 },
        { wch: 15 },
        { wch: 95 }
      ];

      XLSX.utils.book_append_sheet(
        workbook,
        petunjuk,
        "Petunjuk"
      );

      XLSX.writeFile(
        workbook,
        "Template_Impor_Peserta_IAI_Grobogan.xlsx"
      );

    });

  // Ketika file dipilih
  fileInput.addEventListener("change", function () {
    clearMessage();

    resultBox.className = "import-result hidden";
    previewArea.classList.add("hidden");

    selectedRows = [];
    validRows = [];

    confirmButton.disabled = true;
    previewButton.disabled = !fileInput.files.length;

    const file = fileInput.files[0];

    if (!file) {
      fileInfo.textContent = "Belum ada file dipilih.";
      return;
    }

    fileInfo.textContent =
      "File dipilih: " + file.name +
      " (" + (file.size / 1024).toFixed(1) + " KB)";
  });

  // Baca dan validasi file
  previewButton.addEventListener("click", async function () {
    const file = fileInput.files[0];

    if (!file) {
      showMessage("Silakan pilih file terlebih dahulu.", "error");
      return;
    }

    try {
      previewButton.disabled = true;
      previewButton.textContent = "Membaca file...";

      clearMessage();

      const buffer = await file.arrayBuffer();

      const workbook = XLSX.read(buffer, {
        type: "array",
        raw: false
      });

      const firstSheet = workbook.SheetNames[0];

      if (!firstSheet) {
        throw new Error("File tidak memiliki lembar kerja.");
      }

      const worksheet = workbook.Sheets[firstSheet];

      const rows = XLSX.utils.sheet_to_json(worksheet, {
        defval: "",
        raw: false
      });

      if (!rows.length) {
        throw new Error("File tidak berisi data peserta.");
      }

      // Periksa nama kolom
      const headers = Object.keys(rows[0]).map(normaliseHeader);

      const hasId = headers.some(key =>
        ["idpemilih", "id", "nomorpeserta", "kodepemilih"].includes(key)
      );

      const hasNama = headers.some(key =>
        ["nama", "namapeserta", "namalengkap"].includes(key)
      );

      const hasPin = headers.some(key =>
        ["pin", "pinakses"].includes(key)
      );

      if (!hasId || !hasNama || !hasPin) {
        throw new Error(
          "Kolom wajib tidak ditemukan. Gunakan kolom: id_pemilih, nama, pin."
        );
      }

      // Abaikan baris yang benar-benar kosong
      const nonEmptyRows = rows.filter(row =>
        Object.values(row).some(
          value => String(value ?? "").trim() !== ""
        )
      );

      if (!nonEmptyRows.length) {
        throw new Error("Tidak ditemukan baris peserta.");
      }

      if (nonEmptyRows.length > 500) {
        throw new Error(
          "Jumlah peserta " + nonEmptyRows.length +
          " baris. Maksimal 500 peserta dalam satu kali impor."
        );
      }

      
      // 1. Validasi format Excel
      selectedRows = validateRows(nonEmptyRows);

      // 2. Ambil ID yang formatnya sudah benar
      const idsToCheck = [
        ...new Set(
          selectedRows
            .filter(item =>
              /^[A-Z0-9_-]{3,30}$/.test(item.id_pemilih)
            )
            .map(item => item.id_pemilih)
        )
      ];

      // 3. Cocokkan ID dengan database Supabase
      if (idsToCheck.length > 0) {

        const { data, error } =
          await window.db.functions.invoke(
            "rapid-processor",
            {
              body: {
                action: "checkPemilihDuplicates",
                ids: idsToCheck
              }
            }
          );

        if (error) {
          throw new Error(
            "Gagal memeriksa ID ke database: " + error.message
          );
        }

        if (!data || data.success !== true) {
          throw new Error(
            data?.message || "Pemeriksaan ID database gagal."
          );
        }

        const duplicateSet = new Set(
          data.duplicate_ids || []
        );

        // 4. Tandai ID yang sudah terdaftar
        selectedRows.forEach(item => {

          if (duplicateSet.has(item.id_pemilih)) {

            item.errors.push(
              "ID SUDAH TERDAFTAR DI DATABASE"
            );

          }

        });

      }

      // 5. Tampilkan hasil pemeriksaan
      renderPreview();


      const invalidCount = selectedRows.filter(
        item => item.errors.length > 0
      ).length;

      if (invalidCount > 0) {
        showMessage(
          "Ditemukan " + invalidCount +
          " baris bermasalah. Perbaiki file Excel, kemudian unggah ulang.",
          "error"
        );
      } else {
        showMessage(
          "Semua " + selectedRows.length +
          " baris lolos pemeriksaan format. Silakan lanjutkan impor.",
          "success"
        );
      }

    } catch (error) {
      console.error("Pratinjau impor:", error);
      showMessage(error.message || "Gagal membaca file.", "error");

      previewArea.classList.add("hidden");

    } finally {
      previewButton.disabled = false;
      previewButton.textContent = "Periksa dan Tampilkan Data";
    }
  });

  // Kirim data ke Edge Function
  confirmButton.addEventListener("click", async function () {
    if (!validRows.length || validRows.length !== selectedRows.length) {
      showMessage(
        "Periksa kembali data. Masih ada baris yang tidak valid.",
        "error"
      );
      return;
    }

    const yakin = confirm(
      "Anda akan mengimpor " + validRows.length +
      " peserta ke database pemilihan.\n\n" +
      "Peserta dengan ID yang sudah terdaftar akan dihitung sebagai duplikat.\n\n" +
      "Lanjutkan proses impor?"
    );

    if (!yakin) return;

    try {
      confirmButton.disabled = true;
      confirmButton.textContent = "MENGIMPOR PESERTA...";

      previewButton.disabled = true;
      fileInput.disabled = true;

      clearMessage();

      const peserta = validRows.map(item => ({
        id_pemilih: item.id_pemilih,
        nama: item.nama,
        pin: item.pin
      }));

      const { data, error } =
        await window.db.functions.invoke("rapid-processor", {
          body: {
            action: "importPemilih",
            peserta: peserta
          }
        });

      if (error) {
        throw new Error(error.message || "Gagal menghubungi backend.");
      }

      if (!data || data.success !== true) {
        throw new Error(
          data?.message || "Proses impor gagal."
        );
      }

      resultBox.className = "import-result success";
      resultBox.classList.remove("hidden");

      resultBox.innerHTML = `
        <strong>IMPOR PESERTA SELESAI</strong><br><br>
        Total dikirim: <strong>${Number(data.total_dikirim || 0)}</strong><br>
        Berhasil ditambahkan: <strong>${Number(data.berhasil || 0)}</strong><br>
        Duplikat / sudah terdaftar: <strong>${Number(data.duplikat || 0)}</strong><br><br>
        ${escapeHTML(data.message || "Proses impor selesai.")}
      `;

      showMessage(
        "Impor berhasil diproses oleh database.",
        "success"
      );

      // Perbarui statistik Dashboard
      if (typeof window.loadDashboard === "function") {
        await window.loadDashboard();
      }

      // Bersihkan file dan pratinjau setelah berhasil
      fileInput.value = "";
      fileInput.disabled = false;
      previewButton.disabled = true;
      fileInfo.textContent = "Belum ada file dipilih.";

      selectedRows = [];
      validRows = [];
      previewArea.classList.add("hidden");

    } catch (error) {
      console.error("Impor peserta:", error);

      showMessage(
        "IMPOR GAGAL: " + error.message,
        "error"
      );

    } finally {
      confirmButton.disabled = false;
      confirmButton.textContent = "Konfirmasi dan Impor Peserta";

      previewButton.disabled = !fileInput.files.length;
      fileInput.disabled = false;
    }
  });

})();
