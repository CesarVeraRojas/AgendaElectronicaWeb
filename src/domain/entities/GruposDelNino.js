/**
 * GruposDelNino — Un niño en varios grupos (2026-12-11).
 *
 * Ballet, Karate o Fútbol son grupos normales: un niño puede estar en su salón
 * y además en esos grupos, para recibir los mensajes y las fotos de cada uno.
 * Desde el Directorio el director agrega niños a un grupo y los quita de él.
 *
 * Regla: un niño nunca queda sin ningún grupo (el servidor responde 409 y aquí
 * se avisa antes de intentarlo). Fijadas en tests/grupos-del-nino.test.mjs.
 */
import { normalizar } from './Directorio.js';

/** Un grupo, tal como se nombra en estas pantallas. */
export const grupoCorto = (g) => ({ id: Number(g.id), nombre: String(g.nombre ?? g.nombreGrupo ?? g.nombre_grupo ?? '') });

const porNombre = (a, b) => normalizar(a.nombre).localeCompare(normalizar(b.nombre), 'es');

/**
 * Las pertenencias de todo el jardín ([{estudianteId, grupoId, nombreGrupo}])
 * agrupadas por niño: Map(estudianteId → [{id, nombre}] por nombre).
 */
export function agruparPertenencias(pertenencias = []) {
    const mapa = new Map();
    for (const p of pertenencias) {
        const id = Number(p.estudianteId);
        if (!mapa.has(id)) mapa.set(id, []);
        mapa.get(id).push({ id: Number(p.grupoId), nombre: String(p.nombreGrupo ?? '') });
    }
    for (const lista of mapa.values()) lista.sort(porNombre);
    return mapa;
}

/** "Exploradores", "Exploradores y Karate", "Exploradores, Fútbol y Karate". */
export function listaConY(nombres = []) {
    if (nombres.length <= 1) return nombres.join('');
    return `${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}`;
}

/** En la lista de un grupo: "También en Exploradores", o '' si sólo está en ese. */
export function textoTambienEn(gruposDelNino = [], grupoActualId) {
    const otros = gruposDelNino.filter(g => String(g.id) !== String(grupoActualId)).map(g => g.nombre);
    return otros.length ? `También en ${listaConY(otros)}` : '';
}

/** En la lista para agregar: "Párvulos · Fútbol", o "Sin grupo". */
export const textoGruposDe = (gruposDelNino = []) =>
    gruposDelNino.length ? gruposDelNino.map(g => g.nombre).join(' · ') : 'Sin grupo';

export const estaEnGrupo = (gruposDelNino = [], grupoId) => gruposDelNino.some(g => String(g.id) === String(grupoId));

/** Sólo se puede quitar a un niño de un grupo si le queda al menos otro. */
export const puedeQuitarse = (gruposDelNino = []) => gruposDelNino.length > 1;

export const tituloGrupos = (n) => n === 1 ? 'Grupo (1)' : `Grupos (${n})`;

/** Botón de la pantalla "Agregar niños": cuántos se van a agregar. */
export function textoBotonAgregar(cuantos, grupo) {
    if (!cuantos) return 'Marque los niños que quiere agregar';
    return cuantos === 1 ? `Agregar 1 niño a ${grupo}` : `Agregar ${cuantos} niños a ${grupo}`;
}

/** Al terminar de agregar varios: "3 niños agregados a Ballet." */
export const textoAgregados = (cuantos, grupo) =>
    cuantos === 1 ? `1 niño agregado a ${grupo}.` : `${cuantos} niños agregados a ${grupo}.`;

const nombreCompleto = (n) => `${n.nombres ?? ''} ${n.apellidos ?? ''}`.trim();

/** La confirmación antes de quitar. `gruposDelNino` son TODOS sus grupos, incluido el que se quita. */
export function confirmacionQuitar(nino, grupo, gruposDelNino = []) {
    const otros = gruposDelNino.filter(g => String(g.id) !== String(grupo.id)).map(g => g.nombre);
    return {
        titulo: `¿Quitar a ${nombreCompleto(nino)} del grupo ${grupo.nombre}?`,
        parrafos: [
            `Dejará de recibir los mensajes y las fotos que se envíen a ${grupo.nombre}.`
                + (otros.length ? ` Sigue en ${listaConY(otros)}.` : ''),
            'No se borra nada de lo que ya tiene: fotos, mensajes, asistencia y agenda.',
        ],
    };
}

/** El aviso cuando se intenta quitar a un niño de su único grupo. */
export function avisoUltimoGrupo(nino, grupo) {
    const nombre = String(nino.nombres ?? '').trim() || 'El niño';
    return {
        titulo: `${nombre} debe quedar en al menos un grupo`,
        parrafos: [
            `${grupo.nombre} es el único grupo de ${nombreCompleto(nino)}. Si lo quitamos, desaparecería de `
                + 'Asistencia, Agenda Diaria, Fotos y del Directorio.',
            `Si quiere cambiarlo de grupo, primero agréguelo al nuevo y después quítelo de ${grupo.nombre}.`,
        ],
    };
}
