import '@fontsource-variable/bricolage-grotesque'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './gaya.css'
import { App } from './layar/App'

createRoot(document.getElementById('akar')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
