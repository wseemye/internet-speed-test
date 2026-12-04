import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import 'allo-font/allo-friendly.css'
import './design/tokens.css'
import './App.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
