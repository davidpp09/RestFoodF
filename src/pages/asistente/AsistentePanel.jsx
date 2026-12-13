import { useEffect, useRef, useState } from 'react';
import { ArrowUp, Mic, Square, Volume2, VolumeX } from 'lucide-react';
import { useAsistente } from '@/hooks/useAsistente';
import { useDictado } from '@/hooks/useDictado';
import TarjetaAsistente from './TarjetaAsistente';
import { c, LETRA } from './estilo';

// Pantalla completa, sin el layout de RestFood: se comporta como cualquier chat
// de IA. Una columna centrada, la frase del usuario en burbuja, las respuestas
// como texto, y la caja redonda abajo con el micrófono y el envío adentro.

// Ejemplos que se ESCRIBEN en la caja al tocarlos, no se envían solos: cada
// envío cuesta una llamada al modelo y así nadie gasta por accidente.
const EJEMPLOS = [
    '¿Cómo vamos hoy?',
    '¿Cuánto vendimos el mes pasado?',
    '¿Qué es lo que menos se vende?',
    'Súbele 5 pesos a las comidas de 70',
    'Ya no hay pozole',
    '¿Qué mesas están abiertas?',
]

/** "Queda 97%": lo que queda del saldo, sin dinero. Con poco saldo solo se nota más, sin color. */
function Saldo({ saldo }) {
    const queda = saldo.porcentajeRestante;
    const alerta = saldo.nivel !== 'OK';
    return (
        <span className={`text-xs tabular-nums ${alerta ? `font-semibold ${c.texto}` : c.muyTenue}`}
            title={`Saldo del asistente: queda ${queda}%`} aria-label={`Saldo del asistente: queda ${queda} por ciento`}>
            Queda {queda}%
        </span>
    );
}

export default function AsistentePanel() {
    const asistente = useAsistente();
    const [texto, setTexto] = useState('');
    const dictado = useDictado({ alTerminar: (frase) => asistente.enviar(frase) });
    const lista = useRef(null);
    const caja = useRef(null);

    // La última frase del usuario sube al tope y su respuesta queda debajo: con
    // "bajar hasta el final", una propuesta larga escondía su propio inicio.
    useEffect(() => {
        const frases = lista.current?.querySelectorAll('[data-autor="usuario"]');
        frases?.[frases.length - 1]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, [asistente.entradas.length]);

    // La caja crece con el texto, hasta unas 5 líneas.
    useEffect(() => {
        const el = caja.current;
        if (!el) return;
        el.style.height = 'auto';
        el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
    }, [texto]);

    const enviar = () => {
        if (!texto.trim() || asistente.enviando) return;
        asistente.enviar(texto);
        setTexto('');
    };

    const vacia = asistente.entradas.length === 0;
    const ocupado = asistente.enviando || dictado.escuchando;

    return (
        <section className={`flex h-dvh flex-col ${c.fondo} ${c.texto}`} style={{ fontFamily: LETRA }}>
            <div className="flex h-12 shrink-0 items-center justify-between px-3">
                <button type="button" onClick={() => asistente.setVoz(!asistente.voz)}
                    className={`flex size-10 items-center justify-center rounded-full ${c.muyTenue} ${c.hover}`}
                    aria-pressed={asistente.voz} aria-label={asistente.voz ? 'Silenciar respuestas habladas' : 'Leer respuestas en voz alta'}>
                    {asistente.voz ? <Volume2 size={18} /> : <VolumeX size={18} />}
                </button>
                {asistente.saldo && <Saldo saldo={asistente.saldo} />}
            </div>

            <div className="flex-1 overflow-y-auto px-4">
                <div ref={lista} className={`mx-auto max-w-2xl ${vacia ? 'flex h-full flex-col justify-center' : 'space-y-7 py-4'}`}>
                    {vacia && (
                        <div className="pb-16 text-center">
                            <h1 className="text-[26px] font-medium tracking-tight">¿En qué te ayudo?</h1>
                            <div className="mt-6 flex flex-col items-center gap-2">
                                {EJEMPLOS.map(ejemplo => (
                                    <button key={ejemplo} type="button" onClick={() => { setTexto(ejemplo); caja.current?.focus(); }}
                                        className={`rounded-full border px-4 py-2 text-sm transition-colors ${c.borde} ${c.tenue} ${c.hover}`}>
                                        {ejemplo}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {asistente.entradas.map(entrada => entrada.autor === 'usuario' ? (
                        <p key={entrada.id} data-autor="usuario"
                            className={`ml-auto w-fit max-w-[85%] scroll-mt-4 rounded-3xl px-4 py-2.5 text-[16px] leading-7 ${c.burbuja}`}>
                            {entrada.texto}
                        </p>
                    ) : (
                        <div key={entrada.id} className="space-y-5">
                            {entrada.tarjetas.map((tarjeta, indice) => (
                                <TarjetaAsistente key={indice} tarjeta={tarjeta}
                                    onConfirmar={() => asistente.confirmar(entrada.id, indice, tarjeta.propuestaId)}
                                    onCancelar={() => asistente.cancelar(entrada.id, indice, tarjeta.propuestaId)}
                                    onElegir={(opcion) => asistente.elegir(entrada.id, indice, tarjeta, opcion)} />
                            ))}
                        </div>
                    ))}

                    {asistente.enviando && (
                        <div role="status" aria-label="Pensando" className="py-2">
                            <span className="block size-3 animate-pulse rounded-full bg-[#ececec]" />
                        </div>
                    )}
                </div>
            </div>

            <div className="shrink-0 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2">
                <div className="mx-auto max-w-2xl">
                    {(dictado.escuchando || dictado.error) && (
                        <p role={dictado.error ? 'alert' : 'status'} className={`mb-2 text-center text-sm ${c.tenue}`}>
                            {dictado.error || dictado.parcial || 'Te escucho…'}
                        </p>
                    )}
                    <form onSubmit={(e) => { e.preventDefault(); enviar(); }}
                        className={`flex items-end gap-1 rounded-[28px] border p-2 pl-4 ${c.borde} ${c.caja}`}>
                        <textarea ref={caja} rows={1} value={texto} maxLength={500}
                            onChange={e => setTexto(e.target.value)}
                            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviar(); } }}
                            placeholder="Pregunta lo que quieras"
                            aria-label="Orden para el asistente" disabled={ocupado}
                            className={`max-h-36 min-h-10 flex-1 resize-none bg-transparent py-2 text-base outline-none placeholder:text-[#737373] ${c.texto}`} />
                        {dictado.disponible && (
                            <button type="button" onClick={dictado.escuchando ? dictado.detener : dictado.escuchar}
                                disabled={asistente.enviando}
                                className={`flex size-10 shrink-0 items-center justify-center rounded-full transition-colors disabled:opacity-40 ${dictado.escuchando ? c.primario : `${c.tenue} ${c.hover}`}`}
                                aria-label={dictado.escuchando ? 'Dejar de escuchar' : 'Hablar'}>
                                {dictado.escuchando ? <Square size={14} fill="currentColor" /> : <Mic size={20} />}
                            </button>
                        )}
                        <button type="submit" disabled={ocupado || !texto.trim()} aria-label="Enviar"
                            className={`flex size-10 shrink-0 items-center justify-center rounded-full transition-opacity disabled:opacity-25 ${c.primario}`}>
                            <ArrowUp size={20} />
                        </button>
                    </form>
                    <p className={`mt-2 text-center text-[11px] ${c.muyTenue}`}>Nada cambia hasta que tocas Confirmar.</p>
                </div>
            </div>
        </section>
    );
}
