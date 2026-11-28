package main

import (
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
	app := fiber.New()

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

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	log.Fatal(app.Listen(":" + port))
}
