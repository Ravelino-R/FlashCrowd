import { expect, test } from 'vitest'
import { tungguErlangC } from './teori'
import { type Dunia, jalankan } from './toko'

test('satu pelayan dengan beban separuh menunggu selama satu layanan', () => {
  expect(tungguErlangC(5, 100, 1)).toBeCloseTo(100)
})

// Kasus yang punya jawaban pasti: kedatangan acak, database saja, pembeli tidak pernah menyerah.
test.each([
  { pelayan: 1, beban: 0.5 },
  { pelayan: 4, beban: 0.8 },
  { pelayan: 10, beban: 0.9 },
])('simulasi cocok dengan Erlang C: $pelayan pelayan, beban $beban', ({ pelayan, beban }) => {
  const layanan = 100
  const perDetik = (beban * pelayan * 1000) / layanan
  const lama = (200_000 / perDetik) * 1000
  const dunia: Dunia = {
    lama, jadwal: [[0, perDetik], [lama, perDetik]], bayar: 0, pikir: 0, sabar: Infinity, barang: 1,
    tempat: Infinity, antre: 0, antreBatas: 0, olah: 0, sambungan: pelayan, baca: layanan, catat: 0,
    umurCache: 0, pencatat: 0,
  }
  const susunan = { server: 1, cache: false, satuPengambil: false, antrean: false, jeda: false, batas: false }
  // Pada beban 0,9 satu benih masih bisa meleset beberapa persen, jadi delapan benih dirata-rata.
  const tunggu = Array.from({ length: 8 }, (_, b) => jalankan(dunia, susunan, b).rataTunggu - layanan)
  const selisih = tunggu.reduce((x, y) => x + y) / 8 / tungguErlangC(perDetik, layanan, pelayan) - 1
  expect(Math.abs(selisih)).toBeLessThan(0.05)
}, 60_000)
