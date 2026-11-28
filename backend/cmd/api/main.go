package main

import (
	"errors"
	"log"
	"os"

	"labtrack/internal/config"
	"labtrack/internal/handler"

	"github.com/gofiber/fiber/v3"
	"github.com/gofiber/fiber/v3/middleware/cors"
	"github.com/gofiber/fiber/v3/middleware/logger"
	"github.com/gofiber/fiber/v3/middleware/recover"
	"github.com/joho/godotenv"
)

func main() {
	_ = godotenv.Load()

	db := config.ConnectDB()

	app := fiber.New(fiber.Config{
		ErrorHandler: func(c fiber.Ctx, err error) error {
			code := fiber.StatusInternalServerError
			message := "Terjadi kesalahan pada server"

			var fiberErr *fiber.Error
			if errors.As(err, &fiberErr) {
				code = fiberErr.Code
				if code < fiber.StatusInternalServerError {
					message = fiberErr.Message
				}
			}

			return c.Status(code).JSON(fiber.Map{
				"status":  "error",
				"message": message,
			})
		},
	})

	app.Use(recover.New())
	app.Use(logger.New())
	app.Use(cors.New())

	app.Get("/api/status", func(c fiber.Ctx) error {
		return c.JSON(fiber.Map{"status": "ok"})
	})

	kategoriHandler := handler.NewKategoriHandler(db)
	kategori := app.Group("/api/kategori")
	kategori.Get("/", kategoriHandler.GetAll)
	kategori.Get("/:id", kategoriHandler.GetByID)
	kategori.Post("/", kategoriHandler.Create)
	kategori.Put("/:id", kategoriHandler.Update)
	kategori.Delete("/:id", kategoriHandler.Delete)

	barangHandler := handler.NewBarangHandler(db)
	barang := app.Group("/api/barang")
	barang.Get("/", barangHandler.GetAll)
	barang.Get("/:id", barangHandler.GetByID)
	barang.Post("/", barangHandler.Create)
	barang.Put("/:id", barangHandler.Update)
	barang.Delete("/:id", barangHandler.Delete)

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	log.Fatal(app.Listen(":" + port))
}
