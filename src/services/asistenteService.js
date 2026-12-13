import api from '../api/axiosConfig';

// Rutas bajo /asistente/... (con barra): Caddy las manda al backend. La página
// del frontend es /asistente a secas, así que no chocan.
export const asistenteService = {
    mensaje: async (texto) => (await api.post('/asistente/mensaje', { texto })).data,
    confirmar: async (id) => (await api.post(`/asistente/propuestas/${encodeURIComponent(id)}/confirmar`)).data,
    cancelar: async (id) => { await api.delete(`/asistente/propuestas/${encodeURIComponent(id)}`); },
    saldo: async (signal) => (await api.get('/asistente/saldo', { signal })).data,
};
