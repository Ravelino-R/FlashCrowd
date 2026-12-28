import { type ReactNode, createContext, useContext, useEffect, useState } from 'react'

const KUNCI = 'flashcrowd:gerakan'

/** Pilihan pemain didahulukan; tanpa pilihan, mengikuti pengaturan perangkat. */
function awal(): boolean {
  try {
    const simpan = localStorage.getItem(KUNCI)
    if (simpan) return simpan === 'nyala'
  } catch {
    // Penyimpanan ditolak: ikuti perangkat.
  }
  return !matchMedia('(prefers-reduced-motion: reduce)').matches
}

const Konteks = createContext({ gerakan: true, ganti: () => {} })
export const useGerakan = () => useContext(Konteks)

export function PenyediaGerakan({ children }: { children: ReactNode }) {
  const [gerakan, setGerakan] = useState(awal)
  useEffect(() => {
    document.documentElement.dataset.gerakan = gerakan ? 'nyala' : 'mati'
  }, [gerakan])
  function ganti() {
    setGerakan(!gerakan)
    try {
      localStorage.setItem(KUNCI, gerakan ? 'mati' : 'nyala')
    } catch {
      // Pilihannya tetap berlaku selama halaman terbuka.
    }
  }
  return <Konteks value={{ gerakan, ganti }}>{children}</Konteks>
}
