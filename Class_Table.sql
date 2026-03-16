-- Migration untuk menambahkan kolom foto_tindakan pada tabel umpan_balik
-- Jalankan script ini jika Anda sudah memiliki database yang berjalan

USE pengaduan_sekolah;

-- Tambah kolom foto_tindakan pada tabel umpan_balik
ALTER TABLE umpan_balik 
ADD COLUMN foto_tindakan VARCHAR(255) AFTER estimasi_selesai;

-- Verifikasi perubahan
DESCRIBE umpan_balik;
