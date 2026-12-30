// Vercel Serverless Function única da API. Todas as rotas /api/* são
// reescritas para cá pelo vercel.json (ex.: /api/Usuario/login).
import handler from './_lib/app.js';

export default handler;
