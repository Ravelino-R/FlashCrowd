import { expect, test } from 'vitest'
import { HARGA, TANTANGAN } from '../tantangan/tantangan'
import { angka, detik, isi, persen, pilihBahasa, teks } from './bahasa'

const daun = (o: object, awal = ''): [string, string][] =>
  Object.entries(o).flatMap(([k, v]) =>
    typeof v === 'object' ? daun(v, `${awal}${k}.`) : [[awal + k, String(v)] as [string, string]])
const kunciIsi = (v: string) => (v.match(/\{\w+\}/g) ?? []).sort()

test('kedua bahasa punya kunci dan isian yang sama, dan tidak ada yang kosong', () => {
  const [id, en] = [daun(teks.id), new Map(daun(teks.en))]
  expect([...en.keys()].sort()).toEqual(id.map(([k]) => k).sort())
  for (const [k, v] of id) {
    expect(v.trim(), k).not.toBe('')
    expect(en.get(k)!.trim(), k).not.toBe('')
    expect(kunciIsi(en.get(k)!), k).toEqual(kunciIsi(v))
  }
})

test('tiap tantangan dan perbaikan punya teks', () => {
  expect(Object.keys(teks.id.tantangan).sort()).toEqual(TANTANGAN.map((t) => t.id).sort())
  expect(Object.keys(teks.id.bagian).sort()).toEqual(Object.keys(HARGA).sort())
})

test('cerita tantangan tidak menyebut nama perbaikannya', () => {
  for (const b of ['id', 'en'] as const)
    for (const t of TANTANGAN)
      for (const p of t.terbuka.filter((p) => p !== 'server')) {
        const { judul, cerita } = teks[b].tantangan[t.id]
        expect(`${judul} ${cerita}`.toLowerCase()).not.toContain(teks[b].bagian[p].nama.toLowerCase())
      }
})

test('bahasa: alamat, lalu simpanan, lalu browser', () => {
  expect(pilihBahasa('?lang=en', 'id', 'id-ID')).toBe('en')
  expect(pilihBahasa('?lang=fr', 'en', 'id-ID')).toBe('en')
  expect(pilihBahasa('', 'xx', 'id-ID')).toBe('id')
  expect(pilihBahasa('', null, 'fr-FR')).toBe('en')
})

test('angka mengikuti bahasa', () => {
  expect(angka(1204, 'id')).toBe('1.204')
  expect(angka(1204, 'en')).toBe('1,204')
  expect(isi('{a} dari {b}', { a: 1, b: 5 })).toBe('1 dari 5')
})

test('detik dibulatkan ke atas, supaya 3,04 detik tidak tampak mencapai target 3 detik', () => {
  expect(detik(3040, 'id')).toBe('3,1\u00a0dtk')
  expect(detik(3040, 'en')).toBe('3.1\u00a0s')
  expect(detik(3000, 'id')).toBe('3\u00a0dtk')
})

test('persen dibulatkan ke bawah, supaya 96,99% tidak tampak mencapai target 97%', () => {
  expect(persen(96.99, 'id')).toBe('96,9%')
  expect(persen(99.99, 'en')).toBe('99.9%')
  expect(persen(100, 'id')).toBe('100%')
  expect(persen(97, 'en')).toBe('97%')
})
