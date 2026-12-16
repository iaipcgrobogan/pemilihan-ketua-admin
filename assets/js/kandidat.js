
/* =========================================
   MANAJEMEN KANDIDAT
   PC IAI GROBOGAN
========================================= */

(function () {

  "use strict";

  let kandidatData = [];

  const form = document.getElementById("kandidatForm");
  const tableBody = document.getElementById("kandidatTableBody");

  if (!form || !tableBody) return;

  const idInput = document.getElementById("kandidatId");
  const nomorInput = document.getElementById("kandidatNomor");
  const namaInput = document.getElementById("kandidatNama");
  const fotoInput = document.getElementById("kandidatFoto");
  const visiInput = document.getElementById("kandidatVisi");
  const misiInput = document.getElementById("kandidatMisi");

  const saveButton = document.getElementById("saveKandidatButton");
  const cancelButton = document.getElementById("cancelKandidatButton");
  const refreshButton = document.getElementById("refreshKandidatButton");

  const messageBox = document.getElementById("kandidatMessage");
  const loadingBox = document.getElementById("kandidatLoading");

  const formTitle = document.getElementById("kandidatFormTitle");


function normalizeFotoUrl(value) {

  const url = String(value || "").trim();

  if (!url) return "";

  try {

    const parsed = new URL(url);

    if (
      parsed.hostname === "drive.google.com" ||
      parsed.hostname === "www.drive.google.com"
    ) {

      let fileId = "";

      const match = parsed.pathname.match(
        /\/file\/d\/([a-zA-Z0-9_-]+)/
      );

      if (match) {
        fileId = match[1];
      }

      if (!fileId) {
        fileId = parsed.searchParams.get("id") || "";
      }

      if (fileId) {
        return "https://drive.google.com/thumbnail?id=" +
          encodeURIComponent(fileId) +
          "&sz=w1000";
      }

    }

    return url;

  } catch (error) {

    return url;

  }

}

  // =========================================
  // UTILITAS
  // =========================================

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


  function showMessage(message, type = "success") {

    messageBox.textContent = message;

    messageBox.className =
      "system-status " + type;

    messageBox.classList.remove("hidden");

  }


  function clearMessage() {

    messageBox.textContent = "";

    messageBox.className =
      "system-status hidden";

  }


  async function callBackend(payload) {

    const { data, error } =
      await window.db.functions.invoke(
        "rapid-processor",
        {
          body: payload
        }
      );

    if (error) {
      throw new Error(error.message || "Gagal menghubungi backend.");
    }

    if (!data || data.success !== true) {
      throw new Error(
        data?.message || "Permintaan gagal diproses."
      );
    }

    return data;

  }


  // =========================================
  // AMBIL DATA KANDIDAT
  // =========================================

  async function loadKandidat() {

    loadingBox.className = "system-status";
    loadingBox.textContent = "Mengambil data kandidat...";

    refreshButton.disabled = true;
    refreshButton.textContent = "Memuat...";

    try {

      const data = await callBackend({
        action: "listKandidat"
      });

      kandidatData = Array.isArray(data.kandidat)
        ? data.kandidat
        : [];

      renderKandidat();

      loadingBox.className =
        "system-status success";

      loadingBox.textContent =
        "Data kandidat berhasil dimuat.";

    } catch (error) {

      console.error("Data kandidat:", error);

      loadingBox.className =
        "system-status error";

      loadingBox.textContent =
        "Gagal memuat kandidat: " + error.message;

    } finally {

      refreshButton.disabled = false;
      refreshButton.textContent = "↻ Perbarui Data";

    }

  }


  // =========================================
  // TAMPILKAN DATA KANDIDAT
  // =========================================

  function renderKandidat() {

    const total = kandidatData.length;

    const aktif = kandidatData.filter(
      item => item.status_aktif === true
    ).length;

    const nonaktif = total - aktif;

    document.getElementById("totalKandidat").textContent = total;

    document.getElementById("kandidatAktifCount").textContent = aktif;

    document.getElementById("kandidatNonaktifCount").textContent = nonaktif;


    if (total === 0) {

      tableBody.innerHTML = `
        <tr>
          <td colspan="7" style="text-align:center;padding:30px">
            Belum ada kandidat terdaftar.
          </td>
        </tr>
      `;

      return;

    }


    tableBody.innerHTML = kandidatData.map((item, index) => {

      const statusAktif = item.status_aktif === true;

      const foto = item.foto
        ? `<img
             class="kandidat-photo"
             src="${escapeHTML(normalizeFotoUrl(item.foto))}"
             alt="Foto ${escapeHTML(item.nama)}"
             onerror="this.style.display='none'"
           >`
        : `<div class="kandidat-photo-empty">FOTO</div>`;

      return `
        <tr>

          <td>${index + 1}</td>

          <td>${foto}</td>

          <td>
            <strong>${escapeHTML(item.nomor_urut)}</strong>
          </td>

          <td>
            <strong>${escapeHTML(item.nama)}</strong>
          </td>

          <td>
            <button
              type="button"
              class="kandidat-btn detail"
              data-action="detail"
              data-id="${escapeHTML(item.id)}"
            >
              Lihat Visi & Misi
            </button>
          </td>

          <td>
            <span class="kandidat-status ${statusAktif ? "aktif" : "nonaktif"}">
              ${statusAktif ? "AKTIF" : "NONAKTIF"}
            </span>
          </td>

          <td>
            <div class="kandidat-actions">

              <button
                type="button"
                class="kandidat-btn edit"
                data-action="edit"
                data-id="${escapeHTML(item.id)}"
              >
                Edit
              </button>

              <button
                type="button"
                class="kandidat-btn ${statusAktif ? "deactivate" : "activate"}"
                data-action="status"
                data-status="${statusAktif ? "false" : "true"}"
                data-id="${escapeHTML(item.id)}"
              >
                ${statusAktif ? "Nonaktifkan" : "Aktifkan"}
              </button>

            </div>
          </td>

        </tr>
      `;

    }).join("");

  }


  // =========================================
  // RESET FORM
  // =========================================

  function resetForm() {

    form.reset();

    idInput.value = "";

    formTitle.textContent = "Tambah Kandidat";

    saveButton.textContent = "SIMPAN KANDIDAT";

    cancelButton.classList.add("hidden");

    clearMessage();

  }


  // =========================================
  // SIMPAN / EDIT KANDIDAT
  // =========================================

  form.addEventListener("submit", async function (event) {

    event.preventDefault();

    clearMessage();

    const payload = {

      action: "saveKandidat",

      id: idInput.value.trim(),

      nomor_urut: Number(nomorInput.value),

      nama: namaInput.value.trim(),

      foto: normalizeFotoUrl(fotoInput.value.trim()),

      visi: visiInput.value.trim(),

      misi: misiInput.value.trim()

    };


    if (!payload.nomor_urut || !payload.nama || !payload.visi || !payload.misi) {

      showMessage(
        "Nomor urut, nama, visi, dan misi wajib diisi.",
        "error"
      );

      return;

    }


    const isEdit = Boolean(payload.id);

    saveButton.disabled = true;

    saveButton.textContent = "MENYIMPAN...";


    try {

      const data = await callBackend(payload);

      showMessage(data.message, "success");

      resetForm();

      await loadKandidat();

      if (typeof window.loadDashboard === "function") {
        await window.loadDashboard();
      }

    } catch (error) {

      console.error("Simpan kandidat:", error);

      showMessage(
        error.message || "Gagal menyimpan kandidat.",
        "error"
      );

    } finally {

      saveButton.disabled = false;

      saveButton.textContent = isEdit
        ? "PERBARUI KANDIDAT"
        : "SIMPAN KANDIDAT";

    }

  });


  // =========================================
  // EDIT KANDIDAT
  // =========================================

  function editKandidat(id) {

    const item = kandidatData.find(
      kandidat => kandidat.id === id
    );

    if (!item) {
      showMessage("Data kandidat tidak ditemukan.", "error");
      return;
    }

    idInput.value = item.id;

    nomorInput.value = item.nomor_urut;

    namaInput.value = item.nama || "";

    fotoInput.value = item.foto || "";

    visiInput.value = item.visi || "";

    misiInput.value = item.misi || "";

    formTitle.textContent = "Edit Kandidat";

    saveButton.textContent = "PERBARUI KANDIDAT";

    cancelButton.classList.remove("hidden");

    clearMessage();

    form.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });

  }


  // =========================================
  // LIHAT VISI DAN MISI
  // =========================================

  function showDetail(id) {

    const item = kandidatData.find(
      kandidat => kandidat.id === id
    );

    if (!item) return;

    alert(
      "KANDIDAT NOMOR URUT " + item.nomor_urut +
      "\n\n" + item.nama +
      "\n\nVISI:\n" + item.visi +
      "\n\nMISI:\n" + item.misi
    );

  }


  // =========================================
  // AKTIFKAN / NONAKTIFKAN
  // =========================================

  async function changeStatus(id, statusAktif) {

    const item = kandidatData.find(
      kandidat => kandidat.id === id
    );

    if (!item) return;

    const tindakan = statusAktif
      ? "mengaktifkan"
      : "menonaktifkan";

    const yakin = confirm(
      "Anda akan " + tindakan +
      " kandidat:\n\n" +
      item.nama +
      "\n\nLanjutkan?"
    );

    if (!yakin) return;

    try {

      const data = await callBackend({

        action: "setStatusKandidat",

        id: id,

        status_aktif: statusAktif

      });

      showMessage(data.message, "success");

      await loadKandidat();

      if (typeof window.loadDashboard === "function") {
        await window.loadDashboard();
      }

    } catch (error) {

      console.error("Status kandidat:", error);

      showMessage(
        error.message || "Gagal mengubah status kandidat.",
        "error"
      );

    }

  }


  // =========================================
  // EVENT TOMBOL TABEL
  // =========================================

  tableBody.addEventListener("click", function (event) {

    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const id = button.dataset.id;

    const action = button.dataset.action;

    if (action === "edit") {
      editKandidat(id);
      return;
    }

    if (action === "detail") {
      showDetail(id);
      return;
    }

    if (action === "status") {

      changeStatus(
        id,
        button.dataset.status === "true"
      );

    }

  });


  // =========================================
  // EVENT TOMBOL LAINNYA
  // =========================================

  cancelButton.addEventListener("click", resetForm);

  refreshButton.addEventListener("click", loadKandidat);


  // Muat data ketika menu kandidat dibuka
  const kandidatMenu =
    document.querySelector('[data-page="kandidat"]');

  if (kandidatMenu) {

    kandidatMenu.addEventListener("click", function () {
      loadKandidat();
    });

  }


})();
