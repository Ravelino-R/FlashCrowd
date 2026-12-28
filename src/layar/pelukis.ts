import type { Dunia, Potret, Susunan } from '../simulasi/toko'
import { type Teks, angka, isi, teks as semuaTeks } from '../teks/bahasa'

// Jalan depan toko, tampak samping. Orang mengantre di trotoar, server menjadi loket, database menjadi gudang.
// Di layar sempit semuanya ditumpuk: gudang di atas, loket di tengah, trotoar di bawah.

export type Orang = {
  no: number
  x: number
  y: number
  tujuanX: number
  tujuanY: number
  di: 'antre' | 'server' | 'pulang'
  /** Nomor tempat di antrean atau di server; -1 kalau belum dapat. */
  tempat: number
  gagal: boolean
  sejak: number
}
export type Titik = [x: number, y: number]
type Kotak = { x: number; y: number; l: number; t: number }

const HURUF = '"Bricolage Grotesque Variable", system-ui, sans-serif'
const TINTA = '#0c2340'
const MERAH = '#c81d25'
const BAJU = ['#ffffff', '#ffd23f', '#12355b', '#ff8fb1', '#7ae0c3', '#ff9d5c']
const KULIT = ['#f2c29b', '#c98a5e', '#8d5a3b', '#e6ad82']

export function buatPelukis(g: CanvasRenderingContext2D, L: number, T: number, d: Dunia, s: Susunan) {
  const tegak = L < 600
  const n = s.server
  const loket: Kotak[] = []
  let gudang: Kotak
  let trotoar: Kotak
  let lantai: number
  if (tegak) {
    lantai = Math.round(T * 0.68)
    gudang = { x: 10, y: 24, l: L - 20, t: T * 0.2 }
    trotoar = { x: 8, y: lantai + 6, l: L - 16, t: T - lantai - 14 }
    const kol = n > 4 ? Math.ceil(n / 2) : Math.max(n, 3)
    const baris = n > 4 ? 2 : 1
    const atas = gudang.y + gudang.t + 34
    const l = (L - 16) / kol
    const t = (lantai - atas) / baris
    for (let i = 0; i < n; i++)
      loket.push({ x: 8 + (i % kol) * l + 3, y: atas + Math.floor(i / kol) * t, l: l - 6, t: t - 4 })
  } else {
    lantai = Math.round(T * 0.64)
    gudang = { x: L * 0.77, y: T * 0.2, l: L * 0.21, t: lantai - T * 0.2 }
    trotoar = { x: 14, y: lantai - 20, l: L * 0.36, t: T - lantai + 6 }
    const kol = n > 4 ? Math.ceil(n / 2) : Math.max(n, 3)
    const l = (L * 0.35) / kol
    const t = Math.min(T * 0.29, 150)
    for (let i = 0; i < n; i++)
      loket.push({ x: L * 0.395 + (i % kol) * l + 4, y: lantai - t * (Math.floor(i / kol) + 1), l: l - 8, t: t - 6 })
  }
  const kolAntre = Math.max(1, Math.floor(trotoar.l / 12))
  const barisAntre = Math.max(1, Math.floor((trotoar.t - 18) / 11))
  const muat = kolAntre * barisAntre

  function kotak(warna: string, x: number, y: number, l: number, t: number, r = 0) {
    g.fillStyle = warna
    g.beginPath()
    g.roundRect(x, y, l, t, r)
    g.fill()
  }
  function tulis(teks: string, x: number, y: number, ukuran: number, warna = TINTA, rata: CanvasTextAlign = 'left') {
    g.font = `800 ${ukuran}px ${HURUF}`
    g.textAlign = rata
    g.fillStyle = warna
    g.fillText(teks, x, y)
  }
  /** Papan bertulisan. `x` adalah tepi kanan kalau `rata` kanan, selain itu titik tengah. */
  function papan(teks: string, x: number, y: number, warna: string, rata: 'center' | 'right' = 'center') {
    g.font = `800 14px ${HURUF}`
    const l = g.measureText(teks).width + 18
    const kiri = Math.max(2, Math.min(L - l - 2, rata === 'right' ? x - l : x - l / 2))
    kotak(warna, kiri, y - 16, l, 23, 4)
    tulis(teks, kiri + 9, y, 14, '#fff')
  }

  function gambarOrang(x: number, y: number, no: number, gagal: boolean) {
    g.fillStyle = gagal ? MERAH : BAJU[(no * 5 + (no >> 2) + (no >> 4)) % BAJU.length]!
    g.beginPath()
    g.roundRect(x - 4.5, y - 11, 9, 13, [4.5, 4.5, 1, 1])
    g.fill()
    g.fillStyle = KULIT[(no + (no >> 3)) % KULIT.length]!
    g.beginPath()
    g.arc(x, y - 14.5, 4, 0, 7)
    g.fill()
  }

  function latar() {
    for (let i = 0, x = 0; x < L; i++) {
      const l = 46 + ((i * 37) % 50)
      const t = Math.min(T * 0.36, 40 + ((i * 61) % 110))
      kotak('#2f7fe0', x, lantai - t, l - 4, t)
      x += l
    }
    kotak('#39424e', 0, lantai, L, T - lantai)
    kotak('#c9d2dc', 0, lantai, L, 8)
    for (let x = 10; x < L; x += 60) kotak('#8a939f', x, T - 8, 30, 3)
  }

  function gambarLoket(teks: Teks) {
    loket.forEach((b, i) => {
      kotak('#fff6df', b.x, b.y, b.l, b.t)
      kotak(TINTA, b.x, b.y, b.l, 18)
      tulis(b.l < 74 ? String(i + 1) : `${teks.toko.server} ${i + 1}`, b.x + b.l / 2, b.y + 13.5, 12, '#fff', 'center')
      const pita = Math.max(4, 2 * Math.round(b.l / 44))
      const l = b.l / pita
      for (let j = 0; j < pita; j++) kotak(j % 2 ? '#ffffff' : '#e5383b', b.x + j * l, b.y + 18, l, 10, 0)
    })
  }

  function gambarGudang(c: Potret, terganggu: boolean, teks: Teks) {
    const { x, y, l, t } = gudang
    kotak(terganggu ? '#9aa5b1' : '#ffb703', x, y, l, t)
    g.fillStyle = TINTA
    g.beginPath()
    g.moveTo(x - 6, y)
    g.lineTo(x + l / 2, y - (tegak ? 20 : Math.min(46, T * 0.1)))
    g.lineTo(x + l + 6, y)
    g.fill()
    const ukuran = tegak ? 15 : l < 170 ? 16 : 20
    tulis(teks.tempat.database, x + 10, y + ukuran + 5, ukuran)
    // Satu pintu untuk tiap sambungan. Pintu merah sedang dipakai.
    const pintu = d.sambungan > 20 ? 20 : d.sambungan
    const sibuk = Math.ceil((c.database / d.sambungan) * pintu)
    const kol = tegak ? Math.min(pintu, 10) : 5
    const baris = Math.ceil(pintu / kol)
    const atas = y + ukuran + (tegak ? 12 : 34)
    const tinggi = Math.min(tegak ? 26 : 34, (y + t - atas - 26) / baris - 5)
    for (let i = 0; i < pintu; i++) {
      const lp = (l - 20) / kol
      const [px, py] = [x + 10 + (i % kol) * lp, atas + Math.floor(i / kol) * (tinggi + 5)]
      kotak(i < sibuk ? MERAH : '#ffffff', px, py, lp - 5, tinggi)
    }
    // Pekerjaan yang menunggu menumpuk sebagai kardus. Satu kardus = tiga pekerjaan.
    const perBaris = Math.floor((l - 16) / 13)
    const kardus = Math.min(perBaris * 2, Math.ceil(c.antreDatabase / 3))
    for (let i = 0; i < kardus; i++)
      kotak(i % 3 ? '#a4551e' : '#c56a2b', x + 8 + (i % perBaris) * 13, y + t - 11 - Math.floor(i / perBaris) * 12, 11, 10)
    if (terganggu) papan(teks.tempat.terganggu, x + l, y + (tegak ? 16 : -2), TINTA, 'right')
    else if (c.antreDatabase > 0) papan(teks.tempat.penuh, x + l, y + (tegak ? 16 : -2), MERAH, 'right')
  }

  function gambarPerbaikan(c: Potret, teks: Teks) {
    const y = tegak ? gudang.y + gudang.t + 5 : lantai - 74
    if (s.cache) {
      const basi = c.t >= d.umurCache && c.t < d.umurCache + 2500
      const nama = basi ? teks.tempat.kedaluwarsa : teks.bagian.cache.nama
      const l = tegak ? 104 : Math.min(104, L * 0.085)
      const x = tegak ? 10 : gudang.x - l * 0.55
      kotak(basi ? '#ffffff' : '#0b7a5b', x, y, l, tegak ? 24 : 74, 3)
      tulis(nama, x + l / 2, y + (tegak ? 17 : 22), basi && l < 90 ? 11 : 14, basi ? MERAH : '#fff', 'center')
      if (!tegak) for (let i = 0; i < 6; i++) kotak(basi ? '#c9d2dc' : '#7ae0c3', x + 8 + (i % 3) * ((l - 12) / 3), y + 32 + Math.floor(i / 3) * 18, (l - 12) / 3 - 4, 13)
      if (s.satuPengambil) gambarOrang(x + l + 9, tegak ? y + 24 : lantai, 1, false)
    }
    if (s.antrean) papan(isi(teks.tempat.pesanan, { n: angka(c.pesanan, teks === semuaTeks.id ? 'id' : 'en') }), tegak ? L - 10 : gudang.x + gudang.l, tegak ? y + 17 : lantai + 34, TINTA, 'right')
    if (s.jeda) {
      // Jam di trotoar: pembeli tahu kapan sebaiknya kembali.
      const x = tegak ? 20 : 26
      const kaki = tegak ? T - 14 : lantai + 2
      kotak(TINTA, x - 2, kaki - 46, 4, 46)
      g.beginPath(); g.arc(x, kaki - 54, 13, 0, 7); g.fillStyle = '#fff'; g.fill()
      g.lineWidth = 3; g.strokeStyle = TINTA; g.stroke()
      const a = (c.t / 1000) * 0.6
      g.beginPath(); g.moveTo(x, kaki - 54); g.lineTo(x + Math.sin(a) * 9, kaki - 54 - Math.cos(a) * 9); g.stroke()
    }
  }

  /** Tali tepat di belakang baris terakhir yang boleh terisi. */
  function gambarTali(kapasitas: number) {
    if (!s.batas) return
    const baris = Math.min(barisAntre, Math.ceil(kapasitas / kolAntre))
    const y = Math.min(T - 14, trotoar.y + 20 + baris * 11 + 18)
    const x0 = trotoar.x
    const x1 = trotoar.x + trotoar.l
    g.lineWidth = 3
    g.strokeStyle = '#ffd23f'
    for (let x = x0; x <= x1 + 1; x += (x1 - x0) / 4) {
      if (x < x1 - 1) { g.beginPath(); g.moveTo(x, y - 20); g.quadraticCurveTo(x + (x1 - x0) / 8, y - 8, x + (x1 - x0) / 4, y - 20); g.stroke() }
      kotak('#ffd23f', x - 2, y - 24, 4, 24, 2)
    }
  }

  return {
    /** Banyaknya orang yang muat di trotoar. */
    muat,
    antre(i: number): Titik {
      const b = Math.floor(i / kolAntre) % barisAntre
      return [trotoar.x + trotoar.l - (i % kolAntre) * 12 - 6 - (b % 2) * 5, trotoar.y + 20 + b * 11]
    },
    server(i: number): Titik {
      const b = loket[i % n]!
      const j = Math.floor(i / n)
      const kol = Math.max(3, Math.floor((b.l - 6) / 12))
      const jarak = Math.min(13, (b.t - 48) / Math.max(1, Math.ceil(d.tempat / kol) - 1))
      return [b.x + 9 + (j % kol) * ((b.l - 18) / (kol - 1)), b.y + b.t - 3 - Math.floor(j / kol) * jarak]
    },
    masuk: (no: number): Titik => [-12, trotoar.y + 18 + ((no * 7) % Math.max(1, trotoar.t - 18))],
    pulang: (gagal: boolean, no: number): Titik =>
      gagal ? [-50, T - 14 - (no % 4) * 9] : tegak ? [L + 30, lantai + 10 + (no % 3) * 5] : [L * 0.9 + (no % 40), T + 34],
    gambar(c: Potret, orang: Orang[], kapasitas: number, teks: Teks) {
      const terganggu = !!d.gangguan && c.t >= d.gangguan.mulai && c.t < d.gangguan.mulai + d.gangguan.lama
      g.clearRect(0, 0, L, T)
      g.textBaseline = 'alphabetic'
      latar()
      gambarLoket(teks)
      gambarGudang(c, terganggu, teks)
      gambarPerbaikan(c, teks)
      for (const o of [...orang].sort((a, b) => a.y - b.y)) gambarOrang(o.x, o.y, o.no, o.di === 'pulang' && o.gagal)
      gambarTali(kapasitas)
      if (c.antreServer >= kapasitas * 0.95) papan(teks.tempat.antrePenuh, trotoar.x + trotoar.l / 2, trotoar.y - (tegak ? -4 : 8), MERAH)
    },
  }
}
