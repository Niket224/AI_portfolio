import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { getInitialTheme } from './hooks/useTheme'
import './index.css'
import App from './App'

document.documentElement.dataset.theme = getInitialTheme()

const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error('Root element was not found in the HTML document.')
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
