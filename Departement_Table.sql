-- Migration untuk menambahkan tabel jurusan dan kelas
-- Jalankan script ini untuk menambahkan management jurusan dan kelas

USE pengaduan_sekolah;

-- Tabel Jurusan
CREATE TABLE IF NOT EXISTS jurusan (
    id INT PRIMARY KEY AUTO_INCREMENT,
    kode_jurusan VARCHAR(10) UNIQUE NOT NULL,
    nama_jurusan VARCHAR(100) NOT NULL,
    deskripsi TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Tabel Kelas
CREATE TABLE IF NOT EXISTS kelas (
    id INT PRIMARY KEY AUTO_INCREMENT,
    jurusan_id INT NOT NULL,
    tingkat ENUM('X', 'XI', 'XII') NOT NULL,
    nama_kelas VARCHAR(50) NOT NULL,
    tahun_ajaran VARCHAR(20) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (jurusan_id) REFERENCES jurusan(id) ON DELETE CASCADE,
    UNIQUE KEY unique_kelas (jurusan_id, tingkat, nama_kelas, tahun_ajaran)
);

-- Insert data jurusan default
INSERT INTO jurusan (kode_jurusan, nama_jurusan, deskripsi) VALUES
('RPL', 'Rekayasa Perangkat Lunak', 'Jurusan yang mempelajari pengembangan software dan aplikasi'),
('TKJ', 'Teknik Komputer dan Jaringan', 'Jurusan yang mempelajari jaringan komputer dan infrastruktur IT'),
('MM', 'Multimedia', 'Jurusan yang mempelajari desain grafis, animasi, dan multimedia'),
('AKL', 'Akuntansi dan Keuangan Lembaga', 'Jurusan yang mempelajari akuntansi dan keuangan'),
('OTKP', 'Otomatisasi dan Tata Kelola Perkantoran', 'Jurusan yang mempelajari administrasi perkantoran'),
('BDP', 'Bisnis Daring dan Pemasaran', 'Jurusan yang mempelajari bisnis online dan pemasaran digital');

-- Insert data kelas default (contoh untuk tahun ajaran 2025/2026)
INSERT INTO kelas (jurusan_id, tingkat, nama_kelas, tahun_ajaran) VALUES
-- Kelas X
(1, 'X', 'X RPL 1', '2025/2026'),
(1, 'X', 'X RPL 2', '2025/2026'),
(2, 'X', 'X TKJ 1', '2025/2026'),
(2, 'X', 'X TKJ 2', '2025/2026'),
(3, 'X', 'X MM 1', '2025/2026'),

-- Kelas XI
(1, 'XI', 'XI RPL 1', '2025/2026'),
(1, 'XI', 'XI RPL 2', '2025/2026'),
(2, 'XI', 'XI TKJ 1', '2025/2026'),
(2, 'XI', 'XI TKJ 2', '2025/2026'),
(3, 'XI', 'XI MM 1', '2025/2026'),

-- Kelas XII
(1, 'XII', 'XII RPL 1', '2025/2026'),
(1, 'XII', 'XII RPL 2', '2025/2026'),
(2, 'XII', 'XII TKJ 1', '2025/2026'),
(2, 'XII', 'XII TKJ 2', '2025/2026'),
(3, 'XII', 'XII MM 1', '2025/2026');

-- Index untuk optimasi query
CREATE INDEX idx_kelas_jurusan ON kelas(jurusan_id);
CREATE INDEX idx_kelas_tingkat ON kelas(tingkat);
CREATE INDEX idx_kelas_tahun_ajaran ON kelas(tahun_ajaran);

-- Verifikasi
SELECT * FROM jurusan;
SELECT k.*, j.nama_jurusan FROM kelas k JOIN jurusan j ON k.jurusan_id = j.id ORDER BY k.tingkat, k.nama_kelas;
