package handler

import (
	"strconv"
	"strings"
	"time"

	"labtrack/internal/model"

	"github.com/go-playground/validator/v10"
	"github.com/gofiber/fiber/v3"
	"gorm.io/gorm"
)

type PeminjamanHandler struct {
	DB       *gorm.DB
	Validate *validator.Validate
}

func NewPeminjamanHandler(db *gorm.DB) *PeminjamanHandler {
	return &PeminjamanHandler{
		DB:       db,
		Validate: validator.New(),
	}
}

func errJSON(c fiber.Ctx, code int, msg string) error {
	return c.Status(code).JSON(fiber.Map{"status": "error", "message": msg})
}

func currentUser(c fiber.Ctx) (uint, string) {
	uid, _ := c.Locals("user_id").(uint)
	role, _ := c.Locals("role").(string)
	return uid, role
}

// GET /api/peminjaman?page=1&limit=10&status=dipinjam&search=arduino
// Admin: semua data. Mahasiswa: hanya miliknya.
func (h *PeminjamanHandler) GetAll(c fiber.Ctx) error {
	uid, role := currentUser(c)

	page, err := strconv.Atoi(c.Query("page", "1"))
	if err != nil || page < 1 {
		page = 1
	}
	limit, err := strconv.Atoi(c.Query("limit", "10"))
	if err != nil || limit < 1 {
		limit = 10
	}
	if limit > 100 {
		limit = 100
	}

	query := h.DB.Model(&model.Peminjaman{})

	if role != "admin" {
		query = query.Where("peminjaman.user_id = ?", uid)
	}
	if status := strings.TrimSpace(c.Query("status")); status != "" {
		query = query.Where("peminjaman.status = ?", status)
	}
	if search := strings.TrimSpace(c.Query("search")); search != "" {
		like := "%" + search + "%"
		query = query.
			Joins("JOIN barang ON barang.id = peminjaman.barang_id").
			Joins("JOIN users ON users.id = peminjaman.user_id").
			Where("barang.nama_barang LIKE ? OR users.nama LIKE ?", like, like)
	}

	var total int64
	if err := query.Count(&total).Error; err != nil {
		return errJSON(c, fiber.StatusInternalServerError, "Gagal mengambil data peminjaman")
	}

	var items []model.Peminjaman
	if err := query.
		Preload("User").
		Preload("Barang").
		Preload("Barang.Kategori").
		Order("peminjaman.id desc").
		Limit(limit).
		Offset((page - 1) * limit).
		Find(&items).Error; err != nil {
		return errJSON(c, fiber.StatusInternalServerError, "Gagal mengambil data peminjaman")
	}

	totalPages := int((total + int64(limit) - 1) / int64(limit))

	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"status": "success",
		"data":   items,
		"meta": fiber.Map{
			"page":        page,
			"limit":       limit,
			"total":       total,
			"total_pages": totalPages,
		},
	})
}

func (h *PeminjamanHandler) GetByID(c fiber.Ctx) error {
	uid, role := currentUser(c)

	var p model.Peminjaman
	if err := h.DB.Preload("User").Preload("Barang").Preload("Barang.Kategori").
		First(&p, c.Params("id")).Error; err != nil {
		return errJSON(c, fiber.StatusNotFound, "Data peminjaman tidak ditemukan")
	}
	if role != "admin" && p.UserID != uid {
		return errJSON(c, fiber.StatusForbidden, "Akses ditolak: ini bukan data peminjaman Anda")
	}

	return c.Status(fiber.StatusOK).JSON(fiber.Map{"status": "success", "data": p})
}

func (h *PeminjamanHandler) Create(c fiber.Ctx) error {
	uid, role := currentUser(c)

	var input model.PeminjamanRequest
	if err := c.Bind().Body(&input); err != nil {
		return errJSON(c, fiber.StatusBadRequest, "Format request tidak valid")
	}
	if err := h.Validate.Struct(&input); err != nil {
		return c.Status(fiber.StatusUnprocessableEntity).JSON(fiber.Map{
			"status": "error", "message": "Validasi gagal", "errors": err.Error(),
		})
	}

	var barang model.Barang
	if err := h.DB.First(&barang, input.BarangID).Error; err != nil {
		return c.Status(fiber.StatusUnprocessableEntity).JSON(fiber.Map{
			"status": "error", "message": "Validasi gagal", "errors": "barang_id tidak ditemukan",
		})
	}
	if barang.Stok < 1 {
		return c.Status(fiber.StatusUnprocessableEntity).JSON(fiber.Map{
			"status": "error", "message": "Validasi gagal", "errors": "stok barang habis",
		})
	}

	tglPinjam, _ := time.Parse("2006-01-02", input.TanggalPinjam)
	p := model.Peminjaman{
		UserID:        uid, // selalu dari token, bukan dari body
		BarangID:      input.BarangID,
		TanggalPinjam: tglPinjam,
		Status:        "menunggu",
	}
	if input.TanggalKembali != "" {
		tk, _ := time.Parse("2006-01-02", input.TanggalKembali)
		if tk.Before(tglPinjam) {
			return c.Status(fiber.StatusUnprocessableEntity).JSON(fiber.Map{
				"status": "error", "message": "Validasi gagal",
				"errors": "tanggal_kembali tidak boleh sebelum tanggal_pinjam",
			})
		}
		p.TanggalKembali = &tk
	}
	if role == "admin" && input.Status != "" {
		p.Status = input.Status
	}

	if err := h.DB.Create(&p).Error; err != nil {
		return errJSON(c, fiber.StatusInternalServerError, "Gagal menyimpan peminjaman")
	}
	_ = h.DB.Preload("User").Preload("Barang").Preload("Barang.Kategori").First(&p, p.ID)

	return c.Status(fiber.StatusCreated).JSON(fiber.Map{
		"status": "success", "message": "Peminjaman berhasil dibuat", "data": p,
	})
}

func (h *PeminjamanHandler) Update(c fiber.Ctx) error {
	uid, role := currentUser(c)

	var p model.Peminjaman
	if err := h.DB.First(&p, c.Params("id")).Error; err != nil {
		return errJSON(c, fiber.StatusNotFound, "Data peminjaman tidak ditemukan")
	}
	if role != "admin" && p.UserID != uid {
		return errJSON(c, fiber.StatusForbidden, "Akses ditolak: ini bukan data peminjaman Anda")
	}
	// Mahasiswa hanya boleh mengubah selama masih menunggu persetujuan
	if role != "admin" && p.Status != "menunggu" {
		return errJSON(c, fiber.StatusForbidden, "Akses ditolak: peminjaman sudah diproses admin")
	}

	var input model.PeminjamanRequest
	if err := c.Bind().Body(&input); err != nil {
		return errJSON(c, fiber.StatusBadRequest, "Format request tidak valid")
	}
	if err := h.Validate.Struct(&input); err != nil {
		return c.Status(fiber.StatusUnprocessableEntity).JSON(fiber.Map{
			"status": "error", "message": "Validasi gagal", "errors": err.Error(),
		})
	}

	var barang model.Barang
	if err := h.DB.First(&barang, input.BarangID).Error; err != nil {
		return c.Status(fiber.StatusUnprocessableEntity).JSON(fiber.Map{
			"status": "error", "message": "Validasi gagal", "errors": "barang_id tidak ditemukan",
		})
	}

	tglPinjam, _ := time.Parse("2006-01-02", input.TanggalPinjam)
	p.BarangID = input.BarangID
	p.TanggalPinjam = tglPinjam
	p.TanggalKembali = nil
	if input.TanggalKembali != "" {
		tk, _ := time.Parse("2006-01-02", input.TanggalKembali)
		if tk.Before(tglPinjam) {
			return c.Status(fiber.StatusUnprocessableEntity).JSON(fiber.Map{
				"status": "error", "message": "Validasi gagal",
				"errors": "tanggal_kembali tidak boleh sebelum tanggal_pinjam",
			})
		}
		p.TanggalKembali = &tk
	}
	if role == "admin" && input.Status != "" {
		p.Status = input.Status
	}

	// Simpan tanpa asosiasi lama agar FK barang_id yang baru yang tersimpan
	p.Barang = model.Barang{}
	p.User = model.User{}
	if err := h.DB.Omit("User", "Barang").Save(&p).Error; err != nil {
		return errJSON(c, fiber.StatusInternalServerError, "Gagal memperbarui peminjaman")
	}
	_ = h.DB.Preload("User").Preload("Barang").Preload("Barang.Kategori").First(&p, p.ID)

	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"status": "success", "message": "Peminjaman berhasil diperbarui", "data": p,
	})
}

func (h *PeminjamanHandler) Delete(c fiber.Ctx) error {
	var p model.Peminjaman
	if err := h.DB.First(&p, c.Params("id")).Error; err != nil {
		return errJSON(c, fiber.StatusNotFound, "Data peminjaman tidak ditemukan")
	}
	if err := h.DB.Delete(&p).Error; err != nil {
		return errJSON(c, fiber.StatusInternalServerError, "Gagal menghapus peminjaman")
	}
	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"status": "success", "message": "Peminjaman berhasil dihapus",
	})
}