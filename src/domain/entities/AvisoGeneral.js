/**
 * AvisoGeneral — Avisos de soporte a los jardines: mantenimiento, problema o
 * novedad (2026-12-29). Se ven en el menú desde que se publican y se quitan
 * solos al terminar. No impiden entrar.
 *
 * Las horas son textos en hora de Colombia, "2026-12-30 20:00:00", y así se
 * leen: sin convertir zonas. "Ahora" siempre lo manda el servidor.
 */
import { soloFecha, sumarDias, fechaBreve } from './EstadoJardin.js';
import { horaDe, tituloDelDia } from './HistorialSoporte.js';

export const MAX_TITULO_AVISO = 80;
export const MAX_MENSAJE_AVISO = 400;
export const MAX_DIAS_AVISO = 90;

export const TIPOS_AVISO = [
    { clave: 'mantenimiento', texto: 'Mantenimiento',   icono: 'build' },
    { clave: 'problema',      texto: 'Hay un problema', icono: 'warning' },
    { clave: 'novedad',       texto: 'Novedad',         icono: 'campaign' },
];

export class AvisoGeneral {
    constructor({ id = null, tipo = 'mantenimiento', titulo = '', mensaje = '', empieza = '', termina = '', enCurso = false, version = '',
                  colegioId = null, jardin = null, direccion = true, profesionales = true, familias = true, alCelular = true,
                  creadoEn = null, quitadoEn = null, vigente = true }) {
        Object.assign(this, { id, tipo, titulo, mensaje, empieza, termina, enCurso, version, colegioId, jardin,
                              direccion, profesionales, familias, alCelular, creadoEn, quitadoEn, vigente });
    }
}

/**
 * El mismo aviso, como uno nuevo y sin fechas. El mensaje que se escribió solo
 * traía las fechas de entonces y se quita; el que escribió la persona, se queda.
 */
export function repetirAviso(a) {
    const eraSolo = a.mensaje === textoSugerido(a.tipo, a.empieza, a.termina).mensaje;
    return new AvisoGeneral({ ...a, id: null, empieza: '', termina: '', mensaje: eraSolo ? '' : a.mensaje });
}

const minusculas = (t) => t[0].toLowerCase() + t.slice(1);
/** "miércoles 30 de diciembre" */
const dia = (cuando) => minusculas(tituloDelDia(soloFecha(cuando), null));
/** "30 de diciembre" */
const diaCorto = (cuando) => dia(cuando).replace(/^\S+ /, '');

/** Lo que se escribe solo al elegir el tipo y las fechas. */
export function textoSugerido(tipo, empieza, termina) {
    if (tipo === 'problema') {
        return { titulo: 'Estamos resolviendo un problema',
                 mensaje: 'Algunas cosas de AgendaKids pueden fallar en este momento. Ya lo estamos resolviendo. No se pierde nada de lo guardado.' };
    }
    if (tipo !== 'mantenimiento') return { titulo: '', mensaje: '' };
    const titulo = 'Mantenimiento programado';
    if (!soloFecha(empieza) || !soloFecha(termina)) return { titulo, mensaje: '' };
    const cuando = soloFecha(empieza) === soloFecha(termina)
        ? `El ${dia(empieza)}, de ${horaDe(empieza)} a ${horaDe(termina)}`
        : `Desde el ${dia(empieza)} a las ${horaDe(empieza)} hasta el ${dia(termina)} a las ${horaDe(termina)}`;
    return { titulo, mensaje: `${cuando}, AgendaKids puede no abrir. Estamos mejorando el servicio. No se pierde nada de lo guardado.` };
}

/** Cómo se ve en el menú: { tono, icono, titulo, texto, sePuedeCerrar }. */
export function comoSeVe(a, ahora) {
    if (a.tipo === 'mantenimiento' && a.enCurso) {
        const hasta = soloFecha(a.termina) === soloFecha(ahora)
            ? `las ${horaDe(a.termina)} de hoy` : `el ${dia(a.termina)} a las ${horaDe(a.termina)}`;
        return { tono: 'naranja', icono: 'warning', titulo: 'Estamos en mantenimiento', sePuedeCerrar: false,
                 texto: `Hasta ${hasta} algunas cosas pueden fallar. Si algo no se guarda, inténtelo más tarde.` };
    }
    const problema = a.tipo === 'problema';
    return { tono: problema ? 'naranja' : 'azul', icono: TIPOS_AVISO.find(t => t.clave === a.tipo)?.icono ?? 'campaign',
             titulo: a.titulo, texto: a.mensaje, sePuedeCerrar: !problema };
}

/** Los que hay que pintar: lo que pasa ahora va primero, y lo que ya cerró no vuelve. */
export function avisosPorMostrar(avisos, ahora, cerrados = []) {
    return avisos.filter(a => !(comoSeVe(a, ahora).sePuedeCerrar && cerrados.includes(claveDeAviso(a))))
        .sort((x, y) => (comoSeVe(x, ahora).tono === 'naranja' ? 0 : 1) - (comoSeVe(y, ahora).tono === 'naranja' ? 0 : 1));
}

/** Si soporte lo corrige, cambia la versión y se vuelve a ver. */
export const claveDeAviso = (a) => `${a.id}:${a.version}`;

/** "Dirección, profesionales y familias" */
export function aQuienesLlega(a) {
    const lista = [a.direccion && 'dirección', a.profesionales && 'profesionales', a.familias && 'familias'].filter(Boolean);
    const texto = lista.length > 1 ? `${lista.slice(0, -1).join(', ')} y ${lista.at(-1)}` : lista[0] ?? 'nadie';
    return texto[0].toUpperCase() + texto.slice(1);
}

/** "Todos los jardines · Dirección y profesionales" */
export const paraQuien = (a) => `${a.colegioId === null ? 'Todos los jardines' : a.jardin ?? 'Un jardín'} · ${aQuienesLlega(a)}`;

/** Termina en "p. m.": no hay que ponerle otro punto. */
export const seQuitaSolo = (termina) => `se quita solo el ${diaCorto(termina)} a las ${horaDe(termina)}`;

/** La pastilla y la línea de fechas de la lista de soporte. */
export function estadoDeAviso(a) {
    if (a.vigente) {
        const t = seQuitaSolo(a.termina);
        return { clave: a.tipo === 'mantenimiento' && a.enCurso ? 'pronto' : 'prueba', etiqueta: 'Se está mostrando', cuando: t[0].toUpperCase() + t.slice(1) };
    }
    const desde = fechaBreve(a.creadoEn), hasta = fechaBreve(a.quitadoEn ?? a.termina);
    return { clave: 'suspendido', etiqueta: a.quitadoEn ? 'Quitado' : 'Terminado',
             cuando: desde === hasta ? `Se mostró el ${desde}.` : `Se mostró del ${desde} al ${hasta}.` };
}

/** "3 directores, 9 profesionales y 87 acudientes", o null si a nadie. */
export function textoAlcance(al) {
    const c = (n, uno, varios) => (n ? `${n} ${n === 1 ? uno : varios}` : null);
    const l = [c(al.directores, 'director', 'directores'), c(al.profesionales, 'profesional', 'profesionales'),
               c(al.acudientes, 'acudiente', 'acudientes')].filter(Boolean);
    return l.length ? (l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l.at(-1)}` : l[0]) : null;
}

const esFechaHora = (t) => /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(t ?? '') && soloFecha(t) !== null;
const comparable = (t) => t.replace(' ', 'T').slice(0, 16);

/** El primer error, o null. Las mismas palabras que el servidor. `ahora` puede faltar: el servidor lo mira igual. */
export function validarAviso(a, ahora) {
    const mantenimiento = a.tipo === 'mantenimiento';
    if (!esFechaHora(a.termina) || (mantenimiento && !esFechaHora(a.empieza))) return 'Escriba la fecha y la hora completas.';
    if (ahora && comparable(a.termina) <= comparable(ahora)) return 'La hora de terminar ya pasó.';
    if (mantenimiento && comparable(a.termina) <= comparable(a.empieza)) return 'Debe terminar después de empezar.';
    if (ahora && comparable(a.termina) > `${sumarDias(soloFecha(ahora), MAX_DIAS_AVISO)}${comparable(ahora).slice(10)}`) return `Un aviso no puede durar más de ${MAX_DIAS_AVISO} días.`;
    const titulo = a.titulo.trim(), mensaje = a.mensaje.trim();
    if (!titulo || [...titulo].length > MAX_TITULO_AVISO) return `Escriba un título de hasta ${MAX_TITULO_AVISO} caracteres.`;
    if (!mensaje || [...mensaje].length > MAX_MENSAJE_AVISO) return `Escriba un mensaje de hasta ${MAX_MENSAJE_AVISO} caracteres.`;
    if (!a.direccion && !a.profesionales && !a.familias) return 'Elija al menos a quién le llega.';
    return null;
}
