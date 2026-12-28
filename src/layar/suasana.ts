// Yang bergerak di sekitar toko tetapi tidak ikut dihitung: kendaraan, awan, burung, pohon, dan kucing.

import { acak as angkaAcak } from '../simulasi/acak'

type Jenis = 'mobil' | 'angkot' | 'motor' | 'bus' | 'paket'
type Kendaraan = { jenis: Jenis; warna: string; x: number; jalur: 0 | 1; diklik: number }

const TINTA = '#0c2340'
const PANJANG: Record<Jenis, number> = { mobil: 54, angkot: 56, motor: 30, bus: 104, paket: 62 }
const URUTAN: Jenis[] = ['mobil', 'motor', 'angkot', 'mobil', 'paket', 'motor', 'motor', 'bus', 'mobil', 'motor']
const WARNA = ['#ffd23f', '#ff8fb1', '#ffffff', '#7ae0c3', '#ff9d5c', '#b79cf2']

export type Suasana = ReturnType<typeof buatSuasana>

export function buatSuasana() {
  let L = 0
  let T = 0
  let jalan = 0
  let k = 1
  let kini = 0
  let no = 0
  let kendaraan: Kendaraan[] = []
  const kucing = { x: 0, y: 0, tujuan: 0, diklik: -9999 }

  const acak = () => angkaAcak(3, ++no, 0)
  // Setir kanan: jalur di sisi toko berjalan ke kanan, jalur seberang ke kiri.
  const arah = (j: 0 | 1) => (j === 0 ? 1 : -1)
  const laju = (j: 0 | 1) => (j === 0 ? 78 : 96) * k
  const alas = (j: 0 | 1) => jalan + (T - jalan) * (j === 0 ? 0.46 : 0.93)

  function isiJalur(j: 0 | 1, awal: boolean) {
    // Jarak dihitung dari pintu masuk jalur; yang baru masuk setelah yang terakhir cukup jauh.
    const masuk = (x: number) => (j === 0 ? x : L - x)
    const di = kendaraan.filter((v) => v.jalur === j)
    let ujung = di.length ? Math.min(...di.map((v) => masuk(v.x) - (PANJANG[v.jenis] * k) / 2)) : awal ? L : 0
    while (ujung > 0) {
      const jenis = URUTAN[Math.floor(acak() * URUTAN.length)]!
      const p = PANJANG[jenis] * k
      const x = ujung - (40 + acak() * 200) * k - p / 2
      if (!awal && x > -p / 2) { ujung = -1; kendaraan.push(buat(jenis, j, -p / 2 - acak() * 60)); break }
      kendaraan.push(buat(jenis, j, x))
      ujung = x - p / 2
    }
    function buat(jenis: Jenis, jalur: 0 | 1, x: number): Kendaraan {
      return { jenis, jalur, warna: WARNA[Math.floor(acak() * WARNA.length)]!, x: masuk(x), diklik: -9999 }
    }
  }

  function gambarKendaraan(g: CanvasRenderingContext2D, v: Kendaraan) {
    const p = PANJANG[v.jenis]
    const sejak = kini - v.diklik
    const loncat = sejak < 400 ? Math.sin((sejak / 400) * Math.PI) * 6 : 0
    const getar = Math.sin(kini / 60 + v.x) * 0.35
    g.save()
    g.translate(v.x, alas(v.jalur))
    g.scale(arah(v.jalur) * k, k)
    g.fillStyle = '#0c234055'
    g.beginPath(); g.ellipse(0, 0, p / 2, 2.6, 0, 0, 7); g.fill()
    g.translate(0, -loncat)
    const kotak = (w: string, x: number, y: number, l: number, t: number, r: number | number[] = 0) => {
      g.fillStyle = w; g.beginPath(); g.roundRect(x, y + getar, l, t, r); g.fill()
    }
    const kaca = '#bfe3ff'
    let roda = [-p / 2 + 12, p / 2 - 12]
    if (v.jenis === 'mobil') {
      kotak(v.warna, -17, -25, 30, 14, [8, 10, 0, 0]); kotak(kaca, -13, -22, 11, 8, 2); kotak(kaca, 0, -22, 10, 8, 2)
      kotak(v.warna, -27, -15, 54, 11, 4)
    } else if (v.jenis === 'angkot') {
      kotak('#0b8f6a', -28, -29, 52, 25, [5, 9, 3, 3]); kotak('#ffffff', -28, -14, 54, 3)
      for (const x of [-23, -10, 3]) kotak(kaca, x, -25, 10, 8, 2)
      kotak(kaca, 16, -25, 7, 8, 2); kotak('#0b8f6a', 20, -14, 8, 10, 3)
    } else if (v.jenis === 'bus') {
      kotak('#e0242b', -52, -38, 104, 34, 5); kotak('#ffffff', -52, -17, 104, 3)
      for (let x = -46; x < 34; x += 16) kotak(kaca, x, -33, 12, 11, 2)
      kotak(kaca, 38, -33, 14, 18, 2)
      roda = [-32, 32]
    } else if (v.jenis === 'paket') {
      kotak('#fff6df', -31, -34, 40, 28, 3); kotak('#c56a2b', -20, -26, 14, 12, 1); kotak('#fff6df', -14.500, -26, 3, 12)
      kotak('#ffb703', 9, -26, 22, 20, [3, 8, 3, 3]); kotak(kaca, 17, -23, 10, 8, 2)
    } else {
      roda = [-10, 10]
      kotak(v.warna, -13, -12, 22, 5, 3); kotak(TINTA, 6, -17, 3, 9, 1); kotak('#0b7a5b', -17, -20, 8, 8, 1)
      kotak('#0b8f6a', -7, -25, 9, 13, [4, 4, 1, 1])
      g.strokeStyle = '#0b8f6a'; g.lineWidth = 2.6; g.lineCap = 'round'
      g.beginPath(); g.moveTo(0, -21); g.lineTo(7, -16); g.stroke()
      g.fillStyle = v.warna; g.beginPath(); g.arc(-2, -29 + getar, 4.6, 0, 7); g.fill()
      kotak(TINTA, -0.5, -30, 3.500, 3, 1)
    }
    if (v.jenis !== 'motor') { kotak('#fff3b0', p / 2 - 3, -12, 3, 4, 1); kotak('#c81d25', -p / 2, -12, 3, 4, 1) }
    const putar = (v.x * arah(v.jalur)) / (5 * k)
    for (const x of roda) {
      g.fillStyle = '#161b24'; g.beginPath(); g.arc(x, -4.5, 5, 0, 7); g.fill()
      g.strokeStyle = '#c9d2dc'; g.lineWidth = 1.4
      g.beginPath()
      g.moveTo(x - Math.cos(putar) * 3, -4.5 - Math.sin(putar) * 3); g.lineTo(x + Math.cos(putar) * 3, -4.5 + Math.sin(putar) * 3)
      g.stroke()
    }
    g.restore()
  }

  return {
    get kini() { return kini },
    ukur(l: number, t: number, atasJalan: number) {
      const sama = l === L && t === T && atasJalan === jalan
      if (sama) return
      ;[L, T, jalan] = [l, t, atasJalan]
      k = (T - jalan) / 66
      kendaraan = []
      isiJalur(0, true)
      isiJalur(1, true)
      kucing.x = kucing.tujuan = L * 0.66
      kucing.y = jalan - 7
    },
    maju(dt: number) {
      kini += dt
      for (const v of kendaraan) v.x += (arah(v.jalur) * laju(v.jalur) * dt) / 1000
      kendaraan = kendaraan.filter((v) => (v.jalur === 0 ? v.x < L + 70 : v.x > -70))
      isiJalur(0, false)
      isiJalur(1, false)
      const jauh = kucing.tujuan - kucing.x
      kucing.x += Math.sign(jauh) * Math.min(Math.abs(jauh), dt * 0.16)
    },
    langit(g: CanvasRenderingContext2D, lantai: number) {
      for (let i = 0; i < 4; i++) {
        const l = 60 + ((i * 47) % 50)
        const x = ((i * 0.29 * L + kini * (0.006 + i * 0.002)) % (L + 2 * l)) - l
        const y = 26 + ((i * 41) % Math.max(20, lantai * 0.3))
        g.fillStyle = '#ffffff66'
        g.beginPath()
        g.roundRect(x - l / 2, y, l, 13, 7); g.roundRect(x - l / 4, y - 10, l * 0.42, 18, 9)
        g.fill()
      }
      g.strokeStyle = TINTA; g.lineWidth = 1.6; g.lineCap = 'round'
      const depan = ((kini * 0.045) % (L * 1.6)) - 60
      for (let i = 0; i < 5; i++) {
        const [x, y] = [depan - Math.abs(i - 2) * 13, 34 + i * 8 + Math.sin(kini / 700) * 5]
        const sayap = Math.sin(kini / 90 + i) * 3
        g.beginPath(); g.moveTo(x - 5, y - sayap); g.lineTo(x, y); g.lineTo(x + 5, y - sayap); g.stroke()
      }
    },
    pohon(g: CanvasRenderingContext2D, x: number, lantai: number, s: number) {
      const goyang = Math.sin(kini / 1100 + x) * 2.5
      g.fillStyle = '#6b4423'; g.fillRect(x - 3 * s, lantai - 34 * s, 6 * s, 35 * s)
      for (const [dx, dy, r, w] of [[-10, -40, 15, '#0b7a5b'], [11, -43, 14, '#0b7a5b'], [0, -56, 17, '#0b8f6a']] as const) {
        g.fillStyle = w
        g.beginPath(); g.arc(x + (dx + goyang * (-dy / 50)) * s, lantai + dy * s, r * s + 0.1, 0, 7); g.fill()
      }
    },
    kucing(g: CanvasRenderingContext2D) {
      const lari = Math.abs(kucing.tujuan - kucing.x) > 1
      const f = kini / 55
      g.save()
      g.translate(kucing.x, kucing.y)
      g.scale((kucing.tujuan < kucing.x ? -1 : 1) * 1.1 * Math.max(0.85, k), 1.1 * Math.max(0.85, k))
      g.fillStyle = '#ff9d5c'; g.strokeStyle = '#ff9d5c'; g.lineWidth = 2; g.lineCap = 'round'
      const ekor = Math.sin(kini / 420) * 3
      g.beginPath(); g.moveTo(-6, -5); g.quadraticCurveTo(-12, -6, -11 + ekor * 0.4, -13 + ekor); g.stroke()
      g.beginPath(); g.roundRect(-7, -9, 13, 6, 3); g.fill()
      g.beginPath()
      for (const [x, a] of [[-5, 0], [-2, 2], [2, 4], [5, 1]] as const) { g.moveTo(x, -4); g.lineTo(x + (lari ? Math.sin(f + a) * 3 : 0), 0) }
      g.stroke()
      g.beginPath(); g.arc(7, -11, 3.7, 0, 7); g.moveTo(4, -13); g.lineTo(4.5, -17); g.lineTo(7, -14); g.lineTo(9.500, -17); g.lineTo(10, -13); g.fill()
      if (kini % 3400 > 160) { g.fillStyle = TINTA; g.fillRect(7.5, -12, 1.2, 1.6); g.fillRect(9.4, -12, 1, 1.6) }
      g.restore()
    },
    kendaraan(g: CanvasRenderingContext2D) {
      for (const j of [0, 1] as const) for (const v of kendaraan) if (v.jalur === j) gambarKendaraan(g, v)
    },
    /** Yang ada di titik itu, dengan letak yang mengikuti geraknya. */
    di(x: number, y: number): { apa: 'mobil' | 'kucing'; letak: () => [number, number]; klik: () => void } | null {
      if (Math.abs(x - kucing.x) < 16 && y > kucing.y - 24 && y < kucing.y + 5)
        return {
          apa: 'kucing',
          letak: () => [kucing.x, kucing.y - 20 * k],
          klik: () => { kucing.tujuan = L * (kucing.x > L / 2 ? 0.2 + acak() * 0.25 : 0.6 + acak() * 0.3) },
        }
      const v = kendaraan.findLast((v) => Math.abs(x - v.x) < (PANJANG[v.jenis] * k) / 2 && y < alas(v.jalur) + 3 && y > alas(v.jalur) - 36 * k)
      return v ? { apa: 'mobil', letak: () => [v.x, alas(v.jalur) - 40 * k], klik: () => { v.diklik = kini } } : null
    },
  }
}
