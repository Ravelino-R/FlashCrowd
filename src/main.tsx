import '@fontsource-variable/bricolage-grotesque'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './gaya.css'
import { App } from './layar/App'
import { PenyediaGerakan } from './layar/Gerakan'

createRoot(document.getElementById('akar')!).render(
  <StrictMode>
    <PenyediaGerakan>
      <App />
    </PenyediaGerakan>
  </StrictMode>,
)
