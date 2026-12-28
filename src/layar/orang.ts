// Satu orang, digambar dengan kaki di (0, 0) dan tinggi sekitar 22 satuan.

export type Sikap = 'antre' | 'server' | 'tolak' | 'pulang' | 'lewat'
export type Orang = {
  no: number
  x: number
  y: number
  tujuanX: number
  tujuanY: number
  di: Sikap
  /** Jalur antrean; -1 di luar antrean. */
  jalur: number
  /** Nomor tempat di server; -1 kalau belum dapat. */
  tempat: number
  gagal: boolean
  tiba: boolean
  /** Fase langkah kaki. */
  langkah: number
  arah: 1 | -1
  skala: number
  /** Waktu suasana saat mulai menunggu, dan saat terakhir diklik. */
  sejak: number
  diklik: number
}

const TINTA = '#0c2340'
const MERAH = '#c81d25'
const BAJU = ['#ffffff', '#ffd23f', '#1d4f91', '#ff8fb1', '#7ae0c3', '#ff9d5c', '#b79cf2']
const KULIT = ['#f2c29b', '#c98a5e', '#8d5a3b', '#e6ad82']
const RAMBUT = ['#1f1a1c', '#3b2417', '#5a3a22', '#1f1a1c']
const KERUDUNG = ['#7ae0c3', '#ff8fb1', '#e9e2d0', '#1d4f91']
const CELANA = ['#12355b', '#2b2f3a', '#5b4636', '#3d5a80']
const TAS = ['#e0242b', '#ffd23f', '#0b8f6a']

/** Banyaknya penampilan yang berbeda. */
const RUPA = 24
/** Bentuk tubuh; masing-masing punya delapan gambar. */
const BENTUK = { jalan: 0, senang: 1, kesal: 2, diam: 3, main: 4, lambai: 5 } as const
type Bentuk = keyof typeof BENTUK
// Ruang satu gambar di sekitar titik kaki, dalam satuan orang.
const SEL = { kiri: 9, atas: 25, lebar: 21, tinggi: 28 }

function lukis(g: CanvasRenderingContext2D, rupa: number, bentuk: Bentuk, bingkai: number) {
  const pilih = <T,>(isi: T[], geser: number) => isi[((rupa * 5) >> geser) % isi.length]!
  const berjalan = BENTUK[bentuk] <= BENTUK.kesal
  const ayun = berjalan ? Math.sin((bingkai / 8) * 2 * Math.PI) : 0
  const naik = berjalan ? Math.abs(Math.cos((bingkai / 8) * 2 * Math.PI)) * 1.4 : 0
  // Saat diam: gambar ganjil mengetukkan kaki, gambar 4 ke atas menengok ke belakang.
  const ketuk = !berjalan && bingkai % 2 ? 1.6 : 0
  const kesal = bentuk === 'kesal'
  const kulit = pilih(KULIT, 1)
  const kakiLurus = bentuk === 'lambai' ? 0 : ketuk

  g.fillStyle = '#0c234033'
  g.beginPath(); g.ellipse(0, 0.5, 5.5, 1.8, 0, 0, 7); g.fill()
  g.lineCap = 'round'
  g.lineWidth = 2.6
  g.strokeStyle = pilih(CELANA, 2)
  g.beginPath()
  g.moveTo(-1.6, -6); g.lineTo(-1.6 + ayun * 3.6, -1 - Math.max(0, -ayun) * 1.2)
  g.moveTo(1.6, -6); g.lineTo(1.6 - ayun * 3.6 + kakiLurus, -1 - Math.max(0, ayun) * 1.2 - kakiLurus * 0.6)
  g.stroke()

  g.save()
  g.translate(0, -naik)
  const lengan = (x0: number, x1: number, y1: number) => { g.beginPath(); g.moveTo(x0, -12.5); g.lineTo(x1, y1); g.stroke() }
  g.lineWidth = 2
  g.strokeStyle = kulit
  if (bentuk === 'lambai' || bentuk === 'senang') lengan(-3, -5.5 - (bingkai % 2) * 1.2, -19 + (bingkai % 2) * 1.5)
  else lengan(-3, -4 - ayun * 2.6, -7)
  g.fillStyle = kesal ? MERAH : pilih(BAJU, 0)
  g.beginPath(); g.roundRect(-4, -14, 8, 9, [3.5, 3.5, 1.5, 1.5]); g.fill()
  if (bentuk === 'main') {
    lengan(3, 6, -11)
    g.fillStyle = TINTA; g.fillRect(5, -14.5, 2.4, 4)
    g.fillStyle = '#bfe3ff'; g.fillRect(5.4, -14, 1.5, 3)
  } else lengan(3, 4 + ayun * 2.6, -7)
  if (bentuk === 'senang') { g.fillStyle = pilih(TAS, 1); g.fillRect(2.5 + ayun * 2.6, -7, 5, 5.5) }

  // Yang gagal menunduk.
  const kx = kesal ? 1.4 : !berjalan && bingkai >= 4 ? -0.9 : 0
  const ky = kesal ? -16.6 : -17.5
  if (rupa % 5 === 2) {
    g.fillStyle = pilih(KERUDUNG, 1)
    g.beginPath(); g.roundRect(kx - 4.9, ky - 5, 9.8, 10.5, [5, 5, 3, 3]); g.fill()
    g.fillStyle = kulit
    g.beginPath(); g.arc(kx + 0.8, ky, 3.2, 0, 7); g.fill()
  } else {
    const topi = rupa % 11 === 3
    g.fillStyle = kulit
    g.beginPath(); g.arc(kx, ky, 4, 0, 7); g.fill()
    g.fillStyle = topi ? '#e0242b' : pilih(RAMBUT, 0)
    g.beginPath(); g.ellipse(kx - 0.4, ky - 1, 4.2, 3.6, 0, Math.PI, 2 * Math.PI); g.fill()
    if (topi) g.fillRect(kx + 2, ky - 2, 4, 1.3)
  }
  g.restore()
}

/**
 * Lembar pose. Ratusan orang tampil sekaligus, jadi tiap pose dilukis sekali lalu disalin.
 * Lembarnya dipakai bersama oleh semua panggung yang ukuran orangnya sama.
 */
export type Lembar = ReturnType<typeof buatLembar>
let lembarTerakhir: { besar: number; lembar: Lembar } | null = null

export function lembarPose(ukuran: number, rapat: number): Lembar | null {
  if (typeof document === 'undefined') return null
  const besar = ukuran * rapat
  if (lembarTerakhir?.besar !== besar) lembarTerakhir = { besar, lembar: buatLembar(besar) }
  return lembarTerakhir.lembar
}

function buatLembar(besar: number) {
  const kolom = 6 * 8
  const [l, t] = [Math.ceil(SEL.lebar * besar), Math.ceil(SEL.tinggi * besar)]
  const kanvas = document.createElement('canvas')
  kanvas.width = l * kolom
  kanvas.height = t * RUPA
  const g = kanvas.getContext('2d')!
  const ada = new Uint8Array(kolom * RUPA)
  return {
    salin(ke: CanvasRenderingContext2D, rupa: number, bentuk: Bentuk, bingkai: number, skala: number) {
      const k = BENTUK[bentuk] * 8 + bingkai
      if (!ada[rupa * kolom + k]) {
        ada[rupa * kolom + k] = 1
        g.setTransform(besar, 0, 0, besar, k * l + SEL.kiri * besar, rupa * t + SEL.atas * besar)
        lukis(g, rupa, bentuk, bingkai)
      }
      ke.drawImage(kanvas, k * l, rupa * t, l, t, -SEL.kiri * skala, -SEL.atas * skala, (l / besar) * skala, (t / besar) * skala)
    },
  }
}

export function gambarOrang(g: CanvasRenderingContext2D, o: Orang, kini: number, girang: boolean, lembar: Lembar | null) {
  const { no } = o
  const irama = kini / 1000 + no * 1.7
  const bosan = o.tiba && o.di === 'antre' && kini - o.sejak > 2500
  const sorak = girang && no % 2 === 1
  const sejakKlik = kini - o.diklik
  let y = o.y
  if (sejakKlik < 450) y -= Math.sin((sejakKlik / 450) * Math.PI) * 9 * o.skala
  if (sorak) y -= Math.abs(Math.sin(irama * 5)) * 5
  if (o.tiba) y += Math.sin(irama * 2.2) * 0.6

  let bentuk: Bentuk = 'jalan'
  let bingkai = Math.floor((o.langkah / (2 * Math.PI)) * 8) & 7
  if (o.di === 'pulang') bentuk = o.gagal ? 'kesal' : 'senang'
  else if (o.tiba) {
    const cepat = Math.floor(irama * 7) & 1
    if (sorak || (bosan && no % 7 === 0 && Math.sin(irama * 0.7) > 0.4)) [bentuk, bingkai] = ['lambai', cepat]
    else {
      bentuk = o.di === 'antre' && no % 4 === 1 ? 'main' : 'diam'
      bingkai = (bosan && no % 3 === 0 ? cepat : 0) + (bosan && Math.sin(irama * 0.8) > 0.55 ? 4 : 0)
    }
  }
  const x = bosan ? o.x + Math.sin(irama * 0.9) : o.x

  if (lembar && o.arah === 1) {
    g.translate(x, y)
    lembar.salin(g, no % RUPA, bentuk, bingkai, o.skala)
    g.translate(-x, -y)
    return
  }
  g.save()
  g.translate(x, y)
  g.scale(o.arah, 1)
  if (lembar) lembar.salin(g, no % RUPA, bentuk, bingkai, o.skala)
  else { g.scale(o.skala, o.skala); lukis(g, no % RUPA, bentuk, bingkai) }
  g.restore()
}
