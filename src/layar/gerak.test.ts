import { expect, test } from 'vitest'
import { jalankan } from '../simulasi/toko'
import { BENIH, TANTANGAN } from '../tantangan/tantangan'
import { teks } from '../teks/bahasa'
import { buatGerak } from './gerak'
import { buatSuasana } from './suasana'

/** Kanvas tiruan yang hanya menghitung bayangan orang (elips selebar 5,5). */
function kanvasTiruan() {
  let kepala = 0
  const g = new Proxy({} as Record<string, unknown>, {
    get: (_, nama) => {
      if (nama === 'measureText') return () => ({ width: 50 })
      if (nama === 'clearRect') return () => { kepala = 0 }
      if (nama === 'ellipse') return (_x: number, _y: number, r: number) => { if (r === 5.5) kepala++ }
      return () => {}
    },
    set: () => true,
  })
  return { g: g as unknown as CanvasRenderingContext2D, orang: () => kepala }
}

test('melompat jauh tidak memunculkan semua pembeli yang terlewat', () => {
  const t = TANTANGAN[0]!
  const hasil = jalankan(t.dunia, t.awal, BENIH)
  const { g, orang } = kanvasTiruan()
  const gerak = buatGerak(g, 1200, 420, t.dunia, t.awal, hasil, teks.id, buatSuasana())
  gerak.diam(30_000)
  const wajar = orang()
  expect(wajar).toBeGreaterThan(50)
  gerak.diam(0)
  gerak.maju(30_000)
  expect(orang()).toBe(wajar)
})

test('antrean maju: yang di belakang mengisi tempat orang yang sudah dilayani', () => {
  const t = TANTANGAN[0]!
  const hasil = jalankan(t.dunia, t.awal, BENIH)
  const { g } = kanvasTiruan()
  const gerak = buatGerak(g, 1200, 420, t.dunia, t.awal, hasil, teks.id, buatSuasana())
  gerak.diam(28_000)
  for (let ms = 28_000; ms < 34_000; ms += 50) {
    gerak.maju(ms)
    gerak.hidup(16)
  }
  const letak = gerak.letakAntre()
  expect(letak.length).toBeGreaterThan(20)
  expect(new Set(letak.map((o) => `${o.jalur}/${Math.round(o.tujuanX)}`)).size).toBe(letak.length)
  for (const o of letak) expect(Number.isFinite(o.x + o.y)).toBe(true)
})
