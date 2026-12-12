import { AlertCircle, Check, Loader2 } from 'lucide-react';

// Estilo sobrio, tipo chat: solo los neutros del tema (rf-bg, rf-surface,
// rf-border, rf-text*). Sin el naranja de RestFood ni verdes llamativos; el
// color se reserva para lo que de verdad pide atención (saldo bajo, un error).
//
// Todas las cifras vienen del backend. El texto libre del modelo solo llega en
// las respuestas de tipo TEXTO.
const dinero = valor => valor == null ? 'Sin precio'
    : new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', minimumFractionDigits: Number.isInteger(Number(valor)) ? 0 : 2 }).format(valor);

const botonPrimario = 'inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-rf-text px-4 text-sm font-medium text-rf-bg transition-opacity hover:opacity-85 disabled:opacity-40';
const botonSecundario = 'inline-flex min-h-11 items-center justify-center rounded-lg border border-rf-border px-4 text-sm font-medium text-rf-text transition-colors hover:bg-rf-surface-2 disabled:opacity-40';

function Nota({ estado, texto }) {
    if (!texto) return null;
    const fallo = estado === 'fallida';
    return (
        <p role={fallo ? 'alert' : 'status'} className={`mt-3 flex items-start gap-2 text-sm ${fallo ? 'text-rf-red-ink' : 'text-rf-text-2'}`}>
            {estado === 'confirmada' && <Check size={16} className="mt-0.5 shrink-0" />}
            {fallo && <AlertCircle size={16} className="mt-0.5 shrink-0" />}
            {texto}
        </p>
    );
}

function Lista({ children }) {
    return <ul className="mt-3 divide-y divide-rf-border overflow-hidden rounded-xl border border-rf-border bg-rf-surface">{children}</ul>;
}

function Propuesta({ tarjeta, onConfirmar, onCancelar }) {
    const abierta = tarjeta.estado === 'pendiente' || tarjeta.estado === 'enviando';
    const enviando = tarjeta.estado === 'enviando';
    return (
        <div>
            <p className="text-[15px] leading-relaxed text-rf-text">{tarjeta.titulo}.</p>
            <Lista>
                {tarjeta.lineas.map(linea => (
                    <li key={linea.idProducto} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                        <span className="min-w-0">
                            <span className="block text-rf-text">{linea.nombre}</span>
                            <span className="text-xs text-rf-text-3">{linea.categoria}{linea.porGrupo && ' · por su grupo del menú'}</span>
                        </span>
                        <span className="shrink-0 tabular-nums text-rf-text-2">
                            {dinero(linea.anterior)} <span className="text-rf-text-3">→</span> <span className="font-medium text-rf-text">{dinero(linea.nuevo)}</span>
                        </span>
                    </li>
                ))}
            </Lista>
            {tarjeta.avisos?.length > 0 && (
                <ul className="mt-3 space-y-1">
                    {tarjeta.avisos.map(aviso => (
                        <li key={aviso} className="flex gap-2 text-sm text-rf-text-2">
                            <AlertCircle size={15} className="mt-0.5 shrink-0 text-rf-text-3" />{aviso}
                        </li>
                    ))}
                </ul>
            )}
            {abierta && (
                <div className="mt-4 flex flex-wrap gap-2">
                    <button className={botonPrimario} onClick={onConfirmar} disabled={enviando}>
                        {enviando && <Loader2 size={16} className="animate-spin" />}
                        Confirmar{tarjeta.lineas.length > 1 && ` ${tarjeta.lineas.length} cambios`}
                    </button>
                    <button className={botonSecundario} onClick={onCancelar} disabled={enviando}>Cancelar</button>
                </div>
            )}
            <Nota estado={tarjeta.estado} texto={tarjeta.resultado} />
        </div>
    );
}

function Elegir({ tarjeta, onElegir }) {
    return (
        <div>
            <p className="text-[15px] leading-relaxed text-rf-text">{tarjeta.titulo} Hay varios que coinciden:</p>
            <div className="mt-3 flex flex-wrap gap-2">
                {tarjeta.opciones.map(opcion => (
                    <button key={opcion.etiqueta} className={botonSecundario} onClick={() => onElegir(opcion)}>{opcion.etiqueta}</button>
                ))}
            </div>
        </div>
    );
}

function Consulta({ tarjeta }) {
    return (
        <div>
            <p className="text-[15px] leading-relaxed text-rf-text">{tarjeta.mensaje}</p>
            {tarjeta.platillos?.length > 0 && (
                <Lista>
                    {tarjeta.platillos.map(p => (
                        <li key={p.id} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                            <span className="min-w-0">
                                <span className="block text-rf-text">{p.nombre}</span>
                                <span className="text-xs text-rf-text-3">{p.categoria}</span>
                            </span>
                            <span className="shrink-0 text-right text-xs leading-5 text-rf-text-3">
                                <span className="block">comida <span className="text-sm tabular-nums text-rf-text">{dinero(p.comida)}</span></span>
                                <span className="block">desayuno <span className="tabular-nums text-rf-text-2">{dinero(p.desayuno)}</span></span>
                            </span>
                        </li>
                    ))}
                </Lista>
            )}
        </div>
    );
}

const nivelDe = porcentaje => porcentaje > 30 ? 'OK' : porcentaje > 10 ? 'BAJO' : 'CRITICO';

/** Barra fina y neutra; solo toma color cuando el saldo pide atención. */
export function BarraSaldo({ porcentaje, nivel = nivelDe(porcentaje), etiqueta = true }) {
    const color = nivel === 'CRITICO' ? 'bg-rf-red' : nivel === 'BAJO' ? 'bg-amber-500' : 'bg-rf-text-2';
    return (
        <div className="flex items-center gap-2 text-xs text-rf-text-3" title={`Saldo del asistente: ${porcentaje}%`}>
            {etiqueta && <span>Saldo</span>}
            <div className="h-1.5 w-20 overflow-hidden rounded-full bg-rf-border"
                role="progressbar" aria-label="Saldo del asistente" aria-valuemin={0} aria-valuemax={100} aria-valuenow={porcentaje}>
                <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${porcentaje}%` }} />
            </div>
            <span className="tabular-nums">{porcentaje}%</span>
        </div>
    );
}

export default function TarjetaAsistente({ tarjeta, onConfirmar, onCancelar, onElegir }) {
    switch (tarjeta.tipo) {
        case 'PROPUESTA':
            return <Propuesta tarjeta={tarjeta} onConfirmar={onConfirmar} onCancelar={onCancelar} />;
        case 'ELEGIR':
            return <Elegir tarjeta={tarjeta} onElegir={onElegir} />;
        case 'CONSULTA':
            return <Consulta tarjeta={tarjeta} />;
        case 'SALDO':
            return (
                <div>
                    <p className="text-[15px] leading-relaxed text-rf-text">{tarjeta.mensaje}</p>
                    <div className="mt-2"><BarraSaldo porcentaje={tarjeta.porcentaje} etiqueta={false} /></div>
                </div>
            );
        case 'ERROR':
            return <p role="alert" className="flex items-start gap-2 text-[15px] leading-relaxed text-rf-red-ink"><AlertCircle size={17} className="mt-1 shrink-0" />{tarjeta.mensaje}</p>;
        default: // TEXTO y HECHO
            return <p className="text-[15px] leading-relaxed text-rf-text">{tarjeta.mensaje}</p>;
    }
}
