import { expect, test } from 'vitest'
import { jalankan } from '../simulasi/toko'
import { BENIH, TANTANGAN } from '../tantangan/tantangan'
import { teks } from '../teks/bahasa'
import { buatGerak } from './gerak'

/** Kanvas tiruan yang hanya menghitung kepala orang (lingkaran berjari-jari 4). */
function kanvasTiruan() {
  let kepala = 0
  const g = new Proxy({} as Record<string, unknown>, {
    get: (_, nama) => {
      if (nama === 'measureText') return () => ({ width: 50 })
      if (nama === 'clearRect') return () => { kepala = 0 }
      if (nama === 'arc') return (_x: number, _y: number, r: number) => { if (r === 4) kepala++ }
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
  const gerak = buatGerak(g, 1200, 420, t.dunia, t.awal, hasil, teks.id)
  gerak.diam(30_000)
  const wajar = orang()
  expect(wajar).toBeGreaterThan(50)
  gerak.diam(0)
  gerak.maju(30_000, 16)
  expect(orang()).toBe(wajar)
})
