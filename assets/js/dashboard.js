
function numberFormat(value) {
  return Number(value || 0).toLocaleString("id-ID");
}

function setText(id, value) {
  document.getElementById(id).textContent = value;
}

async function loadDashboard() {
  const refreshButton =
    document.getElementById("refreshButton");

  const systemStatus =
    document.getElementById("systemStatus");

  refreshButton.disabled = true;
  refreshButton.textContent = "Memuat data...";

  systemStatus.className = "system-status";
  systemStatus.textContent =
    "Mengambil statistik dari database Supabase...";

  try {
    const { data, error } =
      await window.db.functions.invoke("rapid-processor", {
        body: {
          action: "adminDashboard"
        }
      });

    if (error) throw new Error(error.message);

    if (!data || data.success !== true) {
      throw new Error(
        data?.message || "Gagal memuat dashboard."
      );
    }

    renderDashboard(data.stats);

    systemStatus.className =
      "system-status success";

    systemStatus.textContent =
      "KONEKSI BERHASIL | Statistik berhasil diperbarui dari Supabase.";

  } catch (error) {
    console.error("Dashboard:", error);

    systemStatus.className =
      "system-status error";

    systemStatus.textContent =
      "GAGAL MEMUAT DATA: " + error.message;

  } finally {
    refreshButton.disabled = false;
    refreshButton.textContent = "↻ Perbarui Data";
  }
}

function renderDashboard(stats) {
  const total = Number(stats.total_pemilih || 0);
  const aktif = Number(stats.pemilih_aktif || 0);
  const nonaktif = Number(stats.pemilih_nonaktif || 0);
  const memilih = Number(stats.sudah_memilih || 0);
  const belum = Number(stats.belum_memilih || 0);
  const kandidat = Number(stats.kandidat_aktif || 0);
  const suara = Number(stats.total_suara || 0);
  const persen = Number(stats.partisipasi || 0);

  setText("totalPemilih", numberFormat(total));
  setText("pemilihAktif", numberFormat(aktif));
  setText("pemilihNonaktif", numberFormat(nonaktif));
  setText("sudahMemilih", numberFormat(memilih));
  setText("belumMemilih", numberFormat(belum));
  setText("kandidatAktif", numberFormat(kandidat));
  setText("totalSuara", numberFormat(suara));
  setText("partisipasi", persen.toFixed(2) + "%");

  setText("progressText", persen.toFixed(2) + "%");

  document.getElementById("progressFill").style.width =
    Math.min(100, Math.max(0, persen)) + "%";

  setText(
    "progressCaption",
    numberFormat(memilih) + " dari " +
    numberFormat(aktif) +
    " peserta aktif telah menggunakan hak pilih."
  );

  setText("summaryTotal", numberFormat(total));
  setText("summaryAktif", numberFormat(aktif));
  setText("summaryMemilih", numberFormat(memilih));
  setText("summaryBelum", numberFormat(belum));
  setText("summaryKandidat", numberFormat(kandidat));
}

window.loadDashboard = loadDashboard;

document
  .getElementById("refreshButton")
  .addEventListener("click", loadDashboard);


/* =====================================
   NAVIGASI SIDEBAR ADMIN
===================================== */

document.addEventListener("DOMContentLoaded", function () {

  const menuButtons =
    document.querySelectorAll(".nav-link");

  const pages =
    document.querySelectorAll(".admin-page");

  menuButtons.forEach(function (button) {

    button.addEventListener("click", function () {

      const target = button.dataset.page;

      // Nonaktifkan seluruh menu
      menuButtons.forEach(function (item) {
        item.classList.remove("active");
      });

      // Sembunyikan seluruh halaman
      pages.forEach(function (page) {
        page.classList.remove("active");
      });

      // Aktifkan menu terpilih
      button.classList.add("active");

      // Tampilkan halaman terpilih
      const selectedPage =
        document.getElementById("page-" + target);

      if (selectedPage) {
        selectedPage.classList.add("active");
      }

    });

  });

});


/* =====================================================
   MODUL REKAP HASIL PEMILIHAN
   ===================================================== */

let dataHasilPemilihan = [];


/* =====================================================
   FORMAT PERSENTASE
   ===================================================== */

function formatPersentase(value) {

  return Number(value || 0).toLocaleString(
    "id-ID",
    {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }
  ) + "%";

}


/* =====================================================
   LOAD HASIL DARI SUPABASE
   ===================================================== */

async function loadResults() {

  const refreshButton =
    document.getElementById("refreshHasilButton");

  const exportButton =
    document.getElementById("exportHasilButton");

  const status =
    document.getElementById("hasilStatus");

  if (!refreshButton || !status) return;

  refreshButton.disabled = true;
  refreshButton.textContent = "Memuat hasil...";

  status.className = "system-status";
  status.textContent =
    "Mengambil hasil pemilihan dari database...";

  try {

    const { data, error } =
      await window.db.functions.invoke(
        "rapid-processor",
        {
          body: {
            action: "adminResults"
          }
        }
      );

    if (error) {
      throw new Error(error.message);
    }

    if (!data || data.success !== true) {
      throw new Error(
        data?.message || "Gagal mengambil hasil pemilihan."
      );
    }

    dataHasilPemilihan =
      Array.isArray(data.hasil)
        ? data.hasil
        : [];

    renderResults(data);

    status.className =
      "system-status success";

    status.textContent =
      "BERHASIL | Data hasil pemilihan berhasil diperbarui.";

    exportButton.disabled =
      dataHasilPemilihan.length === 0;

  } catch (error) {

    console.error(
      "Gagal memuat hasil pemilihan:",
      error
    );

    status.className =
      "system-status error";

    status.textContent =
      "GAGAL MEMUAT HASIL: " + error.message;

  } finally {

    refreshButton.disabled = false;
    refreshButton.textContent =
      "↻ Perbarui Hasil";

  }

}


/* =====================================================
   RENDER HASIL
   ===================================================== */

function renderResults(data) {

  const hasil =
    dataHasilPemilihan;

  const total =
    Number(data.total_suara || 0);

  document.getElementById(
    "hasilTotalSuara"
  ).textContent =
    numberFormat(total);

  document.getElementById(
    "hasilJumlahKandidat"
  ).textContent =
    numberFormat(data.jumlah_kandidat || 0);

  document.getElementById(
    "hasilKandidatTeratas"
  ).textContent =
    hasil.length > 0
      ? "No. " + hasil[0].nomor_urut
      : "-";

  document.getElementById(
    "hasilWaktuPembaruan"
  ).textContent =
    "Pembaruan: " +
    new Date(data.waktu_pembaruan).toLocaleString(
      "id-ID"
    );

  renderHasilGrafik(hasil);

  renderHasilTabel(hasil);

}


/* =====================================================
   GRAFIK PEROLEHAN SUARA
   ===================================================== */

function renderHasilGrafik(hasil) {

  const container =
    document.getElementById("hasilGrafik");

  if (!hasil.length) {

    container.innerHTML =
      '<div class="module-status">' +
      'Belum ada suara masuk.' +
      '</div>';

    return;

  }

  const suaraMaksimal =
    Math.max(
      ...hasil.map(item =>
        Number(item.jumlah_suara || 0)
      ),
      1
    );

  container.innerHTML = "";

  hasil.forEach(item => {

    const suara =
      Number(item.jumlah_suara || 0);

    const persentase =
      Number(item.persentase || 0);

    const lebar =
      (suara / suaraMaksimal) * 100;

    const baris =
      document.createElement("div");

    baris.className =
      "hasil-grafik-item";

    const label =
      document.createElement("div");

    label.className =
      "hasil-grafik-label";

    const nama =
      document.createElement("strong");

    nama.textContent =
      "No. " + item.nomor_urut +
      " - " + item.nama;

    const angka =
      document.createElement("span");

    angka.textContent =
      numberFormat(suara) +
      " suara (" +
      formatPersentase(persentase) +
      ")";

    label.appendChild(nama);
    label.appendChild(angka);

    const track =
      document.createElement("div");

    track.className =
      "hasil-bar-track";

    const bar =
      document.createElement("div");

    bar.className =
      "hasil-bar";

    bar.style.width =
      lebar + "%";

    track.appendChild(bar);

    baris.appendChild(label);
    baris.appendChild(track);

    container.appendChild(baris);

  });

}


/* =====================================================
   TABEL REKAP HASIL
   ===================================================== */

function renderHasilTabel(hasil) {

  const tbody =
    document.getElementById("hasilTableBody");

  tbody.innerHTML = "";

  if (!hasil.length) {

    const row =
      tbody.insertRow();

    const cell =
      row.insertCell();

    cell.colSpan = 5;
    cell.textContent =
      "Belum ada suara masuk.";

    return;

  }

  hasil.forEach(item => {

    const row =
      tbody.insertRow();

    const values = [

      "Peringkat " + item.peringkat,

      item.nomor_urut,

      item.nama,

      numberFormat(item.jumlah_suara),

      formatPersentase(item.persentase)

    ];

    values.forEach(value => {

      const cell =
        row.insertCell();

      cell.textContent = value;

    });

  });

}


/* =====================================================
   EKSPOR EXCEL
   ===================================================== */

function exportHasilExcel() {

  if (!dataHasilPemilihan.length) {

    alert("Belum ada data hasil untuk diekspor.");

    return;

  }

  if (typeof XLSX === "undefined") {

    alert("Library Excel belum berhasil dimuat.");

    return;

  }

  const rows = [

    [
      "REKAP HASIL PEMILIHAN KETUA PC IAI GROBOGAN"
    ],

    [],

    [
      "Peringkat",
      "Nomor Urut",
      "Nama Kandidat",
      "Jumlah Suara",
      "Persentase"
    ]

  ];

  dataHasilPemilihan.forEach(item => {

    rows.push([

      item.peringkat,

      item.nomor_urut,

      item.nama,

      item.jumlah_suara,

      Number(item.persentase || 0)

    ]);

  });

  const worksheet =
    XLSX.utils.aoa_to_sheet(rows);

  worksheet["!cols"] = [
    { wch: 14 },
    { wch: 14 },
    { wch: 35 },
    { wch: 18 },
    { wch: 18 }
  ];

  const workbook =
    XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(
    workbook,
    worksheet,
    "Rekap Hasil"
  );

  XLSX.writeFile(
    workbook,
    "Rekap_Hasil_Pemilihan_PC_IAI_Grobogan.xlsx"
  );

}


/* =====================================================
   EVENT TOMBOL REKAP
   ===================================================== */

document.addEventListener(
  "DOMContentLoaded",
  function () {

    const refreshButton =
      document.getElementById("refreshHasilButton");

    const exportButton =
      document.getElementById("exportHasilButton");

    if (refreshButton) {

      refreshButton.addEventListener(
        "click",
        loadResults
      );

    }

    if (exportButton) {

      exportButton.addEventListener(
        "click",
        exportHasilExcel
      );

    }

    // Muat hasil ketika menu Rekap Hasil dibuka
    document
      .querySelectorAll('.nav-link[data-page="hasil"]')
      .forEach(button => {

        button.addEventListener(
          "click",
          loadResults
        );

      });

  }
);
