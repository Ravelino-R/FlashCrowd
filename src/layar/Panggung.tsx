import { type PointerEvent, type Ref, useEffect, useImperativeHandle, useRef, useState } from 'react'
import type { Hasil, Susunan } from '../simulasi/toko'
import type { Tantangan } from '../tantangan/tantangan'
import { type Teks, isi } from '../teks/bahasa'
import { useGerakan } from './Gerakan'
import { buatGerak } from './gerak'
import { buatSuasana } from './suasana'

export type Pemutar = { maju(ke: number): void }

/**
 * Animasi satu percobaan. `diamPada` menunjukkan satu saat; null berarti waktunya dimajukan lewat `ref`.
 * Orang, kendaraan, dan cuaca terus bergerak di kedua keadaan, kecuali saat `beku` atau gerakan dimatikan.
 */
export function Panggung({ tantangan, susunan, hasil, teks, diamPada, beku = false, sepi = false, lulus = false, ref }: {
  tantangan: Tantangan
  susunan: Susunan
  hasil: Hasil
  teks: Teks
  diamPada: number | null
  beku?: boolean
  sepi?: boolean
  lulus?: boolean
  ref?: Ref<Pemutar>
}) {
  const { gerakan } = useGerakan()
  const kanvas = useRef<HTMLCanvasElement>(null)
  const gerak = useRef<ReturnType<typeof buatGerak>>(null)
  const [suasana] = useState(buatSuasana)
  const terakhir = useRef(0)
  const susunanLama = useRef<Susunan>(null)
  const [skala, setSkala] = useState(1)

  useImperativeHandle(ref, () => ({
    maju(ke) {
      terakhir.current = ke
      gerak.current?.maju(ke)
    },
  }), [])

  useEffect(() => {
    terakhir.current = 0
  }, [hasil])

  useEffect(() => {
    const k = kanvas.current!
    const g = k.getContext('2d')!
    // Hanya susunan yang diubah sebelum toko dibuka yang dianimasikan.
    let lama = sepi && gerakan && susunanLama.current !== susunan ? susunanLama.current : null
    susunanLama.current = susunan
    let batal = false
    function siapkan() {
      const { width: L, height: T } = k.getBoundingClientRect()
      if (batal || !L || !T) return
      const rapat = Math.min(devicePixelRatio, 2)
      k.width = Math.round(L * rapat)
      k.height = Math.round(T * rapat)
      g.setTransform(rapat, 0, 0, rapat, 0, 0)
      gerak.current = buatGerak(g, L, T, tantangan.dunia, susunan, hasil, teks, suasana, { lama, sepi })
      const pada = diamPada ?? terakhir.current
      gerak.current.diam(pada, lulus)
      k.dataset.waktu = String(pada)
      setSkala(gerak.current.skala)
    }
    const pengamat = new ResizeObserver(siapkan)
    pengamat.observe(k)
    void document.fonts.load('800 14px "Bricolage Grotesque Variable"').then(siapkan)
    return () => {
      batal = true
      lama = null
      pengamat.disconnect()
    }
  }, [tantangan, susunan, hasil, teks, diamPada, sepi, lulus, gerakan, suasana])

  useEffect(() => {
    if (!gerakan || beku) return
    let bingkai = 0
    let lalu = performance.now()
    let tampak = true
    const pengamat = new IntersectionObserver(([e]) => { tampak = e!.isIntersecting })
    pengamat.observe(kanvas.current!)
    function putar(kini: number) {
      bingkai = requestAnimationFrame(putar)
      // Layar 120 Hz ke atas tidak perlu digambar di tiap bingkai; ini menghemat baterai.
      if (kini - lalu < 10) return
      const dt = Math.max(0, Math.min(50, kini - lalu))
      lalu = kini
      if (tampak && !document.hidden) gerak.current?.hidup(dt)
    }
    bingkai = requestAnimationFrame(putar)
    return () => {
      cancelAnimationFrame(bingkai)
      pengamat.disconnect()
    }
  }, [gerakan, beku])

  const titik = (e: PointerEvent<HTMLCanvasElement>): [number, number] => {
    const { left, top } = e.currentTarget.getBoundingClientRect()
    return [e.clientX - left, e.clientY - top]
  }

  return (
    <div className="panggung">
      <canvas
        ref={kanvas}
        role="img"
        aria-label={teks.toko.animasi}
        onPointerMove={(e) => { e.currentTarget.style.cursor = gerak.current?.bisaDiklik(...titik(e)) ? 'pointer' : '' }}
        onClick={(e) => gerak.current?.klik(...titik(e as unknown as PointerEvent<HTMLCanvasElement>))}
      />
      {skala > 1 && <small>{isi(teks.toko.titik, { n: skala })}</small>}
    </div>
  )
}

/** Petunjuk dan tombol gerakan di bawah panggung. */
export function KakiPanggung({ teks }: { teks: Teks }) {
  const { gerakan, ganti } = useGerakan()
  return (
    <div className="kaki">
      <p>{teks.toko.petunjuk}</p>
      <button type="button" onClick={ganti}>{gerakan ? teks.umum.hentikan : teks.umum.nyalakan}</button>
    </div>
  )
}
