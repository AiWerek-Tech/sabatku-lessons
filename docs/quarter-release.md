# Penerbitan pelajaran Indonesia

Jalankan di sabatku-lessons dengan Node 22.

    npm run create:quarter -- --year 2027 --quarter 1 --start 2026-12-26
    npm run audit:quarter -- --year 2027 --quarter 1

Draf berada di drafts/2027-q1/id dan diabaikan Git. Generator tidak menimpa naskah. Audit mengutamakan folder content/id yang sudah diterbitkan. Kode keluar 1 berarti ada materi yang belum lengkap. Periksa tanggal resmi per kelas, peran, cycleId, kunci harian, aset, izin dan persyaratan source-review. Panduan guru serta kegiatan Babies perlu disusun berdasarkan naskah. Pindahkan hanya edisi siap terbit ke content/id, sesuai struktur folder program.

## Dewasa Standar

ID SabatKu 2027-q1-std dipisah dari Adventech 2027-01 agar progres dan sorotan kedua sumber tidak saling menimpa. Android yang mendukung -std mengutamakan Adventech pada rentang tanggal aktif. Pemetaan pendamping memakai ID standar Adventech. Edisi lama tetap dapat memperoleh materi melalui Buku. Progres kedua menu terpisah.

Untuk sumber RP SS, gunakan Python dan beautifulsoup4. Gunakan direktori keluaran baru setiap kali.

    python scripts/import-standard.py ss.db tmp/import-02 --year 2027 --quarter 1

Periksa hasil terhadap sumber. Importir memerlukan pekan lengkap dan berurutan. Judul di awal bacaan dipindahkan ke metadata. Tabel ditulis per baris. Cocokkan minggu lama, salin minggu tambahan dan pertahankan ID lama serta metadata yang disetujui. Sesuaikan lessonCount, judul, deskripsi, sampul dan endDate sampai Jumat terakhir yang sudah tersedia. Gunakan partial=true dan plannedLessons=13 selama edisi belum lengkap. Naikkan bookExport.revision setiap rilis, gunakan partial=false saat lengkap. Pastikan bookExport mencantumkan penulis, izin publikasi dan offline. Jangan masukkan APK atau database mentah.

    npm run validate
    npm run build:content
    npm test
    npm run export:standard -- --period 2027-q1 --output tmp/book-02

Bandingkan dan salin folder ss-dewasa-2027-q1 ke sabatku-books/content/id. Periksa kembali isi serta izin, jalankan npm run validate dan npm test di sabatku-books. Kedua repo memiliki workflow Pages masing-masing. Periksa catalog.json dan checksum setelah push. Pada aplikasi lama, buka Buku, segarkan katalog lalu cari Sekolah Sabat Dewasa Standar. Unduh untuk membaca tanpa internet. Edisi di Buku tidak mengisi progres kelas.

## Media

Ilustrasi pertama dalam catatan EGW diterbitkan sebagai indeks illustrations.json per edisi. Simpan lagu dan podcast resmi di bagian unit-resource-* edisi masing-masing memakai tautan Markdown berlabel ♫. Berkas bernomor pekan seperti 1-judul.mp3, KD-01.mp3 atau PR-01.mp3 akan disertakan pada pekan yang sama. Periksa tautan dan ketersediaan media terpisah dari unduhan teks.
