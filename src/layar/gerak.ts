import type { Dunia, Hasil, Potret, Susunan } from '../simulasi/toko'
import { type Teks, isi } from '../teks/bahasa'
import type { Orang } from './orang'
import { type Balon, type Titik, buatPelukis } from './pelukis'
import type { Suasana } from './suasana'

// Yang pulang jauh lebih banyak daripada yang bisa diikuti mata, jadi hanya sebagian yang digambar.
const SATU_DARI = { berhasil: 10, gagal: 7 }
const PEJALAN_TERBANYAK = 90
/** Waktu virtual. Satu bingkai paling jauh maju 600 ms, yaitu saat dipercepat. */
const LOMPAT = 1000
const LAMA_BALON = 1900

export type Pilihan = {
  /** Susunan sebelum pemain mengubahnya; bagian yang baru dipasang jatuh dari atas. */
  lama: Susunan | null
  /** Toko belum dibuka: beberapa orang lewat di trotoar. */
  sepi: boolean
}

/** Mengubah catatan simulasi menjadi orang-orang yang berjalan. Angkanya tetap dari catatan. */
export function buatGerak(
  g: CanvasRenderingContext2D, L: number, T: number, d: Dunia, s: Susunan, hasil: Hasil, teks: Teks, suasana: Suasana,
  { lama, sepi }: Pilihan = { lama: null, sepi: false },
) {
  const pelukis = buatPelukis(g, L, T, d, s, suasana, lama)
  const kapasitas = (s.batas ? d.antreBatas : d.antre) * s.server
  const skala = Math.max(1, Math.ceil(kapasitas / pelukis.muat))
  let jalur: Orang[][] = []
  let server: Orang[] = []
  /** Yang berjalan pulang, ditolak, atau hanya lewat. */
  let pejalan: Orang[] = []
  let no = 0
  let waktu = 0
  let sisaBerhasil = 0
  let sisaGagal = 0
  let balon: Balon | null = null
  let girang = false

  const gagal = (c: Potret) => c.ditolak + c.menyerah + c.terlambat
  const potret = () => potretPada(hasil, waktu)
  /** Rata-rata satu detik, supaya orang tidak keluar masuk karena naik turun sesaat. */
  const rata = (bidang: 'server' | 'antreServer') => {
    let jumlah = 0
    for (let i = -5; i <= 5; i++) jumlah += potretPada(hasil, waktu + i * 100)[bidang]
    return jumlah / 11
  }
  const antre = () => jalur.reduce((a, b) => a + b.length, 0)
  const semua = () => [...jalur.flat(), ...server, ...pejalan]

  function lahir(di: Orang['di']): Orang {
    const [x, y] = pelukis.masuk(++no)
    return {
      no, x, y, tujuanX: x, tujuanY: y, di, jalur: -1, tempat: -1, gagal: false, tiba: false,
      langkah: no, arah: 1, skala: pelukis.ukuran, sejak: suasana.kini, diklik: -9999,
    }
  }
  function tuju(o: Orang, [x, y]: Titik) {
    if (Math.abs(o.tujuanX - x) + Math.abs(o.tujuanY - y) > 0.5) o.tiba = false
    o.tujuanX = x
    o.tujuanY = y
  }
  function pulang(o: Orang, karenaGagal: boolean) {
    if (pejalan.length >= PEJALAN_TERBANYAK) return
    Object.assign(o, { di: 'pulang', gagal: karenaGagal, tiba: false })
    tuju(o, pelukis.pulang(karenaGagal, o.no))
    pejalan.push(o)
  }

  const terpanjang = () => jalur.reduce((a, b) => (b.length > a.length ? b : a))
  const terpendek = () => jalur.reduce((a, b) => (b.length < a.length ? b : a))
  /** Orang terdepan dari jalur terpanjang. Yang di belakangnya ikut maju. */
  const depan = () => (antre() ? terpanjang().shift() : undefined)

  function samakan(a: Potret, b: Potret) {
    const jumlahServer = Math.round(rata('server'))
    const jumlahAntre = Math.ceil(rata('antreServer') / skala)

    sisaBerhasil += Math.max(0, b.berhasil - a.berhasil) / SATU_DARI.berhasil
    for (; sisaBerhasil >= 1; sisaBerhasil--) {
      const i = server.findIndex((o) => o.tiba)
      if (i >= 0) pulang(server.splice(i, 1)[0]!, false)
    }
    sisaGagal += Math.max(0, gagal(b) - gagal(a)) / SATU_DARI.gagal
    for (; sisaGagal >= 1; sisaGagal--) {
      if (antre() > 5 && no % 2) pulang(terpanjang().pop()!, true)
      else {
        const o = lahir('tolak')
        if (pejalan.length >= PEJALAN_TERBANYAK) continue
        tuju(o, pelukis.tolak(o.no))
        pejalan.push(o)
      }
    }

    while (server.length < jumlahServer) server.push(Object.assign(depan() ?? lahir('server'), { di: 'server', jalur: -1, tempat: -1 }))
    while (server.length > jumlahServer + (jumlahServer ? 1 : 0)) pulang(server.shift()!, false)
    while (antre() < jumlahAntre) terpendek().push(lahir('antre'))
    while (antre() > jumlahAntre + (jumlahAntre ? 1 : 0)) {
      const o = depan()!
      pulang(o, false)
    }

    jalur.forEach((baris, j) => baris.forEach((o, i) => { o.jalur = j; tuju(o, pelukis.antre(j, i)) }))
    // Di server, tiap orang memegang satu tempat sampai selesai.
    const terisi = new Set(server.map((o) => o.tempat))
    let kosong = 0
    for (const o of server) {
      if (o.tempat < 0) {
        while (terisi.has(kosong)) kosong++
        terisi.add(kosong)
        o.tempat = kosong
      }
      tuju(o, pelukis.server(o.tempat))
    }
  }

  function kosongkan() {
    jalur = Array.from({ length: pelukis.jalurAntre }, () => [])
    server = []
    pejalan = []
    sisaBerhasil = sisaGagal = 0
  }

  function langkahkan(o: Orang, dt: number) {
    const [jx, jy] = [o.tujuanX - o.x, o.tujuanY - o.y]
    const jauh = Math.hypot(jx, jy)
    const ukuran = o.di === 'server' ? pelukis.ukuranLoket : pelukis.ukuran
    o.skala += (ukuran - o.skala) * Math.min(1, dt / 200)
    if (jauh < 0.8) {
      if (!o.tiba) {
        o.tiba = true
        o.arah = 1
        if (o.di === 'tolak') {
          pejalan = pejalan.filter((x) => x !== o)
          pulang(o, true)
        }
      }
      return
    }
    // Santai saat pulang atau lewat, bergegas kalau masih jauh dari antrean.
    const santai = o.di === 'pulang' || o.di === 'lewat'
    const laju = pelukis.ukuran * (santai ? 72 + (o.no % 5) * 9 : Math.max(60, Math.min(420, jauh * 1.5)))
    const maju = Math.min(jauh, (laju * dt) / 1000)
    if (santai) {
      // Turun ke barisnya dulu sambil berjalan, supaya yang pulang tidak berbaris miring.
      o.x += Math.sign(jx) * Math.min(Math.abs(jx), maju)
      o.y += Math.sign(jy) * Math.min(Math.abs(jy), maju * 0.6)
    } else {
      o.x += (jx / jauh) * maju
      o.y += (jy / jauh) * maju
    }
    o.langkah += (maju / pelukis.ukuran) * 0.42
    if (Math.abs(jx) > 1) o.arah = jx > 0 ? 1 : -1
  }

  function ramaikan() {
    while (pejalan.length < (L < 600 ? 4 : 8)) {
      const o = lahir('lewat')
      const kanan = o.no % 2 === 0
      const awal = no <= 8
      o.x = awal ? (L * ((o.no * 37) % 100)) / 100 : kanan ? -20 : L + 20
      tuju(o, [kanan ? L + 60 : -60, o.y])
      pejalan.push(o)
    }
  }

  const gambar = () => pelukis.gambar(potret(), semua(), kapasitas, skala, teks, balon, girang)

  /** Gambar diam pada satu saat, tanpa orang yang sedang berjalan. */
  function diam(pada: number, lulus = false) {
    waktu = pada
    girang = lulus
    kosongkan()
    samakan(potret(), potret())
    for (const o of [...jalur.flat(), ...server])
      Object.assign(o, { x: o.tujuanX, y: o.tujuanY, tiba: true, sejak: suasana.kini - ((o.no * 137) % 5000), skala: o.di === 'server' ? pelukis.ukuranLoket : pelukis.ukuran })
    if (sepi) ramaikan()
    gambar()
  }

  function kenaOrang(x: number, y: number): Orang | undefined {
    const k = pelukis.ukuran
    return semua().filter((o) => Math.abs(x - o.x) < 7 * k && y < o.y + 3 && y > o.y - 24 * k).sort((a, b) => b.y - a.y)[0]
  }

  function kena(x: number, y: number): { teks: string; letak: () => Titik; klik?: () => void } | null {
    const pilih = (dari: string[], n: number) => dari[n % dari.length]!
    const c = potret()
    const lain = suasana.di(x, y)
    if (lain) return { teks: pilih(teks.kata[lain.apa], Math.floor(suasana.kini / 700)), letak: lain.letak, klik: lain.klik }
    const o = kenaOrang(x, y)
    if (o) {
      const jenis = o.di === 'pulang' ? (o.gagal ? 'gagal' : 'berhasil') : o.di === 'tolak' ? 'antre' : o.di
      return {
        teks: pilih(teks.kata[jenis], o.no),
        letak: () => [o.x, o.y - 24 * o.skala],
        klik: () => { o.diklik = suasana.kini },
      }
    }
    const b = pelukis.bangunan(x, y)
    if (!b) return null
    const isian = {
      server: () => isi(teks.tempat.isiServer, { n: c.server, semua: d.tempat * s.server }),
      database: () => isi(teks.tempat.isiDatabase, { n: c.database, semua: d.sambungan }),
      cache: () => teks.tempat.isiCache,
    }
    return { teks: isian[b.apa](), letak: b.letak }
  }

  kosongkan()

  return {
    skala,
    diam,
    letakAntre: () => jalur.flat(),
    /** Melanjutkan catatan ke `ke` (waktu virtual). Orangnya berjalan ke tempat baru di `hidup`. */
    maju(ke: number) {
      // Lompatan jauh tidak dianimasikan, supaya semua yang terlewat tidak muncul sekaligus.
      if (Math.abs(ke - waktu) > LOMPAT) return diam(ke)
      const a = potret()
      waktu = ke
      samakan(a, potret())
    },
    /** Satu bingkai animasi; `dt` waktu sungguhan yang berlalu. */
    hidup(dt: number) {
      suasana.maju(dt)
      for (const o of semua()) langkahkan(o, dt)
      pejalan = pejalan.filter((o) => o.x > -58 && o.x < L + 58)
      if (sepi) ramaikan()
      if (balon && suasana.kini > balon.sampai) balon = null
      gambar()
    },
    bisaDiklik: (x: number, y: number) => !!kena(x, y),
    klik(x: number, y: number) {
      const k = kena(x, y)
      k?.klik?.()
      balon = k && { teks: k.teks, letak: k.letak, sampai: suasana.kini + LAMA_BALON }
      gambar()
    },
  }
}

export const potretPada = (h: Hasil, ms: number): Potret =>
  h.catatan[Math.max(0, Math.min(h.catatan.length - 1, Math.floor(ms / 100)))]!

/** Saat toko paling ramai, untuk gambar diam setelah percobaan selesai. */
export const saatTerpadat = (h: Hasil): number =>
  h.catatan.reduce((a, b) => (b.antreServer + b.server > a.antreServer + a.server ? b : a)).t
