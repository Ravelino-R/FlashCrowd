import type { Dunia, Potret, Susunan } from '../simulasi/toko'
import { type Teks, angka, isi, teks as semuaTeks } from '../teks/bahasa'
import { type Orang, gambarOrang, lembarPose } from './orang'
import type { Suasana } from './suasana'

// Jalan depan toko, tampak samping. Orang mengantre di trotoar, server menjadi loket, database menjadi gudang.
// Di layar sempit semuanya ditumpuk: gudang di atas, loket di tengah, trotoar dan jalan di bawah.

export type Titik = [x: number, y: number]
type Kotak = { x: number; y: number; l: number; t: number }
export type Balon = { teks: string; letak: () => Titik; sampai: number }

const HURUF = '"Bricolage Grotesque Variable", system-ui, sans-serif'
const TINTA = '#0c2340'
const MERAH = '#c81d25'

/** Jatuh lalu memantul sedikit; 0 di awal dan 1 di akhir. */
const pantul = (p: number) => (p >= 1 ? 1 : p < 0.6 ? (p / 0.6) ** 2 : 1 - Math.sin(((p - 0.6) / 0.4) * Math.PI) * 0.09)

export function buatPelukis(g: CanvasRenderingContext2D, L: number, T: number, d: Dunia, s: Susunan, suasana: Suasana, lama: Susunan | null) {
  const tegak = L < 600
  const n = s.server
  /** Ukuran orang di trotoar. */
  const ukuran = tegak ? 1.12 : L >= 1000 ? 1.5 : 1.15
  const jalan = T - (tegak ? 48 : L >= 1000 ? 66 : 54)
  const lantai = Math.round(tegak ? T * 0.6 : T * 0.57)
  suasana.ukur(L, T, jalan)
  const dibuat = suasana.kini
  const lembar = lembarPose(ukuran, g.getTransform?.()?.a ?? 1)

  const loket: Kotak[] = []
  let gudang: Kotak
  const [dx, dy] = [11.5 * ukuran, 10 * ukuran]
  const kakiAtas = lantai + (tegak ? 17 : 8) * ukuran
  const trotoar = { x: 10, l: tegak ? L - 20 : L * 0.36 - 6 }
  if (tegak) {
    gudang = { x: 10, y: 24, l: L - 20, t: T * 0.18 }
    const kol = n > 4 ? Math.ceil(n / 2) : Math.max(n, 3)
    const baris = n > 4 ? 2 : 1
    const atas = gudang.y + gudang.t + 34
    const l = (L - 16) / kol
    const t = (lantai - atas) / baris
    for (let i = 0; i < n; i++) loket.push({ x: 8 + (i % kol) * l + 3, y: atas + Math.floor(i / kol) * t, l: l - 6, t: t - 4 })
  } else {
    gudang = { x: L * 0.77, y: T * 0.17, l: L * 0.21, t: lantai - T * 0.17 }
    const kol = n > 4 ? Math.ceil(n / 2) : Math.max(n, 3)
    const l = (L * 0.35) / kol
    const t = Math.min(T * 0.27, 150)
    for (let i = 0; i < n; i++) loket.push({ x: L * 0.395 + (i % kol) * l + 4, y: lantai - t * (Math.floor(i / kol) + 1), l: l - 8, t: t - 6 })
  }
  const kolAntre = Math.max(1, Math.floor(trotoar.l / dx))
  // Sisi depan trotoar dibiarkan kosong untuk yang berjalan pulang.
  const jalurAntre = Math.max(1, Math.floor((jalan - 13 * ukuran - kakiAtas) / dy) + 1)
  const depan = (no: number) => jalan - 5 - (no % 3) * 3.5 * ukuran

  // Orang di loket mengecil kalau loketnya sempit, supaya semua tempat tetap terlihat.
  let ukuranLoket = ukuran
  let kolLoket = 1
  let jarakLoket = 0
  for (; ; ukuranLoket *= 0.94) {
    const b = loket[0]!
    kolLoket = Math.max(2, Math.floor((b.l - 4) / (9.5 * ukuranLoket)))
    const baris = Math.ceil(d.tempat / kolLoket)
    jarakLoket = Math.min(9 * ukuranLoket, (b.t - 30 - 21 * ukuranLoket) / Math.max(1, baris - 1))
    if (jarakLoket >= 6 * ukuranLoket || ukuranLoket < 0.72) break
  }

  const baru = (ada: boolean) => (lama && ada ? 1 - pantul(Math.min(1, (suasana.kini - dibuat) / 550)) : 0)

  function kotak(warna: string, x: number, y: number, l: number, t: number, r: number | number[] = 0) {
    g.fillStyle = warna
    if (r === 0) return g.fillRect(x, y, l, t)
    g.beginPath()
    g.roundRect(x, y, l, t, r)
    g.fill()
  }
  function tulis(teks: string, x: number, y: number, besar: number, warna = TINTA, rata: CanvasTextAlign = 'left') {
    g.font = `800 ${besar}px ${HURUF}`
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
  function turun(jatuh: number, gambar: () => void) {
    if (!jatuh) return gambar()
    g.save()
    g.translate(0, -jatuh * 150)
    gambar()
    g.restore()
  }

  function latar() {
    suasana.langit(g, lantai)
    for (let i = 0, x = 0; x < L; i++) {
      const l = 46 + ((i * 37) % 50)
      const t = Math.min(T * 0.34, 40 + ((i * 61) % 110))
      kotak('#2f7fe0', x, lantai - t, l - 4, t)
      // Lampu jendela menyala dan padam satu per satu.
      for (let j = 0; j < Math.floor(t / 22); j++)
        for (let m = 0; m < 3; m++)
          if (Math.sin(i * 12.9 + j * 7.7 + m * 3.1 + Math.floor(suasana.kini / 2600 + i * 0.37)) > 0.35)
            kotak('#8cc4ff', x + 7 + m * ((l - 18) / 3), lantai - t + 9 + j * 22, 6, 8)
      x += l
    }
    for (const x of tegak ? [] : [0.05, 0.17, 0.3]) suasana.pohon(g, L * x, lantai, T / 420)
    kotak('#b9c4d0', 0, lantai, L, jalan - lantai)
    g.fillStyle = '#a9b5c3'
    for (let y = lantai + 22; y < jalan - 6; y += 22) g.fillRect(0, y, L, 1.5)
    for (let x = 0; x < L; x += 44) g.fillRect(x, lantai, 1.5, jalan - lantai)
    kotak('#e4eaf0', 0, lantai, L, 5)
    kotak('#39424e', 0, jalan, L, T - jalan)
    kotak('#e4eaf0', 0, jalan - 1, L, 5)
    for (let x = 10; x < L; x += 60) kotak('#8a939f', x, jalan + (T - jalan) * 0.53, 30, 3)
  }

  function gambarLoket(teks: Teks, penuh: boolean) {
    loket.forEach((b, i) =>
      turun(baru(!!lama && i >= lama.server), () => {
        kotak('#fff6df', b.x, b.y, b.l, b.t)
        kotak('#f3dfb4', b.x, b.y + b.t - 5, b.l, 5)
        kotak(penuh && suasana.kini % 900 < 450 ? MERAH : TINTA, b.x, b.y, b.l, 18)
        tulis(b.l < 74 ? String(i + 1) : `${teks.toko.server} ${i + 1}`, b.x + b.l / 2, b.y + 13.5, 12, '#fff', 'center')
        const pita = Math.max(4, 2 * Math.round(b.l / 30))
        const l = b.l / pita
        for (let j = 0; j < pita; j++)
          kotak(j % 2 ? '#ffffff' : '#e5383b', b.x + j * l, b.y + 18, l, 10 + Math.sin(suasana.kini / 500 + j * 0.8 + i) * 1.6, [0, 0, l / 2, l / 2])
      }),
    )
  }

  function gambarGudang(c: Potret, terganggu: boolean, teks: Teks) {
    const { kini } = suasana
    const sesak = c.antreDatabase > 0 && !terganggu
    const { y, l, t } = gudang
    const x = gudang.x + (sesak ? Math.sin(kini / 28) * 1.1 : 0)
    const puncak = y - (tegak ? 20 : Math.min(46, T * 0.1))
    if (sesak || terganggu)
      for (let i = 0; i < 5; i++) {
        const p = (kini / 1700 + i / 5) % 1
        g.globalAlpha = (1 - p) * 0.75
        g.fillStyle = terganggu ? '#46586e' : '#ffffff'
        g.beginPath(); g.arc(x + l * 0.24 + Math.sin(p * 5 + i) * 7, puncak + 8 - p * 46, 4.5 + p * 11, 0, 7); g.fill()
      }
    g.globalAlpha = 1
    kotak('#46586e', x + l * 0.24 - 7, puncak - 2, 14, y - puncak)
    kotak(terganggu ? '#9aa5b1' : '#ffb703', x, y, l, t)
    g.fillStyle = TINTA
    g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x + l / 2, puncak); g.lineTo(x + l + 6, y); g.fill()
    const besar = tegak ? 15 : l < 170 ? 16 : 20
    tulis(teks.tempat.database, x + 10, y + besar + 5, besar)
    // Satu pintu untuk tiap sambungan. Pintu merah sedang dipakai, dan kardusnya sedang dipindahkan.
    const pintu = d.sambungan > 20 ? 20 : d.sambungan
    const sibuk = Math.ceil((c.database / d.sambungan) * pintu)
    const kol = tegak ? Math.min(pintu, 10) : 5
    const baris = Math.ceil(pintu / kol)
    const atas = y + besar + (tegak ? 12 : 28)
    const tinggi = Math.min(tegak ? 26 : 34, (y + t - atas - 26) / baris - 5)
    for (let i = 0; i < pintu; i++) {
      const lp = (l - 20) / kol
      const [px, py] = [x + 10 + (i % kol) * lp, atas + Math.floor(i / kol) * (tinggi + 5)]
      const pakai = i < sibuk
      kotak(pakai ? MERAH : terganggu && Math.sin(kini / 90 + i * 9) > 0.7 ? '#ffd23f' : '#ffffff', px, py, lp - 5, tinggi)
      if (pakai && tinggi > 9) {
        const b = Math.min(9, tinggi - 4)
        const p = (kini / 900 + i * 0.37) % 1
        kotak('#ffcf8a', px + 1 + p * (lp - 7 - b), py + tinggi - b, b, b, 1)
      }
    }
    // Pekerjaan yang menunggu menumpuk sebagai kardus. Satu kardus = tiga pekerjaan.
    const perBaris = Math.floor((l - 16) / 13)
    const kardus = Math.min(perBaris * 2, Math.ceil(c.antreDatabase / 3))
    for (let i = 0; i < kardus; i++)
      kotak(i % 3 ? '#a4551e' : '#c56a2b', x + 8 + (i % perBaris) * 13, y + t - 11 - Math.floor(i / perBaris) * 12, 11, 10)
    if (terganggu) {
      // Percikan listrik di atap.
      if (kini % 700 < 260) {
        const [a, b] = [x + l * 0.62, puncak + 4]
        g.strokeStyle = '#ffd23f'; g.lineWidth = 3; g.lineJoin = 'round'
        g.beginPath(); g.moveTo(a, b - 14); g.lineTo(a - 7, b); g.lineTo(a + 3, b - 1); g.lineTo(a - 4, b + 13); g.stroke()
      }
      papan(teks.tempat.terganggu, gudang.x + l, y + (tegak ? 16 : -2), TINTA, 'right')
    } else if (sesak) papan(teks.tempat.penuh, gudang.x + l, y + (tegak ? 16 : -2), MERAH, 'right')
  }

  const kios: Kotak = {
    l: tegak ? 104 : Math.min(104, L * 0.085),
    t: tegak ? 24 : 74,
    x: tegak ? 10 : gudang.x - Math.min(104, L * 0.085) * 0.55,
    y: tegak ? gudang.y + gudang.t + 5 : lantai - 74,
  }

  function gambarPerbaikan(c: Potret, teks: Teks) {
    const { x, y, l, t } = kios
    if (s.cache)
      turun(baru(!!lama && !lama.cache), () => {
        const basi = c.t >= d.umurCache && c.t < d.umurCache + 2500
        kotak(basi ? '#ffffff' : '#0b7a5b', x, y, l, t, 3)
        tulis(basi ? teks.tempat.kedaluwarsa : teks.bagian.cache.nama, x + l / 2, y + (tegak ? 17 : 22), basi && l < 90 ? 11 : 14, basi ? MERAH : '#fff', 'center')
        const nyala = Math.floor(suasana.kini / 220) % 6
        if (!tegak)
          for (let i = 0; i < 6; i++)
            kotak(basi ? '#c9d2dc' : c.server > 0 && i === nyala ? '#ffffff' : '#7ae0c3', x + 8 + (i % 3) * ((l - 12) / 3), y + 32 + Math.floor(i / 3) * 18, (l - 12) / 3 - 4, 13)
      })
    if (s.antrean)
      turun(baru(!!lama && !lama.antrean), () =>
        papan(isi(teks.tempat.pesanan, { n: angka(c.pesanan, teks === semuaTeks.id ? 'id' : 'en') }), tegak ? L - 10 : gudang.x + gudang.l, tegak ? y + 17 : lantai + 30, TINTA, 'right'))
    if (s.jeda)
      turun(baru(!!lama && !lama.jeda), () => {
        // Jam di trotoar: pembeli tahu kapan sebaiknya kembali.
        const jx = tegak ? 20 : 26
        const kaki = tegak ? jalan - 4 : lantai + 2
        kotak(TINTA, jx - 2, kaki - 46, 4, 46)
        g.beginPath(); g.arc(jx, kaki - 54, 13, 0, 7); g.fillStyle = '#fff'; g.fill()
        g.lineWidth = 3; g.strokeStyle = TINTA; g.stroke()
        for (const [a, r] of [[suasana.kini / 900, 9], [suasana.kini / 9000, 6]] as const) {
          g.beginPath(); g.moveTo(jx, kaki - 54); g.lineTo(jx + Math.sin(a) * r, kaki - 54 - Math.cos(a) * r); g.stroke()
        }
      })
  }

  /** Pagar tali tepat di belakang orang terakhir yang boleh mengantre. */
  function gambarTali(kapasitas: number) {
    if (!s.batas) return
    turun(baru(!!lama && !lama.batas), () => {
      const x = Math.max(5, trotoar.x + trotoar.l - Math.ceil(kapasitas / jalurAntre) * dx - 12)
      const bawah = kakiAtas + (jalurAntre - 1) * dy + 3
      const tiang = 3
      const jarak = (bawah - kakiAtas + 6) / tiang
      g.lineWidth = 3
      g.strokeStyle = '#ffd23f'
      for (let i = 0; i <= tiang; i++) {
        const y = kakiAtas - 6 + i * jarak
        const ayun = Math.sin(suasana.kini / 600 + i) * 1.5
        if (i < tiang) { g.beginPath(); g.moveTo(x, y - 18); g.quadraticCurveTo(x - 9 + ayun, y - 18 + jarak / 2 + 5, x, y - 18 + jarak); g.stroke() }
        kotak('#e0242b', x - 2.5, y - 22, 5, 24, 2)
      }
    })
  }

  /** Kurir berjalan bolak-balik antara loket dan gudang, makin banyak kalau database makin sibuk. */
  function kurir(c: Potret): Orang[] {
    if (tegak || !c.database) return []
    const banyak = Math.ceil((c.database / d.sambungan) * 4)
    const [a, b] = [loket[Math.min(n, 3) - 1]!.x, gudang.x + 26]
    return Array.from({ length: banyak }, (_, i) => {
      const p = (suasana.kini / 5200 + i / banyak) % 1
      const pergi = p < 0.5
      return {
        no: 1000 + i * 3, x: a + (b - a) * (pergi ? p * 2 : 2 - p * 2), y: lantai + 9 + i * 2, tujuanX: 0, tujuanY: 0, di: 'lewat', jalur: -1, tempat: -1,
        gagal: false, tiba: false, langkah: p * 60, arah: pergi ? 1 : -1, skala: ukuran * 0.95, sejak: 0, diklik: -9999,
      }
    })
  }

  /** Gelembung kecil di atas orang yang sudah lama menunggu, bergantian. */
  function keluhan(orang: Orang[]) {
    const giliran = Math.floor(suasana.kini / 1500)
    if (suasana.kini % 1500 > 1100) return
    for (const o of orang) {
      if (!((o.di === 'antre' && o.tiba && suasana.kini - o.sejak > 2000) || (o.di === 'pulang' && o.gagal))) continue
      if ((o.no * 7 + giliran * 13) % 29 > 1) continue
      const y = o.y - 25 * o.skala
      kotak('#ffffff', o.x - 9, y - 14, 18, 14, 5)
      g.fillStyle = '#ffffff'
      g.beginPath(); g.moveTo(o.x - 3, y - 1); g.lineTo(o.x, y + 4); g.lineTo(o.x + 3, y - 1); g.fill()
      tulis(o.gagal ? '!' : '…', o.x, y - (o.gagal ? 2.5 : 4), 12, o.gagal ? MERAH : TINTA, 'center')
    }
  }

  function gambarBalon(b: Balon) {
    const [x, y] = b.letak()
    g.font = `700 14px ${HURUF}`
    const l = g.measureText(b.teks).width + 20
    const kiri = Math.max(4, Math.min(L - l - 4, x - l / 2))
    const atas = Math.max(4, y - 34)
    kotak(TINTA, kiri - 2, atas - 2, l + 4, 30, 8)
    g.beginPath(); g.moveTo(x - 7, atas + 26); g.lineTo(x, atas + 36); g.lineTo(x + 7, atas + 26); g.fill()
    kotak('#ffffff', kiri, atas, l, 26, 6)
    g.font = `700 14px ${HURUF}`
    g.fillStyle = TINTA; g.textAlign = 'left'
    g.fillText(b.teks, kiri + 10, atas + 18)
  }

  const didalam = (k: Kotak, x: number, y: number) => x >= k.x && x <= k.x + k.l && y >= k.y && y <= k.y + k.t

  return {
    /** Banyaknya orang yang muat di trotoar. */
    muat: kolAntre * jalurAntre,
    jalurAntre,
    ukuran,
    ukuranLoket,
    lebar: L,
    antre: (jalur: number, urut: number): Titik => [trotoar.x + trotoar.l - urut * dx - 6 - (jalur % 2) * dx * 0.4, kakiAtas + jalur * dy],
    server(i: number): Titik {
      const b = loket[i % n]!
      const j = Math.floor(i / n)
      return [b.x + 7 + (j % kolLoket) * ((b.l - 14) / (kolLoket - 1)), b.y + b.t - 2 - Math.floor(j / kolLoket) * jarakLoket]
    },
    masuk: (no: number): Titik => [-14 - ((no * 13) % 50), kakiAtas + ((no * 7) % Math.max(1, jalan - 8 - kakiAtas))],
    pulang: (gagal: boolean, no: number): Titik => 
      gagal ? [-60, depan(no)] : [L + 60, kakiAtas + ((no * 17) % Math.max(1, jalan - 5 - kakiAtas))],
    /** Tempat pembeli yang ditolak berbalik arah. */
    tolak: (no: number): Titik => [trotoar.x + trotoar.l * (0.35 + ((no * 11) % 40) / 100), depan(no)],
    /** Bagian toko di titik itu. */
    bangunan(x: number, y: number): { apa: 'server' | 'database' | 'cache'; letak: () => Titik } | null {
      if (s.cache && didalam(kios, x, y)) return { apa: 'cache', letak: () => [kios.x + kios.l / 2, kios.y] }
      if (didalam(gudang, x, y)) return { apa: 'database', letak: () => [gudang.x + gudang.l / 2, gudang.y + (tegak ? 40 : 20)] }
      const b = loket.find((b) => didalam(b, x, y))
      return b ? { apa: 'server', letak: () => [b.x + b.l / 2, b.y + 6] } : null
    },
    gambar(c: Potret, orang: Orang[], kapasitas: number, skala: number, teks: Teks, balon: Balon | null, girang: boolean) {
      const terganggu = !!d.gangguan && c.t >= d.gangguan.mulai && c.t < d.gangguan.mulai + d.gangguan.lama
      const penuh = c.antreServer >= kapasitas * 0.95
      g.clearRect(0, 0, L, T)
      g.textBaseline = 'alphabetic'
      latar()
      gambarLoket(teks, penuh)
      gambarGudang(c, terganggu, teks)
      gambarPerbaikan(c, teks)
      for (const o of [...orang, ...kurir(c)].sort((a, b) => a.y - b.y)) gambarOrang(g, o, suasana.kini, girang, lembar)
      gambarTali(kapasitas / skala)
      suasana.kucing(g)
      suasana.kendaraan(g)
      keluhan(orang)
      if (penuh) papan(teks.tempat.antrePenuh, trotoar.x + trotoar.l - Math.min(trotoar.l, Math.ceil(kapasitas / skala / jalurAntre) * dx) / 2, tegak ? lantai + 4 : lantai - 22 * ukuran, MERAH)
      if (balon) gambarBalon(balon)
    },
  }
}
