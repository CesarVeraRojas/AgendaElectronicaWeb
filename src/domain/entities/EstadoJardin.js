/**
 * EstadoJardin — Pruebas y clientes, para soporte (2026-12-15).
 *
 * Un jardín está en prueba, activo o suspendido. Que la prueba venza sólo se
 * AVISA (decisión del usuario): el jardín sigue entrando hasta que soporte lo
 * active, le dé más días o lo suspenda. El aviso empieza 7 días antes.
 *
 * "Hoy" siempre llega de fuera (lo manda el servidor, en hora de Colombia).
 * Las fechas son textos AAAA-MM-DD y se cuentan en UTC, para que la zona
 * horaria del computador no corra un día.
 */

export const DIAS_PRUEBA = 30;
export const DIAS_AVISO  = 7;
export const MAX_DIAS_PRUEBA = 365;
export const OPCIONES_MAS_DIAS = [7, 15, 30];

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto',
               'septiembre', 'octubre', 'noviembre', 'diciembre'];

/** "2026-12-20 …" → "2026-12-20" si es una fecha real; si no, null. */
export function soloFecha(texto) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(texto ?? ''));
    if (!m) return null;
    const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return d.toISOString().slice(0, 10) === m[0] ? m[0] : null;
}

export function sumarDias(fecha, dias) {
    const d = new Date(`${fecha}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + dias);
    return d.toISOString().slice(0, 10);
}

export function diasEntre(desde, hasta) {
    return Math.round((Date.parse(`${hasta}T00:00:00Z`) - Date.parse(`${desde}T00:00:00Z`)) / 86400000);
}

/** "20 dic 2026" */
export function fechaBreve(texto) {
    const f = soloFecha(texto);
    return f ? `${+f.slice(8)} ${MESES[+f.slice(5, 7) - 1].slice(0, 3)} ${f.slice(0, 4)}` : '';
}

/** "20 de diciembre de 2026" */
export function fechaCompleta(texto) {
    const f = soloFecha(texto);
    return f ? `${+f.slice(8)} de ${MESES[+f.slice(5, 7) - 1]} de ${f.slice(0, 4)}` : '';
}

const enDias = (n) => (n === 1 ? '1 día' : `${n} días`);

/**
 * Cómo está un jardín hoy:
 *   clave    'vencida' | 'pronto' | 'prueba' | 'programada' | 'activo' | 'suspendido'
 *   etiqueta lo que dice la pastilla
 *   aviso    { tono, icono, fuerte, texto } o null
 *   avance   porcentaje de la prueba ya transcurrido, o null
 */
export function situacion(j, hoy) {
    if (j.estado === 'suspendido') {
        return { clave: 'suspendido', etiqueta: 'Suspendido', avance: null, aviso: {
            tono: 'gris', icono: 'block',
            fuerte: j.suspendidoEn ? `Suspendido desde el ${fechaBreve(j.suspendidoEn)}.` : 'Suspendido.',
            texto: ' Nadie de este jardín puede entrar. Sus datos están guardados.' } };
    }
    const fin = soloFecha(j.pruebaFin);
    if (j.estado !== 'prueba' || !fin) return { clave: 'activo', etiqueta: 'Activo', avance: null, aviso: null };

    const inicio = soloFecha(j.pruebaInicio) ?? hoy;
    if (inicio > hoy) {
        return { clave: 'programada', etiqueta: 'Prueba programada', avance: 0, aviso: {
            tono: 'azul', icono: 'event', fuerte: '',
            texto: `La prueba empieza el ${fechaBreve(inicio)} y vence el ${fechaBreve(fin)}.` } };
    }
    const faltan = diasEntre(hoy, fin);
    const total = diasEntre(inicio, fin);
    const avance = total > 0 ? Math.min(100, Math.max(0, Math.round(diasEntre(inicio, hoy) / total * 100))) : 100;
    if (faltan < 0) {
        return { clave: 'vencida', etiqueta: 'Prueba vencida', avance, aviso: {
            tono: 'roja', icono: 'event_busy',
            fuerte: faltan === -1 ? 'La prueba venció ayer' : `La prueba venció hace ${enDias(-faltan)}`,
            texto: ` (${fechaBreve(fin)}). El jardín sigue entrando: decida si lo activa, le da más días o lo suspende.` } };
    }
    if (faltan <= DIAS_AVISO) {
        return { clave: 'pronto', etiqueta: 'En prueba', avance, aviso: {
            tono: 'naranja', icono: 'hourglass_bottom',
            fuerte: faltan === 0 ? 'La prueba vence hoy' : faltan === 1 ? 'La prueba vence mañana' : `La prueba vence en ${enDias(faltan)}`,
            texto: ` (${fechaBreve(fin)}). Es buen momento para llamar.` } };
    }
    return { clave: 'prueba', etiqueta: 'En prueba', avance, aviso: {
        tono: 'azul', icono: 'hourglass_top', fuerte: '',
        texto: `La prueba vence en ${enDias(faltan)}, el ${fechaBreve(fin)}.` } };
}

/** Los filtros de la lista, con la situación que recoge cada uno. */
export const FILTROS = [
    { id: 'todos',       texto: 'Todos',       claves: null },
    { id: 'atender',     texto: 'Por atender', claves: ['vencida', 'pronto'] },
    { id: 'prueba',      texto: 'En prueba',   claves: ['vencida', 'pronto', 'prueba', 'programada'] },
    { id: 'activos',     texto: 'Activos',     claves: ['activo'] },
    { id: 'suspendidos', texto: 'Suspendidos', claves: ['suspendido'] },
];

export function filtrar(jardines, filtroId, hoy) {
    const claves = FILTROS.find(f => f.id === filtroId)?.claves;
    return claves ? jardines.filter(j => claves.includes(situacion(j, hoy).clave)) : jardines.slice();
}

/** Primero lo que hay que atender; al final, los suspendidos. Dentro de cada uno, la prueba que vence antes y luego el nombre. */
export function ordenar(jardines, hoy) {
    const orden = ['vencida', 'pronto', 'prueba', 'programada', 'activo', 'suspendido'];
    const de = (j) => orden.indexOf(situacion(j, hoy).clave);
    return jardines.slice().sort((a, b) => de(a) - de(b)
        || (de(a) < 4 ? String(a.pruebaFin).localeCompare(String(b.pruebaFin)) : 0)
        || a.nombre.localeCompare(b.nombre, 'es'));
}

/** "Última actividad: hoy, 7:40 a. m." / "ayer, …" / "el 30 nov 2026" */
export function textoActividad(cuando, hoy) {
    const f = soloFecha(cuando);
    if (!f) return 'Nadie ha entrado todavía';
    const h = /[ T](\d{2}):(\d{2})/.exec(String(cuando));
    const hora = h ? `, ${(+h[1] % 12) || 12}:${h[2]} ${+h[1] < 12 ? 'a. m.' : 'p. m.'}` : '';
    if (f === hoy)                return `Última actividad: hoy${hora}`;
    if (f === sumarDias(hoy, -1)) return `Última actividad: ayer${hora}`;
    return `Última actividad: el ${fechaBreve(f)}`;
}

/**
 * Desde qué día se cuentan los días de más: desde el vencimiento, o desde hoy
 * si ya venció (si no, "7 días más" podría caer en el pasado).
 */
export function nuevoVencimiento(pruebaFin, dias, hoy) {
    const fin = soloFecha(pruebaFin);
    return sumarDias(fin && fin > hoy ? fin : hoy, dias);
}

/** El primer error de las fechas de una prueba, o null. Mismas palabras que el servidor. */
export function validarPrueba(inicio, fin, hoy) {
    if (!inicio || !fin || soloFecha(inicio) !== inicio || soloFecha(fin) !== fin) return 'Las fechas de la prueba no son válidas.';
    if (fin <= inicio) return 'La prueba debe vencer después del día en que empieza.';
    if (fin < hoy)     return 'La fecha de vencimiento ya pasó.';
    if (diasEntre(inicio > hoy ? inicio : hoy, fin) > MAX_DIAS_PRUEBA) return `La prueba no puede durar más de ${MAX_DIAS_PRUEBA} días.`;
    return null;
}

/** El vencimiento que resulta del formulario de alta, o null si aún no está bien escrito. */
export function vencimientoDe(inicio, dias) {
    const n = Number(dias);
    return inicio && soloFecha(inicio) === inicio && Number.isInteger(n) && n >= 1 && n <= MAX_DIAS_PRUEBA ? sumarDias(inicio, n) : null;
}

/** Qué pasa al suspender, con las cifras del jardín. */
export function consecuenciasDeSuspender(j) {
    const c = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
    return [
        `La dirección, ${c(j.profesionales, 'profesional', 'profesionales')} y ${c(j.familias, 'acudiente', 'acudientes')} no podrán entrar, ni en la web ni en la app.`,
        'Se cierran las sesiones que tengan abiertas.',
        'No se borra nada. Puede reactivarlo cuando quiera.',
    ];
}
