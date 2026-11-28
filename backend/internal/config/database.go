package config

import (
	"fmt"
	"log"
	"os"

	"labtrack/internal/model"

	"gorm.io/driver/mysql"
	"gorm.io/gorm"
)

func ConnectDB() *gorm.DB {
	dsn := fmt.Sprintf("%s:%s@tcp(%s:%s)/%s?charset=utf8mb4&parseTime=True&loc=Local",
		os.Getenv("DB_USER"),
		os.Getenv("DB_PASS"),
		os.Getenv("DB_HOST"),
		os.Getenv("DB_PORT"),
		os.Getenv("DB_NAME"),
	)

	db, err := gorm.Open(mysql.Open(dsn), &gorm.Config{})
	if err != nil {
		log.Fatal("Gagal koneksi ke database:", err)
	}

	if err := db.AutoMigrate(&model.Kategori{}); err != nil {
		log.Fatal("Gagal migrasi tabel:", err)
	}

	if err := db.AutoMigrate(&model.Kategori{}, &model.Barang{}); err != nil {
		log.Fatal("Gagal migrasi tabel:", err)
	}

	return db
}
