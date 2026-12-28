import { type Ref, useEffect, useImperativeHandle, useRef, useState } from 'react'
import type { Hasil, Susunan } from '../simulasi/toko'
import type { Tantangan } from '../tantangan/tantangan'
import { type Teks, isi } from '../teks/bahasa'
import { buatGerak } from './gerak'

export type Pemutar = { maju(ke: number, dt: number): void }

/** Animasi satu percobaan. `diamPada` menggambar satu saat; null berarti digerakkan lewat `ref`. */
export function Panggung({ tantangan, susunan, hasil, teks, diamPada, ref }: {
  tantangan: Tantangan
  susunan: Susunan
  hasil: Hasil
  teks: Teks
  diamPada: number | null
  ref?: Ref<Pemutar>
}) {
  const kanvas = useRef<HTMLCanvasElement>(null)
  const gerak = useRef<ReturnType<typeof buatGerak>>(null)
  const terakhir = useRef(0)
  const [skala, setSkala] = useState(1)

  useImperativeHandle(ref, () => ({
    maju(ke, dt) {
      terakhir.current = ke
      gerak.current?.maju(ke, dt)
    },
  }), [])

  useEffect(() => {
    terakhir.current = 0
  }, [hasil])

  useEffect(() => {
    const k = kanvas.current!
    const g = k.getContext('2d')!
    let batal = false
    function siapkan() {
      const { width: L, height: T } = k.getBoundingClientRect()
      if (batal || !L || !T) return
      const rapat = Math.min(devicePixelRatio, 2)
      k.width = Math.round(L * rapat)
      k.height = Math.round(T * rapat)
      g.setTransform(rapat, 0, 0, rapat, 0, 0)
      gerak.current = buatGerak(g, L, T, tantangan.dunia, susunan, hasil, teks)
      gerak.current.diam(diamPada ?? terakhir.current)
      setSkala(gerak.current.skala)
    }
    const pengamat = new ResizeObserver(siapkan)
    pengamat.observe(k)
    void document.fonts.load('800 14px "Bricolage Grotesque Variable"').then(siapkan)
    return () => {
      batal = true
      pengamat.disconnect()
    }
  }, [tantangan, susunan, hasil, teks, diamPada])

  return (
    <div className="panggung">
      <canvas ref={kanvas} role="img" aria-label={teks.toko.animasi} />
      {skala > 1 && <small>{isi(teks.toko.titik, { n: skala })}</small>}
    </div>
  )
}
