import { AlertCircle, Check, Loader2 } from 'lucide-react';
import { c } from './estilo';

// Las respuestas se ven como en cualquier chat de IA: texto corrido, y solo
// cuando hace falta una lista fina o un par de botones.
//
// Todas las cifras vienen del backend. El texto libre del modelo solo llega en
// las respuestas de tipo TEXTO.
const dinero = valor => valor == null ? 'Sin precio'
    : new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', minimumFractionDigits: Number.isInteger(Number(valor)) ? 0 : 2 }).format(valor);

const parrafo = `text-[16px] leading-7 ${c.texto}`;
const botonPrimario = `inline-flex min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 text-sm font-medium transition-opacity hover:opacity-80 disabled:opacity-40 ${c.primario}`;
const botonSecundario = `inline-flex min-h-10 items-center justify-center rounded-full border px-4 text-sm font-medium transition-colors disabled:opacity-40 ${c.borde} ${c.texto} ${c.hover}`;

function Nota({ estado, texto }) {
    if (!texto) return null;
    const fallo = estado === 'fallida';
    return (
        <p role={fallo ? 'alert' : 'status'} className={`mt-3 flex items-start gap-2 text-sm ${fallo ? c.error : c.tenue}`}>
            {estado === 'confirmada' && <Check size={16} className="mt-0.5 shrink-0" />}
            {fallo && <AlertCircle size={16} className="mt-0.5 shrink-0" />}
            {texto}
        </p>
    );
}

function Lista({ children }) {
    return <ul className={`mt-3 divide-y overflow-hidden rounded-2xl border ${c.borde} ${c.divisor}`}>{children}</ul>;
}

function Renglon({ nombre, detalle, children }) {
    return (
        <li className="flex items-center justify-between gap-4 px-4 py-3 text-[15px]">
            <span className="min-w-0">
                <span className={`block ${c.texto}`}>{nombre}</span>
                <span className={`text-[13px] ${c.muyTenue}`}>{detalle}</span>
            </span>
            {children}
        </li>
    );
}

function Propuesta({ tarjeta, onConfirmar, onCancelar }) {
    const abierta = tarjeta.estado === 'pendiente' || tarjeta.estado === 'enviando';
    const enviando = tarjeta.estado === 'enviando';
    return (
        <div>
            <p className={parrafo}>{tarjeta.titulo}.</p>
            <Lista>
                {tarjeta.lineas.map(linea => (
                    <Renglon key={linea.idProducto} nombre={linea.nombre}
                        detalle={`${linea.categoria}${linea.porGrupo ? ' · por su grupo del menú' : ''}`}>
                        <span className={`shrink-0 tabular-nums ${c.tenue}`}>
                            {dinero(linea.anterior)} → <span className={`font-semibold ${c.texto}`}>{dinero(linea.nuevo)}</span>
                        </span>
                    </Renglon>
                ))}
            </Lista>
            {tarjeta.avisos?.length > 0 && (
                <ul className="mt-3 space-y-1">
                    {tarjeta.avisos.map(aviso => <li key={aviso} className={`text-sm ${c.tenue}`}>{aviso}</li>)}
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
            <p className={parrafo}>{tarjeta.titulo} Hay varios que coinciden:</p>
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
            <p className={parrafo}>{tarjeta.mensaje}</p>
            {tarjeta.platillos?.length > 0 && (
                <Lista>
                    {tarjeta.platillos.map(p => (
                        <Renglon key={p.id} nombre={p.nombre} detalle={p.categoria}>
                            <span className={`shrink-0 text-right text-[13px] leading-5 ${c.muyTenue}`}>
                                <span className="block">comida <span className={`text-[15px] tabular-nums ${c.texto}`}>{dinero(p.comida)}</span></span>
                                <span className="block">desayuno <span className={`tabular-nums ${c.tenue}`}>{dinero(p.desayuno)}</span></span>
                            </span>
                        </Renglon>
                    ))}
                </Lista>
            )}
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
        case 'ERROR':
            return <p role="alert" className={`flex items-start gap-2 text-[16px] leading-7 ${c.error}`}><AlertCircle size={18} className="mt-1 shrink-0" />{tarjeta.mensaje}</p>;
        default: // TEXTO, HECHO y SALDO: el mensaje ya viene redactado por el backend
            return <p className={parrafo}>{tarjeta.mensaje}</p>;
    }
}
