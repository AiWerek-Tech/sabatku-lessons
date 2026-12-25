# Penerbitan pelajaran Indonesia

Jalankan di sabatku-lessons dengan Node 22.

    npm run create:quarter -- --year 2027 --quarter 1 --start 2026-12-26
    npm run audit:quarter -- --year 2027 --quarter 1

Draf berada di drafts/2027-q1/id dan diabaikan Git. Generator tidak menimpa naskah. Audit mengutamakan folder content/id yang sudah diterbitkan. Kode keluar 1 berarti ada materi yang belum lengkap. Periksa tanggal resmi per kelas, peran, cycleId, kunci harian, aset, izin dan persyaratan source-review. Panduan guru serta kegiatan Babies perlu disusun berdasarkan naskah. Pindahkan hanya edisi siap terbit ke content/id, sesuai struktur folder program.

## Dewasa Standar

ID SabatKu 2027-q1-std dipisah dari Adventech 2027-01 agar progres dan sorotan kedua sumber tidak saling menimpa. Android yang mendukung -std mengutamakan Adventech pada rentang tanggal aktif dan otomatis menggunakan 2027-q1-std di menu Sekolah Sabat saat Adventech belum tersedia. Pemetaan pendamping memakai ID standar Adventech. Sekolah Sabat Dewasa Standar diterbitkan langsung di katalog Sekolah Sabat (`sabatku-lessons`), bukan di Perpustakaan Buku (`sabatku-books`).

Untuk sumber RP SS, gunakan Python dan beautifulsoup4. Gunakan direktori keluaran baru setiap kali.

    python scripts/import-standard.py ss.db tmp/import-02 --year 2027 --quarter 1

Periksa hasil terhadap sumber. Importir memerlukan pekan lengkap dan berurutan. Judul di awal bacaan dipindahkan ke metadata. Tabel ditulis per baris. Cocokkan minggu lama, salin minggu tambahan dan pertahankan ID lama serta metadata yang disetujui. Sesuaikan lessonCount, judul, deskripsi, sampul dan endDate sampai Jumat terakhir yang sudah tersedia. Gunakan partial=true dan plannedLessons=13 selama edisi belum lengkap, lalu ubah menjadi partial=false saat 13 pekan lengkap. Jangan masukkan APK atau database mentah.

    npm run validate
    npm run build:content
    npm test

Periksa `catalog.json` dan checksum setelah push ke `sabatku-lessons`. Materi akan langsung tampil di menu Sekolah Sabat pada aplikasi Android yang mendukung edisi `-std`.

## Media

Ilustrasi pertama dalam catatan EGW diterbitkan sebagai indeks illustrations.json per edisi. Simpan lagu dan podcast resmi di bagian unit-resource-* edisi masing-masing memakai tautan Markdown berlabel ♫. Berkas bernomor pekan seperti 1-judul.mp3, KD-01.mp3 atau PR-01.mp3 akan disertakan pada pekan yang sama. Periksa tautan dan ketersediaan media terpisah dari unduhan teks.
