const API_BASE_URL = "https://dd4.athafa.cloud/api";

function showAuthAlert(message, isSuccess = false, detail = "") {
  const alertBox = document.getElementById("alertBox");
  if (!alertBox) return;

  alertBox.className = `p-4 mb-4 rounded-lg text-sm border ${
    isSuccess
      ? "bg-green-50 text-green-800 border-green-200"
      : "bg-red-50 text-red-800 border-red-200"
  }`;
  alertBox.innerHTML = detail
    ? `<p class="font-semibold">${escapeHtml(message)}</p><p class="mt-1 text-xs">${escapeHtml(detail)}</p>`
    : `<p class="font-medium">${escapeHtml(message)}</p>`;
  alertBox.classList.remove("hidden");
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function setLoadingButton(btn, isLoading, defaultText, loadingText) {
  if (!btn) return;
  btn.disabled = isLoading;
  btn.textContent = isLoading ? loadingText : defaultText;
}

// Handle Login
const loginForm = document.getElementById("loginForm");
if (loginForm) {
  if (localStorage.getItem("token")) {
    window.location.href = "profile.html";
  }

  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("btnLogin");
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    setLoadingButton(btn, true, "Masuk", "Memproses...");

    try {
      const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const result = await res.json();
      if (!res.ok) {
        showAuthAlert(result.message || "Login gagal", false, result.errors || "");
        return;
      }

      localStorage.setItem("token", result.data.token);
      localStorage.setItem("user", JSON.stringify(result.data.user));
      showAuthAlert("Login berhasil! Mengalihkan...", true);

      setTimeout(() => {
        window.location.href = "profile.html";
      }, 600);
    } catch (err) {
      showAuthAlert("Gagal terhubung ke server API.", false);
    } finally {
      setLoadingButton(btn, false, "Masuk", "Memproses...");
    }
  });
}

// Handle Register
const registerForm = document.getElementById("registerForm");
if (registerForm) {
  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("btnRegister");
    const nama = document.getElementById("nama").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    setLoadingButton(btn, true, "Daftar", "Mendaftarkan...");

    try {
      const res = await fetch(`${API_BASE_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nama, email, password }),
      });

      const result = await res.json();
      if (!res.ok) {
        showAuthAlert(result.message || "Registrasi gagal", false, result.errors || "");
        return;
      }

      showAuthAlert("Registrasi berhasil! Silakan login.", true);
      registerForm.reset();
      setTimeout(() => {
        window.location.href = "login.html";
      }, 1000);
    } catch (err) {
      showAuthAlert("Gagal terhubung ke server API.", false);
    } finally {
      setLoadingButton(btn, false, "Daftar", "Mendaftarkan...");
    }
  });
}

// Handle Profile
const profileSection = document.getElementById("profileSection");
if (profileSection) {
  const token = localStorage.getItem("token");
  if (!token) {
    window.location.href = "login.html";
  } else {
    loadProfile(token);
  }
}

async function loadProfile(token) {
  const loading = document.getElementById("loadingProfile");
  const content = document.getElementById("profileContent");

  try {
    const res = await fetch(`${API_BASE_URL}/auth/profile`, {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    if (res.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "login.html";
      return;
    }

    const result = await res.json();
    if (!res.ok) {
      showAuthAlert(result.message || "Gagal memuat profil", false);
      return;
    }

    const user = result.data;
    document.getElementById("userNama").textContent = user.nama;
    document.getElementById("userEmail").textContent = user.email;

    const roleBadge = document.getElementById("userRole");
    roleBadge.textContent = user.role.toUpperCase();
    roleBadge.className =
      user.role === "admin"
        ? "inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-100 text-purple-800"
        : "inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800";

    loading.classList.add("hidden");
    content.classList.remove("hidden");
  } catch (err) {
    showAuthAlert("Gagal terhubung ke server API.", false);
  }
}

function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("jwt_token");
  localStorage.removeItem("user");
  window.location.href = "login.html";
}
