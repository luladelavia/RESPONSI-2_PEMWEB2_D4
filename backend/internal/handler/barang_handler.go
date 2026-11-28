package handler

import (
	"strconv"
	"strings"

	"labtrack/internal/model"

	"github.com/go-playground/validator/v10"
	"github.com/gofiber/fiber/v3"
	"gorm.io/gorm"
)

type BarangHandler struct {
	DB       *gorm.DB
	Validate *validator.Validate
}

func NewBarangHandler(db *gorm.DB) *BarangHandler {
	return &BarangHandler{
		DB:       db,
		Validate: validator.New(),
	}
}

func (h *BarangHandler) GetAll(c fiber.Ctx) error {
	var barangs []model.Barang
	query := h.DB.Model(&model.Barang{}).Preload("Kategori")

	// Opsional: filter pencarian nama_barang & kategori_id + pagination
	if search := strings.TrimSpace(c.Query("search")); search != "" {
		query = query.Where("nama_barang LIKE ?", "%"+search+"%")
	}
	if kategoriID := strings.TrimSpace(c.Query("kategori_id")); kategoriID != "" {
		query = query.Where("kategori_id = ?", kategoriID)
	}

	page, err := strconv.Atoi(c.Query("page", "1"))
	if err != nil || page < 1 {
		page = 1
	}
	limit, err := strconv.Atoi(c.Query("limit", "10"))
	if err != nil || limit < 1 {
		limit = 10
	}
	offset := (page - 1) * limit

	if err := query.Order("id desc").Limit(limit).Offset(offset).Find(&barangs).Error; err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"status":  "error",
			"message": "Gagal mengambil data barang",
		})
	}

	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"status": "success",
		"data":   barangs,
	})
}

func (h *BarangHandler) GetByID(c fiber.Ctx) error {
	id := c.Params("id")
	var barang model.Barang

	if err := h.DB.Preload("Kategori").First(&barang, id).Error; err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
			"status":  "error",
			"message": "Barang tidak ditemukan",
		})
	}

	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"status": "success",
		"data":   barang,
	})
}

func (h *BarangHandler) Create(c fiber.Ctx) error {
	var input model.Barang

	if err := c.Bind().Body(&input); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"status":  "error",
			"message": "Format request tidak valid",
		})
	}

	if err := h.Validate.Struct(&input); err != nil {
		return c.Status(fiber.StatusUnprocessableEntity).JSON(fiber.Map{
			"status":  "error",
			"message": "Validasi gagal",
			"errors":  err.Error(),
		})
	}

	// Pastikan kategori_id benar-benar ada
	var kategori model.Kategori
	if err := h.DB.First(&kategori, input.KategoriID).Error; err != nil {
		return c.Status(fiber.StatusUnprocessableEntity).JSON(fiber.Map{
			"status":  "error",
			"message": "Validasi gagal",
			"errors":  "kategori_id tidak ditemukan",
		})
	}

	if err := h.DB.Create(&input).Error; err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"status":  "error",
			"message": "Gagal menyimpan barang",
		})
	}

	_ = h.DB.Preload("Kategori").First(&input, input.ID)

	return c.Status(fiber.StatusCreated).JSON(fiber.Map{
		"status":  "success",
		"message": "Barang berhasil ditambahkan",
		"data":    input,
	})
}

func (h *BarangHandler) Update(c fiber.Ctx) error {
	id := c.Params("id")
	var barang model.Barang

	if err := h.DB.First(&barang, id).Error; err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
			"status":  "error",
			"message": "Barang tidak ditemukan",
		})
	}

	var input model.Barang
	if err := c.Bind().Body(&input); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"status":  "error",
			"message": "Format request tidak valid",
		})
	}

	if err := h.Validate.Struct(&input); err != nil {
		return c.Status(fiber.StatusUnprocessableEntity).JSON(fiber.Map{
			"status":  "error",
			"message": "Validasi gagal",
			"errors":  err.Error(),
		})
	}

	var kategori model.Kategori
	if err := h.DB.First(&kategori, input.KategoriID).Error; err != nil {
		return c.Status(fiber.StatusUnprocessableEntity).JSON(fiber.Map{
			"status":  "error",
			"message": "Validasi gagal",
			"errors":  "kategori_id tidak ditemukan",
		})
	}

	barang.KategoriID = input.KategoriID
	barang.NamaBarang = input.NamaBarang
	barang.Stok = input.Stok
	barang.Kondisi = input.Kondisi
	barang.Lokasi = input.Lokasi

	if err := h.DB.Save(&barang).Error; err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"status":  "error",
			"message": "Gagal memperbarui barang",
		})
	}

	_ = h.DB.Preload("Kategori").First(&barang, barang.ID)

	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"status":  "success",
		"message": "Barang berhasil diperbarui",
		"data":    barang,
	})
}

func (h *BarangHandler) Delete(c fiber.Ctx) error {
	id := c.Params("id")
	var barang model.Barang

	if err := h.DB.First(&barang, id).Error; err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
			"status":  "error",
			"message": "Barang tidak ditemukan",
		})
	}

	if err := h.DB.Delete(&barang).Error; err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"status":  "error",
			"message": "Gagal menghapus barang",
		})
	}

	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"status":  "success",
		"message": "Barang berhasil dihapus",
	})
}
