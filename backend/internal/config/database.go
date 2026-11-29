package config

import (
	"fmt"
	"log"
	"os"

	"labtrack/internal/model"

	"golang.org/x/crypto/bcrypt"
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

	if err := db.AutoMigrate(&model.User{}, &model.Kategori{}, &model.Barang{}, &model.Peminjaman{}); err != nil {
		log.Fatal("Gagal migrasi tabel:", err)
	}

	seedDemoUsers(db)

	return db
}

func seedDemoUsers(db *gorm.DB) {
	demoUsers := []struct {
		Nama     string
		Email    string
		Password string
		Role     string
	}{
		{
			Nama:     "Admin LabTrack",
			Email:    "admin@labtrack.com",
			Password: "Admin123!",
			Role:     "admin",
		},
		{
			Nama:     "Mahasiswa LabTrack",
			Email:    "mahasiswa@labtrack.com",
			Password: "Mahasiswa123!",
			Role:     "mahasiswa",
		},
	}

	for _, u := range demoUsers {
		var count int64
		db.Model(&model.User{}).Where("email = ?", u.Email).Count(&count)
		if count == 0 {
			hash, err := bcrypt.GenerateFromPassword([]byte(u.Password), bcrypt.DefaultCost)
			if err != nil {
				log.Printf("Gagal hash password seed %s: %v", u.Email, err)
				continue
			}
			db.Create(&model.User{
				Nama:     u.Nama,
				Email:    u.Email,
				Password: string(hash),
				Role:     u.Role,
			})
		}
	}
}