# Rencana Kerja Flash Crowd

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Game browser tempat pemain menyelamatkan toko online dari lima kejadian lonjakan, di atas simulasi yang bisa diulang dan dicocokkan dengan teori antrean.

**Architecture:** `jalankan(dunia, susunan, benih)` adalah fungsi murni yang menyimulasikan tiap pembeli lewat antrean kejadian dan mengembalikan ringkasan serta catatan per 100 ms. Angka acak diambil menurut (benih, pembeli, guna), jadi kerumunannya tidak bergantung pada susunan toko. React hanya memutar catatan itu.

**Tech Stack:** React 19, TypeScript 7, Vite 8, Vitest 5, Playwright. Versinya sama dengan `../CariBug/package.json`.

**Spec:** `docs/rancangan.md`

## Global Constraints

- Akar repo adalah `FlashCrowd/`. `base` Vite: `/FlashCrowd/`. Email commit memakai noreply GitHub.
- Node: awali perintah dengan `fnm exec --using=default`, dan pakai `npm.cmd` atau `npx.cmd`.
- Nama fungsi, file, dan tes berbahasa Indonesia. Semua teks layar ada dalam bahasa Indonesia dan Inggris.
- `src/simulasi/` dan `src/tantangan/` tidak mengimpor React dan tidak memakai jam komputer, `Math.random`, bahasa, atau `localStorage`.
- Waktu virtual dalam milidetik bulat. Coba ulang paling banyak tiga kali per permintaan. Kerumunan 2.000 sampai 6.000 pembeli.
- Pesanan dalam antrean harus tercatat paling lambat 30 detik setelah toko tutup.
- Satu percobaan dihitung dalam 1 detik pada laptop yang diperlambat empat kali.
- Bekerja mulai lebar 360 px, bisa dengan papan tombol, dan menghormati `prefers-reduced-motion`.
- Membuat repo GitHub, menerbitkan, dan mengubah portofolio dilakukan setelah Ravelino setuju.

## Review Focus

1. Permintaan yang sudah ditinggalkan pembeli selesai belakangan: tidak mengubah hasil pembeli dan tidak membuat pesanan ganda (Tugas 1).
2. Satu pengambil dipasang tanpa cache: tidak berpengaruh dan tidak membuat permintaan macet (Tugas 1).
3. Tombol "Buka toko" ditekan dua kali cepat: hanya satu percobaan yang berjalan (Tugas 5).
4. Tab ditinggalkan saat animasi berjalan: animasi berhenti dan lanjut dari titik yang sama (Tugas 5).
5. Simpanan rusak atau dari versi lama: mulai dari awal tanpa layar kosong (Tugas 4).

## Susunan file

| File | Tanggung jawab |
|---|---|
| `src/simulasi/acak.ts` | Angka acak menurut benih, pembeli, dan guna |
| `src/simulasi/tumpukan.ts` | Antrean kejadian menurut waktu, lalu urutan masuk |
| `src/simulasi/kerumunan.ts` | Kedatangan dan sifat pembeli dari jadwal |
| `src/simulasi/toko.ts` | Simulasi toko dan ringkasannya |
| `src/simulasi/teori.ts` | Rumus Erlang C |
| `src/tantangan/tantangan.ts` | Lima kejadian, harga, anggaran, dan target |
| `src/tantangan/nilai.ts` | Lulus, biaya, semua susunan, dan yang termurah |
| `src/permainan/` | Kemajuan dan simpanan |
| `src/teks/` | `id.ts`, `en.ts`, `bahasa.ts` |
| `src/layar/` | React dan Canvas |
| `uji/` | Playwright |

---

### Tugas 1: Simulasi toko

**Files:** Create konfigurasi proyek, `src/simulasi/{acak,tumpukan,kerumunan,toko}.ts`. Test `src/simulasi/toko.test.ts`.

**Interfaces — Produces:**

```ts
type Susunan = { server: number; cache: boolean; satuPengambil: boolean; antrean: boolean; jeda: boolean; batas: boolean }
type Dunia = {
  lama: number                         // toko tutup, ms
  jadwal: [ms: number, perDetik: number][]   // laju kedatangan, disambung garis lurus
  bayar: number                        // peluang membayar, 0..1
  pikir: number                        // rata-rata jeda sebelum membayar
  sabar: number                        // Infinity = tidak pernah menyerah
  barang: number
  tempat: number; antre: number; antreBatas: number  // per server
  olah: number                         // kerja server per permintaan
  sambungan: number; baca: number; catat: number     // database
  umurCache: number; pencatat: number
  gangguan?: { mulai: number; lama: number }
}
type Akhir = 'berhasil' | 'ditolak' | 'menyerah' | 'terlambat'
type Hasil = {
  jumlah: number; akhir: Record<Akhir, number>
  persenBerhasil: number; tunggu95: number; rataTunggu: number
  pertamaPenuh: { bagian: 'server' | 'database'; t: number } | null
  catatan: Potret[]                    // tiap 100 ms
}
jalankan(dunia: Dunia, susunan: Susunan, benih: number): Hasil
buatKerumunan(dunia: Dunia, benih: number): Pembeli[]
```

- [x] Tes gagal dulu: percobaan sama menghasilkan `Hasil` identik; jumlah empat akhir = `jumlah`; toko lengang berhasil 100%; lonjakan membuat satu server menolak; permintaan basi tetap memakai database; satu pengambil hanya membaca sekali per barang; satu pengambil tanpa cache sama dengan tidak dipasang; pesanan antrean tidak ganda dan bisa `terlambat`; gangguan menghentikan layanan baru; `pertamaPenuh` menunjuk bagian yang benar.
- [x] Buat simulasinya. Lama layanan berdistribusi eksponensial, dibulatkan ke ms. Tempat server terpakai selama menunggu database.
- [x] `npm test` lulus, commit.

### Tugas 2: Cocok dengan teori

**Files:** Create `src/simulasi/teori.ts`. Test `src/simulasi/teori.test.ts`.

**Produces:** `tungguErlangC(datangPerDetik, layananMs, pelayan): number` (rata-rata menunggu, ms).

- [x] Tes: M/M/1 dengan beban 0,5 dan layanan 100 ms menunggu 100 ms; simulasi berselisih paling banyak 5% dari rumus untuk (pelayan, beban) = (1; 0,5), (4; 0,8), (10; 0,9).
- [x] Buat rumusnya, lulus, commit.

### Tugas 3: Lima tantangan

**Files:** Create `src/tantangan/{tantangan,nilai}.ts`. Test `src/tantangan/tantangan.test.ts`.

**Produces:**

```ts
type Tantangan = { id: IdTantangan; dunia: Dunia; awal: Susunan; terbuka: Bagian[]; maksServer: number; anggaran: number; hemat: number; target: { berhasil: number; tunggu: number }; menggoda: Bagian | null }
TANTANGAN: Tantangan[]; BENIH: number; HARGA: Record<Bagian, number>
biaya(t, s): number; lulus(t, s, hasil): boolean; semuaSusunan(t): Susunan[]; termurah(t): number
```

- [x] Tes untuk 20 benih: susunan awal gagal; ada susunan dalam anggaran yang lulus; perbaikan yang menggoda gagal sendirian; keputusan tiap susunan sama di semua benih; kerumunan 2.000 sampai 6.000.
- [x] Setel angkanya sampai lulus dan tidak mepet, commit.

### Tugas 4: Kemajuan dan teks

**Files:** Create `src/permainan/{permainan,simpanan}.ts`, `src/teks/{id,en,bahasa}.ts`, beserta tesnya.

**Produces:** `Kemajuan = { v: 1; terbaik: Partial<Record<IdTantangan, number>> }`; `baru()`; `terbuka(k, id)`; `catat(k, id, biaya)`; `hemat(k, id)`; `baca(): Kemajuan`; `simpan(k)`; `teks`, `isi`, `angka`, `persen`, `detik`, `bahasaAwal`, `simpanBahasa`.

- [x] Tes: lulus membuka tantangan berikutnya; biaya terbaik tidak naik; simpanan rusak, versi lain, atau ditolak kembali ke awal; kunci teks kedua bahasa sama.
- [x] Buat, lulus, commit.

### Tugas 5: Layar

**Gaya dipilih Ravelino 2026-12-28: jalan depan toko.** Orang mengantre di trotoar, server menjadi loket, database menjadi gudang.

**Files:** Create `src/layar/{App,Pembuka,Tantangan,Panggung,Hasil,Grafik,Lembar,Ikon}.tsx`, `src/layar/{pelukis,gerak}.ts`, `src/main.tsx`, `src/gaya.css`, `uji/alur.spec.ts`.

- [x] Tes Playwright: lima tantangan selesai di komputer dan HP; satu tantangan selesai dengan papan tombol; dua klik cepat membuat satu percobaan; tab tersembunyi menjeda; `prefers-reduced-motion` menampilkan grafik dan angka; satu percobaan di bawah 1 detik dengan CPU diperlambat empat kali.
- [x] Buat layarnya: panggung Canvas, perbaikan, hasil, perbandingan berdampingan, rapor, dan "Cara hitungnya".
- [x] Lulus, tinjau di browser, commit.

### Tugas 6: Siap terbit

**Files:** Create `README.md`, `.github/workflows/terbitkan.yml` (pola Bug Hunt), `public/`.

- [x] Semua tes dan build lulus, tinjauan akhir seluruh kode, commit. Minta izin Ravelino sebelum menerbitkan.
