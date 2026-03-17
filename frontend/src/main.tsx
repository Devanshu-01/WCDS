import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'

// Global base styles
const style = document.createElement('style')
style.textContent = `
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #0a0f1e; color: #f1f5f9; font-family: 'Segoe UI', sans-serif; }
  input, select, textarea, button { font-family: inherit; }
  a { color: inherit; }
`
document.head.appendChild(style)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
)
