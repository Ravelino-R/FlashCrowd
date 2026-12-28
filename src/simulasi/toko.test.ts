import { expect, test } from 'vitest'
import { buatKerumunan } from './kerumunan'
import { type Dunia, type Susunan, jalankan } from './toko'

const dunia = (ubah: Partial<Dunia> = {}): Dunia => ({
  lama: 20_000,
  jadwal: [[0, 20], [20_000, 20]],
  bayar: 0.3,
  pikir: 1000,
  sabar: 3000,
  barang: 5,
  tempat: 20,
  antre: 50,
  antreBatas: 5,
  olah: 100,
  sambungan: 10,
  baca: 50,
  catat: 100,
  umurCache: 60_000,
  pencatat: 4,
  ...ubah,
})
const susunan = (ubah: Partial<Susunan> = {}): Susunan => ({
  server: 1, cache: false, satuPengambil: false, antrean: false, jeda: false, batas: false, ...ubah,
})
const ramai = dunia({ jadwal: [[0, 20], [10_000, 400], [20_000, 20]] })
const total = (a: Record<string, number>) => Object.values(a).reduce((x, y) => x + y, 0)

test('percobaan yang sama memberi hasil identik, benih lain tidak', () => {
  expect(jalankan(ramai, susunan(), 7)).toEqual(jalankan(ramai, susunan(), 7))
  expect(jalankan(ramai, susunan(), 7)).not.toEqual(jalankan(ramai, susunan(), 8))
})

test('jumlah pembeli mengikuti jadwal dan urut waktu', () => {
  const d = dunia({ jadwal: [[0, 0], [20_000, 400]] })
  // Satu benih boleh meleset (simpangan bakunya 63), rata-ratanya tidak.
  const rata = Array.from({ length: 50 }, (_, b) => buatKerumunan(d, b).length).reduce((x, y) => x + y) / 50
  expect(Math.abs(rata - 4000)).toBeLessThan(40)
  const k = buatKerumunan(d, 3)
  expect(k.every((p, i) => i === 0 || k[i - 1]!.datang <= p.datang)).toBe(true)
  // Lajunya naik lurus, jadi seperempat pembeli datang di paruh pertama.
  expect(k.filter((p) => p.datang < 10_000).length / k.length).toBeCloseTo(0.25, 1)
})

test('tidak ada pembeli yang hilang, apa pun susunannya', () => {
  for (const d of [dunia(), ramai, { ...ramai, gangguan: { mulai: 8000, lama: 5000 } }])
    for (let i = 0; i < 64; i++) {
      const s = susunan({
        server: i & 1 ? 4 : 1, cache: !!(i & 2), satuPengambil: !!(i & 4),
        antrean: !!(i & 8), jeda: !!(i & 16), batas: !!(i & 32),
      })
      const h = jalankan(d, s, i)
      expect(h.jumlah).toBe(buatKerumunan(d, i).length)
      expect(total(h.akhir)).toBe(h.jumlah)
      const akhir = h.catatan.at(-1)!
      expect([akhir.server, akhir.antreServer, akhir.database, akhir.antreDatabase, akhir.pesanan]).toEqual([0, 0, 0, 0, 0])
    }
})

test('toko lengang melayani semua orang', () => {
  const h = jalankan(dunia(), susunan({ server: 2 }), 1)
  expect(h.persenBerhasil).toBe(100)
  expect(h.pertamaPenuh).toBeNull()
})

test('lonjakan menumbangkan satu server, dan server tambahan menolong', () => {
  const d = { ...ramai, sambungan: 200 }
  const satu = jalankan(d, susunan(), 1)
  expect(satu.pertamaPenuh?.bagian).toBe('server')
  expect(satu.persenBerhasil).toBeLessThan(80)
  expect(jalankan(d, susunan({ server: 6 }), 1).persenBerhasil).toBeGreaterThan(98)
})

test('database yang sempit disebut sebagai yang pertama penuh', () => {
  const h = jalankan({ ...ramai, sambungan: 2 }, susunan({ server: 8 }), 1)
  expect(h.pertamaPenuh?.bagian).toBe('database')
})

test('permintaan yang ditinggalkan tetap memakai database', () => {
  // Sabar lebih pendek dari layanan: tiap orang meninggalkan sampai empat permintaan.
  const d = dunia({ lama: 1000, jadwal: [[0, 10], [1000, 10]], bayar: 0, sabar: 50, olah: 0, baca: 2000, sambungan: 100 })
  const h = jalankan(d, susunan({ server: 10 }), 1)
  expect(h.akhir.menyerah).toBeGreaterThan(h.jumlah * 0.7)
  expect(h.dibaca).toBeGreaterThan(h.jumlah * 3)
})

test('balasan yang terlambat tidak mengubah hasil pembeli', () => {
  const d = dunia({ lama: 1000, jadwal: [[0, 10], [1000, 10]], bayar: 0, sabar: 1, olah: 5000 })
  const h = jalankan(d, susunan({ server: 10 }), 1)
  expect(h.akhir).toEqual({ berhasil: 0, ditolak: 0, menyerah: h.jumlah, terlambat: 0 })
})

test('satu pengambil membaca sekali per barang', () => {
  const d = dunia({ bayar: 0, jadwal: [[0, 100], [20_000, 100]], umurCache: 15_000, baca: 300 })
  const s = susunan({ server: 5, cache: true })
  // Cache terisi saat toko buka, lalu semua barang kedaluwarsa bersamaan di detik ke-15.
  expect(jalankan(d, { ...s, satuPengambil: true }, 1).dibaca).toBe(5)
  expect(jalankan(d, s, 1).dibaca).toBeGreaterThan(10)
})

test('satu pengambil tanpa cache tidak berpengaruh', () => {
  expect(jalankan(ramai, susunan({ satuPengambil: true }), 1)).toEqual(jalankan(ramai, susunan(), 1))
})

test('tiap pesanan tercatat paling banyak sekali, walau pembeli menekan ulang', () => {
  const d = { ...ramai, bayar: 1, sabar: 300, catat: 400 }
  for (const antrean of [true, false]) {
    const h = jalankan(d, susunan({ server: 6, antrean }), 1)
    expect(h.pesananTercatat).toBeLessThanOrEqual(h.jumlah)
    expect(h.pesananTercatat).toBeGreaterThanOrEqual(h.akhir.berhasil)
  }
})

test('pesanan yang tercatat lebih dari 30 detik setelah tutup dihitung terlambat', () => {
  const d = dunia({ bayar: 1, catat: 1000, pencatat: 1 })
  const h = jalankan(d, susunan({ server: 4, antrean: true }), 1)
  expect(h.akhir.terlambat).toBeGreaterThan(200)
  expect(h.akhir.berhasil).toBeGreaterThan(20)
  expect(jalankan({ ...d, pencatat: 10, catat: 50 }, susunan({ server: 4, antrean: true }), 1).akhir.terlambat).toBe(0)
})

test('selama gangguan, database tidak memulai pekerjaan baru', () => {
  const h = jalankan(dunia({ gangguan: { mulai: 5000, lama: 5000 } }), susunan({ server: 2 }), 1)
  const di = (t: number) => h.catatan.find((c) => c.t === t)!
  expect(di(9900).database).toBe(0)
  expect(di(9900).antreDatabase).toBeGreaterThan(0)
  expect(h.pertamaPenuh?.bagian).toBe('database')
})
