import type { Dunia, Susunan } from '../simulasi/toko'

export type IdTantangan = 'satu-server' | 'database' | 'cache-basi' | 'serbu-bayar' | 'tekan-ulang'
export type Bagian = keyof Susunan

export type Tantangan = {
  id: IdTantangan
  dunia: Dunia
  /** Yang sudah terpasang. Tidak bisa dilepas dan tidak dihitung sebagai biaya. */
  awal: Susunan
  /** Perbaikan yang bisa dipasang di tantangan ini. */
  terbuka: Bagian[]
  maksServer: number
  anggaran: number
  /** Biaya susunan lulus yang termurah. Tesnya menghitung ulang angka ini. */
  hemat: number
  /** Persen pembeli berhasil paling sedikit, dan waktu tunggu 95% pembeli paling lama (ms). */
  target: { berhasil: number; tunggu: number }
  /** Perbaikan yang tampak masuk akal, tetapi gagal kalau dipakai sendirian. */
  menggoda: Bagian | null
}

/** Harga tiap perbaikan; untuk server, harga tiap tambahan satu server. */
export const HARGA: Record<Bagian, number> = {
  server: 15,
  cache: 30,
  satuPengambil: 15,
  antrean: 30,
  jeda: 10,
  batas: 15,
}

/** Benih yang dipakai di permainan. Tesnya memeriksa benih lain juga. */
export const BENIH = 1

const kosong: Susunan = { server: 1, cache: false, satuPengambil: false, antrean: false, jeda: false, batas: false }
const dasar = {
  lama: 60_000,
  bayar: 0.2,
  pikir: 2000,
  sabar: 3000,
  barang: 20,
  tempat: 20,
  antre: 60,
  antreBatas: 10,
  olah: 200,
  sambungan: 20,
  baca: 40,
  catat: 60,
  umurCache: 20_000,
  pencatat: 8,
}

export const TANTANGAN: Tantangan[] = [
  {
    id: 'satu-server',
    dunia: { ...dasar, jadwal: [[0, 20], [15_000, 30], [25_000, 180], [40_000, 180], [50_000, 30], [60_000, 20]], sambungan: 60 },
    awal: kosong,
    terbuka: ['server'],
    maksServer: 8,
    anggaran: 60,
    hemat: 30,
    target: { berhasil: 97, tunggu: 3000 },
    menggoda: null,
  },
  {
    id: 'database',
    dunia: { ...dasar, jadwal: [[0, 20], [15_000, 30], [25_000, 160], [40_000, 160], [50_000, 30], [60_000, 20]], bayar: 0.1, barang: 5, sambungan: 10, baca: 120, olah: 100 },
    awal: { ...kosong, server: 3 },
    terbuka: ['server', 'cache'],
    maksServer: 8,
    anggaran: 60,
    hemat: 30,
    target: { berhasil: 97, tunggu: 3000 },
    menggoda: 'server',
  },
  {
    id: 'cache-basi',
    // Cache kedaluwarsa di detik ke-22, tepat setelah puncak lonjakan dimulai.
    dunia: { ...dasar, jadwal: [[0, 20], [14_000, 20], [20_000, 170], [36_000, 170], [42_000, 20], [60_000, 20]], bayar: 0.1, barang: 30, sambungan: 10, baca: 800, olah: 100, umurCache: 22_000 },
    awal: { ...kosong, server: 3, cache: true },
    terbuka: ['server', 'satuPengambil'],
    maksServer: 8,
    anggaran: 60,
    hemat: 15,
    target: { berhasil: 97, tunggu: 3000 },
    menggoda: 'server',
  },
  {
    id: 'serbu-bayar',
    dunia: { ...dasar, jadwal: [[0, 20], [19_000, 20], [20_000, 400], [24_000, 400], [26_000, 20], [60_000, 20]], bayar: 0.9, sambungan: 10, baca: 10, catat: 200, olah: 80 },
    awal: { ...kosong, server: 4 },
    terbuka: ['server', 'cache', 'antrean'],
    maksServer: 8,
    anggaran: 60,
    hemat: 30,
    target: { berhasil: 97, tunggu: 3000 },
    menggoda: 'cache',
  },
  {
    id: 'tekan-ulang',
    // Tanpa gangguan, database masih sanggup. Yang membuatnya tidak pulih adalah permintaan basi dan ulangan.
    dunia: { ...dasar, jadwal: [[0, 70], [60_000, 70]], barang: 200, sambungan: 10, baca: 80, catat: 100, olah: 100, antre: 300, antreBatas: 20, gangguan: { mulai: 15_000, lama: 5000 } },
    awal: { ...kosong, server: 2 },
    terbuka: ['server', 'jeda', 'batas'],
    maksServer: 8,
    anggaran: 60,
    hemat: 25,
    target: { berhasil: 97, tunggu: 8000 },
    menggoda: 'server',
  },
]
