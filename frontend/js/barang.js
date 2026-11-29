const API_BASE = "https://dd4.athafa.cloud/api";
const BARANG_URL = `${API_BASE}/barang`;
const KATEGORI_URL = `${API_BASE}/kategori`;

const alertBox = document.getElementById("alertBox");
const loadingIndicator = document.getElementById("loadingIndicator");
const barangTableBody = document.getElementById("barangTableBody");
const barangForm = document.getElementById("barangForm");
const formTitle = document.getElementById("formTitle");
const btnSubmit = document.getElementById("btnSubmit");
const btnCancelEdit = document.getElementById("btnCancelEdit");
const barangIdInput = document.getElementById("barangId");
const kategoriSelect = document.getElementById("kategoriId");
const filterKategoriSelect = document.getElementById("filterKategori");
const searchInput = document.getElementById("searchInput");
const btnReload = document.getElementById("btnReload");

const detailModal = document.getElementById("detailModal");
const detailContent = document.getElementById("detailContent");
const btnCloseDetail = document.getElementById("btnCloseDetail");
const btnCloseDetailFooter = document.getElementById("btnCloseDetailFooter");

function getAuthToken() {
  return localStorage.getItem("token") || localStorage.getItem("jwt_token") || "";
}

function buildHeaders(includeJson = true) {
  const headers = {};
  if (includeJson) {
    headers["Content-Type"] = "application/json";
  }
  const token = getAuthToken();
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
}

function showAlert(type, message, detail = "") {
  const styles = {
    success: "bg-green-50 text-green-800 border-green-200",
    error: "bg-red-50 text-red-800 border-red-200",
    validation: "bg-amber-50 text-amber-900 border-amber-300",
  };

  alertBox.className = `rounded-lg p-4 text-sm border ${styles[type] || styles.error}`;
  alertBox.innerHTML = detail
    ? `<p class="font-semibold">${escapeHtml(message)}</p><pre class="mt-1 whitespace-pre-wrap text-xs">${escapeHtml(detail)}</pre>`
    : `<p class="font-medium">${escapeHtml(message)}</p>`;
  alertBox.classList.remove("hidden");
}

function hideAlert() {
  alertBox.classList.add("hidden");
  alertBox.innerHTML = "";
}

function setLoading(isLoading) {
  loadingIndicator.classList.toggle("hidden", !isLoading);
}

function setFormSubmitting(isSubmitting, label = "Simpan Barang") {
  btnSubmit.disabled = isSubmitting;
  btnSubmit.textContent = isSubmitting ? "Menyimpan..." : label;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

async function apiFetch(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      ...buildHeaders(Boolean(options.body)),
      ...(options.headers || {}),
    },
  });

  if (response.status === 401) {
    window.location.href = "login.html";
    return null;
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const err = new Error(payload?.message || `Request gagal (HTTP ${response.status})`);
    err.status = response.status;
    err.errors = payload?.errors || "";
    throw err;
  }

  return payload;
}

function handleApiError(err, fallbackMsg = "Terjadi kesalahan") {
  if (!err) return;
  if (err.status === 422 || err.status === 400) {
    const detailText = typeof err.errors === "object"
      ? JSON.stringify(err.errors, null, 2)
      : String(err.errors || "");
    showAlert("validation", err.message || "Validasi gagal", detailText);
    return;
  }
  showAlert("error", err.message || fallbackMsg);
}

async function loadKategoriOptions() {
  try {
    const res = await apiFetch(KATEGORI_URL);
    if (!res) return;
    const list = Array.isArray(res.data) ? res.data : [];

    kategoriSelect.innerHTML = '<option value="">-- Pilih Kategori --</option>';
    filterKategoriSelect.innerHTML = '<option value="">Semua Kategori</option>';

    list.forEach((kat) => {
      const optForm = document.createElement("option");
      optForm.value = kat.id;
      optForm.textContent = kat.nama_kategori;
      kategoriSelect.appendChild(optForm);

      const optFilter = document.createElement("option");
      optFilter.value = kat.id;
      optFilter.textContent = kat.nama_kategori;
      filterKategoriSelect.appendChild(optFilter);
    });
  } catch (err) {
    kategoriSelect.innerHTML = '<option value="">Gagal memuat kategori</option>';
    handleApiError(err, "Gagal memuat daftar kategori");
  }
}

async function loadBarang() {
  setLoading(true);
  try {
    const params = new URLSearchParams();
    const search = searchInput.value.trim();
    const kategoriId = filterKategoriSelect.value;

    if (search) params.set("search", search);
    if (kategoriId) params.set("kategori_id", kategoriId);

    const queryString = params.toString();
    const url = queryString ? `${BARANG_URL}?${queryString}` : BARANG_URL;

    const res = await apiFetch(url);
    if (!res) return;

    const items = Array.isArray(res.data) ? res.data : [];
    renderTable(items);
  } catch (err) {
    handleApiError(err, "Gagal memuat data barang");
  } finally {
    setLoading(false);
  }
}

function renderTable(items) {
  if (!items.length) {
    barangTableBody.innerHTML = `
      <tr>
        <td colspan="7" class="py-6 text-center text-gray-400">Tidak ada data barang.</td>
      </tr>
    `;
    return;
  }

  barangTableBody.innerHTML = items
    .map((item) => {
      const namaKat = item.kategori?.nama_kategori || `#${item.kategori_id}`;
      return `
        <tr class="hover:bg-gray-50">
          <td class="py-3 px-3 text-gray-600">${escapeHtml(item.id)}</td>
          <td class="py-3 px-3 font-medium text-gray-800">${escapeHtml(item.nama_barang)}</td>
          <td class="py-3 px-3 text-gray-700">${escapeHtml(namaKat)}</td>
          <td class="py-3 px-3 text-gray-700">${escapeHtml(item.stok)}</td>
          <td class="py-3 px-3 text-gray-700">${escapeHtml(item.kondisi)}</td>
          <td class="py-3 px-3 text-gray-700">${escapeHtml(item.lokasi)}</td>
          <td class="py-3 px-3 text-right space-x-2 whitespace-nowrap">
            <button
              type="button"
              onclick="openDetail(${item.id})"
              class="text-xs bg-slate-100 hover:bg-slate-200 text-slate-800 px-2.5 py-1 rounded"
            >
              Detail
            </button>
            <button
              type="button"
              onclick="startEdit(${item.id})"
              class="text-xs bg-amber-100 hover:bg-amber-200 text-amber-900 px-2.5 py-1 rounded"
            >
              Edit
            </button>
            <button
              type="button"
              onclick="deleteBarang(${item.id})"
              class="text-xs bg-red-100 hover:bg-red-200 text-red-800 px-2.5 py-1 rounded"
            >
              Hapus
            </button>
          </td>
        </tr>
      `;
    })
    .join("");
}

window.openDetail = async function (id) {
  hideAlert();
  try {
    const res = await apiFetch(`${BARANG_URL}/${id}`);
    if (!res || !res.data) return;
    const item = res.data;
    const namaKat = item.kategori?.nama_kategori || `#${item.kategori_id}`;

    detailContent.innerHTML = `
      <p><span class="font-semibold">ID:</span> ${escapeHtml(item.id)}</p>
      <p><span class="font-semibold">Nama Barang:</span> ${escapeHtml(item.nama_barang)}</p>
      <p><span class="font-semibold">Kategori:</span> ${escapeHtml(namaKat)}</p>
      <p><span class="font-semibold">Stok:</span> ${escapeHtml(item.stok)}</p>
      <p><span class="font-semibold">Kondisi:</span> ${escapeHtml(item.kondisi)}</p>
      <p><span class="font-semibold">Lokasi:</span> ${escapeHtml(item.lokasi)}</p>
    `;
    detailModal.classList.remove("hidden");
  } catch (err) {
    handleApiError(err, "Gagal mengambil detail barang");
  }
};

window.startEdit = async function (id) {
  hideAlert();
  try {
    const res = await apiFetch(`${BARANG_URL}/${id}`);
    if (!res || !res.data) return;
    const item = res.data;

    barangIdInput.value = item.id;
    kategoriSelect.value = item.kategori_id;
    document.getElementById("namaBarang").value = item.nama_barang;
    document.getElementById("stok").value = item.stok;
    document.getElementById("kondisi").value = item.kondisi;
    document.getElementById("lokasi").value = item.lokasi;

    formTitle.textContent = `Edit Barang #${item.id}`;
    btnSubmit.textContent = "Update Barang";
    btnCancelEdit.classList.remove("hidden");
    window.scrollTo({ top: 0, behavior: "smooth" });
  } catch (err) {
    handleApiError(err, "Gagal memuat data barang untuk diedit");
  }
};

window.deleteBarang = async function (id) {
  const yakin = confirm(`Yakin ingin menghapus barang #${id}?`);
  if (!yakin) return;

  hideAlert();
  try {
    const res = await apiFetch(`${BARANG_URL}/${id}`, { method: "DELETE" });
    if (!res) return;
    showAlert("success", res.message || "Barang berhasil dihapus");
    if (barangIdInput.value === String(id)) {
      resetForm();
    }
    await loadBarang();
  } catch (err) {
    handleApiError(err, "Gagal menghapus barang");
  }
};

function resetForm() {
  barangForm.reset();
  barangIdInput.value = "";
  formTitle.textContent = "Tambah Barang Baru";
  btnSubmit.textContent = "Simpan Barang";
  btnCancelEdit.classList.add("hidden");
}

barangForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  hideAlert();

  const isEdit = Boolean(barangIdInput.value);
  const payload = {
    kategori_id: Number(kategoriSelect.value),
    nama_barang: document.getElementById("namaBarang").value.trim(),
    stok: Number(document.getElementById("stok").value),
    kondisi: document.getElementById("kondisi").value.trim(),
    lokasi: document.getElementById("lokasi").value.trim(),
  };

  setFormSubmitting(true, isEdit ? "Update Barang" : "Simpan Barang");
  try {
    const url = isEdit ? `${BARANG_URL}/${barangIdInput.value}` : BARANG_URL;
    const method = isEdit ? "PUT" : "POST";

    const res = await apiFetch(url, {
      method,
      body: JSON.stringify(payload),
    });
    if (!res) return;

    showAlert("success", res.message || (isEdit ? "Barang berhasil diperbarui" : "Barang berhasil ditambahkan"));
    resetForm();
    await loadBarang();
  } catch (err) {
    handleApiError(err, "Gagal menyimpan data barang");
  } finally {
    setFormSubmitting(false, isEdit ? "Update Barang" : "Simpan Barang");
  }
});

btnCancelEdit.addEventListener("click", () => {
  hideAlert();
  resetForm();
});

btnReload.addEventListener("click", () => {
  hideAlert();
  loadBarang();
});

filterKategoriSelect.addEventListener("change", () => {
  loadBarang();
});

let searchTimer = null;
searchInput.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    loadBarang();
  }, 250);
});

[btnCloseDetail, btnCloseDetailFooter].forEach((btn) => {
  btn.addEventListener("click", () => {
    detailModal.classList.add("hidden");
  });
});

detailModal.addEventListener("click", (e) => {
  if (e.target === detailModal) {
    detailModal.classList.add("hidden");
  }
});

// Inisialisasi halaman
(async function init() {
  await loadKategoriOptions();
  await loadBarang();
})();