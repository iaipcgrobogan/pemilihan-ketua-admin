
// =============================================
// PENGATURAN JADWAL PEMILIHAN
// PC IAI GROBOGAN
// =============================================

const scheduleStartInput =
  document.getElementById("scheduleStart");

const scheduleEndInput =
  document.getElementById("scheduleEnd");

const scheduleMessage =
  document.getElementById("scheduleMessage");

const scheduleButtons = [
  document.getElementById("saveDraftSchedule"),
  document.getElementById("setScheduledElection"),
  document.getElementById("openElectionNow"),
  document.getElementById("closeElectionNow")
];


// =============================================
// FORMAT TANGGAL UNTUK INPUT DATETIME-LOCAL
// =============================================

function scheduleToLocalInput(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const pad = number =>
    String(number).padStart(2, "0");

  return (
    date.getFullYear() + "-" +
    pad(date.getMonth() + 1) + "-" +
    pad(date.getDate()) + "T" +
    pad(date.getHours()) + ":" +
    pad(date.getMinutes())
  );
}


// =============================================
// FORMAT TANGGAL UNTUK TAMPILAN
// =============================================

function scheduleFormatDate(value) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Asia/Jakarta"
  }).format(date) + " WIB";
}


// =============================================
// TAMPILKAN PESAN
// =============================================

function showScheduleMessage(message, type = "success") {
  scheduleMessage.textContent = message;
  scheduleMessage.className =
    "system-status " + type;
  scheduleMessage.classList.remove("hidden");
}


// =============================================
// KUNCI TOMBOL SAAT PROSES
// =============================================

function setScheduleLoading(loading) {
  scheduleButtons.forEach(button => {
    button.disabled = loading;
  });
}


// =============================================
// PANGGIL EDGE FUNCTION
// =============================================

async function callScheduleApi(payload) {
  const { data, error } =
    await window.db.functions.invoke(
      "rapid-processor",
      {
        body: payload
      }
    );

  if (error) {
    throw new Error(error.message);
  }

  if (!data || data.success !== true) {
    throw new Error(
      data?.message || "Permintaan jadwal gagal."
    );
  }

  return data;
}


// =============================================
// TAMPILKAN DATA JADWAL
// =============================================

function renderElectionSchedule(jadwal) {
  scheduleStartInput.value =
    scheduleToLocalInput(jadwal.waktu_mulai);

  scheduleEndInput.value =
    scheduleToLocalInput(jadwal.waktu_selesai);

  document.getElementById(
    "scheduleCurrentStatus"
  ).textContent =
    jadwal.status_pemilihan || "DRAFT";

  document.getElementById(
    "savedScheduleStart"
  ).textContent =
    scheduleFormatDate(jadwal.waktu_mulai);

  document.getElementById(
    "savedScheduleEnd"
  ).textContent =
    scheduleFormatDate(jadwal.waktu_selesai);

  document.getElementById(
    "savedScheduleUpdated"
  ).textContent =
    scheduleFormatDate(jadwal.updated_at);
}


// =============================================
// AMBIL DATA JADWAL
// =============================================

async function loadElectionSchedule() {
  showScheduleMessage(
    "Mengambil pengaturan jadwal dari database...",
    "system-status"
  );

  try {
    const result = await callScheduleApi({
      action: "getElectionSchedule"
    });

    renderElectionSchedule(result.jadwal);

    showScheduleMessage(
      "Jadwal berhasil dimuat dari database.",
      "success"
    );

  } catch (error) {
    console.error("Load jadwal:", error);

    showScheduleMessage(
      "Gagal mengambil jadwal: " + error.message,
      "error"
    );
  }
}


// =============================================
// SIMPAN PERUBAHAN JADWAL
// =============================================

async function saveElectionSchedule(status) {

  const mulai = scheduleStartInput.value;
  const selesai = scheduleEndInput.value;

  if (mulai && selesai) {
    if (new Date(selesai) <= new Date(mulai)) {
      showScheduleMessage(
        "Waktu selesai harus setelah waktu mulai.",
        "error"
      );
      return;
    }
  }

  const konfirmasi = {
    DRAFT: "Simpan pengaturan sebagai Draft?",
    TERJADWAL: "Jadwalkan pembukaan dan penutupan pemilihan?",
    OPEN: "Buka pemilihan sekarang?",
    CLOSED: "Tutup pemilihan sekarang?"
  };

  if (!window.confirm(konfirmasi[status])) {
    return;
  }

  setScheduleLoading(true);

  showScheduleMessage(
    "Menyimpan pengaturan jadwal...",
    "system-status"
  );

  try {

    const result = await callScheduleApi({
      action: "saveElectionSchedule",
      status_pemilihan: status,
      waktu_mulai: mulai
        ? new Date(mulai).toISOString()
        : null,
      waktu_selesai: selesai
        ? new Date(selesai).toISOString()
        : null
    });

    renderElectionSchedule(result.jadwal);

    showScheduleMessage(
      result.message,
      "success"
    );

    if (typeof window.loadDashboard === "function") {
      await window.loadDashboard();
    }

  } catch (error) {

    console.error("Simpan jadwal:", error);

    showScheduleMessage(
      error.message,
      "error"
    );

  } finally {
    setScheduleLoading(false);
  }
}


// =============================================
// EVENT TOMBOL
// =============================================

document
  .getElementById("saveDraftSchedule")
  .addEventListener("click", function () {
    saveElectionSchedule("DRAFT");
  });

document
  .getElementById("setScheduledElection")
  .addEventListener("click", function () {
    saveElectionSchedule("TERJADWAL");
  });

document
  .getElementById("openElectionNow")
  .addEventListener("click", function () {
    saveElectionSchedule("OPEN");
  });

document
  .getElementById("closeElectionNow")
  .addEventListener("click", function () {
    saveElectionSchedule("CLOSED");
  });


// =============================================
// MUAT SAAT MENU JADWAL DIBUKA
// =============================================

const scheduleMenu =
  document.querySelector('[data-page="jadwal"]');

if (scheduleMenu) {
  scheduleMenu.addEventListener("click", function () {
    loadElectionSchedule();
  });
}
