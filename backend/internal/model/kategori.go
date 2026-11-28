package model

import "time"

type Kategori struct {
	ID           uint      `gorm:"primaryKey" json:"id"`
	NamaKategori string    `gorm:"type:varchar(100);not null" json:"nama_kategori" validate:"required,min=3,max=100"`
	Deskripsi    string    `gorm:"type:text" json:"deskripsi" validate:"max=500"`
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`
}

func (Kategori) TableName() string {
	return "kategori"
}
