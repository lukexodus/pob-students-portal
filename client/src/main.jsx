import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

import { UserProvider } from "./components/contexts/UserContext";
import { MapProvider } from './components/contexts/MapContext';
import { ToastProvider } from './components/contexts/ToastContext';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <UserProvider>
    <MapProvider>
    <ToastProvider>
    <App />
    </ToastProvider>
    </MapProvider>
    </UserProvider>
  </React.StrictMode>,
)
