import axios from 'axios';

// Em produção (Vercel) a API é same-origin em /api (Serverless Functions).
// VITE_API_URL só é necessário para apontar para outro backend em dev.
const baseURL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

export default axios.create({ baseURL });
