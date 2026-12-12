import { useCallback, useEffect, useRef, useState } from 'react';
import { asistenteService } from '../services/asistenteService';

const CLAVE_VOZ = 'rf-asistente-voz';

function leerPreferenciaVoz() {
    try { return localStorage.getItem(CLAVE_VOZ) !== 'no'; } catch { return true; }
}

const mensajeDe = (error, porDefecto) => error.response?.data?.mensaje ?? porDefecto;

let siguienteId = 1;

/**
 * Estado de la conversación con el asistente. Las tarjetas vienen del backend
 * tal cual: aquí no se calcula ni un precio.
 */
export function useAsistente() {
    const [entradas, setEntradas] = useState([]);
    const [saldo, setSaldo] = useState(null);
    const [enviando, setEnviando] = useState(false);
    const [voz, setVozEstado] = useState(leerPreferenciaVoz);
    const vozRef = useRef(voz);

    const hablar = useCallback((texto) => {
        if (!vozRef.current || !texto || typeof window === 'undefined' || !window.speechSynthesis) return;
        window.speechSynthesis.cancel();
        const frase = new SpeechSynthesisUtterance(texto);
        frase.lang = 'es-MX';
        window.speechSynthesis.speak(frase);
    }, []);

    const setVoz = useCallback((valor) => {
        vozRef.current = valor;
        setVozEstado(valor);
        if (!valor) window.speechSynthesis?.cancel();
        try { localStorage.setItem(CLAVE_VOZ, valor ? 'si' : 'no'); } catch { /* sin almacenamiento: no pasa nada */ }
    }, []);

    useEffect(() => {
        const control = new AbortController();
        asistenteService.saldo(control.signal).then(setSaldo).catch(() => { /* la barra se queda oculta */ });
        return () => control.abort();
    }, []);

    const agregar = (entrada) => setEntradas(previas => [...previas, { id: siguienteId++, ...entrada }]);

    const actualizarTarjeta = useCallback((idEntrada, indice, cambios) => {
        setEntradas(previas => previas.map(e => e.id !== idEntrada ? e : {
            ...e, tarjetas: e.tarjetas.map((t, i) => i === indice ? { ...t, ...cambios } : t),
        }));
    }, []);

    const enviar = useCallback(async (texto) => {
        const limpio = texto.trim();
        if (!limpio || enviando) return;
        agregar({ autor: 'usuario', texto: limpio });
        setEnviando(true);
        try {
            const respuesta = await asistenteService.mensaje(limpio);
            agregar({ autor: 'asistente', tarjetas: respuesta.tarjetas.map(t => ({ ...t, estado: 'pendiente' })) });
            if (respuesta.saldo) setSaldo(respuesta.saldo);
            hablar(respuesta.tarjetas.map(t => t.paraVoz).filter(Boolean).join(' '));
        } catch (error) {
            const mensaje = mensajeDe(error, 'No se pudo hablar con el asistente. Revisa la conexión.');
            agregar({ autor: 'asistente', tarjetas: [{ tipo: 'ERROR', titulo: 'No se pudo', mensaje, estado: 'pendiente' }] });
            hablar(mensaje);
        } finally {
            setEnviando(false);
        }
    }, [enviando, hablar]);

    /** Confirmar no pasa por la IA: es una llamada directa al backend. */
    const confirmar = useCallback(async (idEntrada, indice, propuestaId) => {
        actualizarTarjeta(idEntrada, indice, { estado: 'enviando' });
        try {
            const hecho = await asistenteService.confirmar(propuestaId);
            actualizarTarjeta(idEntrada, indice, { estado: 'confirmada', resultado: hecho.mensaje });
            hablar(hecho.paraVoz);
        } catch (error) {
            const mensaje = mensajeDe(error, 'No se pudo confirmar.');
            actualizarTarjeta(idEntrada, indice, { estado: 'fallida', resultado: mensaje });
            hablar(mensaje);
        }
    }, [actualizarTarjeta, hablar]);

    const cancelar = useCallback(async (idEntrada, indice, propuestaId) => {
        actualizarTarjeta(idEntrada, indice, { estado: 'cancelada', resultado: 'Cancelada: no se cambió nada.' });
        try { await asistenteService.cancelar(propuestaId); } catch { /* si falla, la propuesta caduca sola */ }
    }, [actualizarTarjeta]);

    /** "¿Cuál?": la opción elegida pasa a ser la tarjeta; las demás se descartan en el backend. */
    const elegir = useCallback((idEntrada, indice, tarjeta, opcion) => {
        tarjeta.opciones
            .filter(o => o !== opcion)
            .forEach(o => asistenteService.cancelar(o.propuesta.propuestaId).catch(() => {}));
        actualizarTarjeta(idEntrada, indice, { ...opcion.propuesta, opciones: undefined, estado: 'pendiente' });
        hablar(opcion.propuesta.paraVoz);
    }, [actualizarTarjeta, hablar]);

    return { entradas, saldo, enviando, voz, setVoz, enviar, confirmar, cancelar, elegir };
}
