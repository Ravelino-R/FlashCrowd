import { expect, test } from 'vitest'
import { TANTANGAN } from '../tantangan/tantangan'
import { baru, catat, hemat, terbuka } from './permainan'

test('pemain baru hanya bisa membuka tantangan pertama', () => {
  expect(TANTANGAN.map((t) => terbuka(baru(), t.id))).toEqual([true, false, false, false, false])
})

test('lulus membuka tantangan berikutnya, sampai yang terakhir', () => {
  let k = baru()
  TANTANGAN.forEach((t, i) => {
    k = catat(k, t.id, t.anggaran)
    expect(TANTANGAN.filter((x) => terbuka(k, x.id))).toHaveLength(Math.min(i + 2, 5))
  })
})

test('tantangan yang masih terkunci tidak bisa dicatat', () => {
  expect(catat(baru(), 'cache-basi', 15)).toEqual(baru())
})

test('biaya terbaik hanya bisa turun', () => {
  let k = catat(baru(), 'satu-server', 45)
  expect(hemat(k, 'satu-server')).toBe(false)
  k = catat(k, 'satu-server', 30)
  k = catat(k, 'satu-server', 60)
  expect(k.terbaik).toEqual({ 'satu-server': 30 })
  expect(hemat(k, 'satu-server')).toBe(true)
})

test('mencatat tidak mengubah kemajuan yang lama', () => {
  const k = baru()
  catat(k, 'satu-server', 30)
  expect(k).toEqual(baru())
})
