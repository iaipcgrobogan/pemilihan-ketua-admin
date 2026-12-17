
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
          <td colspan="7">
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
  class="peserta-action reset"
  data-action="reset"
  data-id="${escapeHTML(item.id)}"
  data-nama="${escapeHTML(item.nama)}"
>
  Reset PIN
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
        <td colspan="7">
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
          <td colspan="7">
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
  // MODAL EDIT PESERTA
  // =====================================

  const editModal =
    document.getElementById("editPesertaModal");

  const editForm =
    document.getElementById("editPesertaForm");

  const editId =
    document.getElementById("editPesertaId");

  const editIdPemilih =
    document.getElementById("editIdPemilih");

  const editNama =
    document.getElementById("editNamaPeserta");

  const saveEditButton =
    document.getElementById("saveEditPeserta");


  function closeEditModal() {

    editModal.classList.add("hidden");

    editForm.reset();

  }


  function openEditModal(button) {

    editId.value = button.dataset.id;

    editIdPemilih.value =
      button.dataset.idpemilih;

    editNama.value =
      button.dataset.nama;

    editModal.classList.remove("hidden");

  }


  document
    .getElementById("closeEditPeserta")
    .addEventListener("click", closeEditModal);


  document
    .getElementById("cancelEditPeserta")
    .addEventListener("click", closeEditModal);


  editModal.addEventListener("click", function(event) {

    if (event.target === editModal) {
      closeEditModal();
    }

  });


  // =====================================
  // SIMPAN PERUBAHAN PESERTA
  // =====================================

  editForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const id = editId.value;

    const id_pemilih =
      editIdPemilih.value.trim().toUpperCase();

    const nama =
      editNama.value.trim();

    if (!id_pemilih || !nama) {
      alert("ID Pemilih dan nama wajib diisi.");
      return;
    }

    saveEditButton.disabled = true;

    saveEditButton.textContent = "Menyimpan...";

    try {

      const { data, error } =
        await window.db.functions.invoke(
          "rapid-processor",
          {
            body: {
              action: "updatePemilih",
              id: id,
              id_pemilih: id_pemilih,
              nama: nama
            }
          }
        );

      if (error) {
        throw new Error(error.message);
      }

      if (!data || data.success !== true) {
        throw new Error(
          data?.message || "Gagal mengubah peserta."
        );
      }

      closeEditModal();

      alert(data.message);

      await loadDataPeserta();

    } catch (error) {

      console.error("Edit peserta:", error);

      alert(error.message);

    } finally {

      saveEditButton.disabled = false;

      saveEditButton.textContent =
        "Simpan Perubahan";

    }

  });


  // =====================================
  // TOMBOL AKSI TABEL
  // =====================================

  tableBody.addEventListener("click", async function(event) {

    const button =
      event.target.closest("button[data-action]");

    if (!button) return;

    const action = button.dataset.action;

    const id = button.dataset.id;

    // ---------------------------------
    // EDIT
    // ---------------------------------

    if (action === "edit") {

      openEditModal(button);

      return;

    }

    // ---------------------------------
// RESET PIN PESERTA
// ---------------------------------

if (action === "reset") {

  const nama = button.dataset.nama;

  const confirmation = confirm(
    `Reset PIN peserta ${nama}?\n\n` +
    `PIN baru akan menjadi 123456.\n` +
    `Peserta harus login kembali menggunakan PIN tersebut.`
  );

  if (!confirmation) return;

  button.disabled = true;
  button.textContent = "Mereset...";

  try {

    const { data, error } =
      await window.db.functions.invoke(
        "rapid-processor",
        {
          body: {
            action: "resetPinPemilih",
            id: id
          }
        }
      );

    if (error) {
      throw new Error(error.message);
    }

    if (!data || data.success !== true) {
      throw new Error(
        data?.message || "Gagal mereset PIN peserta."
      );
    }

    alert(
      `${data.message}\n\n` +
      `ID Peserta: ${nama}\n` +
      `PIN baru: 123456`
    );

    await loadDataPeserta();

  } catch (error) {

    console.error("Reset PIN:", error);

    alert(error.message);

    button.disabled = false;
    button.textContent = "Reset PIN";

  }

  return;
}
     
     // ---------------------------------
    // AKTIFKAN / NONAKTIFKAN
    // ---------------------------------

    if (action === "status") {

      const currentlyActive =
        button.dataset.aktif === "true";

      const nextStatus = !currentlyActive;

      const nama =
        button.closest("tr").children[2].textContent.trim();

      const confirmation = confirm(
        nextStatus
          ? `Aktifkan kembali peserta ${nama}?`
          : `Nonaktifkan peserta ${nama}? Peserta tidak dapat login selama status nonaktif.`
      );

      if (!confirmation) return;

      button.disabled = true;

      try {

        const { data, error } =
          await window.db.functions.invoke(
            "rapid-processor",
            {
              body: {
                action: "setStatusPemilih",
                id: id,
                status_aktif: nextStatus
              }
            }
          );

        if (error) {
          throw new Error(error.message);
        }

        if (!data || data.success !== true) {
          throw new Error(
            data?.message || "Gagal mengubah status."
          );
        }

        alert(data.message);

        await loadDataPeserta();

      } catch (error) {

        console.error("Status peserta:", error);

        alert(error.message);

        button.disabled = false;

      }

      return;

    }

    // ---------------------------------
    // HAPUS
    // ---------------------------------

    if (action === "delete") {

      const nama =
        button.dataset.nama;

      const confirmation = confirm(
        `Yakin menghapus peserta ${nama} secara permanen?\n\nData yang dihapus tidak dapat dikembalikan. Peserta yang sudah memilih tidak dapat dihapus.`
      );

      if (!confirmation) return;

      button.disabled = true;

      try {

        const { data, error } =
          await window.db.functions.invoke(
            "rapid-processor",
            {
              body: {
                action: "deletePemilih",
                id: id
              }
            }
          );

        if (error) {
          throw new Error(error.message);
        }

        if (!data || data.success !== true) {
          throw new Error(
            data?.message || "Gagal menghapus peserta."
          );
        }

        alert(data.message);

        await loadDataPeserta();

      } catch (error) {

        console.error("Hapus peserta:", error);

        alert(error.message);

        button.disabled = false;

      }

    }

  });

  // =====================================
  // AKSES GLOBAL
  // =====================================

  window.loadDataPeserta = loadDataPeserta;

})();
