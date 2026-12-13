import { useCallback, useEffect, useRef, useState } from 'react';

// Reconocimiento de voz del propio navegador (gratis, sin servidor). Chrome en
// Android y Safari en iPhone lo traen; Firefox no. Solo funciona con HTTPS
// válido: por eso el acceso de fuera va por el certificado de Tailscale.
const Reconocimiento = typeof window !== 'undefined'
    ? (window.SpeechRecognition || window.webkitSpeechRecognition)
    : undefined;

const ERRORES = {
    'not-allowed': 'El navegador no tiene permiso para usar el micrófono. Actívalo en los ajustes del sitio.',
    'service-not-allowed': 'El navegador no tiene permiso para usar el micrófono. Actívalo en los ajustes del sitio.',
    'no-speech': 'No escuché nada. Toca el micrófono e intenta de nuevo.',
    'audio-capture': 'No se encontró un micrófono.',
    'network': 'El dictado necesita internet.',
};

export function useDictado({ alTerminar }) {
    const [escuchando, setEscuchando] = useState(false);
    const [parcial, setParcial] = useState('');
    const [error, setError] = useState('');
    const reconocimiento = useRef(null);
    const alTerminarRef = useRef(alTerminar);
    useEffect(() => { alTerminarRef.current = alTerminar; }, [alTerminar]);

    const detener = useCallback(() => reconocimiento.current?.stop(), []);

    const escuchar = useCallback(() => {
        if (!Reconocimiento) return;
        setError('');
        setParcial('');
        const r = new Reconocimiento();
        r.lang = 'es-MX';
        r.interimResults = true;
        r.continuous = false;
        let final = '';
        r.onresult = (evento) => {
            let provisional = '';
            for (const resultado of evento.results) {
                if (resultado.isFinal) final = resultado[0].transcript;
                else provisional += resultado[0].transcript;
            }
            setParcial(final || provisional);
        };
        r.onerror = (evento) => {
            if (evento.error !== 'aborted') setError(ERRORES[evento.error] ?? 'El dictado falló. Puedes escribir la orden.');
        };
        r.onend = () => {
            setEscuchando(false);
            setParcial('');
            reconocimiento.current = null;
            if (final.trim()) alTerminarRef.current(final.trim());
        };
        reconocimiento.current = r;
        setEscuchando(true);
        r.start();
    }, []);

    useEffect(() => () => reconocimiento.current?.abort(), []);

    return { disponible: !!Reconocimiento, escuchando, parcial, error, escuchar, detener };
}
