
(function () {

  const PAGE_SIZE = 25;

  let monitoringData = [];
  let currentPage = 1;

  const tableBody =
    document.getElementById("monitoringTableBody");

  const searchInput =
    document.getElementById("monitoringSearch");

  const filterSelect =
    document.getElementById("monitoringFilter");

  const refreshButton =
    document.getElementById("refreshMonitoringButton");

  const statusBox =
    document.getElementById("monitoringStatus");

  const prevButton =
    document.getElementById("monitorPrev");

  const nextButton =
    document.getElementById("monitorNext");

  const pageInfo =
    document.getElementById("monitorPageInfo");


  // =========================================
  // FORMAT ANGKA
  // =========================================

  function formatNumber(value) {
    return Number(value || 0).toLocaleString("id-ID");
  }


  // =========================================
  // AMANKAN HTML
  // =========================================

  function escapeHTML(value) {

    return String(value ?? "").replace(
      /[&<>"']/g,
      function (char) {
        return {
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;"
        }[char];
      }
    );

  }


  // =========================================
  // FORMAT TANGGAL
  // =========================================

  function formatTanggal(value) {

    if (!value) return "-";

    const date = new Date(value);

    if (isNaN(date.getTime())) return "-";

    return new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric"
    }).format(date);

  }


  // =========================================
  // AMBIL DATA MONITORING
  // =========================================

  async function loadMonitoring() {

    refreshButton.disabled = true;
    refreshButton.textContent = "Memuat data...";

    statusBox.className = "system-status";
    statusBox.textContent =
      "Mengambil data peserta dari database...";

    try {

      const { data, error } =
        await window.db.functions.invoke(
          "rapid-processor",
          {
            body: {
              action: "adminMonitoring"
            }
          }
        );

      if (error) {
        throw new Error(error.message);
      }

      if (!data || data.success !== true) {
        throw new Error(
          data?.message || "Gagal mengambil data monitoring."
        );
      }

      monitoringData =
        Array.isArray(data.peserta)
          ? data.peserta
          : [];

      currentPage = 1;

      renderStatistik(data.stats || {});
      renderMonitoring();

      statusBox.className =
        "system-status success";

      statusBox.textContent =
        "KONEKSI BERHASIL | " +
        monitoringData.length +
        " data peserta berhasil dimuat.";

    } catch (error) {

      console.error(
        "Monitoring peserta:",
        error
      );

      statusBox.className =
        "system-status error";

      statusBox.textContent =
        "GAGAL MEMUAT DATA: " + error.message;

      tableBody.innerHTML = `
        <tr>
          <td colspan="6" class="monitor-empty">
            Data monitoring gagal dimuat.
          </td>
        </tr>
      `;

    } finally {

      refreshButton.disabled = false;
      refreshButton.textContent = "↻ Perbarui Data";

    }

  }


  // =========================================
  // TAMPILKAN STATISTIK
  // =========================================

  function renderStatistik(stats) {

    document.getElementById("monitorTotal").textContent =
      formatNumber(stats.total);

    document.getElementById("monitorAktif").textContent =
      formatNumber(stats.aktif);

    document.getElementById("monitorSudah").textContent =
      formatNumber(stats.sudah);

    document.getElementById("monitorBelum").textContent =
      formatNumber(stats.belum);

  }


  // =========================================
  // FILTER DATA
  // =========================================

  function getFilteredData() {

    const keyword =
      searchInput.value.trim().toLowerCase();

    const filter =
      filterSelect.value;

    return monitoringData.filter(item => {

      const id =
        String(item.id_pemilih || "").toLowerCase();

      const nama =
        String(item.nama || "").toLowerCase();

      const cocokCari =
        !keyword ||
        id.includes(keyword) ||
        nama.includes(keyword);

      let cocokFilter = true;

      if (filter === "sudah") {
        cocokFilter =
          item.sudah_memilih === true;
      }

      if (filter === "belum") {
        cocokFilter =
          item.status_aktif === true &&
          item.sudah_memilih === false;
      }

      if (filter === "aktif") {
        cocokFilter =
          item.status_aktif === true;
      }

      if (filter === "nonaktif") {
        cocokFilter =
          item.status_aktif === false;
      }

      return cocokCari && cocokFilter;

    });

  }


  // =========================================
  // TAMPILKAN TABEL
  // =========================================

  function renderMonitoring() {

    const filtered = getFilteredData();

    const totalPages = Math.max(
      1,
      Math.ceil(filtered.length / PAGE_SIZE)
    );

    if (currentPage > totalPages) {
      currentPage = totalPages;
    }

    const start =
      (currentPage - 1) * PAGE_SIZE;

    const pageData =
      filtered.slice(start, start + PAGE_SIZE);

    if (!pageData.length) {

      tableBody.innerHTML = `
        <tr>
          <td colspan="6" class="monitor-empty">
            Tidak ada peserta yang ditemukan.
          </td>
        </tr>
      `;

    } else {

      tableBody.innerHTML = pageData.map(
        (item, index) => {

          const statusAkun =
            item.status_aktif
              ? '<span class="monitor-badge aktif">AKTIF</span>'
              : '<span class="monitor-badge nonaktif">NONAKTIF</span>';

          const statusMemilih =
            item.sudah_memilih
              ? '<span class="monitor-badge sudah">SUDAH MEMILIH</span>'
              : '<span class="monitor-badge belum">BELUM MEMILIH</span>';

          return `
            <tr>
              <td>${start + index + 1}</td>

              <td>
                <strong>${escapeHTML(item.id_pemilih)}</strong>
              </td>

              <td>${escapeHTML(item.nama)}</td>

              <td>${statusAkun}</td>

              <td>${statusMemilih}</td>

              <td>${escapeHTML(
                formatTanggal(item.created_at)
              )}</td>
            </tr>
          `;

        }
      ).join("");

    }

    pageInfo.textContent =
      "Halaman " + currentPage +
      " dari " + totalPages +
      " | " + formatNumber(filtered.length) +
      " peserta";

    prevButton.disabled =
      currentPage <= 1;

    nextButton.disabled =
      currentPage >= totalPages;

  }


  // =========================================
  // EVENT PENCARIAN
  // =========================================

  searchInput.addEventListener(
    "input",
    function () {
      currentPage = 1;
      renderMonitoring();
    }
  );


  // =========================================
  // EVENT FILTER
  // =========================================

  filterSelect.addEventListener(
    "change",
    function () {
      currentPage = 1;
      renderMonitoring();
    }
  );


  // =========================================
  // PAGINATION
  // =========================================

  prevButton.addEventListener(
    "click",
    function () {

      if (currentPage > 1) {
        currentPage--;
        renderMonitoring();
      }

    }
  );


  nextButton.addEventListener(
    "click",
    function () {

      const totalPages = Math.ceil(
        getFilteredData().length / PAGE_SIZE
      );

      if (currentPage < totalPages) {
        currentPage++;
        renderMonitoring();
      }

    }
  );


  // =========================================
  // PERBARUI DATA
  // =========================================

  refreshButton.addEventListener(
    "click",
    loadMonitoring
  );


  // =========================================
  // KLIK MENU MONITORING
  // =========================================

  const monitoringMenu =
    document.querySelector(
      '.nav-link[data-page="monitoring"]'
    );

  if (monitoringMenu) {

    monitoringMenu.addEventListener(
      "click",
      loadMonitoring
    );

  }


  // Fungsi dapat dipanggil dari modul lain
  window.loadMonitoring = loadMonitoring;

})();
