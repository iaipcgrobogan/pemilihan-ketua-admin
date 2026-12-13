
const loginSection =
  document.getElementById("loginSection");

const dashboardSection =
  document.getElementById("dashboardSection");

const loginMessage =
  document.getElementById("loginMessage");

const loginButton =
  document.getElementById("loginButton");

const logoutButton =
  document.getElementById("logoutButton");

function verifyAdmin(user) {
  return Boolean(
    user &&
    user.app_metadata &&
    user.app_metadata.role === "admin"
  );
}

function showLogin(message = "") {
  loginSection.classList.remove("hidden");
  dashboardSection.classList.add("hidden");
  logoutButton.classList.add("hidden");

  if (message) {
    loginMessage.textContent = message;
    loginMessage.className = "system-status error";
  } else {
    loginMessage.classList.add("hidden");
  }
}

async function openDashboard(user) {
  if (!verifyAdmin(user)) {
    await window.db.auth.signOut();
    showLogin("Akun ini tidak memiliki hak administrator.");
    return;
  }

  loginSection.classList.add("hidden");
  dashboardSection.classList.remove("hidden");
  logoutButton.classList.remove("hidden");

  document.getElementById("adminEmail").textContent =
    user.email || "Administrator";

  await window.loadDashboard();
}

document
  .getElementById("loginForm")
  .addEventListener("submit", async (event) => {
    event.preventDefault();

    loginButton.disabled = true;
    loginButton.textContent = "MEMERIKSA LOGIN...";
    loginMessage.classList.add("hidden");

    try {
      const email =
        document.getElementById("email").value.trim();

      const password =
        document.getElementById("password").value;

      const { data, error } =
        await window.db.auth.signInWithPassword({
          email,
          password
        });

      if (error) throw error;

      if (!verifyAdmin(data.user)) {
        await window.db.auth.signOut();
        throw new Error(
          "Akun belum memiliki role administrator."
        );
      }

      await openDashboard(data.user);

    } catch (error) {
      showLogin(error.message);

    } finally {
      loginButton.disabled = false;
      loginButton.textContent = "MASUK ADMIN";
    }
  });

logoutButton.addEventListener("click", async () => {
  await window.db.auth.signOut();
  showLogin("Anda telah keluar dari sistem.");
});

async function restoreSession() {
  try {
    const { data, error } =
      await window.db.auth.getSession();

    if (error) throw error;

    if (data.session?.user) {
      await openDashboard(data.session.user);
    } else {
      showLogin();
    }

  } catch (error) {
    showLogin(error.message);
  }
}

restoreSession();
