import { AlertTriangle, Check, CheckCircle2, CircleSlash, Info, Loader2, Wallet, XCircle } from 'lucide-react';

// Todas las cifras que se dibujan aquí vienen del backend (de la base o del
// planificador en Java). El texto libre del modelo solo llega en tarjetas TEXTO.
const dinero = valor => valor == null ? 'Sin precio'
    : new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', minimumFractionDigits: Number.isInteger(Number(valor)) ? 0 : 2 }).format(valor);

const boton = 'min-h-12 rounded-lg px-4 py-2 font-semibold transition-colors disabled:opacity-50';

function Marco({ tono = 'normal', children }) {
    const tonos = {
        normal: 'border-rf-border bg-rf-surface',
        error: 'border-red-500/40 bg-red-500/10',
        ok: 'border-emerald-500/40 bg-emerald-500/10',
    };
    return <div className={`rounded-xl border p-4 shadow-rf-sm ${tonos[tono]}`}>{children}</div>;
}

function Resultado({ estado, texto }) {
    if (estado === 'confirmada') return <p role="status" className="mt-3 flex items-start gap-2 rounded-lg bg-emerald-500/15 p-3 text-sm font-medium"><CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-600" />{texto}</p>;
    if (estado === 'fallida') return <p role="alert" className="mt-3 flex items-start gap-2 rounded-lg bg-red-500/15 p-3 text-sm font-medium"><XCircle size={18} className="mt-0.5 shrink-0 text-red-600" />{texto}</p>;
    if (estado === 'cancelada') return <p role="status" className="mt-3 flex items-start gap-2 rounded-lg bg-rf-surface-2 p-3 text-sm text-rf-text-2"><CircleSlash size={18} className="mt-0.5 shrink-0" />{texto}</p>;
    return null;
}

function Propuesta({ tarjeta, onConfirmar, onCancelar }) {
    const pendiente = tarjeta.estado === 'pendiente';
    const enviando = tarjeta.estado === 'enviando';
    return (
        <Marco>
            <p className="text-xs font-semibold uppercase tracking-widest text-rf-accent-ink">Propuesta · revisa antes de confirmar</p>
            <h3 className="mt-1 text-base font-bold">{tarjeta.titulo}</h3>
            <ul className="mt-3 divide-y divide-rf-border rounded-lg border border-rf-border">
                {tarjeta.lineas.map(linea => (
                    <li key={linea.idProducto} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm">
                        <span className="min-w-0">
                            <span className="block font-medium">{linea.nombre}</span>
                            <span className="text-xs text-rf-text-3">{linea.categoria}{linea.porGrupo && ' · cambia por su grupo del menú'}</span>
                        </span>
                        <span className="shrink-0 font-mono">
                            <span className="text-rf-text-3 line-through">{dinero(linea.anterior)}</span>
                            <span className="mx-1.5 text-rf-text-3">→</span>
                            <strong>{dinero(linea.nuevo)}</strong>
                        </span>
                    </li>
                ))}
            </ul>
            {tarjeta.avisos?.length > 0 && (
                <ul className="mt-3 space-y-1.5">
                    {tarjeta.avisos.map(aviso => (
                        <li key={aviso} className="flex gap-2 rounded-lg bg-amber-500/10 p-2.5 text-sm">
                            <AlertTriangle size={17} className="mt-0.5 shrink-0 text-amber-500" />{aviso}
                        </li>
                    ))}
                </ul>
            )}
            {(pendiente || enviando) && (
                <div className="mt-4 grid grid-cols-[2fr_3fr] gap-2">
                    <button className={boton + ' border border-rf-border bg-rf-surface hover:bg-rf-surface-2'} onClick={onCancelar} disabled={enviando}>
                        Cancelar
                    </button>
                    <button className={boton + ' flex items-center justify-center gap-2 whitespace-nowrap bg-emerald-600 text-white hover:bg-emerald-700'} onClick={onConfirmar} disabled={enviando}>
                        {enviando ? <Loader2 size={20} className="animate-spin" /> : <Check size={20} strokeWidth={2.5} />}
                        Confirmar{tarjeta.lineas.length > 1 && ` (${tarjeta.lineas.length})`}
                    </button>
                </div>
            )}
            <Resultado estado={tarjeta.estado} texto={tarjeta.resultado} />
        </Marco>
    );
}

function Elegir({ tarjeta, onElegir }) {
    return (
        <Marco>
            <h3 className="text-base font-bold">{tarjeta.titulo}</h3>
            <p className="mt-1 text-sm text-rf-text-2">Hay varios que coinciden. Elige uno:</p>
            <div className="mt-3 grid gap-2">
                {tarjeta.opciones.map(opcion => (
                    <button key={opcion.etiqueta} className={boton + ' border border-rf-border bg-rf-surface text-left hover:bg-rf-surface-2'} onClick={() => onElegir(opcion)}>
                        {opcion.etiqueta}
                    </button>
                ))}
            </div>
        </Marco>
    );
}

function Consulta({ tarjeta }) {
    return (
        <Marco>
            <h3 className="text-base font-bold">{tarjeta.titulo}</h3>
            <p className="mt-1 text-sm text-rf-text-2">{tarjeta.mensaje}</p>
            {tarjeta.platillos?.length > 0 && (
                <ul className="mt-3 divide-y divide-rf-border rounded-lg border border-rf-border">
                    {tarjeta.platillos.map(p => (
                        <li key={p.id} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm">
                            <span className="min-w-0">
                                <span className="block font-medium">{p.nombre}</span>
                                <span className="text-xs text-rf-text-3">{p.categoria}</span>
                            </span>
                            <span className="shrink-0 text-right text-xs leading-5">
                                <span className="block">Comida <strong className="font-mono text-sm">{dinero(p.comida)}</strong></span>
                                <span className="block text-rf-text-2">Desayuno <span className="font-mono">{dinero(p.desayuno)}</span></span>
                            </span>
                        </li>
                    ))}
                </ul>
            )}
        </Marco>
    );
}

export function BarraSaldo({ porcentaje, nivel, compacta = false }) {
    const color = nivel === 'CRITICO' ? 'bg-red-500' : nivel === 'BAJO' ? 'bg-amber-500' : 'bg-emerald-500';
    return (
        <div className="w-full">
            {!compacta && <div className="mb-1 flex items-center justify-between text-xs font-medium text-rf-text-2">
                <span className="flex items-center gap-1.5"><Wallet size={14} /> Saldo del asistente</span>
                <span className="font-mono">{porcentaje}%</span>
            </div>}
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-rf-surface-2"
                role="progressbar" aria-label="Saldo del asistente" aria-valuemin={0} aria-valuemax={100} aria-valuenow={porcentaje}>
                <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${porcentaje}%` }} />
            </div>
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
                <Marco>
                    <h3 className="text-base font-bold">{tarjeta.titulo}</h3>
                    <p className="mt-1 mb-3 text-sm">{tarjeta.mensaje}</p>
                    <BarraSaldo porcentaje={tarjeta.porcentaje} nivel={tarjeta.porcentaje > 30 ? 'OK' : tarjeta.porcentaje > 10 ? 'BAJO' : 'CRITICO'} compacta />
                </Marco>
            );
        case 'HECHO':
            return <Marco tono="ok"><p className="flex items-start gap-2 text-sm font-medium"><CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-600" />{tarjeta.mensaje}</p></Marco>;
        case 'ERROR':
            return <Marco tono="error"><p role="alert" className="flex items-start gap-2 text-sm"><XCircle size={18} className="mt-0.5 shrink-0 text-red-600" /><span><strong>{tarjeta.titulo}.</strong> {tarjeta.mensaje}</span></p></Marco>;
        default:
            return <Marco><p className="flex items-start gap-2 text-sm"><Info size={18} className="mt-0.5 shrink-0 text-rf-accent-ink" />{tarjeta.mensaje}</p></Marco>;
    }
}
