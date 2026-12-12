import { useEffect, useRef, useState } from 'react';
import { Loader2, Mic, MicOff, Send, Volume2, VolumeX } from 'lucide-react';
import { useAsistente } from '@/hooks/useAsistente';
import { useDictado } from '@/hooks/useDictado';
import TarjetaAsistente, { BarraSaldo } from './TarjetaAsistente';

// Ejemplos que se ESCRIBEN en la caja al tocarlos, no se envían solos: cada
// envío cuesta una llamada al modelo y así nadie gasta por accidente.
const EJEMPLOS = [
    '¿Cuánto cuesta el pozole?',
    'Súbele 5 pesos a las comidas de 70',
    'Baja la milanesa a 90 y el agua a 22',
    '¿Cuánto saldo le queda al asistente?',
];

export default function AsistentePanel() {
    const asistente = useAsistente();
    const [texto, setTexto] = useState('');
    const dictado = useDictado({ alTerminar: (frase) => asistente.enviar(frase) });
    const lista = useRef(null);

    // La última frase del usuario sube al tope y su respuesta queda debajo: con
    // "bajar hasta el final", una propuesta larga escondía su propio título.
    useEffect(() => {
        const frases = lista.current?.querySelectorAll('[data-autor="usuario"]');
        const ultima = frases?.[frases.length - 1];
        ultima?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, [asistente.entradas.length]);

    const enviarTexto = (evento) => {
        evento.preventDefault();
        if (!texto.trim()) return;
        asistente.enviar(texto);
        setTexto('');
    };

    const ocupado = asistente.enviando || dictado.escuchando;

    return (
        <section className="flex h-full flex-col bg-rf-bg">
            {/* El título ya lo pone RestLayout en la barra de arriba; aquí solo va el saldo y la voz. */}
            <header className="border-b border-rf-border bg-rf-surface px-4 py-3">
                <div className="mx-auto flex max-w-2xl items-center gap-3">
                    <div className="flex flex-1 items-center pr-1">
                        {asistente.saldo && <BarraSaldo porcentaje={asistente.saldo.porcentajeRestante} nivel={asistente.saldo.nivel} />}
                        <button type="button" onClick={() => asistente.setVoz(!asistente.voz)}
                            className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-rf-border hover:bg-rf-surface-2"
                            aria-pressed={asistente.voz} aria-label={asistente.voz ? 'Silenciar respuestas habladas' : 'Leer respuestas en voz alta'}
                            title={asistente.voz ? 'Respuestas en voz: sí' : 'Respuestas en voz: no'}>
                            {asistente.voz ? <Volume2 size={20} /> : <VolumeX size={20} />}
                        </button>
                    </div>
                </div>
            </header>

            <div className="flex-1 overflow-y-auto px-4 py-4">
                <div ref={lista} className="mx-auto max-w-2xl space-y-4">
                    {asistente.entradas.length === 0 && (
                        <div className="rounded-xl border border-dashed border-rf-border p-5 text-sm text-rf-text-2">
                            <p className="font-semibold text-rf-text">Toca el micrófono y di lo que necesitas.</p>
                            <p className="mt-1">Puedo consultar y cambiar precios de la carta. Ningún cambio se aplica hasta que tocas <strong>Confirmar</strong>.</p>
                            <div className="mt-4 flex flex-wrap gap-2">
                                {EJEMPLOS.map(ejemplo => (
                                    <button key={ejemplo} type="button" onClick={() => setTexto(ejemplo)}
                                        className="rounded-full border border-rf-border bg-rf-surface px-3 py-2 text-left text-sm hover:bg-rf-surface-2">
                                        {ejemplo}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {asistente.entradas.map(entrada => entrada.autor === 'usuario' ? (
                        <p key={entrada.id} data-autor="usuario" className="ml-auto scroll-mt-2 w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-rf-accent px-4 py-2.5 text-white">
                            {entrada.texto}
                        </p>
                    ) : (
                        <div key={entrada.id} className="space-y-3">
                            {entrada.tarjetas.map((tarjeta, indice) => (
                                <TarjetaAsistente key={indice} tarjeta={tarjeta}
                                    onConfirmar={() => asistente.confirmar(entrada.id, indice, tarjeta.propuestaId)}
                                    onCancelar={() => asistente.cancelar(entrada.id, indice, tarjeta.propuestaId)}
                                    onElegir={(opcion) => asistente.elegir(entrada.id, indice, tarjeta, opcion)} />
                            ))}
                        </div>
                    ))}

                    {asistente.enviando && (
                        <p role="status" className="flex items-center gap-2 text-sm text-rf-text-2">
                            <Loader2 size={16} className="animate-spin" /> Pensando…
                        </p>
                    )}
                </div>
            </div>

            <footer className="border-t border-rf-border bg-rf-surface px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
                <div className="mx-auto max-w-2xl">
                    {dictado.escuchando && (
                        <p role="status" className="mb-2 min-h-6 text-center text-sm text-rf-text-2">
                            {dictado.parcial || 'Te escucho…'}
                        </p>
                    )}
                    {dictado.error && <p role="alert" className="mb-2 text-center text-sm text-red-600">{dictado.error}</p>}
                    <form onSubmit={enviarTexto} className="flex items-center gap-2">
                        {dictado.disponible && (
                            <button type="button" onClick={dictado.escuchando ? dictado.detener : dictado.escuchar}
                                disabled={asistente.enviando}
                                className={`flex size-14 shrink-0 items-center justify-center rounded-full text-white shadow-rf-sm transition-colors disabled:opacity-50 ${dictado.escuchando ? 'animate-pulse bg-red-600' : 'bg-rf-accent hover:bg-rf-accent-strong'}`}
                                aria-label={dictado.escuchando ? 'Dejar de escuchar' : 'Hablar'}>
                                {dictado.escuchando ? <MicOff size={24} /> : <Mic size={24} />}
                            </button>
                        )}
                        <input value={texto} onChange={e => setTexto(e.target.value)} maxLength={500}
                            placeholder={dictado.disponible ? 'O escribe la orden…' : 'Escribe la orden…'}
                            aria-label="Orden para el asistente" disabled={ocupado}
                            className="min-h-12 min-w-0 flex-1 rounded-lg border border-rf-border bg-rf-bg px-3 text-base outline-none focus:border-rf-accent" />
                        <button type="submit" disabled={ocupado || !texto.trim()} aria-label="Enviar"
                            className="flex size-12 shrink-0 items-center justify-center rounded-lg border border-rf-border hover:bg-rf-surface-2 disabled:opacity-40">
                            <Send size={20} />
                        </button>
                    </form>
                </div>
            </footer>
        </section>
    );
}
