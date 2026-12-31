# Laporan Pengujian Sistem

## STOK BARANAG

**Jenis dokumen:** Pengujian black-box dan evaluasi kelayakan perangkat lunak  
**Acuan kualitas:** ISO/IEC 25010:2011 (tiga karakteristik terpilih)  
**Versi aplikasi:** Prototype front-end  
**Status pengujian:** Rencana kasus uji; belum dieksekusi

## 1. Tujuan dan ruang lingkup

Dokumen ini merinci pengujian black-box melalui antarmuka untuk Dashboard, Pengelolaan Data Barang, Pengelolaan Kategori Barang, Pencatatan Barang Masuk, Pencatatan Barang Keluar, Pemantauan Stok Barang, dan Pembuatan Laporan. Dokumen ini juga menyediakan kuesioner kelayakan berdasarkan tiga karakteristik kualitas ISO/IEC 25010.

Pengujian black-box memeriksa masukan dan keluaran yang tampak bagi pengguna, tanpa menguji kode internal. Kuesioner ISO merupakan instrumen evaluasi pengguna dan bukan sertifikasi atau klaim kepatuhan ISO.

## 2. Prasyarat dan aturan pengujian

1. Jalankan aplikasi dengan `npm run dev`, kemudian buka alamat lokal Vite.
2. Login melalui layar demo. Login hanya simulasi UI; aplikasi tidak memvalidasi kredensial ke server.
3. Data seed terdiri dari 8 barang dan 5 transaksi. Muat ulang halaman untuk mengembalikan seed sebelum setiap skenario yang menyebut data awal.
4. Perubahan data hanya tersimpan di state browser selama sesi dan akan hilang setelah halaman dimuat ulang.
5. Untuk setiap kasus, isi hasil aktual dan status berdasarkan hasil pelaksanaan. Semua kasus di bawah berstatus **Belum dijalankan**.

**Data acuan seed:** total stok 179 unit; Kertas A4 80 gsm memiliki 42 Rim; Tinta Printer Hitam 8 Botol; Map Folder Plastik 5 Pak; Cairan Pembersih 0 Botol. Status stok mengikuti aturan: Aman jika stok > batas minimum, Menipis jika stok > 0 dan <= batas minimum, Habis jika stok = 0.

## 3. Kasus pengujian black-box

### 3.1 Dashboard

| ID | Langkah / data uji | Hasil yang diharapkan | Status |
|---|---|---|---|
| DASH-01 | Login dan buka Dashboard pada data seed. | KPI menunjukkan 8 jenis barang, 179 total unit, dan 3 barang pada atau di bawah stok minimum. Nilai persediaan tampil dalam format Rupiah. | Belum dijalankan |
| DASH-02 | Periksa bagian Perlu Perhatian. | Daftar menampilkan barang yang stoknya <= minimum; jumlah indikator menunjukkan 3 item dan tombol monitoring membuka Pemantauan Stok Barang. | Belum dijalankan |
| DASH-03 | Periksa tabel Transaksi Terbaru, lalu tekan Lihat laporan. | Maksimal 4 transaksi terbaru ditampilkan; tombol membuka modul Laporan. | Belum dijalankan |
| DASH-04 | Catat barang masuk 5 Rim Kertas A4, lalu kembali ke Dashboard. | Total unit bertambah dari 179 menjadi 184 dan nilai ringkasan mengikuti state stok terbaru. | Belum dijalankan |

### 3.2 Pengelolaan Data Barang

| ID | Langkah / data uji | Hasil yang diharapkan | Status |
|---|---|---|---|
| BRG-01 | Buka Data Barang dengan data seed. | Tabel menampilkan 8 barang beserta kategori, lokasi, stok, harga, dan status. | Belum dijalankan |
| BRG-02 | Cari `Kertas A4 80 gsm`, lalu cari `BRG-002`; coba pula kata yang tidak cocok. | Pencarian nama dan kode menemukan barang terkait; kata yang tidak cocok menampilkan pesan Barang tidak ditemukan. | Belum dijalankan |
| BRG-03 | Filter kategori Elektronik, lalu pilih Semua kategori. | Filter Elektronik hanya menampilkan barang kategori tersebut; Semua kategori mengembalikan seluruh barang. | Belum dijalankan |
| BRG-04 | Tambah barang `Uji Black Box`, kategori ATK, Pcs, stok 12, minimum 5, harga 10000, lokasi Rak Uji. Ulangi simpan dengan nama kosong. | Data valid tersimpan dan berstatus Aman; nama kosong ditolak validasi browser dan tidak membuat barang baru. | Belum dijalankan |

### 3.3 Pengelolaan Kategori Barang

| ID | Langkah / data uji | Hasil yang diharapkan | Status |
|---|---|---|---|
| KAT-01 | Buka modul Kategori Barang. | Tiga kategori seed tampil: ATK (3 jenis), Elektronik (3 jenis), dan Perlengkapan (2 jenis). | Belum dijalankan |
| KAT-02 | Tekan Tambah Kategori. | Aplikasi menampilkan pemberitahuan bahwa form kategori akan tersedia pada tahap berikutnya; kategori baru tidak dibuat. | Belum dijalankan |
| KAT-03 | Tekan tombol Pengaturan kategori pada salah satu kartu. | Aplikasi menampilkan pemberitahuan pengaturan kategori demo; tidak ada perubahan data kategori. | Belum dijalankan |
| KAT-04 | Setelah mencoba aksi placeholder, kembali ke Data Barang dan filter kategori ATK. | Data kategori seed tetap tersedia dan filter ATK menampilkan barang kategori ATK. | Belum dijalankan |

### 3.4 Pencatatan Barang Masuk

| ID | Langkah / data uji | Hasil yang diharapkan | Status |
|---|---|---|---|
| MAS-01 | Dari data seed, catat barang masuk 5 Rim Kertas A4 80 gsm. | Stok berubah dari 42 menjadi 47 Rim dan satu transaksi Masuk baru tercatat. | Belum dijalankan |
| MAS-02 | Simpan transaksi masuk dengan jumlah 1 untuk barang yang tersedia. | Stok barang terpilih bertambah tepat 1 dan jumlah/riwayat transaksi masuk bertambah satu. | Belum dijalankan |
| MAS-03 | Isi jumlah 0 atau angka negatif pada form barang masuk, lalu coba simpan. | Validasi jumlah minimum 1 mencegah transaksi disimpan; stok dan riwayat tidak berubah. | Belum dijalankan |
| MAS-04 | Buka form, isi barang dan jumlah, lalu tekan Batal. | Form tertutup; tidak ada transaksi baru dan stok tidak berubah. | Belum dijalankan |

### 3.5 Pencatatan Barang Keluar

| ID | Langkah / data uji | Hasil yang diharapkan | Status |
|---|---|---|---|
| KEL-01 | Dari data seed, catat barang keluar 3 Botol Tinta Printer Hitam. | Stok berubah dari 8 menjadi 5 Botol dan transaksi Keluar baru tercatat. | Belum dijalankan |
| KEL-02 | Coba mengeluarkan 9 Botol Tinta Printer Hitam saat stok 8. | Aplikasi mencegah jumlah melebihi stok atau menampilkan pesan stok tidak mencukupi; stok tetap 8 dan riwayat tidak bertambah. | Belum dijalankan |
| KEL-03 | Catat seluruh stok Cairan Pembersih yang bernilai 0 atau coba jumlah 0. | Kuantitas kurang dari 1 tidak dapat disimpan; stok tidak menjadi negatif dan transaksi tidak tercatat. | Belum dijalankan |
| KEL-04 | Dari data seed, keluarkan 5 Pak Map Folder Plastik. | Transaksi berhasil, stok menjadi 0, dan status barang berubah menjadi Habis pada pemantauan. | Belum dijalankan |

### 3.6 Pemantauan Stok Barang

| ID | Langkah / data uji | Hasil yang diharapkan | Status |
|---|---|---|---|
| MON-01 | Periksa barang dengan stok di atas minimum, stok positif <= minimum, dan stok nol. | Status masing-masing sesuai aturan: Aman, Menipis, dan Habis. | Belum dijalankan |
| MON-02 | Pilih filter Aman, Menipis, Habis, kemudian Semua status. | Setiap filter hanya menampilkan status yang dipilih; Semua status menampilkan seluruh barang. | Belum dijalankan |
| MON-03 | Periksa rekomendasi pada barang Aman, Menipis, dan Habis. | Aman menampilkan Tidak perlu tindakan; Menipis menyarankan restock; Habis menyarankan pengadaan segera. | Belum dijalankan |
| MON-04 | Catat transaksi yang mengubah stok, lalu kembali ke Pemantauan Stok Barang. | Stok, indikator status, ringkasan jumlah status, dan rekomendasi mengikuti stok terbaru. | Belum dijalankan |

### 3.7 Pembuatan Laporan

| ID | Langkah / data uji | Hasil yang diharapkan | Status |
|---|---|---|---|
| LAP-01 | Di Laporan, pilih jenis Masuk, lalu Keluar, kemudian Semua transaksi. | Tabel dan jumlah transaksi ditemukan menyesuaikan pilihan jenis; Semua transaksi menampilkan seluruh riwayat. | Belum dijalankan |
| LAP-02 | Pilih periode 15 Okt 2026, 14 Okt 2026, kemudian Semua data. | Periode menampilkan transaksi pada atau setelah tanggal batas; Semua data menampilkan semua transaksi seed. | Belum dijalankan |
| LAP-03 | Terapkan filter periode dan jenis transaksi, tekan Ekspor CSV, lalu buka file unduhan. | File `laporan-transaksi-stockpilot.csv` berhasil diunduh dan isinya sesuai filter, dengan kolom ID, jenis, kode/nama barang, jumlah, tanggal, petugas, dan catatan. | Belum dijalankan |
| LAP-04 | Ekspor laporan tanpa filter (Semua data dan Semua transaksi). | CSV berisi seluruh transaksi seed dan header kolom yang sesuai; file dapat dibuka sebagai teks atau melalui aplikasi spreadsheet. | Belum dijalankan |

## 4. Evaluasi kelayakan ISO/IEC 25010

### 4.1 Karakteristik yang dipilih

Instrumen ini mengadaptasi tiga karakteristik dari model kualitas produk ISO/IEC 25010:2011:

1. **Kesesuaian fungsional (Functional suitability):** sejauh mana fungsi yang tersedia memenuhi kebutuhan dan menghasilkan keluaran yang benar.
2. **Usability (kemudahan penggunaan):** sejauh mana pengguna dapat memahami, mempelajari, dan mengoperasikan aplikasi dengan mudah.
3. **Reliabilitas (Reliability):** sejauh mana aplikasi mempertahankan perilaku yang konsisten dan benar dalam kondisi penggunaan yang ditentukan.

Pemilihan tiga karakteristik ini dibatasi untuk evaluasi prototype stok. Kuesioner berikut adalah instrumen persepsi pengguna; hasilnya tidak dengan sendirinya membuktikan sertifikasi atau kesesuaian penuh terhadap ISO.

### 4.2 Petunjuk pengisian

Responden mencoba aplikasi terlebih dahulu, kemudian memberi satu nilai pada setiap pernyataan:

| Nilai | Jawaban |
|---|---|
| 1 | Sangat Tidak Setuju |
| 2 | Tidak Setuju |
| 3 | Netral |
| 4 | Setuju |
| 5 | Sangat Setuju |

### 4.3 Pernyataan kuesioner

#### A. Kesesuaian fungsional

| No. | Pernyataan | Nilai (1-5) |
|---|---|---|
| F1 | Dashboard menampilkan ringkasan stok yang sesuai dengan data barang yang tersedia. | |
| F2 | Pencarian, filter, dan penambahan data barang bekerja sesuai masukan pengguna. | |
| F3 | Pencatatan barang masuk menambah stok barang yang dipilih dengan jumlah yang benar. | |
| F4 | Pencatatan barang keluar mengurangi stok dan mencegah jumlah stok menjadi negatif. | |
| F5 | Filter monitoring dan laporan menampilkan data yang sesuai dengan kriteria yang dipilih. | |

#### B. Usability (kemudahan penggunaan)

| No. | Pernyataan | Nilai (1-5) |
|---|---|---|
| U1 | Nama menu dan navigasi memudahkan saya menemukan modul yang dibutuhkan. | |
| U2 | Informasi stok, status, dan ringkasan pada Dashboard mudah dipahami. | |
| U3 | Form barang dan transaksi mudah diisi tanpa kebingungan. | |
| U4 | Pesan validasi dan pemberitahuan membantu saya memahami tindakan yang perlu dilakukan. | |
| U5 | Tampilan aplikasi tetap nyaman digunakan pada ukuran layar perangkat saya. | |

#### C. Reliabilitas

| No. | Pernyataan | Nilai (1-5) |
|---|---|---|
| R1 | Aplikasi dapat dibuka dan digunakan tanpa kegagalan selama sesi pengujian. | |
| R2 | Nilai stok tetap konsisten setelah transaksi berhasil dicatat. | |
| R3 | Aplikasi menolak transaksi keluar yang melebihi stok yang tersedia. | |
| R4 | Perubahan filter atau perpindahan antar modul tidak menyebabkan data sesi berubah secara tidak semestinya. | |
| R5 | Ekspor laporan menghasilkan file yang dapat dibuka dan berisi data transaksi yang dipilih. | |

### 4.4 Penghitungan dan interpretasi

Hitung skor setiap karakteristik secara terpisah:

**Persentase karakteristik = (total nilai jawaban / (jumlah responden x 5 pernyataan x 5)) x 100%**

Skor keseluruhan dapat dihitung dengan rumus yang sama menggunakan 15 pernyataan sebagai pengganti 5. Pernyataan kosong tidak dimasukkan; jika ada respons kosong, minta responden melengkapinya sebelum penghitungan.

Rentang interpretasi berikut adalah konvensi penilaian yang dipakai dalam laporan ini, bukan ambang batas yang ditetapkan ISO:

| Persentase | Interpretasi |
|---|---|
| 81-100% | Sangat layak |
| 61-80% | Layak |
| 41-60% | Cukup layak |
| 21-40% | Kurang layak |
| 0-20% | Tidak layak |

Laporkan jumlah responden, skor tiap karakteristik, skor keseluruhan, dan komentar responden. Jangan menyimpulkan hasil kelayakan sebelum kuesioner benar-benar diisi.

## 5. Batasan dan catatan

- Kasus uji dan kuesioner ini disusun dari perilaku prototype front-end dan belum dieksekusi.
- Login tidak memvalidasi identitas ke server dan tidak menguji autentikasi produksi.
- Data barang/transaksi bersifat sementara dan akan kembali ke seed setelah reload.
- CRUD kategori belum tersedia; kasus kategori menguji tampilan serta pemberitahuan placeholder, bukan pengelolaan kategori penuh.
- Hasil kuesioner mengukur persepsi responden terhadap tiga karakteristik terpilih dan bukan audit/sertifikasi ISO.
