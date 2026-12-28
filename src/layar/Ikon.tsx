const Garis = ({ d }: { d: string }) => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
)
export const Tambah = () => <Garis d="M3 8h10M8 3v10" />
export const Kurang = () => <Garis d="M3 8h10" />
export const Centang = () => <Garis d="M3 8.500l3.500 3.500L13 4.500" />
export const Gembok = () => <Garis d="M4 7.500h8v5.500H4zM5.500 7.500V5.500a2.500 2.500 0 0 1 5 0v2" />
