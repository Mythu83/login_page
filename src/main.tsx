  import React from 'react'
  import ReactDOM from 'react-dom/client'
  import App from './App'
  import './index.css'
  import StarryBackground from './StarryBackground'

  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <StarryBackground />
      <App />
    </React.StrictMode>,
  )
