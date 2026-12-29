/**
 * Retiro — Un niño que salió del jardín sin perder su historial (2026-12-29).
 *
 * Lo retira y lo reintegra sólo el director. Los datos salen de
 * estudiantes_retirados.php; aquí viven los textos y las reglas para leerlos.
 * Fijado en tests/retiro.test.mjs y, en Android, en su espejo Retiro.kt.
 */
import { fechaLegible } from './Directorio.js';

/** Los que se ofrecen; ninguno es obligatorio. "Otro" deja escribirlo. */
export const MOTIVOS_RETIRO = ['Terminó el año', 'Cambio de ciudad', 'Cambio de jardín', 'Decisión de la familia', 'Otro'];
export const MAX_MOTIVO = 100;

const nombreDe = (n) => `${n?.nombres ?? ''} ${n?.apellidos ?? ''}`.trim();
const esNina = (n) => ['F', 'FEMENINO'].includes(String(n?.genero ?? '').trim().toUpperCase());
/** "Retirada" para una niña; "Retirado" para los demás. */
const retirado = (n) => esNina(n) ? 'Retirada' : 'Retirado';

export class NinoRetirado {
    constructor({ id, nombres = '', apellidos = '', tipoDocumento = null, documento = null, fechaNacimiento = null,
                  genero = null, fotoPerfil = null, retiradoEn = null, motivo = null, retiradoPor = '', grupos = [] }) {
        Object.assign(this, { id, nombres, apellidos, tipoDocumento, documento, fechaNacimiento, genero, fotoPerfil,
                              retiradoEn, motivo, retiradoPor, grupos });
    }
}

/** ["Prejardín", "Ballet"] → "Estaba en Prejardín y Ballet"; sin grupos, "". */
export function textoEstabaEn(n) {
    const g = n.grupos ?? [];
    if (!g.length) return '';
    return 'Estaba en ' + (g.length === 1 ? g[0] : `${g.slice(0, -1).join(', ')} y ${g[g.length - 1]}`);
}

/** "Retirado el 29 de diciembre de 2026". */
export const textoRetiradoEl = (n) => `${retirado(n)} el ${fechaLegible(n.retiradoEn)}`;

/** Las líneas de la franja de su ficha, debajo de "Retirado el…". */
export function detalleDelRetiro(n) {
    return [
        [textoEstabaEn(n), n.motivo ? `Motivo: ${n.motivo}` : ''].filter(Boolean).join(' · '),
        n.retiradoPor ? `${esNina(n) ? 'La' : 'Lo'} retiró ${n.retiradoPor}` : '',
    ].filter(Boolean);
}

export const textoCuantosRetirados = (n) => `${n} ${n === 1 ? 'niño' : 'niños'}. Aquí puede consultarlos o reintegrarlos.`;
export const textoResumenRetirados = (total, visibles) => {
    const t = `${total} ${total === 1 ? 'niño retirado' : 'niños retirados'}`;
    return visibles === total ? t : `${visibles} de ${t}`;
};
export const TEXTO_SIN_RETIRADOS = 'No hay niños retirados.';
export const TEXTO_RETIRADOS = 'Estos niños ya no salen en ninguna lista. Su historial sigue guardado.';
export const TEXTO_HISTORIAL_GUARDADO = 'Para ver el detalle, reintégrelo.';

/** Lo que pasa al retirarlo, tal como sale en la confirmación. */
export function confirmacionRetirar(n) {
    return {
        titulo: `¿Retirar a ${nombreDe(n)} del jardín?`,
        puntos: [
            { icono: 'visibility_off', texto: 'Deja de salir en las listas, la asistencia y la agenda.' },
            { icono: 'lock',           texto: `Su familia deja de ver a ${n.nombres} en la app desde hoy.` },
            { icono: 'inventory_2',    fuerte: 'Nada se borra.', texto: 'Su historial queda guardado y usted puede reintegrarlo.' },
        ],
    };
}

/** El motivo que se guarda: el de la lista o, con "Otro", lo escrito. '' si no dijo. */
export function motivoElegido(opcion, escrito = '') {
    return (opcion === 'Otro' ? String(escrito ?? '').trim() || 'Otro' : String(opcion ?? '').trim()).slice(0, MAX_MOTIVO);
}

export const textoReintegrar = (n) => ({
    titulo: `¿Reintegrar a ${nombreDe(n)}?`,
    parrafos: ['Vuelve a salir en las listas con todo su historial, y su familia vuelve a verlo en la app con la misma contraseña.'],
});

/** Las cantidades de su historial, en el orden de la ficha. */
export function lineasDelHistorial(h) {
    const c = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
    return [
        { icono: 'check_circle',   titulo: 'Asistencia',    texto: c(h.asistencia, 'día registrado', 'días registrados') },
        { icono: 'calendar_today', titulo: 'Agenda diaria', texto: c(h.agenda, 'día', 'días') },
        { icono: 'edit_note',      titulo: 'Observaciones', texto: c(h.observaciones, 'nota', 'notas') },
        { icono: 'photo_library',  titulo: 'Fotos',         texto: c(h.fotos, 'foto', 'fotos') },
    ];
}
