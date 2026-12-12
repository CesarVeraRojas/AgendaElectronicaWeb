/**
 * Directorio — El director consulta los niños de un grupo y la ficha de cada
 * uno con sus acudientes (2026-12-11, pedido de la dirección).
 *
 * Sólo lectura: los datos salen de estudiantes_por_grupo.php y de
 * get_parents_by_student.php. Aquí viven las reglas para leerlos: orden,
 * búsqueda sin tildes, la edad, cómo se nombran documento y género, los
 * enlaces para llamar o escribir por WhatsApp, y el borrador del botón
 * "Mensaje" (mensajería de la app; antes era un mailto, 2026-12-11). Fijadas en
 * tests/directorio.test.mjs (y, en la versión 3.0, en su espejo de Android).
 */

import { NuevoMensaje, UsuarioMensaje } from './Mensaje.js';

/** Un acudiente tal como lo ve el directorio. */
export class AcudienteDirectorio {
    constructor({ id, nombres = '', apellidos = '', parentesco = null, tipoDocumento = null, documento = null,
                  telefono = null, email = null, direccion = null, esPrincipal = false, activo = true,
                  ultimoIngreso = null }) {
        Object.assign(this, { id, nombres, apellidos, parentesco, tipoDocumento, documento, telefono, email,
                              direccion, esPrincipal, activo, ultimoIngreso });
    }
    get nombreCompleto() { return `${this.nombres} ${this.apellidos}`.trim(); }
}

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
               'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/** Sin tildes y en minúscula, para comparar. */
export const normalizar = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

const nombreDe = (e) => `${e.nombres ?? ''} ${e.apellidos ?? ''}`.trim();

/** Por nombre y apellido, como en una lista de clase (sin que las tildes muevan a nadie). */
export function ordenarNinos(estudiantes = []) {
    return [...estudiantes].sort((a, b) => normalizar(nombreDe(a)).localeCompare(normalizar(nombreDe(b)), 'es'));
}

/** Los que contienen TODAS las palabras buscadas, en nombre o apellido; sin tildes. */
export function filtrarNinos(estudiantes = [], termino = '') {
    const palabras = normalizar(termino).split(/\s+/).filter(Boolean);
    if (!palabras.length) return estudiantes;
    return estudiantes.filter(e => { const n = normalizar(nombreDe(e)); return palabras.every(p => n.includes(p)); });
}

/** "AR" para Andrea Ramírez. */
export function iniciales(e) {
    const a = String(e.nombres ?? '').trim()[0] ?? '';
    const b = String(e.apellidos ?? '').trim()[0] ?? '';
    return (a + b).toUpperCase() || '?';
}

/** Un color estable por niño (siempre el mismo para el mismo id). */
const PALETA = ['#0288D1', '#43A047', '#8E24AA', '#FB8C00', '#D81B60', '#00897B', '#5E35B1', '#F4511E'];
export const colorDeNino = (id) => PALETA[Math.abs(Number(id) || 0) % PALETA.length];

/** Años y meses cumplidos entre dos fechas "YYYY-MM-DD"; null si falta o no es válida. */
export function edad(fechaNacimiento, hoy) {
    const re = /^(\d{4})-(\d{2})-(\d{2})/;
    const n = re.exec(String(fechaNacimiento ?? '')), h = re.exec(String(hoy ?? ''));
    if (!n || !h) return null;
    let meses = (+h[1] - +n[1]) * 12 + (+h[2] - +n[2]);
    if (+h[3] < +n[3]) meses -= 1;
    if (meses < 0) return null;
    return { anios: Math.floor(meses / 12), meses: meses % 12 };
}

const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

/** Para la lista: "4 años", "1 año", "8 meses"; '' si no hay fecha. */
export function textoEdadCorta(fechaNacimiento, hoy) {
    const e = edad(fechaNacimiento, hoy);
    if (!e) return '';
    return e.anios > 0 ? plural(e.anios, 'año', 'años') : plural(e.meses, 'mes', 'meses');
}

/** Para la ficha: "4 años y 1 mes", "3 años", "8 meses". */
export function textoEdad(fechaNacimiento, hoy) {
    const e = edad(fechaNacimiento, hoy);
    if (!e) return '';
    if (e.anios === 0) return plural(e.meses, 'mes', 'meses');
    return e.meses ? `${plural(e.anios, 'año', 'años')} y ${plural(e.meses, 'mes', 'meses')}` : plural(e.anios, 'año', 'años');
}

/** "14 de octubre de 2022". */
export function fechaLegible(fecha) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(fecha ?? ''));
    return m ? `${+m[3]} de ${MESES[+m[2] - 1]} de ${m[1]}` : '';
}

/** "14 de octubre de 2022 (4 años y 1 mes)"; sin fecha, el texto de dato faltante. */
export function textoNacimiento(fechaNacimiento, hoy) {
    const f = fechaLegible(fechaNacimiento);
    if (!f) return SIN_DATO;
    const e = textoEdad(fechaNacimiento, hoy);
    return e ? `${f} (${e})` : f;
}

const TIPOS_DOCUMENTO = {
    RC: 'Registro civil', NUIP: 'NUIP', TI: 'Tarjeta de identidad', CC: 'Cédula de ciudadanía',
    CE: 'Cédula de extranjería', PA: 'Pasaporte',
};
/** "Registro civil · 1023456789"; el tipo desconocido se muestra tal cual. */
export function textoDocumento(tipo, numero) {
    const t = TIPOS_DOCUMENTO[String(tipo ?? '').trim().toUpperCase()] ?? (String(tipo ?? '').trim() || null);
    const n = String(numero ?? '').trim() || null;
    if (!t && !n) return SIN_DATO;
    return [t, n].filter(Boolean).join(' · ');
}

/** En la tabla vive M/F/OTRO (y en registros viejos, la palabra). */
export function textoGenero(g) {
    const v = normalizar(g);
    if (v === 'm' || v === 'masculino') return 'Masculino';
    if (v === 'f' || v === 'femenino') return 'Femenino';
    if (v === 'otro') return 'Otro';
    return String(g ?? '').trim() || SIN_DATO;
}

export const SIN_DATO = 'No registrado';
export const sinDato = (v) => String(v ?? '').trim() || SIN_DATO;

/** El principal primero; luego por nombre. */
export function ordenarAcudientes(acudientes = []) {
    return [...acudientes].sort((a, b) => (Number(b.esPrincipal) - Number(a.esPrincipal))
        || normalizar(a.nombreCompleto).localeCompare(normalizar(b.nombreCompleto), 'es'));
}

/** "Acudientes (2)" / "Acudiente (1)". */
export const tituloAcudientes = (n) => n === 1 ? 'Acudiente (1)' : `Acudientes (${n})`;
export const TEXTO_SIN_ACUDIENTES = 'Este niño no tiene acudientes registrados. Para agregarlos, comuníquese con soporte.';
export const TEXTO_ELIJA_GRUPO = 'Elija un grupo para ver sus niños y los datos de sus familias.';
export const TEXTO_GRUPO_VACIO = 'Este grupo todavía no tiene niños.';
export const TEXTO_SIN_COINCIDENCIAS = 'Ningún niño coincide con la búsqueda.';

/** "8 niños en Exploradores" / "1 niño en …" / con búsqueda: "2 de 8 niños". */
export function textoResumenGrupo(total, visibles, grupo) {
    if (visibles !== total) return `${visibles} de ${plural(total, 'niño', 'niños')}`;
    return `${plural(total, 'niño', 'niños')} en ${grupo}`;
}

/** Sólo los dígitos. */
const digitos = (t) => String(t ?? '').replace(/\D/g, '');

/**
 * El número para WhatsApp, con el indicativo de Colombia: un celular de 10
 * dígitos que empieza por 3 → "57" + número. Acepta que ya venga con 57 o +57.
 * Un fijo (601…, 7 dígitos) o algo raro → null: no tiene WhatsApp.
 */
export function numeroWhatsapp(telefono) {
    let d = digitos(telefono);
    if (d.length === 12 && d.startsWith('57')) d = d.slice(2);
    return /^3\d{9}$/.test(d) ? `57${d}` : null;
}

/** El enlace de WhatsApp (abre el chat; no envía nada). */
export function enlaceWhatsapp(telefono) {
    const n = numeroWhatsapp(telefono);
    return n ? `https://wa.me/${n}` : null;
}

/** El enlace para llamar; null si no hay al menos 7 dígitos. */
export function enlaceLlamar(telefono) {
    const t = String(telefono ?? '').trim();
    const d = digitos(t);
    if (d.length < 7) return null;
    return `tel:${t.startsWith('+') ? '+' : ''}${d}`;
}

/**
 * El botón "Mensaje" abre Nuevo Mensaje con el acudiente ya en "Para" y el
 * asunto en blanco (decisión del usuario, 2026-12-11). Una cuenta desactivada
 * por soporte no puede entrar a leerlo: ahí el botón no se muestra.
 */
export const puedeRecibirMensaje = (a) => Boolean(a?.id) && a.activo !== false;

export function borradorParaAcudiente(a) {
    return new NuevoMensaje({
        destinatarios: [new UsuarioMensaje({ id: a.id, userType: 'padre', displayName: a.nombreCompleto })],
    });
}

/**
 * Si el acudiente ya inició sesión en la app (login.php anota `ultimo_ingreso`
 * en hora del jardín). Ojo: se anota al INICIAR sesión, y las apps la dejan
 * abierta, así que es "la última vez que inició sesión", no "la última vez que
 * la usó". Devuelve { entro, texto }.
 */
export function textoIngreso(ultimoIngreso, hoy, activo = true) {
    if (!activo) return { entro: false, texto: 'Cuenta desactivada por soporte' };
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(ultimoIngreso ?? ''));
    if (!m) return { entro: false, texto: 'Aún no ha iniciado sesión en la app' };
    const fecha = `${m[1]}-${m[2]}-${m[3]}`;
    let cuando;
    if (hoy && fecha === hoy) cuando = 'hoy';
    else if (hoy && fecha === diaAnterior(hoy)) cuando = 'ayer';
    else cuando = `${+m[3]} de ${MESES[+m[2] - 1]}` + (hoy && hoy.slice(0, 4) !== m[1] ? ` de ${m[1]}` : '');
    return { entro: true, texto: `Último inicio de sesión en la app: ${cuando}` };
}

function diaAnterior(f) {
    const d = new Date(Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8, 10)) - 86400000);
    return d.toISOString().slice(0, 10);
}
