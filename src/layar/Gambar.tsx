import type { ReactNode } from 'react'
import type { Bagian } from '../tantangan/tantangan'

// Gambar kecil tiap perbaikan, sama dengan bentuknya di jalan. Bergerak saat disorot atau baru dipasang.
const ISI: Record<Bagian, ReactNode> = {
  server: <>
    <path fill="#fff6df" d="M8 14h40v34H8z" /><path fill="#0c2340" d="M8 10h40v9H8z" />
    <g className="g-tenda">{[0, 1, 2, 3].map((i) => <path key={i} fill={i % 2 ? '#fff' : '#e5383b'} d={`M${8 + i * 10} 19h10v5a5 5 0 0 1-10 0z`} />)}</g>
    <g className="g-orang"><circle cx="28" cy="35" r="4" fill="#c98a5e" /><path fill="#1d4f91" d="M23 48v-5a5 5 0 0 1 10 0v5z" /></g>
  </>,
  cache: <>
    <rect x="9" y="10" width="38" height="38" rx="4" fill="#0b7a5b" />
    {[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} className="g-kotak" style={{ animationDelay: `${i * 0.12}s` }} x={14 + (i % 3) * 10} y={18 + Math.floor(i / 3) * 13} width="8" height="9" rx="1" fill="#7ae0c3" />)}
  </>,
  satuPengambil: <>
    <path fill="#ffb703" d="M34 18h16v30H34z" /><path fill="#0c2340" d="M32 18l10-9 10 9z" /><path fill="#c81d25" d="M38 34h8v14h-8z" />
    <g className="g-jalan"><circle cx="14" cy="28" r="5" fill="#f2c29b" /><path fill="#ff8fb1" d="M8 48v-8a6 6 0 0 1 12 0v8z" /><path fill="#c56a2b" d="M19 36h9v8h-9z" /></g>
  </>,
  antrean: <>
    <path fill="#12355b" d="M6 42h44v6H6z" />
    <g className="g-geser">{[8, 22, 36].map((x) => <g key={x}><path fill="#fff6df" d={`M${x} 26h12v16h-12z`} /><path stroke="#46586e" strokeWidth="1.5" d={`M${x + 3} 31h6M${x + 3} 35h6`} /></g>)}</g>
  </>,
  jeda: <>
    <circle cx="28" cy="29" r="18" fill="#fff" stroke="#0c2340" strokeWidth="4" />
    <path className="g-jarum" stroke="#c81d25" strokeWidth="3" strokeLinecap="round" d="M28 29V17" /><path stroke="#0c2340" strokeWidth="3" strokeLinecap="round" d="M28 29l7 5" />
  </>,
  batas: <>
    <path className="g-tali" fill="none" stroke="#ffd23f" strokeWidth="4" d="M12 20q16 18 32 0" />
    {[12, 44].map((x) => <g key={x}><path fill="#e0242b" d={`M${x - 3} 14h6v34h-6z`} /><circle cx={x} cy="12" r="5" fill="#e0242b" /></g>)}
  </>,
}

export const Gambar = ({ bagian, terpasang }: { bagian: Bagian; terpasang: boolean }) => (
  <svg className="gambar" data-terpasang={terpasang} viewBox="0 0 56 56" width="56" height="56" aria-hidden="true">{ISI[bagian]}</svg>
)
