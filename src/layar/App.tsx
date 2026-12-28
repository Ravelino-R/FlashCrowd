import { useEffect, useRef, useState } from 'react'
import { type Kemajuan, catat, terbuka } from '../permainan/permainan'
import { baca, simpan } from '../permainan/simpanan'
import { type IdTantangan, TANTANGAN } from '../tantangan/tantangan'
import { type Bahasa, bahasaAwal, simpanBahasa, teks } from '../teks/bahasa'
import { Centang, Gembok } from './Ikon'
import { Hitungan, Rapor } from './Lembar'
import { Pembuka } from './Pembuka'
import { Tantangan } from './Tantangan'

type Layar = 'pembuka' | 'rapor' | IdTantangan

/** Tantangan pertama yang belum lulus, atau rapor kalau semuanya sudah. */
const berikut = (k: Kemajuan): Layar => TANTANGAN.find((t) => k.terbaik[t.id] === undefined)?.id ?? 'rapor'

export function App() {
  const [bahasa, setBahasa] = useState<Bahasa>(bahasaAwal)
  const [kemajuan, setKemajuan] = useState<Kemajuan>(baca)
  const [layar, setLayar] = useState<Layar>('pembuka')
  const [hitungan, setHitungan] = useState(false)
  const tombolHitungan = useRef<HTMLButtonElement>(null)
  const t = teks[bahasa]
  const tantangan = TANTANGAN.find((x) => x.id === layar)

  useEffect(() => {
    document.documentElement.lang = bahasa
    document.title = `Flash Crowd. ${t.umum.slogan}`
  }, [bahasa, t])

  function ke(l: Layar) {
    setLayar(l)
    setHitungan(false)
    scrollTo(0, 0)
  }
  function gantiBahasa() {
    const b = bahasa === 'id' ? 'en' : 'id'
    setBahasa(b)
    simpanBahasa(b)
  }
  function lulusDengan(id: IdTantangan, biaya: number) {
    const k = catat(kemajuan, id, biaya)
    setKemajuan(k)
    simpan(k)
  }

  return (
    <>
      <div className="atas">
        <button type="button" className="nama" onClick={() => ke('pembuka')}>Flash Crowd</button>
        {layar !== 'pembuka' && (
          <nav aria-label={t.umum.daftar}>
            {TANTANGAN.map(({ id }, i) => {
              const buka = terbuka(kemajuan, id)
              const judul = t.tantangan[id].judul
              return (
                <button key={id} type="button" disabled={!buka} aria-current={id === layar && !hitungan ? 'step' : undefined}
                  title={buka ? judul : t.toko.terkunci} aria-label={`${i + 1}. ${buka ? judul : t.toko.terkunci}`} onClick={() => ke(id)}>
                  {i + 1}{buka ? kemajuan.terbaik[id] !== undefined && <Centang /> : <Gembok />}
                </button>
              )
            })}
          </nav>
        )}
        <div className="tautan">
          <button type="button" ref={tombolHitungan} onClick={() => setHitungan(true)}>{t.hitungan.judul}</button>
          <button type="button" lang={bahasa === 'id' ? 'en' : 'id'} onClick={gantiBahasa}>{t.umum.bahasa}</button>
        </div>
      </div>
      {hitungan && <Hitungan teks={t} kembali={() => { setHitungan(false); tombolHitungan.current!.focus() }} />}
      {/* Disembunyikan, bukan dibuang, supaya percobaan yang sedang dikerjakan tidak hilang. */}
      <div hidden={hitungan}>
        {layar === 'pembuka' && <Pembuka teks={t} lanjutan={Object.keys(kemajuan.terbaik).length > 0} mulai={() => ke(berikut(kemajuan))} />}
        {layar === 'rapor' && <Rapor kemajuan={kemajuan} teks={t} pilih={ke} />}
        {tantangan && (
          <Tantangan key={tantangan.id} tantangan={tantangan} bahasa={bahasa} tertutup={hitungan} lulusDengan={(b) => lulusDengan(tantangan.id, b)}
            lanjut={() => ke(TANTANGAN[TANTANGAN.indexOf(tantangan) + 1]?.id ?? 'rapor')} />
        )}
      </div>
    </>
  )
}
