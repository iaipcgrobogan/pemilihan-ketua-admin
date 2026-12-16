
/* =========================================
   DATA PESERTA PEMILIHAN
   PC IAI GROBOGAN
========================================= */

(function () {

  "use strict";

  const LIMIT = 50;

  let currentOffset = 0;
  let totalData = 0;
  let currentSearch = "";

  const tableBody =
    document.getElementById("pesertaTableBody");

  const searchInput =
    document.getElementById("searchPeserta");

  const searchButton =
    document.getElementById("searchPesertaButton");

  const refreshButton =
    document.getElementById("refreshPesertaButton");

  const prevButton =
    document.getElementById("pesertaPrevButton");

  const nextButton =
    document.getElementById("pesertaNextButton");

  const messageBox =
    document.getElementById("pesertaMessage");

  if (!tableBody) return;


  // =====================================
  // FORMAT ANGKA
  // =====================================

  function formatNumber(value) {
    return Number(value || 0).toLocaleString("id-ID");
  }


  // =====================================
  // AMANKAN HTML
  // =====================================

  function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);

  }


  // =====================================
  // FORMAT TANGGAL
  // =====================================

  function formatDate(value) {

    if (!value) return "-";

    const date = new Date(value);

    if (isNaN(date.getTime())) return "-";

    return date.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric"
    });

  }


  // =====================================
  // PESAN
  // =====================================

  function showMessage(message, type) {

    messageBox.textContent = message;

    messageBox.className =
      "import-message " + type;

  }


  function clearMessage() {

    messageBox.textContent = "";

    messageBox.className =
      "import-message hidden";

  }


  // =====================================
  // TAMPILKAN RINGKASAN
  // =====================================

  function renderSummary(rows) {

    const aktif = rows.filter(
      item => item.status_aktif === true
    ).length;

    const nonaktif = rows.filter(
      item => item.status_aktif === false
    ).length;

    document.getElementById("pesertaTotal").textContent =
      formatNumber(totalData);

    document.getElementById("pesertaAktif").textContent =
      formatNumber(aktif);

    document.getElementById("pesertaNonaktif").textContent =
      formatNumber(nonaktif);

  }


  // =====================================
  // TAMPILKAN TABEL
  // =====================================

  function renderTable(rows) {

    if (!rows.length) {

      tableBody.innerHTML = `
        <tr>
          <td colspan="6">
            Data peserta tidak ditemukan.
          </td>
        </tr>
      `;

      return;
    }

    tableBody.innerHTML = rows.map((item, index) => {

      const nomor = currentOffset + index + 1;

      const statusAkun = item.status_aktif
        ? '<span class="peserta-badge aktif">AKTIF</span>'
        : '<span class="peserta-badge nonaktif">NONAKTIF</span>';

      const statusMemilih = item.sudah_memilih
        ? '<span class="peserta-badge memilih">SUDAH MEMILIH</span>'
        : '<span class="peserta-badge belum">BELUM MEMILIH</span>';

      return `
        <tr>

          <td>${nomor}</td>

          <td class="peserta-id">
            ${escapeHTML(item.id_pemilih)}
          </td>

          <td>
            ${escapeHTML(item.nama)}
          </td>

          <td>
            ${statusAkun}
          </td>

          <td>
            ${statusMemilih}
          </td>

          <td>
  ${formatDate(item.created_at)}
</td>

<td class="peserta-action-cell">

  <button
    type="button"
    class="peserta-action edit"
    data-action="edit"
    data-id="${escapeHTML(item.id)}"
    data-idpemilih="${escapeHTML(item.id_pemilih)}"
    data-nama="${escapeHTML(item.nama)}"
  >
    Edit
  </button>

  <button
    type="button"
    class="peserta-action status"
    data-action="status"
    data-id="${escapeHTML(item.id)}"
    data-aktif="${item.status_aktif ? "true" : "false"}"
  >
    ${item.status_aktif ? "Nonaktifkan" : "Aktifkan"}
  </button>

  <button
    type="button"
    class="peserta-action delete"
    data-action="delete"
    data-id="${escapeHTML(item.id)}"
    data-nama="${escapeHTML(item.nama)}"
  >
    Hapus
  </button>

</td>

        </tr>
      `;

    }).join("");

  }


  // =====================================
  // PAGINATION
  // =====================================

  function renderPagination() {

    const currentPage =
      Math.floor(currentOffset / LIMIT) + 1;

    const totalPages =
      Math.max(1, Math.ceil(totalData / LIMIT));

    document.getElementById("pesertaPageInfo").textContent =
      `Halaman ${currentPage} dari ${totalPages}`;

    prevButton.disabled =
      currentOffset <= 0;

    nextButton.disabled =
      currentOffset + LIMIT >= totalData;

  }


  // =====================================
  // AMBIL DATA DARI SUPABASE
  // =====================================

  async function loadDataPeserta() {

    clearMessage();

    tableBody.innerHTML = `
      <tr>
        <td colspan="6">
          Mengambil data peserta...
        </td>
      </tr>
    `;

    refreshButton.disabled = true;
    searchButton.disabled = true;

    try {

      const { data, error } =
        await window.db.functions.invoke(
          "rapid-processor",
          {
            body: {
              action: "listPemilih",
              search: currentSearch,
              limit: LIMIT,
              offset: currentOffset
            }
          }
        );

      if (error) {
        throw new Error(error.message);
      }

      if (!data || data.success !== true) {
        throw new Error(
          data?.message || "Gagal memuat data peserta."
        );
      }

      const rows = Array.isArray(data.data)
        ? data.data
        : [];

      totalData = Number(data.total || 0);

      renderTable(rows);
      renderSummary(rows);
      renderPagination();

    } catch (error) {

      console.error("Data peserta:", error);

      tableBody.innerHTML = `
        <tr>
          <td colspan="6">
            Gagal memuat data peserta.
          </td>
        </tr>
      `;

      showMessage(
        "Gagal mengambil data: " + error.message,
        "error"
      );

    } finally {

      refreshButton.disabled = false;
      searchButton.disabled = false;

    }

  }


  // =====================================
  // PENCARIAN
  // =====================================

  function searchPeserta() {

    currentSearch = searchInput.value.trim();

    currentOffset = 0;

    loadDataPeserta();

  }


  searchButton.addEventListener(
    "click",
    searchPeserta
  );


  searchInput.addEventListener(
    "keydown",
    function (event) {

      if (event.key === "Enter") {
        searchPeserta();
      }

    }
  );


  // =====================================
  // REFRESH DATA
  // =====================================

  refreshButton.addEventListener(
    "click",
    function () {
      loadDataPeserta();
    }
  );


  // =====================================
  // HALAMAN SEBELUMNYA
  // =====================================

  prevButton.addEventListener(
    "click",
    function () {

      if (currentOffset >= LIMIT) {

        currentOffset -= LIMIT;

        loadDataPeserta();

      }

    }
  );


  // =====================================
  // HALAMAN BERIKUTNYA
  // =====================================

  nextButton.addEventListener(
    "click",
    function () {

      if (currentOffset + LIMIT < totalData) {

        currentOffset += LIMIT;

        loadDataPeserta();

      }

    }
  );


  // =====================================
  // KLIK MENU DATA PESERTA
  // =====================================

  document
    .querySelector('[data-page="peserta"]')
    .addEventListener("click", function () {

      loadDataPeserta();

    });


  // =====================================
  // AKSES GLOBAL
  // =====================================

  window.loadDataPeserta = loadDataPeserta;

})();
