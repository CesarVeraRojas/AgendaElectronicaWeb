/**
 * HistorialSoporte — Qué hizo soporte, cuándo y a quién (2026-12-28). Sólo web
 * y sólo se lee. Las acciones son las de soporte_grupos_de_acciones() en PHP.
 */
import { soloFecha, sumarDias } from './EstadoJardin.js';

export const ACCIONES = {
    crear_jardin:           { texto: 'Creó un jardín',                     icono: 'add_business' },
    editar_jardin:          { texto: 'Editó los datos de un jardín',       icono: 'edit' },
    activar_jardin:         { texto: 'Pasó un jardín a activo',            icono: 'check_circle' },
    prueba_jardin:          { texto: 'Puso un jardín en prueba',           icono: 'hourglass_top' },
    suspender_jardin:       { texto: 'Suspendió un jardín',                icono: 'pause_circle' },
    nota_jardin:            { texto: 'Cambió la nota de un jardín',        icono: 'sticky_note_2' },
    poner_logo:             { texto: 'Puso el logo de un jardín',          icono: 'image' },
    quitar_logo:            { texto: 'Quitó el logo de un jardín',         icono: 'hide_image' },
    agregar_director:       { texto: 'Agregó un director',                 icono: 'person_add' },
    restablecer_contrasena: { texto: 'Restableció una contraseña',         icono: 'key' },
    desbloquear_cuenta:     { texto: 'Desbloqueó una cuenta',              icono: 'lock_open' },
    desactivar_cuenta:      { texto: 'Desactivó una cuenta',               icono: 'block' },
    reactivar_cuenta:       { texto: 'Reactivó una cuenta',                icono: 'how_to_reg' },
    corregir_cuenta:        { texto: 'Corrigió los datos de una cuenta',   icono: 'edit' },
    autorizar_acudiente:    { texto: 'Autorizó a un acudiente en otro jardín', icono: 'how_to_reg' },
    retirar_autorizacion:   { texto: 'Retiró una autorización',            icono: 'person_remove' },
    publicar_aviso:         { texto: 'Publicó un aviso',                   icono: 'campaign' },
    editar_aviso:           { texto: 'Corrigió un aviso',                  icono: 'edit' },
    quitar_aviso:           { texto: 'Quitó un aviso',                     icono: 'visibility_off' },
};

export const PERIODOS = [
    { valor: '30', etiqueta: 'Últimos 30 días' }, { valor: '90', etiqueta: 'Últimos 3 meses' },
    { valor: '365', etiqueta: 'Último año' }, { valor: '0', etiqueta: 'Todo' },
];
export const GRUPOS_ACCIONES = [
    { valor: '', etiqueta: 'Todo' }, { valor: 'jardines', etiqueta: 'Jardines y directores' },
    { valor: 'cuentas', etiqueta: 'Cuentas y contraseñas' }, { valor: 'familias', etiqueta: 'Familias de otro jardín' },
    { valor: 'avisos', etiqueta: 'Avisos' },
];

const PERSONAS = { director: 'dirección', profesional: 'profesional', padre: 'acudiente' };
const DIAS  = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto',
               'septiembre', 'octubre', 'noviembre', 'diciembre'];

export class AnotacionSoporte {
    constructor({ id, soporte, accion, jardines = '', personaTipo = null, personaNombre = null, detalle = null, cuando }) {
        Object.assign(this, { id, soporte, accion, jardines, personaTipo, personaNombre, detalle, cuando });
    }
}

/** Una acción que esta web todavía no conoce se muestra igual, sin romper nada. */
export const queHizo = (a) => ACCIONES[a.accion] ?? { texto: 'Otra acción', icono: 'history' };

/** "María Gómez, acudiente · Jardín Arcoíris" */
export function aQuien(a) {
    const persona = a.personaNombre ? [a.personaNombre, PERSONAS[a.personaTipo]].filter(Boolean).join(', ') : '';
    return [persona, a.jardines].filter(Boolean).join(' · ');
}

/** "2026-12-28 15:14:00" → "3:14 p. m." */
export function horaDe(cuando) {
    const m = /[ T](\d{2}):(\d{2})/.exec(String(cuando ?? ''));
    if (!m) return '';
    const h = Number(m[1]);
    return `${h % 12 || 12}:${m[2]} ${h < 12 ? 'a. m.' : 'p. m.'}`;
}

/** "Hoy, lunes 28 de diciembre"; con el año si no es el de hoy. */
export function tituloDelDia(dia, hoy) {
    const [y, m, d] = dia.split('-').map(Number);
    const texto = `${DIAS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]} ${d} de ${MESES[m - 1]}`
        + (hoy && !hoy.startsWith(`${dia.slice(0, 4)}-`) ? ` de ${y}` : '');
    if (dia === hoy) return `Hoy, ${texto}`;
    if (hoy && dia === sumarDias(hoy, -1)) return `Ayer, ${texto}`;
    return texto[0].toUpperCase() + texto.slice(1);
}

/** Las anotaciones, en el orden en que llegan, separadas por día. */
export function porDias(anotaciones) {
    const dias = [];
    for (const a of anotaciones) {
        const dia = soloFecha(a.cuando) ?? '';
        if (dias.at(-1)?.dia !== dia) dias.push({ dia, anotaciones: [] });
        dias.at(-1).anotaciones.push(a);
    }
    return dias;
}
