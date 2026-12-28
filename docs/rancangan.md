# Rancangan Flash Crowd (disetujui 2026-12-28)

**Tujuan:** game singkat di browser. Pemain menyelamatkan toko online yang tumbang saat flash sale, dengan memperbaiki susunan servernya. Proyek ini menunjukkan cara Ravelino berpikir tentang beban, antrean, dan kegagalan di backend.

**Untuk siapa:** perekrut dan engineer yang datang dari portofolio. Orang awam harus paham apa yang terjadi, dan engineer harus percaya modelnya. (Dugaan, silakan dikoreksi.)

**Gagal kalau:** terasa seperti alat menggambar diagram, menambah server selalu menjadi jawaban, atau angkanya tampak dikarang.

**Sudah dipilih Ravelino:** ide simulator lonjakan, dari gambaran berisi toko kecil, anggaran terbatas, sekitar lima tantangan, penjelasan penyebab tumbang, hasil yang bisa diulang, React dan TypeScript, dua bahasa, bisa di HP, dan tanpa server.

Selain itu, isi dokumen ini adalah usulan dan masih bisa diganti.

## Pembeda

Simulator desain sistem di browser sudah banyak, misalnya SystemLab, Breakscale, SimLoad, dan System Designer. Dari deskripsinya, sebagian besar berupa kanvas bebas untuk menyusun diagram. Flash Crowd mengambil arah lain:

1. **Satu toko, lima kejadian.** Tidak ada kanvas kosong. Tiap tantangan punya satu penyebab tumbang yang harus dipahami.
2. **Kerumunan yang sama, dua kali.** Percobaan baru diputar berdampingan dengan percobaan sebelumnya, dengan pembeli yang persis sama. Pemain melihat akibat keputusannya.
3. **Perbaikan yang keliru ikut diajarkan.** Di beberapa tantangan, menambah server tidak menolong.
4. **Bahasa sehari-hari dulu, istilah teknis kemudian,** dalam bahasa Indonesia dan Inggris.

## Pendekatan

| Pilihan | Pertimbangan |
|---|---|
| **Jalur tetap dengan perbaikan yang bisa dipasang (usulan)** | Langsung bisa dimainkan, nyaman di HP, dan semua susunan bisa diuji otomatis. Kebebasannya terbatas. |
| Kanvas bebas | Paling leluasa, tetapi sudah banyak yang serupa dan sulit dipakai di HP. |
| Server sungguhan yang diberi beban | Angkanya nyata, tetapi ada biaya, bisa disalahgunakan, dan hasilnya berubah-ubah. |

## Layar

```
┌ 2/5  DATABASE KEWALAHAN ──────── anggaran 40/100 ┐
│                                                  │
│ pembeli        server          database          │
│ ∴∵∴∵∴∵ ───▶ [▓▓▓][▓▓░] ───▶ [▓▓▓▓▓▓] PENUH      │
│                                                  │
│ berhasil 41%   tunggu 4,8 dtk   gagal 1.204      │
├──────────────────────────────────────────────────┤
│ Server  [-] 2 [+]     Cache  [pasang]            │
│                              [ Buka toko ▶ ]     │
└──────────────────────────────────────────────────┘
```

- **Pembuka:** toko langsung tumbang dalam beberapa detik, lalu tombol "Selamatkan tokonya".
- **Tantangan:** toko di atas, perbaikan di bawah. Pemain memasang perbaikan, lalu membuka toko.
- **Hasil tantangan:** target tercapai atau belum, bagian yang pertama penuh, dan perbandingan dengan percobaan sebelumnya.
- **Rapor:** ringkasan lima tantangan, dengan istilah teknis untuk tiap pelajaran.

## Cara toko bekerja

Pembeli datang menurut jadwal lonjakan, membuka halaman barang, lalu sebagian membayar.

- **Server** punya jumlah tempat kerja terbatas. Tempat itu tetap terpakai selama server menunggu database. Kalau penuh, pembeli mengantre. Kalau antreannya penuh, pembeli ditolak.
- **Database** punya jumlah sambungan terbatas. Membaca barang lebih cepat daripada mencatat pesanan.
- **Pembeli tidak sabar.** Setelah batas waktu, ia menyerah pada permintaan itu dan menekan ulang, paling banyak tiga kali. Permintaan lama tetap menghabiskan tenaga server sampai selesai.
- **Ditolak** juga membuat pembeli menekan ulang, dengan batas tiga kali yang sama.
- **Tiap pembeli punya satu hasil akhir:** berhasil, ditolak, menyerah, atau pesanannya terlambat tercatat. Berhasil berarti semua yang dicari didapat: halaman barang, dan pesanan yang tercatat kalau ia membayar. Kalau gagal, hasilnya mengikuti percobaan terakhir.

| Perbaikan | Akibat baik | Harga yang dibayar |
|---|---|---|
| Tambah server | Lebih banyak pembeli dilayani bersamaan | Biaya, dan lebih banyak tekanan ke database |
| Cache | Halaman barang tidak selalu dibaca dari database | Isinya kedaluwarsa berkala |
| Satu pengambil | Saat cache kosong, hanya satu permintaan ke database dan yang lain menunggu hasilnya | Biaya kecil; perlu cache |
| Antrean pesanan | Pembeli langsung mendapat "pesanan diterima", pencatatannya menyusul dengan laju tetap | Pesanan baru tercatat beberapa saat kemudian |
| Jeda coba ulang | Pembeli menunggu makin lama, dengan selisih acak, sebelum mencoba lagi | Sebagian pembeli menunggu lebih lama |
| Batas masuk | Kelebihan pembeli ditolak cepat supaya yang di dalam tetap terlayani | Sebagian pembeli ditolak |

Dengan antrean pesanan, pembeli dihitung berhasil hanya kalau pesanannya benar-benar tercatat paling lambat 30 detik setelah toko tutup.

## Lima tantangan

| # | Kejadian | Yang keliru tetapi menggoda | Pelajaran |
|---|---|---|---|
| 1 | Satu server untuk seluruh kota | Tidak ada; ini pemanasan | Menambah server (horizontal scaling) |
| 2 | Database kewalahan karena semua orang membuka barang yang sama | Menambah server | Cache |
| 3 | Cache kedaluwarsa tepat di puncak lonjakan | Menambah server | Cache stampede dan single-flight |
| 4 | Semua orang membayar pada detik yang sama | Cache, karena yang berat adalah pencatatan | Antrean dan proses menyusul |
| 5 | Database tersendat lima detik, lalu toko tidak pulih walau databasenya sudah normal | Menambah server | Retry storm, backoff dengan jitter, dan pembatasan beban |

Perbaikan terbuka bertahap mengikuti tantangan. Setiap tantangan mulai dari susunan yang tumbang.

**Target:** persentase pembeli berhasil, waktu tunggu yang dirasakan 95% pembeli, dan anggaran. Target yang tercapai membuka tantangan berikutnya. Lencana "Paling hemat" diberikan kalau tidak ada susunan lulus yang lebih murah. Tidak ada batas percobaan.

**Angkanya** ada di `src/tantangan/tantangan.ts`, ditetapkan dengan mencoba semua susunan. Syaratnya diuji otomatis:

- susunan awal gagal;
- paling sedikit satu susunan lulus dalam anggaran;
- perbaikan "yang menggoda" (tantangan 2 sampai 5) gagal kalau dipakai sendirian, berapa pun jumlahnya dalam anggaran;
- hasil lulus dan gagal di atas tetap sama untuk 20 benih acak, bukan kebetulan satu kerumunan.

## Simulasi

- Tiap pembeli disimulasikan satu per satu lewat urutan kejadian (discrete-event simulation), dengan waktu virtual dalam milidetik.
- Tidak memakai jam komputer atau `Math.random`. Benih, tantangan, dan susunan yang sama selalu memberi hasil yang sama.
- Kedatangan, kesabaran, dan pilihan pembeli memakai deret acak yang terpisah dari susunan toko. Jadi kerumunannya persis sama di setiap percobaan.
- Seluruh percobaan dihitung dulu, lalu diputar sebagai animasi sekitar 20 detik. Pemain bisa mempercepat, menjeda, atau langsung melihat hasil.
- Kerumunannya 2.000 sampai 6.000 pembeli per tantangan. Di layar, satu titik boleh mewakili beberapa pembeli, dan jumlahnya ditulis.
- "Bagian yang pertama penuh" diambil dari catatan simulasi, bukan teks tetap per tantangan.

Semua server dianggap satu kumpulan tempat kerja dengan pembagi beban yang sempurna. Lama layanan acak (eksponensial).

Halaman "Cara hitungnya" menjelaskan model dan batasnya: ini model yang disederhanakan, bukan pengukuran server asli.

## Tampilan dan teknologi

- React, TypeScript, Vite, Vitest, dan Playwright, dengan susunan folder seperti Bug Hunt. Kerumunan digambar di Canvas 2D; tombol dan angka tetap HTML biasa.
- Simulasi terpisah penuh dari tampilan, tanpa React, supaya bisa diuji sendiri.
- Gaya visual: jalan depan toko, dipilih Ravelino dari tiga contoh. Orang mengantre di trotoar, server menjadi loket, dan database menjadi gudang.
- Jalannya hidup: orang berjalan, antrean maju, kendaraan lewat, dan semuanya bisa diklik (permintaan Ravelino 2026-12-28). Gerakan bisa dimatikan pemain, dan mati sejak awal kalau perangkatnya meminta.
- Bisa dipakai dengan sentuhan, tetikus, dan papan tombol. Status tidak hanya dibedakan dengan warna. Kalau perangkat meminta gerakan dikurangi, animasi diganti grafik dan angka.
- Kemajuan disimpan di browser. Kalau penyimpanan ditolak atau rusak, permainan mulai dari awal.
- Terbit di GitHub Pages, repo `FlashCrowd`, setelah disetujui Ravelino.

## Pembuktian

- **Pembeli tidak hilang:** jumlah berhasil, ditolak, menyerah, dan terlambat selalu sama dengan jumlah yang datang.
- **Cocok dengan teori:** pada kasus sederhana (kedatangan acak, beberapa pelayan, tanpa batas sabar), waktu tunggu rata-rata simulasi dibandingkan dengan rumus Erlang C. Selisihnya paling banyak 5% pada sampel besar.
- **Bisa diulang:** percobaan yang sama menghasilkan catatan yang identik.
- **Tantangan adil:** empat syarat di bagian "Lima tantangan" diuji otomatis.
- **Teks lengkap** dalam dua bahasa.
- **Alur di browser:** kelima tantangan bisa diselesaikan di ukuran komputer dan HP, termasuk dengan papan tombol saja.
- **Kecepatan:** satu percobaan selesai dihitung dalam 1 detik pada laptop yang diperlambat empat kali.

## Tidak termasuk

Kanvas bebas, mode main bebas, akun, papan peringkat, suara, biaya cloud sungguhan, dan uji beban ke server asli.

## Diserahkan ke pembuat

Struktur data kejadian, bentuk grafik perbandingan, jumlah titik di layar, dan isi teks penjelasan.
