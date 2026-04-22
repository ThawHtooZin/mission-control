import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { DbProvider } from './context/DbProvider.tsx'
import { LayoutModeProvider } from './context/LayoutModeProvider.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DbProvider>
      <LayoutModeProvider>
        <App />
      </LayoutModeProvider>
    </DbProvider>
  </StrictMode>,
)
