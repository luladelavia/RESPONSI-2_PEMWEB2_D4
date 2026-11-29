package model

import "time"

type Peminjaman struct {
	ID             uint       `gorm:"primaryKey" json:"id"`
	UserID         uint       `gorm:"not null;index" json:"user_id"`
	User           User       `gorm:"foreignKey:UserID;references:ID" json:"user,omitempty"`
	BarangID       uint       `gorm:"not null;index" json:"barang_id"`
	Barang         Barang     `gorm:"foreignKey:BarangID;references:ID" json:"barang,omitempty"`
	TanggalPinjam  time.Time  `gorm:"type:date;not null" json:"tanggal_pinjam"`
	TanggalKembali *time.Time `gorm:"type:date" json:"tanggal_kembali"`
	Status         string     `gorm:"type:varchar(20);not null;default:'menunggu'" json:"status"`
	CreatedAt      time.Time  `json:"created_at"`
	UpdatedAt      time.Time  `json:"updated_at"`
}

func (Peminjaman) TableName() string {
	return "peminjaman"
}

// PeminjamanRequest = payload create/update dari client.
type PeminjamanRequest struct {
	BarangID       uint   `json:"barang_id" validate:"required,gt=0"`
	TanggalPinjam  string `json:"tanggal_pinjam" validate:"required,datetime=2006-01-02"`
	TanggalKembali string `json:"tanggal_kembali" validate:"omitempty,datetime=2006-01-02"`
	Status         string `json:"status" validate:"omitempty,oneof=menunggu dipinjam dikembalikan ditolak"`
}