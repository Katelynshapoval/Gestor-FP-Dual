// Public address of the portal (APP_URL), for the links in emails. Required in
// production (index.js refuses to start without it); in development it
// defaults to the Vite dev server.
const DESARROLLO = 'http://localhost:3000';

function appUrl() {
  const url = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (url) return url;
  return process.env.NODE_ENV === 'production' ? null : DESARROLLO;
}

function assertAppUrl() {
  if (process.env.NODE_ENV !== 'production') return;
  const url = (process.env.APP_URL || '').trim();
  if (!/^https?:\/\/\S+$/.test(url)) {
    throw new Error('APP_URL es obligatoria en producción (por ejemplo https://dual.example.org): los correos enlazan al portal con ella.');
  }
}

module.exports = { appUrl, assertAppUrl };
