import { afterEach, expect, test, vi } from 'vitest'
import { baru, catat } from './permainan'
import { baca, simpan } from './simpanan'

function pasang(isi: string | null) {
  const data = new Map(isi === null ? [] : [['flashcrowd:kemajuan', isi]])
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  })
}
afterEach(() => vi.unstubAllGlobals())

const sedang = catat(catat(baru(), 'satu-server', 30), 'database', 45)

test('yang disimpan bisa dibaca lagi', () => {
  pasang(null)
  expect(baca()).toEqual(baru())
  simpan(sedang)
  expect(baca()).toEqual(sedang)
})

test.each([
  '{', 'null', '[]', '7', '{}',
  '{"v":2,"terbaik":{}}',
  '{"v":1}',
  '{"v":1,"terbaik":null}',
  '{"v":1,"terbaik":[]}',
  '{"v":1,"terbaik":{"lain":30}}',
  '{"v":1,"terbaik":{"database":30}}', // melompati tantangan pertama
  '{"v":1,"terbaik":{"satu-server":"30"}}',
  '{"v":1,"terbaik":{"satu-server":null}}',
  '{"v":1,"terbaik":{"satu-server":0}}', // lebih murah dari yang mungkin
  '{"v":1,"terbaik":{"satu-server":31}}', // bukan jumlah harga mana pun
  '{"v":1,"terbaik":{"satu-server":75}}', // di atas anggaran
])('simpanan rusak memulai dari awal: %s', (isi) => {
  pasang(isi)
  expect(baca()).toEqual(baru())
})

test('browser yang menolak penyimpanan tidak menghentikan permainan', () => {
  const tolak = () => { throw new Error('ditolak') }
  vi.stubGlobal('localStorage', { getItem: tolak, setItem: tolak })
  expect(baca()).toEqual(baru())
  expect(() => simpan(sedang)).not.toThrow()
})
