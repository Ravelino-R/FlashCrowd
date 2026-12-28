import { acak, lamaAcak } from './acak'
import { type Pembeli, buatKerumunan } from './kerumunan'
import { Antrean, Kejadian } from './tumpukan'

/** Perbaikan yang dipasang pemain. */
export type Susunan = {
  server: number
  cache: boolean
  satuPengambil: boolean
  antrean: boolean
  jeda: boolean
  batas: boolean
}

/** Keadaan yang tidak bisa diubah pemain. Semua waktu dalam milidetik. */
export type Dunia = {
  /** Saat toko tutup. */
  lama: number
  /** Laju kedatangan (pembeli per detik) pada titik waktu, disambung garis lurus. */
  jadwal: [ms: number, perDetik: number][]
  /** Peluang pembeli membayar setelah melihat barang. */
  bayar: number
  pikir: number
  /** Lama menunggu satu permintaan sebelum meninggalkannya. */
  sabar: number
  barang: number
  /** Per server: permintaan yang dikerjakan bersamaan, dan panjang antrean biasa atau dengan batas masuk. */
  tempat: number
  antre: number
  antreBatas: number
  olah: number
  sambungan: number
  baca: number
  catat: number
  umurCache: number
  /** Pesanan dari antrean yang dicatat bersamaan. */
  pencatat: number
  /** Selama gangguan, database tidak memulai pekerjaan baru. */
  gangguan?: { mulai: number; lama: number }
}

export type Akhir = 'berhasil' | 'ditolak' | 'menyerah' | 'terlambat'

/** Isi toko pada satu saat. Keempat akhir dihitung sejak toko buka. */
export type Potret = {
  t: number
  server: number
  antreServer: number
  database: number
  antreDatabase: number
  pesanan: number
  datang: number
} & Record<Akhir, number>

export type Hasil = {
  jumlah: number
  akhir: Record<Akhir, number>
  persenBerhasil: number
  /** Waktu tunggu total yang dirasakan pembeli, termasuk saat mencoba ulang. */
  tunggu95: number
  rataTunggu: number
  pertamaPenuh: { bagian: 'server' | 'database'; t: number } | null
  dibaca: number
  pesananTercatat: number
  catatan: Potret[]
}

export const COBA_ULANG = 3
export const TENGGAT_PESANAN = 30_000
export const JARAK_POTRET = 100
/** Bagian disebut penuh kalau antreannya terisi selama satu detik berturut-turut. */
const POTRET_PENUH = 10

type Fase = 'lihat' | 'bayar'
type Tamu = Pembeli & {
  fase: Fase
  ke: number
  mulai: number
  tunggu: number
  diantre: boolean
  tercatat: boolean
  /** Sudah mendapat "pesanan diterima" dan menunggu pencatatan. */
  diterima: boolean
}
/** `ditunggu` menjadi false saat pembeli meninggalkan permintaan; pekerjaannya tetap diselesaikan. */
type Permintaan = { tamu: Tamu; fase: Fase; ke: number; ditunggu: boolean }
type KerjaDatabase = { lama: number; selesai: () => void }

export function jalankan(d: Dunia, s: Susunan, benih: number): Hasil {
  const kejadian = new Kejadian()
  let t = 0
  const nanti = (lama: number, kerja: () => void) => kejadian.tambah(t + lama, kerja)
  // Tiap permintaan punya angka acaknya sendiri, jadi tidak bergantung pada urutan pengerjaan.
  const untung = (r: { tamu: Tamu; fase: Fase; ke: number }, guna: 0 | 1 | 2) =>
    acak(benih, r.tamu.no, 10 + (r.fase === 'bayar' ? 100 : 0) + r.ke * 4 + guna)

  const tempat = d.tempat * s.server
  const batasAntre = (s.batas ? d.antreBatas : d.antre) * s.server
  const antreServer = new Antrean<Permintaan>()
  let server = 0

  const antreDatabase = new Antrean<KerjaDatabase>()
  let database = 0
  let dibaca = 0

  // Cache sudah terisi saat toko buka, jadi semua barang kedaluwarsa bersamaan.
  const segarSampai = new Array<number>(d.barang).fill(d.umurCache)
  const penunggu = new Map<number, Permintaan[]>()

  const pesanan = new Antrean<Tamu>()
  let pencatat = 0
  let pesananTercatat = 0

  const akhir: Record<Akhir, number> = { berhasil: 0, ditolak: 0, menyerah: 0, terlambat: 0 }
  const lamaTunggu: number[] = []
  let datang = 0

  // Pembeli

  function selesai(tamu: Tamu, hasil: Akhir) {
    akhir[hasil]++
    lamaTunggu.push(tamu.tunggu)
  }

  function mulaiFase(tamu: Tamu, fase: Fase) {
    tamu.fase = fase
    tamu.ke = 0
    tamu.mulai = t
    kirim(tamu)
  }

  function kirim(tamu: Tamu) {
    const r: Permintaan = { tamu, fase: tamu.fase, ke: tamu.ke, ditunggu: true }
    if (server < tempat) layani(r)
    else if (antreServer.panjang < batasAntre) antreServer.masuk(r)
    else return gagal(r, 'ditolak')
    if (d.sabar < Infinity)
      nanti(d.sabar, () => {
        if (r.ditunggu) gagal(r, 'menyerah')
      })
  }

  function gagal(r: Permintaan, sebab: 'ditolak' | 'menyerah') {
    r.ditunggu = false
    const { tamu } = r
    if (tamu.ke === COBA_ULANG) {
      tamu.tunggu += t - tamu.mulai
      return selesai(tamu, sebab)
    }
    // Tanpa jeda: langsung menekan ulang. Dengan jeda: sekitar 1, 2, lalu 4 detik, dengan selisih acak.
    const u = untung(r, 2)
    const jeda = s.jeda ? 1000 * 2 ** tamu.ke * (0.5 + u) : 100 + 400 * u
    tamu.ke++
    nanti(Math.round(jeda), () => kirim(tamu))
  }

  function terima({ tamu, fase }: Permintaan) {
    tamu.tunggu += t - tamu.mulai
    if (fase === 'lihat') {
      if (tamu.membayar) nanti(tamu.pikir, () => mulaiFase(tamu, 'bayar'))
      else selesai(tamu, 'berhasil')
    } else if (tamu.tercatat) selesai(tamu, t <= d.lama + TENGGAT_PESANAN ? 'berhasil' : 'terlambat')
    else tamu.diterima = true
  }

  // Server

  function layani(r: Permintaan) {
    server++
    nanti(lamaAcak(d.olah, untung(r, 0)), () => (r.fase === 'lihat' ? bacaBarang(r) : catatPesanan(r)))
  }

  function balas(r: Permintaan) {
    server--
    if (antreServer.panjang > 0) layani(antreServer.keluar())
    if (!r.ditunggu) return
    r.ditunggu = false
    terima(r)
  }

  function bacaBarang(r: Permintaan) {
    const { barang } = r.tamu
    if (s.cache && segarSampai[barang]! > t) return balas(r)
    const bersama = s.cache && s.satuPengambil
    if (bersama) {
      const lain = penunggu.get(barang)
      if (lain) return void lain.push(r)
      penunggu.set(barang, [])
    }
    keDatabase(lamaAcak(d.baca, untung(r, 1)), () => {
      dibaca++
      segarSampai[barang] = t + d.umurCache
      const lain = bersama ? penunggu.get(barang)! : []
      penunggu.delete(barang)
      balas(r)
      lain.forEach(balas)
    })
  }

  function catatPesanan(r: Permintaan) {
    const { tamu } = r
    if (s.antrean) {
      if (!tamu.diantre) {
        tamu.diantre = true
        pesanan.masuk(tamu)
        catatDariAntrean()
      }
      return balas(r)
    }
    if (tamu.tercatat) return balas(r)
    keDatabase(lamaAcak(d.catat, untung(r, 1)), () => {
      tercatat(tamu)
      balas(r)
    })
  }

  function catatDariAntrean() {
    while (pencatat < d.pencatat && pesanan.panjang > 0) {
      const tamu = pesanan.keluar()
      pencatat++
      keDatabase(lamaAcak(d.catat, acak(benih, tamu.no, 5)), () => {
        pencatat--
        tercatat(tamu)
        if (tamu.diterima) selesai(tamu, t <= d.lama + TENGGAT_PESANAN ? 'berhasil' : 'terlambat')
        catatDariAntrean()
      })
    }
  }

  function tercatat(tamu: Tamu) {
    if (!tamu.tercatat) pesananTercatat++
    tamu.tercatat = true
  }

  // Database

  const terganggu = () => !!d.gangguan && t >= d.gangguan.mulai && t < d.gangguan.mulai + d.gangguan.lama

  function keDatabase(lama: number, selesaiKerja: () => void) {
    antreDatabase.masuk({ lama, selesai: selesaiKerja })
    jalankanDatabase()
  }

  function jalankanDatabase() {
    while (database < d.sambungan && antreDatabase.panjang > 0 && !terganggu()) {
      const kerja = antreDatabase.keluar()
      database++
      nanti(kerja.lama, () => {
        database--
        kerja.selesai()
        jalankanDatabase()
      })
    }
  }

  // Jalannya percobaan

  const kerumunan = buatKerumunan(d, benih)
  for (const p of kerumunan)
    kejadian.tambah(p.datang, () => {
      datang++
      mulaiFase({ ...p, fase: 'lihat', ke: 0, mulai: t, tunggu: 0, diantre: false, tercatat: false, diterima: false }, 'lihat')
    })
  if (d.gangguan) kejadian.tambah(d.gangguan.mulai + d.gangguan.lama, jalankanDatabase)

  const catatan: Potret[] = []
  const potret = (saat: number) =>
    catatan.push({
      t: saat,
      server,
      antreServer: antreServer.panjang,
      database,
      antreDatabase: antreDatabase.panjang,
      pesanan: pesanan.panjang,
      datang,
      ...akhir,
    })
  for (let b = kejadian.berikutnya; b !== undefined; b = kejadian.berikutnya) {
    while (catatan.length * JARAK_POTRET < b) potret(catatan.length * JARAK_POTRET)
    t = b
    kejadian.ambil()()
  }
  potret(catatan.length * JARAK_POTRET)

  lamaTunggu.sort((a, b) => a - b)
  const jumlah = kerumunan.length
  return {
    jumlah,
    akhir,
    persenBerhasil: jumlah ? (akhir.berhasil / jumlah) * 100 : 100,
    tunggu95: lamaTunggu[Math.ceil(jumlah * 0.95) - 1] ?? 0,
    rataTunggu: jumlah ? lamaTunggu.reduce((x, y) => x + y, 0) / jumlah : 0,
    pertamaPenuh: cariPenuh(catatan),
    dibaca,
    pesananTercatat,
    catatan,
  }
}

/** Antrean server juga terisi saat database macet, jadi yang disebut adalah yang penuh lebih dulu. */
function cariPenuh(catatan: Potret[]): Hasil['pertamaPenuh'] {
  let runServer = 0
  let runDatabase = 0
  for (const c of catatan) {
    runServer = c.antreServer > 0 ? runServer + 1 : 0
    runDatabase = c.antreDatabase > 0 ? runDatabase + 1 : 0
    const t = c.t - (POTRET_PENUH - 1) * JARAK_POTRET
    if (runDatabase === POTRET_PENUH) return { bagian: 'database', t }
    if (runServer === POTRET_PENUH) return { bagian: 'server', t }
  }
  return null
}
