import React from 'react';
import ReactDOM from 'react-dom/client';
import axios from 'axios';
import App from './App';
import './index.css';

// Support external backend URL if frontend is hosted separately
const metaEnv = (import.meta as any).env || {};
const apiUrl = metaEnv.VITE_API_URL || metaEnv.VITE_BACKEND_URL;
if (apiUrl) {
  axios.defaults.baseURL = apiUrl.replace(/\/+$/, '');
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
