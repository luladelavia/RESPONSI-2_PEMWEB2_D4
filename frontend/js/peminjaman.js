const API_BASE = "https://dd4.athafa.cloud/api";
const PEMINJAMAN_URL = `${API_BASE}/peminjaman`;
const BARANG_URL = `${API_BASE}/barang`;

const $ = (id) => document.getElementById(id);
const alertBox = $("alertBox");
const loadingIndicator = $("loadingIndicator");
const tableBody = $("peminjamanTableBody");
const form = $("peminjamanForm");
const formTitle = $("formTitle");
const btnSubmit = $("btnSubmit");
const btnCancelEdit = $("btnCancelEdit");
const idInput = $("peminjamanId");
const barangSelect = $("barangId");
const tglPinjamInput = $("tanggalPinjam");
const tglKembaliInput = $("tanggalKembali");
const statusInput = $("statusInput");
const statusWrap = $("statusWrap");
const searchInput = $("searchInput");
const filterStatus = $("filterStatus");
const btnPrev = $("btnPrev");
const btnNext = $("btnNext");
const pageInfo = $("pageInfo");
const detailModal = $("detailModal");
const detailContent = $("detailContent");

const LIMIT = 10;
let currentPage = 1;
let totalPages = 1;

function getUser() {
  try { return JSON.parse(localStorage.getItem("user") || "null"); } catch { return null; }
}
const isAdmin = () => getUser()?.role === "admin";

function getAuthToken() {
  return localStorage.getItem("token") || "";
}

function redirectLogin() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  window.location.href = "login.html";
}

if (!getAuthToken()) redirectLogin();
if (isAdmin()) statusWrap.classList.remove("hidden");

function escapeHtml(v) {
  return String(v ?? "")
    .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;").replaceAll("'", "&#039;");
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
function hideAlert() { alertBox.classList.add("hidden"); alertBox.innerHTML = ""; }
function setLoading(v) { loadingIndicator.classList.toggle("hidden", !v); }

async function apiFetch(url, options = {}) {
  const headers = { Authorization: `Bearer ${getAuthToken()}` };
  if (options.body) headers["Content-Type"] = "application/json";

  const response = await fetch(url, { ...options, headers: { ...headers, ...(options.headers || {}) } });

  if (response.status === 401) { redirectLogin(); return null; }

  let payload = null;
  try { payload = await response.json(); } catch { payload = null; }

  if (!response.ok) {
    const err = new Error(payload?.message || `Request gagal (HTTP ${response.status})`);
    err.status = response.status;
    err.errors = payload?.errors || "";
    throw err;
  }
  return payload;
}

function handleApiError(err, fallback = "Terjadi kesalahan") {
  if (!err) return;
  if (err.status === 422 || err.status === 400) {
    const d = typeof err.errors === "object" ? JSON.stringify(err.errors, null, 2) : String(err.errors || "");
    showAlert("validation", err.message || "Validasi gagal", d);
    return;
  }
  showAlert("error", err.message || fallback);
}

function fmtDate(v) {
  if (!v) return "-";
  return String(v).slice(0, 10);
}

function statusBadge(s) {
  const c = {
    menunggu: "bg-yellow-100 text-yellow-800",
    dipinjam: "bg-blue-100 text-blue-800",
    dikembalikan: "bg-green-100 text-green-800",
    ditolak: "bg-red-100 text-red-800",
  }[s] || "bg-gray-100 text-gray-700";
  return `<span class="px-2 py-0.5 rounded text-xs font-medium ${c}">${escapeHtml(s)}</span>`;
}

async function loadBarangOptions() {
  try {
    const res = await apiFetch(`${BARANG_URL}?limit=100`);
    if (!res) return;
    const list = Array.isArray(res.data) ? res.data : [];
    barangSelect.innerHTML = '<option value="">-- Pilih Barang --</option>';
    list.forEach((b) => {
      const opt = document.createElement("option");
      opt.value = b.id;
      opt.textContent = `${b.nama_barang} (stok: ${b.stok})`;
      barangSelect.appendChild(opt);
    });
  } catch (err) {
    barangSelect.innerHTML = '<option value="">Gagal memuat barang</option>';
    handleApiError(err, "Gagal memuat daftar barang");
  }
}

async function loadPeminjaman(page = currentPage) {
  setLoading(true);
  try {
    const params = new URLSearchParams({ page, limit: LIMIT });
    const search = searchInput.value.trim();
    if (search) params.set("search", search);
    if (filterStatus.value) params.set("status", filterStatus.value);

    const res = await apiFetch(`${PEMINJAMAN_URL}?${params.toString()}`);
    if (!res) return;

    const items = Array.isArray(res.data) ? res.data : [];
    currentPage = res.meta?.page || 1;
    totalPages = Math.max(res.meta?.total_pages || 1, 1);
    renderTable(items);
    pageInfo.textContent = `Halaman ${currentPage} dari ${totalPages} • Total ${res.meta?.total ?? items.length} data`;
    btnPrev.disabled = currentPage <= 1;
    btnNext.disabled = currentPage >= totalPages;
  } catch (err) {
    handleApiError(err, "Gagal memuat data peminjaman");
  } finally {
    setLoading(false);
  }
}

function renderTable(items) {
  if (!items.length) {
    tableBody.innerHTML = `<tr><td colspan="7" class="py-6 text-center text-gray-400">Tidak ada data peminjaman.</td></tr>`;
    return;
  }
  const admin = isAdmin();
  tableBody.innerHTML = items.map((p) => `
    <tr class="hover:bg-gray-50">
      <td class="py-3 px-3 text-gray-600">${escapeHtml(p.id)}</td>
      <td class="py-3 px-3 text-gray-800">${escapeHtml(p.user?.nama || `#${p.user_id}`)}</td>
      <td class="py-3 px-3 font-medium text-gray-800">${escapeHtml(p.barang?.nama_barang || `#${p.barang_id}`)}</td>
      <td class="py-3 px-3 text-gray-700">${escapeHtml(fmtDate(p.tanggal_pinjam))}</td>
      <td class="py-3 px-3 text-gray-700">${escapeHtml(fmtDate(p.tanggal_kembali))}</td>
      <td class="py-3 px-3">${statusBadge(p.status)}</td>
      <td class="py-3 px-3 text-right space-x-2 whitespace-nowrap">
        <button type="button" onclick="openDetail(${p.id})" class="text-xs bg-slate-100 hover:bg-slate-200 text-slate-800 px-2.5 py-1 rounded">Detail</button>
        <button type="button" onclick="startEdit(${p.id})" class="text-xs bg-amber-100 hover:bg-amber-200 text-amber-900 px-2.5 py-1 rounded">Edit</button>
        ${admin ? `<button type="button" onclick="deletePeminjaman(${p.id})" class="text-xs bg-red-100 hover:bg-red-200 text-red-800 px-2.5 py-1 rounded">Hapus</button>` : ""}
      </td>
    </tr>`).join("");
}

window.openDetail = async function (id) {
  hideAlert();
  try {
    const res = await apiFetch(`${PEMINJAMAN_URL}/${id}`);
    if (!res?.data) return;
    const p = res.data;
    detailContent.innerHTML = `
      <p><span class="font-semibold">ID:</span> ${escapeHtml(p.id)}</p>
      <p><span class="font-semibold">Peminjam:</span> ${escapeHtml(p.user?.nama)} (${escapeHtml(p.user?.email)})</p>
      <p><span class="font-semibold">Barang:</span> ${escapeHtml(p.barang?.nama_barang)}</p>
      <p><span class="font-semibold">Kategori:</span> ${escapeHtml(p.barang?.kategori?.nama_kategori || "-")}</p>
      <p><span class="font-semibold">Tanggal Pinjam:</span> ${escapeHtml(fmtDate(p.tanggal_pinjam))}</p>
      <p><span class="font-semibold">Tanggal Kembali:</span> ${escapeHtml(fmtDate(p.tanggal_kembali))}</p>
      <p><span class="font-semibold">Status:</span> ${statusBadge(p.status)}</p>`;
    detailModal.classList.remove("hidden");
  } catch (err) { handleApiError(err, "Gagal mengambil detail peminjaman"); }
};

window.startEdit = async function (id) {
  hideAlert();
  try {
    const res = await apiFetch(`${PEMINJAMAN_URL}/${id}`);
    if (!res?.data) return;
    const p = res.data;
    idInput.value = p.id;
    barangSelect.value = p.barang_id;
    tglPinjamInput.value = fmtDate(p.tanggal_pinjam);
    tglKembaliInput.value = p.tanggal_kembali ? fmtDate(p.tanggal_kembali) : "";
    statusInput.value = p.status;
    formTitle.textContent = `Edit Peminjaman #${p.id}`;
    btnSubmit.textContent = "Update Peminjaman";
    btnCancelEdit.classList.remove("hidden");
    window.scrollTo({ top: 0, behavior: "smooth" });
  } catch (err) { handleApiError(err, "Gagal memuat data untuk diedit"); }
};

window.deletePeminjaman = async function (id) {
  if (!confirm(`Yakin ingin menghapus peminjaman #${id}?`)) return;
  hideAlert();
  try {
    const res = await apiFetch(`${PEMINJAMAN_URL}/${id}`, { method: "DELETE" });
    if (!res) return;
    showAlert("success", res.message || "Peminjaman berhasil dihapus");
    if (idInput.value === String(id)) resetForm();
    await loadPeminjaman();
  } catch (err) { handleApiError(err, "Gagal menghapus peminjaman"); }
};

function resetForm() {
  form.reset();
  idInput.value = "";
  formTitle.textContent = "Ajukan Peminjaman";
  btnSubmit.textContent = "Simpan Peminjaman";
  btnCancelEdit.classList.add("hidden");
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  hideAlert();

  const isEdit = Boolean(idInput.value);
  const label = isEdit ? "Update Peminjaman" : "Simpan Peminjaman";
  const payload = {
    barang_id: Number(barangSelect.value),
    tanggal_pinjam: tglPinjamInput.value,
    tanggal_kembali: tglKembaliInput.value,
  };
  if (isAdmin()) payload.status = statusInput.value;

  btnSubmit.disabled = true;
  btnSubmit.textContent = "Menyimpan...";
  try {
    const url = isEdit ? `${PEMINJAMAN_URL}/${idInput.value}` : PEMINJAMAN_URL;
    const res = await apiFetch(url, { method: isEdit ? "PUT" : "POST", body: JSON.stringify(payload) });
    if (!res) return;
    showAlert("success", res.message || "Berhasil disimpan");
    resetForm();
    await loadPeminjaman(isEdit ? currentPage : 1);
  } catch (err) {
    handleApiError(err, "Gagal menyimpan peminjaman");
  } finally {
    btnSubmit.disabled = false;
    btnSubmit.textContent = idInput.value ? "Update Peminjaman" : label;
  }
});

btnCancelEdit.addEventListener("click", () => { hideAlert(); resetForm(); });
$("btnReload").addEventListener("click", () => { hideAlert(); loadPeminjaman(); });
filterStatus.addEventListener("change", () => loadPeminjaman(1));
btnPrev.addEventListener("click", () => loadPeminjaman(currentPage - 1));
btnNext.addEventListener("click", () => loadPeminjaman(currentPage + 1));

let searchTimer = null;
searchInput.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => loadPeminjaman(1), 300);
});

[$("btnCloseDetail"), $("btnCloseDetailFooter")].forEach((b) =>
  b.addEventListener("click", () => detailModal.classList.add("hidden")));
detailModal.addEventListener("click", (e) => { if (e.target === detailModal) detailModal.classList.add("hidden"); });

(async function init() {
  await loadBarangOptions();
  await loadPeminjaman(1);
})();