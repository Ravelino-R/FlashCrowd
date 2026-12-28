import { useEffect, useMemo, useRef, useState } from 'react'
import { jalankan } from '../simulasi/toko'
import { BENIH, TANTANGAN } from '../tantangan/tantangan'
import type { Teks } from '../teks/bahasa'
import { type Pemutar, Panggung } from './Panggung'

const [DARI, SAMPAI] = [17_000, 39_000]

/** Toko tumbang dalam beberapa detik, lalu berhenti pada saat terburuknya. */
export function Pembuka({ teks, lanjutan, mulai }: { teks: Teks; lanjutan: boolean; mulai: () => void }) {
  const t = TANTANGAN[0]!
  const hasil = useMemo(() => jalankan(t.dunia, t.awal, BENIH), [t])
  const pemutar = useRef<Pemutar>(null)
  const [selesai, setSelesai] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    if (selesai) return
    let bingkai = 0
    let lalu = performance.now()
    let jam = DARI
    function putar(kini: number) {
      const dt = document.hidden ? 0 : Math.max(0, Math.min(50, kini - lalu))
      lalu = kini
      jam += dt * 4.5
      if (jam >= SAMPAI) return setSelesai(true)
      if (dt > 0) pemutar.current?.maju(jam, dt)
      bingkai = requestAnimationFrame(putar)
    }
    bingkai = requestAnimationFrame(putar)
    return () => cancelAnimationFrame(bingkai)
  }, [selesai])

  return (
    <main className="pembuka">
      <div>
        <h1>{teks.pembuka.judul}</h1>
        <p>{teks.pembuka.isi}</p>
        <button type="button" className="utama" onClick={mulai}>{lanjutan ? teks.pembuka.teruskan : teks.pembuka.mulai}</button>
      </div>
      <Panggung ref={pemutar} tantangan={t} susunan={t.awal} hasil={hasil} teks={teks} diamPada={selesai ? SAMPAI : null} />
    </main>
  )
}
