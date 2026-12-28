import type { Dunia, Hasil, Potret, Susunan } from '../simulasi/toko'
import type { Teks } from '../teks/bahasa'
import { type Orang, buatPelukis } from './pelukis'

// Yang pulang jauh lebih banyak daripada yang bisa diikuti mata, jadi hanya sebagian yang digambar.
const SATU_DARI = { berhasil: 3, gagal: 2 }
/** Waktu virtual. Satu bingkai paling jauh maju 600 ms, yaitu saat dipercepat. */
const LOMPAT = 1000

/** Mengubah catatan simulasi menjadi orang-orang yang berjalan. Angkanya tetap dari catatan. */
export function buatGerak(g: CanvasRenderingContext2D, L: number, T: number, d: Dunia, s: Susunan, hasil: Hasil, teks: Teks) {
  const pelukis = buatPelukis(g, L, T, d, s)
  const kapasitas = (s.batas ? d.antreBatas : d.antre) * s.server
  const skala = Math.max(1, Math.ceil(kapasitas / pelukis.muat))
  let orang: Orang[] = []
  let no = 0
  let waktu = 0
  let sisaBerhasil = 0
  let sisaGagal = 0

  const gagal = (c: Potret) => c.ditolak + c.menyerah + c.terlambat

  function lahir(di: Orang['di']): Orang {
    const [x, y] = pelukis.masuk(++no)
    const o: Orang = { no, x, y, tujuanX: x, tujuanY: y, di, tempat: -1, gagal: false, sejak: waktu }
    orang.push(o)
    return o
  }
  function pulang(o: Orang, karenaGagal: boolean) {
    Object.assign(o, { di: 'pulang', gagal: karenaGagal, sejak: waktu })
    ;[o.tujuanX, o.tujuanY] = pelukis.pulang(karenaGagal, o.no)
  }

  function samakan(a: Potret, b: Potret) {
    const antre = orang.filter((o) => o.di === 'antre')
    const server = orang.filter((o) => o.di === 'server')
    const jumlahAntre = Math.ceil(b.antreServer / skala)
    sisaBerhasil += Math.max(0, b.berhasil - a.berhasil) / SATU_DARI.berhasil
    for (; sisaBerhasil >= 1; sisaBerhasil--) pulang(server.shift() ?? lahir('server'), false)
    sisaGagal += Math.max(0, gagal(b) - gagal(a)) / SATU_DARI.gagal
    for (; sisaGagal >= 1; sisaGagal--) pulang(antre.length > 5 ? antre.pop()! : lahir('antre'), true)
    while (server.length < b.server) {
      const o = antre.shift() ?? lahir('server')
      Object.assign(o, { di: 'server', tempat: -1 })
      server.push(o)
    }
    while (server.length > b.server) pulang(server.shift()!, false)
    while (antre.length < jumlahAntre) antre.push(lahir('antre'))
    while (antre.length > jumlahAntre) pulang(antre.pop()!, false)
    // Tiap orang memegang satu tempat sampai pindah; pendatang mengisi tempat kosong terdepan.
    for (const [daftar, letak] of [[antre, pelukis.antre], [server, pelukis.server]] as const) {
      const terisi = new Set(daftar.map((o) => o.tempat))
      let kosong = 0
      for (const o of daftar) {
        if (o.tempat < 0) {
          while (terisi.has(kosong)) kosong++
          terisi.add(kosong)
          o.tempat = kosong
        }
        ;[o.tujuanX, o.tujuanY] = letak(o.tempat)
      }
    }
  }

  const potret = () => potretPada(hasil, waktu)
  const gambar = () => pelukis.gambar(potret(), orang, kapasitas, teks)

  /** Gambar diam pada satu saat, tanpa orang yang sedang berjalan. */
  function diam(pada: number) {
    waktu = pada
    orang = []
    sisaBerhasil = sisaGagal = 0
    samakan(potret(), potret())
    for (const o of orang) [o.x, o.y] = [o.tujuanX, o.tujuanY]
    gambar()
  }

  return {
    skala,
    diam,
    /** Melanjutkan animasi ke `ke` (waktu virtual); `dt` waktu sungguhan yang berlalu. */
    maju(ke: number, dt: number) {
      // Lompatan jauh tidak dianimasikan, supaya semua yang terlewat tidak muncul sekaligus.
      if (Math.abs(ke - waktu) > LOMPAT) return diam(ke)
      const a = potret()
      waktu = ke
      samakan(a, potret())
      const f = 1 - Math.exp(-dt / 110)
      for (const o of orang) {
        const p = o.di === 'pulang' ? f * 0.35 : f
        o.x += (o.tujuanX - o.x) * p
        o.y += (o.tujuanY - o.y) * p
      }
      orang = orang.filter((o) => o.di !== 'pulang' || waktu - o.sejak < 2600)
      gambar()
    },
  }
}

export const potretPada = (h: Hasil, ms: number): Potret =>
  h.catatan[Math.max(0, Math.min(h.catatan.length - 1, Math.floor(ms / 100)))]!

/** Saat toko paling ramai, untuk gambar diam setelah percobaan selesai. */
export const saatTerpadat = (h: Hasil): number =>
  h.catatan.reduce((a, b) => (b.antreServer + b.server > a.antreServer + a.server ? b : a)).t
