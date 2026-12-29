/**
 * Espacio — Lo que ocupan los archivos en el hosting, para soporte (2026-12-29).
 * Sólo web y sólo cantidades. Mide el servidor (soporte_espacio.php).
 */
import { soloFecha, sumarDias, fechaBreve } from './EstadoJardin.js';
import { horaDe } from './HistorialSoporte.js';

const MB = 1024 * 1024;

/** Los trozos de la barra, en orden. La clave es la del servidor. */
export const PARTES = [
    { clave: 'fotos',    texto: 'Fotos' },
    { clave: 'videos',   texto: 'Videos' },
    { clave: 'adjuntos', texto: 'Adjuntos' },
    { clave: 'copias',   texto: 'Copias de seguridad' },
    { clave: 'otros',    texto: 'Programa y otros' },
];
export const PARTES_JARDIN = PARTES.slice(0, 3);

/** 2469606195 → "2,30 GB"; 335544320 → "320 MB" */
export function tamano(bytes) {
    const mb = Number(bytes || 0) / MB;
    if (mb <= 0) return '0 MB';
    if (mb < 1) return 'menos de 1 MB';
    if (Math.round(mb) < 1024) return `${Math.round(mb)} MB`;
    return `${(mb / 1024).toFixed(2).replace('.', ',')} GB`;
}

/** Entero, y sin decir "0 %" de lo que sí ocupa algo. */
export function porcentaje(parte, total) {
    if (!total || !parte) return '0 %';
    const p = parte / total * 100;
    return p < 1 ? 'menos del 1 %' : `${Math.round(p)} %`;
}

const enMeses = (n) => (n === 1 ? 'un mes más' : `unos ${n} meses`);

/** Lo que creció y para cuánto alcanza: { tono, icono, fuerte, texto }. */
export function textoCrecimiento(e) {
    const base = { tono: 'azul', icono: 'trending_up', fuerte: '' };
    if (e.meses === null) return { ...base, texto: 'En los últimos 30 días casi no creció.' };
    const crecio = `En los últimos 30 días creció ${tamano(e.nuevos)}. `;
    const ritmo = e.copiasFotos ? 'A este ritmo, contando las copias de seguridad, ' : 'A este ritmo ';
    if (e.meses < 1)  return { ...base, tono: 'naranja', texto: `${crecio}${ritmo}se llena en menos de un mes.` };
    if (e.meses > 36) return { ...base, texto: `${crecio}${ritmo}queda espacio para más de 3 años.` };
    return { ...base, tono: e.meses < 4 ? 'naranja' : 'azul', texto: `${crecio}${ritmo}queda espacio para ${enMeses(e.meses)}.` };
}

/** La franja del menú de soporte, o null si todavía hay espacio de sobra. */
export function avisoDePocoEspacio(e) {
    const p = e.plan ? e.total / e.plan * 100 : 0;
    if (p < e.avisoPorcentaje) return null;
    const cuando = e.meses === null || e.meses > 36 ? ''
        : e.meses < 1 ? ' A este ritmo se llena en menos de un mes.'
        : ` A este ritmo se llena en ${e.meses === 1 ? 'un mes' : `unos ${e.meses} meses`}.`;
    return { tono: p >= 95 ? 'roja' : 'naranja', icono: 'warning',
             fuerte: `El hosting está al ${Math.floor(p)} % de su espacio.`, texto: `${cuando} Toque Espacio para ver qué ocupa más.` };
}

/** "Medido hoy a las 8:10 a. m." */
export function textoMedido(e) {
    const dia = soloFecha(e.medidoEn);
    const cuando = dia === e.hoy ? 'hoy' : dia === sumarDias(e.hoy, -1) ? 'ayer' : `el ${fechaBreve(dia)}`;
    return `Medido ${cuando} a las ${horaDe(e.medidoEn)}`;
}

export const textoCrecioJardin = (j) => (j.nuevos > 0 ? `Creció ${tamano(j.nuevos)} en 30 días` : 'No creció en 30 días');
