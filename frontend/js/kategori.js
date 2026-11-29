const API_BASE_URL = "https://dd4.athafa.cloud/api";
const token = localStorage.getItem("token");

function getHeaders() {
  const headers = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  return headers;
}

function showAlert(message, isSuccess = true) {
  const alertBox = document.getElementById("alertBox");
  alertBox.textContent = message;
  alertBox.className = `p-4 mb-4 rounded text-sm font-medium ${
    isSuccess ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
  }`;
  alertBox.classList.remove("hidden");
  setTimeout(() => alertBox.classList.add("hidden"), 4000);
}

async function fetchKategori() {
  const loading = document.getElementById("loadingIndicator");
  const table = document.getElementById("kategoriTable");
  const tbody = document.getElementById("kategoriBody");

  loading.classList.remove("hidden");
  table.classList.add("hidden");

  try {
    const res = await fetch(`${API_BASE_URL}/kategori`, { headers: getHeaders() });
    if (res.status === 401) {
      window.location.href = "login.html";
      return;
    }

    const result = await res.json();
    tbody.innerHTML = "";

    if (result.data && result.data.length > 0) {
      result.data.forEach((item, index) => {
        tbody.innerHTML += `
          <tr class="hover:bg-gray-50">
            <td class="p-3">${index + 1}</td>
            <td class="p-3 font-medium">${item.nama_kategori}</td>
            <td class="p-3 text-gray-600">${item.deskripsi || "-"}</td>
            <td class="p-3 text-center space-x-2">
              <button onclick="editKategori(${item.id})" class="bg-yellow-500 text-white px-3 py-1 rounded text-xs hover:bg-yellow-600">Edit</button>
              <button onclick="deleteKategori(${item.id})" class="bg-red-600 text-white px-3 py-1 rounded text-xs hover:bg-red-700">Hapus</button>
            </td>
          </tr>
        `;
      });
    } else {
      tbody.innerHTML = `<tr><td colspan="4" class="p-4 text-center text-gray-500">Belum ada data kategori.</td></tr>`;
    }
  } catch (err) {
    showAlert("Gagal terhubung ke server.", false);
  } finally {
    loading.classList.add("hidden");
    table.classList.remove("hidden");
  }
}

document.getElementById("kategoriForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const id = document.getElementById("kategoriId").value;
  const payload = {
    nama_kategori: document.getElementById("namaKategori").value.trim(),
    deskripsi: document.getElementById("deskripsi").value.trim()
  };

  const url = id ? `${API_BASE_URL}/kategori/${id}` : `${API_BASE_URL}/kategori`;
  const method = id ? "PUT" : "POST";

  try {
    const res = await fetch(url, {
      method,
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });

    if (res.status === 401) {
      window.location.href = "login.html";
      return;
    }

    const result = await res.json();
    if (!res.ok) {
      showAlert(result.errors || result.message || "Terjadi kesalahan", false);
      return;
    }

    showAlert(result.message, true);
    resetForm();
    fetchKategori();
  } catch (err) {
    showAlert("Gagal mengirim data ke server.", false);
  }
});

async function editKategori(id) {
  try {
    const res = await fetch(`${API_BASE_URL}/kategori/${id}`, { headers: getHeaders() });
    const result = await res.json();
    if (res.ok) {
      document.getElementById("kategoriId").value = result.data.id;
      document.getElementById("namaKategori").value = result.data.nama_kategori;
      document.getElementById("deskripsi").value = result.data.deskripsi;
      document.getElementById("formTitle").textContent = "Edit Kategori";
      document.getElementById("btnSubmit").textContent = "Update";
      document.getElementById("btnCancel").classList.remove("hidden");
    }
  } catch (err) {
    showAlert("Gagal mengambil detail kategori.", false);
  }
}

async function deleteKategori(id) {
  if (!confirm("Yakin ingin menghapus kategori ini?")) return;

  try {
    const res = await fetch(`${API_BASE_URL}/kategori/${id}`, {
      method: "DELETE",
      headers: getHeaders()
    });
    const result = await res.json();
    if (!res.ok) {
      showAlert(result.message || "Gagal menghapus kategori", false);
      return;
    }
    showAlert(result.message, true);
    fetchKategori();
  } catch (err) {
    showAlert("Gagal menghapus data.", false);
  }
}

function resetForm() {
  document.getElementById("kategoriForm").reset();
  document.getElementById("kategoriId").value = "";
  document.getElementById("formTitle").textContent = "Tambah Kategori Baru";
  document.getElementById("btnSubmit").textContent = "Simpan";
  document.getElementById("btnCancel").classList.add("hidden");
}

fetchKategori();
