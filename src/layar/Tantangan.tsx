import { useEffect, useRef, useState } from 'react'
import { type Susunan, jalankan } from '../simulasi/toko'
import { biaya, lulus } from '../tantangan/nilai'
import { BENIH, type Bagian, HARGA, TANTANGAN, type Tantangan as DataTantangan } from '../tantangan/tantangan'
import { type Bahasa, angka, detik, isi, persen, teks } from '../teks/bahasa'
import { Gambar } from './Gambar'
import { Kurang, Tambah } from './Ikon'
import { Hasil, type Percobaan, tulisSusunan } from './Hasil'
import { useGerakan } from './Gerakan'
import { KakiPanggung, type Pemutar, Panggung } from './Panggung'
import { potretPada, saatTerpadat } from './gerak'

type Tahap = 'siap' | 'main' | 'jeda' | 'selesai'
/** Waktu virtual per waktu sungguhan: 60 detik flash sale diputar sekitar 20 detik. */
const LAJU = 3
const CEPAT = 4

export function Tantangan({ tantangan: t, bahasa, tertutup, lulusDengan, lanjut }: {
  tantangan: DataTantangan
  bahasa: Bahasa
  /** Halaman lain sedang menutupi permainan. */
  tertutup: boolean
  lulusDengan: (biaya: number) => void
  lanjut: () => void
}) {
  const x = teks[bahasa]
  const { gerakan } = useGerakan()
  const nomor = TANTANGAN.indexOf(t)
  const [susunan, setSusunan] = useState<Susunan>(t.awal)
  const [ini, setIni] = useState<Percobaan>(() => ({ susunan: t.awal, hasil: jalankan(t.dunia, t.awal, BENIH) }))
  const [sebelum, setSebelum] = useState<Percobaan | null>(null)
  const [tahap, setTahap] = useState<Tahap>('siap')
  const [cepat, setCepat] = useState(false)
  const [waktu, setWaktu] = useState(0)
  const jam = useRef(0)
  const pemutar = useRef<Pemutar>(null)
  const pemutarLama = useRef<Pemutar>(null)
  const judul = useRef<HTMLHeadingElement>(null)
  const arena = useRef<HTMLDivElement>(null)
  const tombolJeda = useRef<HTMLButtonElement>(null)

  useEffect(() => judul.current!.focus(), [])

  const berjalan = tahap === 'main' || tahap === 'jeda'
  const pakai = biaya(t, susunan)
  const lewat = pakai > t.anggaran
  const panjang = (Math.max(ini.hasil.catatan.length, sebelum?.hasil.catatan.length ?? 0) - 1) * 100

  function selesai(p: Percobaan) {
    setTahap('selesai')
    if (lulus(t, p.susunan, p.hasil)) lulusDengan(biaya(t, p.susunan))
  }

  function buka() {
    if (berjalan || lewat) return
    const baru = { susunan, hasil: jalankan(t.dunia, susunan, BENIH) }
    if (tahap === 'selesai') setSebelum(ini)
    setIni(baru)
    jam.current = 0
    setWaktu(0)
    if (!gerakan) return selesai(baru)
    setTahap('main')
  }

  function pasang(ubah: Partial<Susunan>) {
    setSusunan((s) => ({ ...s, ...ubah }))
  }

  useEffect(() => {
    if (!berjalan) return
    tombolJeda.current?.focus({ preventScroll: true })
    arena.current!.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [berjalan])

  useEffect(() => {
    if (berjalan && !gerakan) return selesai(ini) // gerakan dimatikan di tengah percobaan
    if (tahap !== 'main' || tertutup) return
    let bingkai = 0
    let lalu = performance.now()
    function putar(kini: number) {
      // Tab yang tersembunyi tidak memajukan waktu, dan jeda panjang tidak dilompati.
      const dt = document.hidden ? 0 : Math.max(0, Math.min(50, kini - lalu))
      lalu = kini
      jam.current += dt * LAJU * (cepat ? CEPAT : 1)
      if (jam.current >= panjang) return selesai(ini)
      if (dt > 0) {
        pemutar.current?.maju(jam.current)
        pemutarLama.current?.maju(jam.current)
        setWaktu(Math.floor(jam.current / 100) * 100)
      }
      bingkai = requestAnimationFrame(putar)
    }
    bingkai = requestAnimationFrame(putar)
    return () => cancelAnimationFrame(bingkai)
  }, [tahap, tertutup, cepat, panjang, ini, gerakan])

  const kini = potretPada(ini.hasil, tahap === 'selesai' ? Infinity : waktu)
  const gagal = kini.ditolak + kini.menyerah + kini.terlambat
  const tuntas = kini.berhasil + gagal
  const berdua = sebelum && tahap !== 'siap'
  const panggung = (p: Percobaan, ref: typeof pemutar, nama: string) => {
    const padat = saatTerpadat(p.hasil)
    return (
      <figure className="percobaan">
        {berdua && <figcaption><b>{nama}</b> {tulisSusunan(p.susunan, x)}</figcaption>}
        <Panggung ref={ref} tantangan={t} susunan={p.susunan} hasil={p.hasil} teks={x} diamPada={tahap === 'selesai' ? padat : null}
          beku={tahap === 'jeda' || tertutup} sepi={tahap === 'siap'} lulus={tahap === 'selesai' && lulus(t, p.susunan, p.hasil)} />
        {tahap === 'selesai' && <p className="puncak">{isi(x.toko.puncak, { detik: Math.round(padat / 1000) })}</p>}
      </figure>
    )
  }

  // Sebelum toko dibuka, panggung menunjukkan susunan yang sedang dipasang.
  const tampil = tahap === 'siap' ? { susunan, hasil: ini.hasil } : ini

  return (
    <main className="tantangan">
      <header className="cerita">
        <div>
          <p>{isi(x.toko.nomor, { n: nomor + 1, semua: TANTANGAN.length })}</p>
          <h1 ref={judul} tabIndex={-1}>{x.tantangan[t.id].judul}</h1>
        </div>
        <p>{x.tantangan[t.id].cerita}</p>
      </header>

      <div ref={arena} className="arena" data-berdua={!!berdua}>
        {berdua && panggung(sebelum, pemutarLama, x.hasil.sebelum)}
        {panggung(tampil, pemutar, x.hasil.sekarang)}
      </div>
      <KakiPanggung teks={x} />

      <div className="papan">
        <dl>
          <div><dt>{x.akhir.berhasil}</dt><dd className="baik">{tuntas ? persen((kini.berhasil / tuntas) * 100, bahasa) : '–'}</dd></div>
          <div><dt>{x.toko.gagal}</dt><dd className="buruk">{angka(gagal, bahasa)}</dd></div>
          <div><dt>{x.toko.detik}</dt><dd data-angka="detik">{Math.round((tahap === 'selesai' ? t.dunia.lama : Math.min(waktu, t.dunia.lama)) / 1000)}</dd></div>
        </dl>
        {berjalan && (
          <div className="kendali">
            <button type="button" ref={tombolJeda} onClick={() => setTahap(tahap === 'main' ? 'jeda' : 'main')}>{tahap === 'main' ? x.toko.jeda : x.toko.putar}</button>
            <button type="button" aria-pressed={cepat} onClick={() => setCepat(!cepat)}>{x.toko.cepat}</button>
            <button type="button" onClick={() => selesai(ini)}>{x.toko.lewati}</button>
          </div>
        )}
      </div>

      {tahap === 'selesai' && (
        <Hasil tantangan={t} ini={ini} sebelum={sebelum} bahasa={bahasa} akhir={nomor === TANTANGAN.length - 1} lanjut={lanjut} />
      )}

      <section className="alat">
        <p className="target">{isi(x.toko.target, { persen: persen(t.target.berhasil, bahasa), detik: detik(t.target.tunggu, bahasa) })}</p>
        <ul>
          {(Object.keys(HARGA) as Bagian[]).filter((b) => t.terbuka.includes(b) || (b !== 'server' && t.awal[b])).map((b) => (
            <li key={b} data-bagian={b}>
              <Gambar bagian={b} terpasang={b === 'server' ? susunan.server > t.awal.server : susunan[b]} />
              <div>
                <h2>{x.bagian[b].nama}</h2>
                <p>{x.bagian[b].manfaat} {x.bagian[b].akibat}</p>
              </div>
              {b === 'server' ? (
                <div className="langkah">
                  <button type="button" aria-label={x.toko.kurangServer} disabled={berjalan || susunan.server <= t.awal.server} onClick={() => pasang({ server: susunan.server - 1 })}><Kurang /></button>
                  <output key={susunan.server}>{susunan.server}</output>
                  <button type="button" aria-label={x.toko.tambahServer} disabled={berjalan || susunan.server >= t.maksServer} onClick={() => pasang({ server: susunan.server + 1 })}><Tambah /></button>
                </div>
              ) : t.awal[b] ? <small>{x.toko.bawaan}</small> : (
                <button type="button" aria-label={`${susunan[b] ? x.toko.lepas : x.toko.pasang} ${x.bagian[b].nama.toLowerCase()}`} disabled={berjalan} onClick={() => pasang({ [b]: !susunan[b] })}>
                  {susunan[b] ? x.toko.lepas : x.toko.pasang}
                </button>
              )}
              {t.terbuka.includes(b) && <small className="harga">{isi(x.toko.harga, { n: HARGA[b] })}</small>}
            </li>
          ))}
        </ul>
        <div className="buka">
          <p role="status">{isi(x.toko.anggaran, { pakai, semua: t.anggaran })}{lewat && <strong>{x.toko.lewat}</strong>}</p>
          <button type="button" className="utama" disabled={berjalan || lewat} onClick={buka}>{x.toko.buka}</button>
        </div>
      </section>
    </main>
  )
}
