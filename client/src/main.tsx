import React from 'react';
import ReactDOM from 'react-dom/client';
import axios from 'axios';
import App from './App';
import './index.css';

// Support external backend URL if frontend is hosted separately (e.g. Cloudflare Pages)
const metaEnv = (import.meta as any).env || {};
let apiUrl = metaEnv.VITE_API_URL || metaEnv.VITE_BACKEND_URL;

if (!apiUrl && typeof window !== 'undefined' && window.location.hostname.includes('pages.dev')) {
  apiUrl = 'https://aguatech-flowerp-production.up.railway.app';
}

if (apiUrl) {
  const normalized = apiUrl.startsWith('http://') || apiUrl.startsWith('https://') 
    ? apiUrl 
    : `https://${apiUrl}`;
  axios.defaults.baseURL = normalized.replace(/\/+$/, '');
  console.log('🔗 Connected to FlowERP Production Backend:', axios.defaults.baseURL);
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
