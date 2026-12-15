/**
 * AcudienteAutorizado — Una familia que ya usa AgendaKids en otro jardín
 * (2026-12-15). Soporte la AUTORIZA para un segundo jardín; la dirección la
 * encuentra en "Ya registrado" y matricula ella. Soporte no ve niños.
 *
 * Sólo textos y reglas, sin DOM ni red.
 *
 *   encontrado: { id, nombre, activo, jardines: ['…'], estado: 'disponible' | 'autorizado' | 'del_jardin' }
 *   autorizado: { id, nombre, autorizadoEn: 'AAAA-MM-DD HH:MM:SS', matriculado }
 */
import { fechaBreve } from './EstadoJardin.js';

export const CONFIRMACION_FAMILIA = 'La familia me confirmó que quiere usar su misma cuenta en este jardín.';
export const ERROR_SIN_CONFIRMAR = 'Confirme primero con la familia que quiere usar su misma cuenta en este jardín.';
export const ERROR_DOCUMENTO = 'Escriba el número de documento, sin puntos ni espacios.';

/** "79.555.123" → "79555123": se puede pegar con puntos, guiones o espacios. */
export const limpiarDocumento = (doc) => String(doc ?? '').replace(/[\s.\-]/g, '');

export const documentoValido = (doc) => /^[0-9A-Za-z]{4,}$/.test(limpiarDocumento(doc));

/** "Jardín: Mi Mundo Feliz" · "Jardines: A, B" · "Sin niños matriculados". */
export function textoJardinesDe(a) {
    const n = a.jardines ?? [];
    if (!n.length) return 'Hoy no tiene niños en ningún jardín';
    return `${n.length > 1 ? 'Jardines' : 'Jardín'}: ${n.join(', ')}`;
}

/** Por qué no hace falta o no se puede autorizar; null si se puede. */
export function motivoParaNoAutorizar(a, jardin) {
    if (a.estado === 'del_jardin') return `Ya es acudiente de ${jardin}: no necesita autorización.`;
    if (a.estado === 'autorizado') return `Ya está autorizado en ${jardin}.`;
    return null;
}

export const queVeraLaDireccion = (jardin) =>
    `La dirección de ${jardin} podrá ver su nombre, documento, teléfono y correo. No verá nada de sus hijos en el otro jardín.`;

/** "Autorizado el 15 dic 2026 · Aún sin matricular aquí". */
export function textoAutorizado(a) {
    const dia = fechaBreve(String(a.autorizadoEn ?? '').slice(0, 10));
    return `Autorizado${dia ? ` el ${dia}` : ''} · ${a.matriculado ? 'Ya tiene niños aquí' : 'Aún sin matricular aquí'}`;
}
