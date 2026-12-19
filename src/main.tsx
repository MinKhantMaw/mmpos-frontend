import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import '@/lib/i18n'
import { TooltipProvider } from '@/components/ui/tooltip'
import App from '@/App'

document.documentElement.classList.toggle('dark', localStorage.getItem('orbit.theme') === 'dark')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <TooltipProvider delayDuration={300}>
      <App />
    </TooltipProvider>
  </StrictMode>,
)
