import { useEffect, useRef } from 'react'
import { type Kemajuan, hemat } from '../permainan/permainan'
import { COBA_ULANG } from '../simulasi/toko'
import { type IdTantangan, TANTANGAN } from '../tantangan/tantangan'
import { type Teks, isi } from '../teks/bahasa'

const KODE = 'https://github.com/Ravelino-R/FlashCrowd'

function Judul({ children }: { children: string }) {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => ref.current!.focus(), [])
  return <h1 ref={ref} tabIndex={-1}>{children}</h1>
}

export function Rapor({ kemajuan, teks: t, pilih }: { kemajuan: Kemajuan; teks: Teks; pilih: (id: IdTantangan) => void }) {
  const tuntas = TANTANGAN.filter((x) => kemajuan.terbaik[x.id] !== undefined)
  return (
    <main className="lembar">
      <Judul>{t.rapor.judul}</Judul>
      <p>{tuntas.length === TANTANGAN.length ? t.rapor.selesai : isi(t.rapor.belum, { n: tuntas.length, semua: TANTANGAN.length })}</p>
      <ol className="rapor">
        {tuntas.map(({ id }) => (
          <li key={id}>
            <div>
              <h2>{t.tantangan[id].judul}</h2>
              <p className="istilah">{t.tantangan[id].istilah}</p>
              <p>{t.tantangan[id].pelajaran}</p>
            </div>
            <div className="nilai">
              <p>{isi(t.rapor.biaya, { n: kemajuan.terbaik[id]! })}</p>
              {hemat(kemajuan, id) && <strong className="lencana">{t.hasil.hemat}</strong>}
              <button type="button" onClick={() => pilih(id)} aria-label={`${t.rapor.ulangi}: ${t.tantangan[id].judul}`}>{t.rapor.ulangi}</button>
            </div>
          </li>
        ))}
      </ol>
    </main>
  )
}

export function Hitungan({ teks: t, kembali }: { teks: Teks; kembali: () => void }) {
  const h = t.hitungan
  return (
    <main className="lembar">
      <Judul>{h.judul}</Judul>
      <p><strong>{h.model}</strong></p>
      <p>{isi(h.pembeli, { ulang: COBA_ULANG })}</p>
      <p>{h.sama}</p>
      <p>{h.tinggal}</p>
      <p>{h.teori}</p>
      <p>{h.batas}</p>
      <p>{h.gambar}</p>
      <p><a href={KODE}>{h.kode}</a></p>
      <button type="button" className="utama" onClick={kembali}>{t.umum.kembali}</button>
    </main>
  )
}
