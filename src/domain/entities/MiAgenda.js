/**
 * MiAgenda — La agenda personal del director (2026-12-11).
 * Espejo de: mi_agenda.php (y del futuro data/MiAgenda.kt de la versión 3.0).
 *
 * Cada director ve SÓLO sus actividades (reuniones, tareas, citas…) y, para
 * consulta, los eventos del jardín. Las reglas de lectura —cómo se ordena un
 * día, cómo se arma la semana, qué choca con qué, qué se exige al guardar—
 * viven aquí, fijadas con los mismos textos que el servidor en
 * tests/mi-agenda.test.mjs.
 *
 * Fechas "YYYY-MM-DD" y horas "HH:MM" del jardín, sin zona; los cálculos van
 * con Date.UTC para que ningún huso mueva un día (lección de BL-57).
 */
import { horaLegible, sumarDias } from './Evento.js';

export const MAX_TITULO_ACTIVIDAD = 150;
export const MAX_LUGAR_ACTIVIDAD = 150;
export const MAX_NOTA_ACTIVIDAD = 2000;
/** Qué tan lejos de hoy (antes o después) se puede anotar algo. Como el servidor. */
export const MAX_ANIOS_ACTIVIDAD = 3;

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
               'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

export class ActividadAgenda {
    constructor({ id, categoria = 'otro', categoriaNombre = 'Otro', color = 'gris', titulo = '', lugar = null,
                  nota = '', fecha, horaInicio = null, horaFin = null, hecha = false }) {
        Object.assign(this, { id, categoria, categoriaNombre, color, titulo, lugar, nota, fecha, horaInicio, horaFin, hecha });
    }
    get todoElDia() { return !this.horaInicio; }
}

/** La respuesta de mi_agenda.php. */
export class MiAgenda {
    constructor({ hoy = null, desde = null, hasta = null, categorias = [], actividades = [], eventos = [] }) {
        Object.assign(this, { hoy, desde, hasta, categorias, actividades, eventos });
    }
}

/** Lo que escribe el director al anotar o editar. */
export class NuevaActividad {
    constructor({ actividadId = null, categoria = '', titulo = '', lugar = '', nota = '', fecha = '',
                  horaInicio = '', horaFin = '' } = {}) {
        Object.assign(this, { actividadId, categoria, titulo, lugar, nota, fecha, horaInicio, horaFin });
    }
}

const aUtc = (f) => Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8, 10));
const diasEntre = (a, b) => Math.round((aUtc(b) - aUtc(a)) / 86400000);
const aMinutos = (h) => +h.slice(0, 2) * 60 + +h.slice(3, 5);

/** "Todo el día", "8:00 a. m. – 12:00 p. m." o "7:30 a. m.". */
export function textoHoraActividad(a) {
    if (!a.horaInicio) return 'Todo el día';
    return a.horaFin ? `${horaLegible(a.horaInicio)} – ${horaLegible(a.horaFin)}` : horaLegible(a.horaInicio);
}

/** ¿El evento del jardín toca ese día? (los hay de varios días) */
const eventoToca = (ev, fecha) => ev.fechaInicio <= fecha && (ev.fechaFin ?? ev.fechaInicio) >= fecha;

/**
 * Lo de un día, en el orden en que se vive: primero lo de todo el día (los
 * eventos del jardín antes que las actividades), luego por hora; a la misma
 * hora, el evento primero. Cada elemento es { tipo: 'evento'|'actividad', item }.
 */
export function itemsDelDia(fecha, actividades = [], eventos = []) {
    const items = [
        ...eventos.filter(ev => eventoToca(ev, fecha)).map(item => ({ tipo: 'evento', item })),
        ...actividades.filter(a => a.fecha === fecha).map(item => ({ tipo: 'actividad', item })),
    ];
    // En un evento de varios días, la hora sólo vale el primero; los demás son de todo el día.
    const hora = ({ tipo, item }) => (tipo === 'evento' && item.fechaInicio !== fecha) ? null : item.horaInicio;
    const clave = (x) => [hora(x) === null ? 0 : 1, hora(x) ?? '', x.tipo === 'evento' ? 0 : 1];
    return items
        .map((x, i) => ({ x, i, k: clave(x) }))
        .sort((a, b) => (a.k[0] - b.k[0]) || a.k[1].localeCompare(b.k[1]) || (a.k[2] - b.k[2]) || (a.i - b.i))
        .map(({ x }) => x);
}

/** Los siete días, de lunes a domingo, de la semana de esa fecha. */
export function semanaDe(fecha) {
    const dow = new Date(aUtc(fecha)).getUTCDay();          // 0 = domingo
    const lunes = sumarDias(fecha, -((dow + 6) % 7));
    return Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i));
}

/** "Del 14 al 20 de diciembre" o "Del 28 de diciembre al 3 de enero de 2027" (el año si no es el de hoy). */
export function tituloSemana(dias, hoy = null) {
    const a = dias[0], b = dias[dias.length - 1];
    const mesA = MESES[+a.slice(5, 7) - 1], mesB = MESES[+b.slice(5, 7) - 1];
    const anio = (hoy && b.slice(0, 4) !== hoy.slice(0, 4)) ? ` de ${b.slice(0, 4)}` : '';
    return mesA === mesB && a.slice(0, 4) === b.slice(0, 4)
        ? `Del ${+a.slice(8, 10)} al ${+b.slice(8, 10)} de ${mesB}${anio}`
        : `Del ${+a.slice(8, 10)} de ${mesA} al ${+b.slice(8, 10)} de ${mesB}${anio}`;
}

/** Cuántas quedan por hacer: "2 pendientes", "1 pendiente", "Todo hecho". */
export function textoPendientes(actividades = []) {
    const n = actividades.filter(a => !a.hecha).length;
    if (!actividades.length) return '';
    if (n === 0) return 'Todo hecho';
    return n === 1 ? '1 pendiente' : `${n} pendientes`;
}

/**
 * Lo que ya tiene a esa hora ese día: los títulos de las actividades (no
 * hechas) y eventos del jardín con hora que se cruzan. Una sin hora de fin
 * cuenta como una hora. Lo de todo el día no choca con nada. Sólo avisa: el
 * director decide si lo guarda igual.
 */
export function choquesDeHorario(nueva, actividades = [], eventos = []) {
    const t = (x) => String(x ?? '').trim();
    const ini = t(nueva.horaInicio), fecha = t(nueva.fecha);
    if (!ini || !fecha) return [];
    const intervalo = (hi, hf) => [aMinutos(hi), hf ? aMinutos(hf) : aMinutos(hi) + 60];
    const [a, b] = intervalo(ini, t(nueva.horaFin));
    const cruza = (hi, hf) => { const [c, d] = intervalo(hi, hf); return a < d && c < b; };
    const titulos = [];
    for (const ev of eventos) {
        if (ev.fechaInicio === fecha && ev.horaInicio && cruza(ev.horaInicio, ev.fechaFin === ev.fechaInicio ? ev.horaFin : null)) {
            titulos.push(ev.titulo);
        }
    }
    for (const act of actividades) {
        if (act.id === nueva.actividadId || act.hecha || act.fecha !== fecha || !act.horaInicio) continue;
        if (cruza(act.horaInicio, act.horaFin)) titulos.push(act.titulo);
    }
    return titulos;
}

/** El aviso de choque: «A esa hora ya tiene "Reunión de profesores".» */
export function textoChoque(titulos) {
    if (!titulos.length) return '';
    const q = titulos.map(x => `"${x}"`);
    const lista = q.length === 1 ? q[0] : `${q.slice(0, -1).join(', ')} y ${q.at(-1)}`;
    return `A esa hora ya tiene ${lista}. Puede guardarla igual.`;
}

/** Qué decir en un día sin nada. */
export const TEXTO_DIA_LIBRE = 'Nada anotado para este día.';
export const TEXTO_AGENDA_VACIA = 'Su agenda está vacía. Toque "Nueva actividad" para anotar la primera.';

/** El aviso antes de borrar. */
export const TEXTO_CONFIRMAR_ELIMINAR_ACTIVIDAD = 'Se borrará de su agenda y no se puede deshacer.';

/** La etiqueta de los eventos del jardín dentro de la agenda. */
export const TEXTO_EVENTO_DEL_JARDIN = 'Evento del jardín';

/**
 * Lo que se exige antes de guardar: el texto del primer error o null. Las
 * mismas palabras que validar_actividad_agenda() en mi_agenda_comun.php.
 */
export function validarActividad(n, hoy = null) {
    const t = (x) => String(x ?? '').trim();
    const largo = (x) => [...t(x)].length;
    const fecha = t(n.fecha), hi = t(n.horaInicio), hf = t(n.horaFin);
    const formatoFecha = /^\d{4}-\d{2}-\d{2}$/, formatoHora = /^([01]\d|2[0-3]):[0-5]\d$/;
    if (!t(n.titulo))                                      return 'El título es obligatorio.';
    if (largo(n.titulo) > MAX_TITULO_ACTIVIDAD)            return `El título no puede pasar de ${MAX_TITULO_ACTIVIDAD} caracteres.`;
    if (!t(n.categoria))                                   return 'Elija la categoría.';
    if (largo(n.lugar) > MAX_LUGAR_ACTIVIDAD)              return `El lugar no puede pasar de ${MAX_LUGAR_ACTIVIDAD} caracteres.`;
    if (largo(n.nota) > MAX_NOTA_ACTIVIDAD)                return `La nota no puede pasar de ${MAX_NOTA_ACTIVIDAD} caracteres.`;
    if (!formatoFecha.test(fecha) || isNaN(aUtc(fecha)) || new Date(aUtc(fecha)).toISOString().slice(0, 10) !== fecha)
                                                           return 'La fecha no es válida.';
    if (hoy && Math.abs(diasEntre(hoy, fecha)) > MAX_ANIOS_ACTIVIDAD * 366)
                                                           return 'La fecha está demasiado lejos de hoy.';
    if (!hi && hf)                                         return 'Indique la hora de inicio.';
    if ((hi && !formatoHora.test(hi)) || (hf && !formatoHora.test(hf)))
                                                           return 'La hora no es válida.';
    if (hf && hf <= hi)                                    return 'La hora de fin debe ser posterior a la de inicio.';
    return null;
}
