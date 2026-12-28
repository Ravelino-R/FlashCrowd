import { type PointerEvent, useEffect, useRef, useState } from 'react'
import type { Hasil } from '../simulasi/toko'
import { type Bahasa, angka, isi, teks } from '../teks/bahasa'
import { potretPada } from './gerak'

/** Laju per detik, dirata-ratakan dua detik supaya garisnya tidak bergerigi. */
const laju = (h: Hasil, bidang: 'berhasil' | 'datang', detik: number) =>
  Array.from({ length: detik + 1 }, (_, i) =>
    i === 0 ? 0 : (potretPada(h, i * 1000)[bidang] - potretPada(h, Math.max(0, i - 2) * 1000)[bidang]) / Math.min(i, 2))

export function Grafik({ hasil, sebelum, tutup, bahasa }: { hasil: Hasil; sebelum: Hasil | null; tutup: number; bahasa: Bahasa }) {
  const t = teks[bahasa].hasil
  const bingkai = useRef<HTMLDivElement>(null)
  const [L, setL] = useState(600)
  const [pilih, setPilih] = useState<number | null>(null)
  useEffect(() => {
    const o = new ResizeObserver(([e]) => setL(e!.contentRect.width))
    o.observe(bingkai.current!)
    return () => o.disconnect()
  }, [])

  const detik = Math.min(tutup / 1000 + 15, Math.ceil(Math.max(hasil.catatan.length, sebelum?.catatan.length ?? 0) / 10))
  const deret = [
    { nama: t.datang, jenis: 'datang', isi: laju(hasil, 'datang', detik) },
    ...(sebelum ? [{ nama: t.sebelum, jenis: 'sebelum', isi: laju(sebelum, 'berhasil', detik) }] : []),
    { nama: t.sekarang, jenis: 'sekarang', isi: laju(hasil, 'berhasil', detik) },
  ]
  const langkah = [10, 20, 25, 50, 100, 200].find((x) => Math.max(...deret.flatMap((d) => d.isi)) / x <= 4) ?? 500
  const puncak = Math.ceil(Math.max(...deret.flatMap((d) => d.isi)) / langkah) * langkah
  const T = 210
  const [kiri, atas, bawah] = [34, 10, 24]
  const x = (i: number) => kiri + (i / detik) * (L - kiri - 6)
  const y = (n: number) => atas + (1 - n / puncak) * (T - atas - bawah)
  const garis = (isi: number[]) => isi.map((n, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(n).toFixed(1)}`).join('')
  const n = (v: number) => angka(Math.round(v), bahasa)

  function sorot(e: PointerEvent<SVGSVGElement>) {
    const { left } = e.currentTarget.getBoundingClientRect()
    setPilih(Math.max(0, Math.min(detik, Math.round(((e.clientX - left - kiri) / (L - kiri - 6)) * detik))))
  }

  return (
    <figure className="grafik">
      <figcaption>{t.grafik}</figcaption>
      <ul className="legenda">{deret.map((d) => <li key={d.jenis} data-deret={d.jenis}>{d.nama}</li>)}</ul>
      <div ref={bingkai} className="bingkai">
        <svg width={L} height={T} role="img" aria-label={t.grafik} onPointerMove={sorot} onPointerDown={sorot} onPointerLeave={() => setPilih(null)}>
          {Array.from({ length: puncak / langkah + 1 }, (_, i) => i * langkah).map((v) => (
            <g key={v}><path className="kisi" d={`M${kiri} ${y(v)}H${L - 6}`} /><text x={kiri - 6} y={y(v) + 4} textAnchor="end">{v}</text></g>
          ))}
          {Array.from({ length: Math.floor(detik / 15) + 1 }, (_, i) => i * 15).map((v) => (
            <text key={v} x={x(v)} y={T - 5} textAnchor={v === detik ? 'end' : 'middle'}>{v}</text>
          ))}
          {deret.map((d) => d.jenis === 'datang'
            ? <path key={d.jenis} className="luas" d={`${garis(d.isi)}L${x(detik)} ${y(0)}L${x(0)} ${y(0)}Z`} />
            : <path key={d.jenis} className="garis" pathLength={1} data-deret={d.jenis} d={garis(d.isi)} />)}
          {pilih !== null && <>
            <path className="benang" d={`M${x(pilih)} ${atas}V${T - bawah}`} />
            {deret.map((d) => <circle key={d.jenis} data-deret={d.jenis} cx={x(pilih)} cy={y(d.isi[pilih]!)} r="4.5" />)}
          </>}
        </svg>
        {pilih !== null && (
          <div className="keterangan" style={x(pilih) > L / 2 ? { right: L - x(pilih) + 12 } : { left: x(pilih) + 12 }}>
            <b>{teks[bahasa].toko.detik}{bahasa === 'en' ? ' ' : ''}{pilih}</b>
            {deret.map((d) => <span key={d.jenis} data-deret={d.jenis}><strong>{isi(t.perDetik, { n: n(d.isi[pilih]!) })}</strong> {d.nama}</span>)}
          </div>
        )}
      </div>
      <details>
        <summary>{t.tabel}</summary>
        <table>
          <thead><tr><th scope="col">{teks[bahasa].toko.detik}</th>{deret.map((d) => <th scope="col" key={d.jenis}>{d.nama}</th>)}</tr></thead>
          <tbody>{Array.from({ length: Math.floor(detik / 5) + 1 }, (_, i) => i * 5).map((i) => (
            <tr key={i}><th scope="row">{i}</th>{deret.map((d) => <td key={d.jenis}>{n(d.isi[i]!)}</td>)}</tr>
          ))}</tbody>
        </table>
      </details>
    </figure>
  )
}
