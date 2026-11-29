package router

import (
	"labtrack/internal/handler"
	"labtrack/internal/middleware"

	"github.com/gofiber/fiber/v3"
	"gorm.io/gorm"
)

func SetupRoutes(app *fiber.App, db *gorm.DB) {
	app.Get("/api/status", func(c fiber.Ctx) error {
		return c.Status(fiber.StatusOK).JSON(fiber.Map{
			"status":  "ok",
			"message": "LabTrack API berjalan normal",
		})
	})

	// Autentikasi & Otorisasi
	authHandler := handler.NewAuthHandler(db)
	auth := app.Group("/api/auth")
	auth.Post("/register", authHandler.Register)
	auth.Post("/login", authHandler.Login)
	auth.Get("/profile", middleware.AuthRequired(), authHandler.Profile)

	// Kategori Alat (GET: Admin & Mahasiswa, CUD: khusus Admin)
	kategoriHandler := handler.NewKategoriHandler(db)
	kategori := app.Group("/api/kategori", middleware.AuthRequired())
	kategori.Get("/", kategoriHandler.GetAll)
	kategori.Get("/:id", kategoriHandler.GetByID)
	kategori.Post("/", middleware.HanyaPeran("admin"), kategoriHandler.Create)
	kategori.Put("/:id", middleware.HanyaPeran("admin"), kategoriHandler.Update)
	kategori.Delete("/:id", middleware.HanyaPeran("admin"), kategoriHandler.Delete)

	// Data Barang (GET: Admin & Mahasiswa, CUD: khusus Admin)
	barangHandler := handler.NewBarangHandler(db)
	barang := app.Group("/api/barang", middleware.AuthRequired())
	barang.Get("/", barangHandler.GetAll)
	barang.Get("/:id", barangHandler.GetByID)
	barang.Post("/", middleware.HanyaPeran("admin"), barangHandler.Create)
	barang.Put("/:id", middleware.HanyaPeran("admin"), barangHandler.Update)
	barang.Delete("/:id", middleware.HanyaPeran("admin"), barangHandler.Delete)

	// Peminjaman (semua user login; mahasiswa hanya data miliknya, DELETE khusus Admin)
	peminjamanHandler := handler.NewPeminjamanHandler(db)
	peminjaman := app.Group("/api/peminjaman", middleware.AuthRequired())
	peminjaman.Get("/", peminjamanHandler.GetAll)
	peminjaman.Get("/:id", peminjamanHandler.GetByID)
	peminjaman.Post("/", peminjamanHandler.Create)
	peminjaman.Put("/:id", peminjamanHandler.Update)
	peminjaman.Delete("/:id", middleware.HanyaPeran("admin"), peminjamanHandler.Delete)
}