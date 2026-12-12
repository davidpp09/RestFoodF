import { useEffect, useRef, useState } from 'react';
import { ArrowUp, Mic, Square, Volume2, VolumeX } from 'lucide-react';
import { useAsistente } from '@/hooks/useAsistente';
import { useDictado } from '@/hooks/useDictado';
import TarjetaAsistente, { BarraSaldo } from './TarjetaAsistente';

// Estilo de chat sobrio: una columna centrada, la frase del usuario en una
// burbuja gris, las respuestas como texto y la caja de escritura redonda con
// el micrófono y el envío adentro.

// Ejemplos que se ESCRIBEN en la caja al tocarlos, no se envían solos: cada
// envío cuesta una llamada al modelo y así nadie gasta por accidente.
const EJEMPLOS = [
    '¿Cuánto cuesta el pozole?',
    'Súbele 5 pesos a las comidas de 70',
    'Baja la milanesa a 90 y el agua a 22',
    '¿Cuánto saldo queda?',
];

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
        <section className="flex h-full flex-col bg-rf-bg">
            <div className="flex items-center justify-end gap-1 px-4 pt-2">
                {asistente.saldo && <BarraSaldo porcentaje={asistente.saldo.porcentajeRestante} nivel={asistente.saldo.nivel} />}
                <button type="button" onClick={() => asistente.setVoz(!asistente.voz)}
                    className="ml-2 flex size-10 items-center justify-center rounded-lg text-rf-text-3 hover:bg-rf-surface-2 hover:text-rf-text"
                    aria-pressed={asistente.voz} aria-label={asistente.voz ? 'Silenciar respuestas habladas' : 'Leer respuestas en voz alta'}
                    title={asistente.voz ? 'Respuestas en voz: sí' : 'Respuestas en voz: no'}>
                    {asistente.voz ? <Volume2 size={18} /> : <VolumeX size={18} />}
                </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4">
                <div ref={lista} className={`mx-auto max-w-2xl ${vacia ? 'flex h-full flex-col justify-center' : 'space-y-6 py-4'}`}>
                    {vacia && (
                        <div className="pb-10 text-center">
                            <h2 className="text-2xl font-medium tracking-tight text-rf-text">¿Qué hacemos con la carta?</h2>
                            <p className="mx-auto mt-2 max-w-sm text-sm text-rf-text-3">Consulta o cambia precios hablando. Nada se aplica hasta que confirmas.</p>
                            <div className="mt-6 flex flex-wrap justify-center gap-2">
                                {EJEMPLOS.map(ejemplo => (
                                    <button key={ejemplo} type="button" onClick={() => { setTexto(ejemplo); caja.current?.focus(); }}
                                        className="rounded-lg border border-rf-border px-3 py-2 text-sm text-rf-text-2 transition-colors hover:bg-rf-surface-2 hover:text-rf-text">
                                        {ejemplo}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {asistente.entradas.map(entrada => entrada.autor === 'usuario' ? (
                        <p key={entrada.id} data-autor="usuario"
                            className="ml-auto w-fit max-w-[85%] scroll-mt-4 rounded-2xl bg-rf-surface-2 px-4 py-2.5 text-[15px] leading-relaxed text-rf-text">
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
                        <div role="status" aria-label="Pensando" className="flex gap-1.5 py-2">
                            {[0, 150, 300].map(retraso => (
                                <span key={retraso} className="size-2 animate-pulse rounded-full bg-rf-text-3" style={{ animationDelay: `${retraso}ms` }} />
                            ))}
                        </div>
                    )}
                </div>
            </div>

            <div className="px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2">
                <div className="mx-auto max-w-2xl">
                    {(dictado.escuchando || dictado.error) && (
                        <p role={dictado.error ? 'alert' : 'status'} className={`mb-2 text-center text-sm ${dictado.error ? 'text-rf-red-ink' : 'text-rf-text-2'}`}>
                            {dictado.error || dictado.parcial || 'Te escucho…'}
                        </p>
                    )}
                    <form onSubmit={(e) => { e.preventDefault(); enviar(); }}
                        className="flex items-end gap-2 rounded-3xl border border-rf-border bg-rf-surface p-2 pl-4 shadow-rf-sm focus-within:border-rf-border-strong">
                        <textarea ref={caja} rows={1} value={texto} maxLength={500}
                            onChange={e => setTexto(e.target.value)}
                            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviar(); } }}
                            placeholder="Escribe o habla…"
                            aria-label="Orden para el asistente" disabled={ocupado}
                            className="max-h-36 min-h-10 flex-1 resize-none bg-transparent py-2 text-base text-rf-text outline-none placeholder:text-rf-text-3" />
                        {dictado.disponible && (
                            <button type="button" onClick={dictado.escuchando ? dictado.detener : dictado.escuchar}
                                disabled={asistente.enviando}
                                className={`flex size-10 shrink-0 items-center justify-center rounded-full transition-colors disabled:opacity-40 ${dictado.escuchando ? 'bg-rf-text text-rf-bg' : 'text-rf-text-2 hover:bg-rf-surface-2 hover:text-rf-text'}`}
                                aria-label={dictado.escuchando ? 'Dejar de escuchar' : 'Hablar'}>
                                {dictado.escuchando ? <Square size={14} fill="currentColor" /> : <Mic size={20} />}
                            </button>
                        )}
                        <button type="submit" disabled={ocupado || !texto.trim()} aria-label="Enviar"
                            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-rf-text text-rf-bg transition-opacity hover:opacity-85 disabled:opacity-25">
                            <ArrowUp size={20} />
                        </button>
                    </form>
                    <p className="mt-2 text-center text-xs text-rf-text-3">Los cambios de precio solo se aplican al tocar Confirmar.</p>
                </div>
            </div>
        </section>
    );
}
