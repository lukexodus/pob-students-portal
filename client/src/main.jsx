import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

import { UserProvider } from "./components/contexts/UserContext";
import { MapProvider } from './components/contexts/MapContext';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <UserProvider>
    <MapProvider>
    <App />
    </MapProvider>
    </UserProvider>
  </React.StrictMode>,
)
