import React from 'react'
import ReactDOM from 'react-dom/client'
import '@shehandon/vcs-ui/style.css'
import './styles/theme.css'
import './styles/global.css'
import App from './App'
import { applyBrandTheme } from './styles/applyBrandTheme'

applyBrandTheme()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
