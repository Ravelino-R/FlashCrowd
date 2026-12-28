import { describe, expect, test } from 'vitest'
import { jalankan } from '../simulasi/toko'
import { biaya, lulus, semuaSusunan, sendirian, termurah } from './nilai'
import { BENIH, TANTANGAN } from './tantangan'

const DUA_PULUH = Array.from({ length: 20 }, (_, i) => BENIH + i)

test('lima tantangan berurutan', () => {
  expect(TANTANGAN.map((t) => t.id)).toEqual(['satu-server', 'database', 'cache-basi', 'serbu-bayar', 'tekan-ulang'])
})

test('biaya hanya menghitung yang ditambahkan', () => {
  const t = TANTANGAN[2]!
  expect(biaya(t, t.awal)).toBe(0)
  expect(biaya(t, { ...t.awal, server: t.awal.server + 2, satuPengambil: true })).toBe(45)
})

test('susunan di atas anggaran tidak lulus walau tokonya lancar', () => {
  const t = TANTANGAN[0]!
  const s = { ...t.awal, server: 8 }
  const h = jalankan(t.dunia, s, BENIH)
  expect(h.persenBerhasil).toBe(100)
  expect(lulus(t, s, h)).toBe(false)
})

describe.each(TANTANGAN)('$id', (t) => {
  const cocok = (s: (typeof t)['awal'], benih: number) => lulus(t, s, jalankan(t.dunia, s, benih))

  test('kerumunannya 2.000 sampai 6.000 pembeli', () => {
    for (const b of DUA_PULUH) {
      const { jumlah } = jalankan(t.dunia, t.awal, b)
      expect(jumlah).toBeGreaterThanOrEqual(2000)
      expect(jumlah).toBeLessThanOrEqual(6000)
    }
  })

  test('susunan awal gagal', () => {
    for (const b of DUA_PULUH) expect(cocok(t.awal, b)).toBe(false)
  })

  test('ada susunan yang lulus dalam anggaran', () => {
    expect(termurah(t)).toBeGreaterThan(0)
    expect(termurah(t)).toBeLessThanOrEqual(t.anggaran)
    expect(t.hemat).toBe(termurah(t))
  })

  test('perbaikan yang menggoda gagal kalau sendirian', () => {
    if (!t.menggoda) return
    const percobaan = sendirian(t, t.menggoda)
    expect(percobaan.length).toBeGreaterThan(0)
    for (const s of percobaan) for (const b of DUA_PULUH) expect(cocok(s, b), JSON.stringify(s)).toBe(false)
  })

  test('lulus atau gagal bukan kebetulan satu kerumunan', () => {
    for (const s of semuaSusunan(t)) {
      const hasil = DUA_PULUH.map((b) => cocok(s, b))
      expect(new Set(hasil).size, JSON.stringify(s)).toBe(1)
    }
  }, 60_000)
})

test('di tantangan database, server tambahan memperburuk keadaan', () => {
  const t = TANTANGAN[1]!
  const persen = (server: number) => jalankan(t.dunia, { ...t.awal, server }, BENIH).persenBerhasil
  expect(persen(5)).toBeLessThan(persen(3))
})

test('di tantangan terakhir, toko tetap tumbang lama setelah database pulih', () => {
  const t = TANTANGAN[4]!
  const { mulai, lama } = t.dunia.gangguan!
  const { catatan } = jalankan(t.dunia, t.awal, BENIH)
  const di = (ms: number) => catatan.find((c) => c.t === ms)!
  const persenAntara = (a: number, b: number) =>
    ((di(b).berhasil - di(a).berhasil) / (di(b).datang - di(a).datang)) * 100
  expect(persenAntara(5000, mulai)).toBeGreaterThan(90)
  expect(persenAntara(mulai + lama + 20_000, 60_000)).toBeLessThan(20)
  // Toko dan pembeli yang sama, tanpa gangguan: tidak ada masalah.
  expect(jalankan({ ...t.dunia, gangguan: undefined }, t.awal, BENIH).persenBerhasil).toBeGreaterThan(99)
})
