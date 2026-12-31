# Pengujian Black-Box StockPilot

## Tujuan dan ruang lingkup

Dokumen ini berisi skenario pengujian black-box untuk memeriksa perilaku StockPilot melalui antarmuka pengguna, tanpa memeriksa implementasi internal. Cakupan mengacu pada fitur dan batasan prototype di `docs/SOT.md`.

Pengujian ini ditujukan untuk dijalankan secara manual pada browser desktop dan mobile. Karena aplikasi belum menggunakan backend, data yang ditambah atau diubah hanya berlaku selama sesi browser dan kembali ke data awal setelah halaman dimuat ulang.

## Prasyarat

1. Jalankan aplikasi dengan `npm run dev`, lalu buka alamat lokal yang ditampilkan Vite.
2. Gunakan browser modern. Untuk tes responsif, gunakan lebar desktop dan viewport mobile (misalnya 390 × 844).
3. Siapkan akses ke folder unduhan browser untuk memeriksa hasil ekspor CSV.
4. Login demo menerima email dan password apa pun yang lolos validasi isian browser; kredensial tidak diverifikasi oleh server.
5. Untuk memulai skenario dengan data bersih, muat ulang halaman. Seed awal berisi 8 barang dan 5 transaksi.

## Status hasil

Kolom hasil aktual sengaja disediakan untuk diisi setelah pengujian dijalankan. **Belum ada skenario dalam dokumen ini yang diklaim telah dijalankan.**

| Status | Arti |
|---|---|
| Belum dijalankan | Skenario belum diuji |
| Lulus | Hasil aktual sesuai hasil yang diharapkan |
| Gagal | Hasil aktual tidak sesuai; catat bukti atau langkah reproduksi |
| Diblokir | Pengujian tidak dapat dilanjutkan; tulis alasannya |

## Kasus uji

| ID | Area | Langkah / data uji | Hasil yang diharapkan | Hasil aktual |
|---|---|---|---|---|
| BB-01 | Login | Buka aplikasi dan tekan **Masuk ke Dashboard** dengan nilai demo yang sudah terisi. | Halaman Dashboard terbuka dan identitas peran Admin terlihat. | Belum dijalankan |
| BB-02 | Login | Isi email berformat tidak valid, lalu coba masuk. | Validasi bawaan browser menolak pengiriman formulir. | Belum dijalankan |
| BB-03 | Login | Kosongkan email atau password, lalu coba masuk. | Validasi bawaan browser meminta isian wajib dilengkapi. | Belum dijalankan |
| BB-04 | Login | Pilih **Petugas Gudang**, lengkapi isian, lalu masuk. | Dashboard terbuka dengan identitas Petugas Gudang. Menu tetap sama dengan Admin pada prototype ini. | Belum dijalankan |
| BB-05 | Login | Pada layar masuk, tekan **Lihat**, lalu tekan **Sembunyi**. | Password berganti antara terlihat dan tersembunyi tanpa mengubah nilainya. | Belum dijalankan |
| BB-06 | Navigasi | Setelah login, buka Dashboard, Data Barang, Kategori Barang, Barang Masuk, Barang Keluar, Monitoring Stok, dan Laporan melalui sidebar. | Setiap menu menampilkan halaman dan judul yang sesuai. | Belum dijalankan |
| BB-07 | Dashboard | Periksa ringkasan saat data awal belum diubah. | Total jenis barang menunjukkan 8; total unit stok menunjukkan 179; nilai persediaan dan jumlah stok menipis ditampilkan. | Belum dijalankan |
| BB-08 | Pencarian barang | Di Data Barang, cari `Kertas A4 80 gsm`, lalu cari kode `BRG-002`, kemudian masukkan teks yang tidak cocok. | Hasil pertama dan kedua menampilkan barang yang sesuai; pencarian tanpa hasil menampilkan pesan “Barang tidak ditemukan.” | Belum dijalankan |
| BB-09 | Filter kategori | Pilih kategori **Elektronik**, lalu pilih **Semua kategori**. | Filter pertama hanya menampilkan barang kategori Elektronik; filter kedua menampilkan seluruh barang. | Belum dijalankan |
| BB-10 | Tambah barang | Tambahkan barang bernama `Uji Black Box`, kategori ATK, satuan Pcs, stok awal 12, minimum 5, harga 10000, lokasi Rak Uji. | Formulir tertutup; barang baru muncul di daftar dengan nilai yang dimasukkan dan status Aman. Jumlah barang bertambah satu. | Belum dijalankan |
| BB-11 | Validasi barang | Buka form tambah barang dan coba simpan tanpa mengisi nama barang. | Browser menolak pengiriman karena nama barang wajib diisi; barang tidak ditambahkan. | Belum dijalankan |
| BB-12 | Kategori | Buka Kategori Barang dan tekan **Tambah Kategori**. | Kartu kategori seed tampil. Tombol menunjukkan pemberitahuan bahwa form kategori akan tersedia pada tahap berikutnya; kategori baru tidak dibuat. | Belum dijalankan |
| BB-13 | Barang masuk | Muat ulang untuk data awal. Catat jumlah Kertas A4 (42 Rim), lalu catat barang masuk 5 Rim untuk Kertas A4. | Stok Kertas A4 menjadi 47 Rim dan transaksi masuk baru muncul pada riwayat. | Belum dijalankan |
| BB-14 | Barang keluar | Muat ulang untuk data awal. Catat barang keluar 3 Botol untuk Tinta Printer Hitam (stok awal 8). | Stok tinta menjadi 5 Botol dan transaksi keluar baru muncul pada riwayat. | Belum dijalankan |
| BB-15 | Validasi barang keluar | Muat ulang. Coba mengeluarkan 9 Botol Tinta Printer Hitam (stok awal 8). | Form tidak tersimpan, stok tetap 8, riwayat tidak bertambah, dan aplikasi memberi tahu bahwa stok tidak mencukupi atau mencegah kuantitas melebihi stok. | Belum dijalankan |
| BB-16 | Validasi kuantitas | Pada form barang masuk maupun keluar, coba mengisi jumlah 0 atau angka negatif. | Browser mencegah jumlah di bawah 1; transaksi tidak tercatat dan stok tidak berubah. | Belum dijalankan |
| BB-17 | Batal transaksi | Buka form barang masuk atau keluar, isi beberapa nilai, lalu tekan **Batal**. | Form ditutup tanpa menambahkan transaksi atau mengubah stok. | Belum dijalankan |
| BB-18 | Monitoring stok | Muat ulang, buka Monitoring Stok, lalu periksa barang dengan stok di atas minimum, di bawah/sama dengan minimum, dan stok nol. | Status ditampilkan sesuai aturan: Aman jika stok > minimum; Menipis jika stok > 0 dan <= minimum; Habis jika stok = 0. | Belum dijalankan |
| BB-19 | Filter monitoring | Pada Monitoring Stok, pilih satu per satu filter Aman, Menipis, dan Habis. | Tabel hanya menampilkan barang yang cocok dengan status pilihan; jumlah ringkasan status tetap konsisten dengan data. | Belum dijalankan |
| BB-20 | Filter laporan | Muat ulang, buka Laporan, pilih jenis transaksi Masuk lalu Keluar, kemudian pilih Semua transaksi. | Tabel dan jumlah transaksi ditemukan berubah sesuai jenis yang dipilih; semua transaksi tampil kembali pada pilihan Semua transaksi. | Belum dijalankan |
| BB-21 | Filter periode laporan | Pada Laporan, pilih periode 15 Okt 2026, 14 Okt 2026, dan Semua data. | Tabel hanya menampilkan transaksi pada atau setelah tanggal batas; Semua data menampilkan semua transaksi. Seed awal memiliki transaksi tanggal 13–16 Okt 2026. | Belum dijalankan |
| BB-22 | Ekspor CSV | Pada Laporan, terapkan filter jenis/periode, tekan **Ekspor CSV**, lalu buka berkas yang diunduh. | Berkas `laporan-transaksi-stockpilot.csv` diunduh dan berisi hanya baris yang cocok dengan filter, dengan kolom ID Transaksi, Jenis, Kode Barang, Nama Barang, Jumlah, Tanggal, Petugas, dan Catatan. | Belum dijalankan |
| BB-23 | Tema | Tekan tombol **Ganti tema** pada halaman masuk, lalu login dan ubah tema lagi dari header. | Tampilan berganti antara tema terang dan gelap; tombol tema dapat digunakan pada halaman masuk maupun aplikasi. | Belum dijalankan |
| BB-24 | Pencarian menu | Di kolom pencarian header, ketik nama menu yang tersedia, tekan Enter; ulangi dengan teks yang bukan nama menu. | Nama menu yang cocok membuka halaman itu. Teks yang tidak cocok membuka Data Barang. | Belum dijalankan |
| BB-25 | Notifikasi stok | Tekan tombol **Notifikasi stok** pada header. | Halaman Monitoring Stok terbuka. | Belum dijalankan |
| BB-26 | Logout | Tekan tombol **Keluar** pada sidebar. | Aplikasi kembali ke halaman login. | Belum dijalankan |
| BB-27 | Reset data sesi | Tambahkan barang atau transaksi, lalu muat ulang halaman. | Aplikasi kembali ke seed awal; perubahan sesi sebelumnya tidak dianggap tersimpan permanen. | Belum dijalankan |
| BB-28 | Responsif mobile | Atur viewport ke ukuran mobile, buka menu navigasi, pilih halaman, lalu buka dan tutup drawer. | Tombol menu membuka drawer; memilih menu menampilkan halaman dan menutup drawer; konten tabel tetap dapat digulir horizontal tanpa merusak layout. | Belum dijalankan |

## Catatan pelaporan bug

Untuk setiap kasus berstatus **Gagal** atau **Diblokir**, catat:

- ID kasus uji dan browser/perangkat yang digunakan.
- Data awal dan langkah yang dilakukan.
- Hasil aktual dibandingkan hasil yang diharapkan.
- Screenshot atau pesan error jika tersedia.

## Batasan pengujian

- Login adalah simulasi UI dan tidak menguji autentikasi atau otorisasi server.
- Data tidak persisten setelah halaman dimuat ulang.
- Tambah/edit/hapus kategori belum tersedia.
- Ekspor CSV perlu diperiksa pada browser karena proses unduh berlangsung di sisi klien.
