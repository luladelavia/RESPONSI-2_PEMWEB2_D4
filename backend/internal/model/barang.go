package model

import "time"

type Barang struct {
	ID         uint      `gorm:"primaryKey" json:"id"`
	KategoriID uint      `gorm:"not null;index" json:"kategori_id" validate:"required,gt=0"`
	Kategori   Kategori  `gorm:"foreignKey:KategoriID;references:ID" json:"kategori,omitempty" validate:"-"`
	NamaBarang string    `gorm:"type:varchar(150);not null" json:"nama_barang" validate:"required,min=2,max=150"`
	Stok       int       `gorm:"not null;default:0" json:"stok" validate:"min=0"`
	Kondisi    string    `gorm:"type:varchar(50);not null" json:"kondisi" validate:"required,min=2,max=50"`
	Lokasi     string    `gorm:"type:varchar(120);not null" json:"lokasi" validate:"required,min=2,max=120"`
	CreatedAt  time.Time `json:"created_at"`
	UpdatedAt  time.Time `json:"updated_at"`
}

func (Barang) TableName() string {
	return "barang"
}
