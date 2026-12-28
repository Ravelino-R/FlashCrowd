# Flash Crowd

**Main:** <https://ravelino-r.github.io/FlashCrowd/>

Game singkat tentang toko online yang tumbang saat flash sale. Anda mencari bagian yang kewalahan, memasang perbaikan dengan anggaran terbatas, lalu membuka toko lagi untuk kerumunan yang sama persis. Ada lima tantangan, dan tiap tantangan punya penyebab yang berbeda.

Dibuat dengan React dan TypeScript, tanpa server. Tersedia dalam bahasa Indonesia dan Inggris.

![Dua percobaan diputar berdampingan. Di kiri, empat server dengan antrean penuh. Di kanan, tiga server dengan cache dan jalan yang lengang](docs/gambar/banding.jpg)

Orang di trotoar mengikuti catatan simulasi: mereka mengantre, maju, dilayani, pulang membawa belanjaan, atau berbalik karena ditolak. Orang, toko, dan kendaraannya bisa diklik, dan semua gerakan bisa dimatikan.

## Menambah server tidak selalu menolong

Angka di bawah adalah pembeli yang berhasil, dari kerumunan yang dipakai di permainan. Seperti yang dilihat pemain, angkanya dibulatkan ke bawah.

| Tantangan | Awal | Perbaikan yang menggoda | Perbaikan yang tepat |
|---|---|---|---|
| Satu server untuk seluruh kota | 54,7% | tidak ada, ini pemanasan | dua server tambahan: 100% |
| Database kewalahan | 61,7% | satu server tambahan: 28,6% | cache: 100% |
| Cache kedaluwarsa di puncak keramaian | 77% | satu server tambahan: 75,2% | satu pengambil (single-flight): 100% |
| Semua membayar bersamaan | 47,9% | cache: 49,8% | antrean pesanan: 100% |
| Database sudah pulih, toko tetap tumbang | 27% | satu server tambahan: 24,6% | jeda coba ulang dan batas masuk: 98,6% |

![Hasil percobaan dengan pelajaran, tabel perbandingan, dan grafik pembeli yang berhasil tiap detik](docs/gambar/hasil.jpg)

## Cara simulasinya bekerja

Tiap pembeli disimulasikan satu per satu dengan discrete-event simulation ([`toko.ts`](src/simulasi/toko.ts)). Satu percobaan berisi sekitar 3.000 sampai 5.500 pembeli.

- **Tempat di server tetap terpakai selama menunggu database,** jadi database yang macet ikut memacetkan server.
- **Pembeli yang tidak sabar menekan ulang,** sementara permintaan lamanya tetap dikerjakan sampai selesai.
- **Kerumunannya selalu sama.** Sifat tiap pembeli ditentukan oleh nomornya ([`acak.ts`](src/simulasi/acak.ts)), bukan oleh urutan kejadian. Yang berubah hanya susunan toko.

Ini model yang disederhanakan, bukan pengukuran server sungguhan. Jarak jaringan, server yang rusak, dan pembagian beban yang tidak rata tidak dihitung.

## Yang diuji

- **Cocok dengan teori.** Pada kasus sederhana, waktu tunggunya dibandingkan dengan rumus Erlang C, dan selisihnya harus di bawah 5% ([`teori.test.ts`](src/simulasi/teori.test.ts)).
- **Tidak ada pembeli yang hilang,** apa pun susunannya.
- **Tantangannya adil.** Semua susunan dalam anggaran dicoba pada 20 kerumunan berbeda, dan lulus atau gagalnya harus selalu sama ([`tantangan.test.ts`](src/tantangan/tantangan.test.ts)).
- **Kelima tantangan bisa diselesaikan** di browser, di ukuran komputer dan HP. Satu tantangan juga diselesaikan dengan papan tombol saja.

## Menjalankan di komputer

Memerlukan Node 26.

```sh
npm install
npm run dev          # buka alamat yang tampil
npm test             # simulasi, tantangan, kemajuan, dan teks
npx playwright test  # alur di browser, memakai Chrome yang terpasang
```

Rancangan dan rencana kerjanya ada di [`docs/`](docs/).

Toko dan biayanya contoh. Kemajuan hanya tersimpan di browser, dan tidak ada data yang dikirim.
