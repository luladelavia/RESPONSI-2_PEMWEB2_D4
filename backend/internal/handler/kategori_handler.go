package handler

import (
	"labtrack/internal/model"

	"github.com/go-playground/validator/v10"
	"github.com/gofiber/fiber/v3"
	"gorm.io/gorm"
)

type KategoriHandler struct {
	DB       *gorm.DB
	Validate *validator.Validate
}

func NewKategoriHandler(db *gorm.DB) *KategoriHandler {
	return &KategoriHandler{
		DB:       db,
		Validate: validator.New(),
	}
}

func (h *KategoriHandler) GetAll(c fiber.Ctx) error {
	var kategoris []model.Kategori
	if err := h.DB.Order("id desc").Find(&kategoris).Error; err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"status":  "error",
			"message": "Gagal mengambil data kategori",
		})
	}
	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"status": "success",
		"data":   kategoris,
	})
}

func (h *KategoriHandler) GetByID(c fiber.Ctx) error {
	id := c.Params("id")
	var kategori model.Kategori

	if err := h.DB.First(&kategori, id).Error; err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
			"status":  "error",
			"message": "Kategori tidak ditemukan",
		})
	}

	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"status": "success",
		"data":   kategori,
	})
}

func (h *KategoriHandler) Create(c fiber.Ctx) error {
	var input model.Kategori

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

	if err := h.DB.Create(&input).Error; err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"status":  "error",
			"message": "Gagal menyimpan kategori",
		})
	}

	return c.Status(fiber.StatusCreated).JSON(fiber.Map{
		"status":  "success",
		"message": "Kategori berhasil ditambahkan",
		"data":    input,
	})
}

func (h *KategoriHandler) Update(c fiber.Ctx) error {
	id := c.Params("id")
	var kategori model.Kategori

	if err := h.DB.First(&kategori, id).Error; err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
			"status":  "error",
			"message": "Kategori tidak ditemukan",
		})
	}

	var input model.Kategori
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

	kategori.NamaKategori = input.NamaKategori
	kategori.Deskripsi = input.Deskripsi

	if err := h.DB.Save(&kategori).Error; err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"status":  "error",
			"message": "Gagal memperbarui kategori",
		})
	}

	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"status":  "success",
		"message": "Kategori berhasil diperbarui",
		"data":    kategori,
	})
}

func (h *KategoriHandler) Delete(c fiber.Ctx) error {
	id := c.Params("id")
	var kategori model.Kategori

	if err := h.DB.First(&kategori, id).Error; err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
			"status":  "error",
			"message": "Kategori tidak ditemukan",
		})
	}

	if err := h.DB.Delete(&kategori).Error; err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"status":  "error",
			"message": "Gagal menghapus kategori",
		})
	}

	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"status":  "success",
		"message": "Kategori berhasil dihapus",
	})
}
