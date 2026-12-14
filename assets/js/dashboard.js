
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
