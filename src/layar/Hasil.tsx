import { useEffect, useRef } from 'react'
import type { Hasil as HasilSimulasi, Susunan } from '../simulasi/toko'
import { biaya, lulus } from '../tantangan/nilai'
import type { Bagian, Tantangan } from '../tantangan/tantangan'
import { type Bahasa, type Teks, angka, detik, isi, persen, teks } from '../teks/bahasa'
import { Grafik } from './Grafik'

export type Percobaan = { susunan: Susunan; hasil: HasilSimulasi }

export const tulisSusunan = (s: Susunan, t: Teks): string => [
  s.server === 1 ? t.hasil.satuServer : isi(t.hasil.jumlahServer, { n: s.server }),
  ...(['cache', 'satuPengambil', 'antrean', 'jeda', 'batas'] satisfies Bagian[]).filter((b) => s[b]).map((b) => t.bagian[b].nama.toLowerCase()),
].join(', ')

export function Hasil({ tantangan, ini, sebelum, bahasa, akhir, lanjut }: {
  tantangan: Tantangan
  ini: Percobaan
  sebelum: Percobaan | null
  bahasa: Bahasa
  akhir: boolean
  lanjut: () => void
}) {
  const t = teks[bahasa]
  const { target } = tantangan
  const { hasil, susunan } = ini
  const judul = useRef<HTMLHeadingElement>(null)
  useEffect(() => judul.current!.focus(), [ini])
  const ok = lulus(tantangan, susunan, hasil)
  const b = biaya(tantangan, susunan)
  const penuh = hasil.pertamaPenuh
  const kolom = sebelum ? [sebelum, ini] : [ini]
  const baris: [string, (p: Percobaan) => string][] = [
    [t.akhir.berhasil, (p) => persen(p.hasil.persenBerhasil, bahasa)],
    [t.akhir.tunggu, (p) => detik(p.hasil.tunggu95, bahasa)],
    [t.akhir.ditolak, (p) => angka(p.hasil.akhir.ditolak, bahasa)],
    [t.akhir.menyerah, (p) => angka(p.hasil.akhir.menyerah, bahasa)],
    ...(susunan.antrean || sebelum?.susunan.antrean
      ? [[t.akhir.terlambat, (p) => angka(p.hasil.akhir.terlambat, bahasa)] satisfies [string, (p: Percobaan) => string]] : []),
    [t.akhir.biaya, (p) => angka(biaya(tantangan, p.susunan), bahasa)],
  ]

  return (
    <section className="hasil" data-lulus={ok}>
      {ok && (
        <div className="konfeti" aria-hidden="true" key={ini.hasil.jumlah + tulisSusunan(susunan, t)}>
          {Array.from({ length: 36 }, (_, i) => (
            <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${((i * 53) % 90) / 100}s`, animationDuration: `${1.8 + ((i * 29) % 12) / 10}s` }} />
          ))}
        </div>
      )}
      <div className="putusan">
        <h2 ref={judul} tabIndex={-1}>{ok ? t.hasil.lulus : t.hasil.gagal}</h2>
        {ok ? <>
          <p>{b === tantangan.hemat ? <strong className="lencana">{t.hasil.hemat}</strong> : isi(t.hasil.adaLebihMurah, { biaya: b })}</p>
          <h3>{t.hasil.pelajaran}</h3>
          <p>{t.tantangan[tantangan.id].pelajaran}</p>
          <h3>{t.hasil.istilah}</h3>
          <p>{t.tantangan[tantangan.id].istilah}</p>
          <button type="button" className="utama" onClick={lanjut}>{akhir ? t.hasil.rapor : t.hasil.berikutnya}</button>
        </> : <>
          {hasil.persenBerhasil < target.berhasil &&
            <p>{isi(t.hasil.kurangBerhasil, { persen: persen(hasil.persenBerhasil, bahasa), target: persen(target.berhasil, bahasa) })}</p>}
          {hasil.tunggu95 > target.tunggu &&
            <p>{isi(t.hasil.terlaluLama, { detik: detik(hasil.tunggu95, bahasa), target: detik(target.tunggu, bahasa) })}</p>}
          <p>{penuh
            ? isi(penuh.bagian === 'server' ? t.hasil.penuhServer : t.hasil.penuhDatabase, { detik: Math.round(penuh.t / 1000) })
            : t.hasil.tidakPenuh}</p>
        </>}
        <div className="gulir">
          <table>
            {sebelum && <caption>{t.hasil.banding}</caption>}
            <thead><tr><td />{kolom.map((p) => (
              <th scope="col" key={p === ini ? 'ini' : 'lalu'}>{p === ini ? t.hasil.sekarang : t.hasil.sebelum}<small>{tulisSusunan(p.susunan, t)}</small></th>
            ))}</tr></thead>
            <tbody>{baris.map(([nama, nilai]) => (
              <tr key={nama}><th scope="row">{nama}</th>{kolom.map((p) => <td key={p === ini ? 'ini' : 'lalu'}>{nilai(p)}</td>)}</tr>
            ))}</tbody>
          </table>
        </div>
      </div>
      <Grafik hasil={hasil} sebelum={sebelum?.hasil ?? null} tutup={tantangan.dunia.lama} bahasa={bahasa} />
    </section>
  )
}
