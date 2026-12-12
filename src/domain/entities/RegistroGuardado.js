/**
 * RegistroGuardado — Abrir la agenda diaria y la asistencia ya guardadas
 * (2026-12-12), para corregir sólo lo necesario.
 *
 * Las franjas dicen quién guardó y cuándo: "Guardada hoy a las 3:15 p. m. por
 * Marta Ríos". El servidor manda la hora ya en hora de Colombia, con su desfase
 * ("2026-12-12T15:15:00-05:00"): aquí se LEE del texto, sin pasar por Date, para
 * que no la mueva la zona horaria del equipo. Fijadas en
 * tests/registro-guardado.test.mjs.
 */

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
               'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/** "AAAA-MM-DD" del día anterior. */
function diaAnterior(iso) {
    const [a, m, d] = iso.split('-').map(Number);
    const f = new Date(Date.UTC(a, m - 1, d - 1));
    return f.toISOString().slice(0, 10);
}

/** "15:15" → "3:15 p. m."; "00:05" → "12:05 a. m."; "12:00" → "12:00 m." */
export function horaLegible(hh, mm) {
    const h = Number(hh), min = String(mm).padStart(2, '0');
    if (h === 12 && Number(mm) === 0) return '12:00 m.';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}:${min} ${h < 12 ? 'a. m.' : 'p. m.'}`;
}

/**
 * "Guardada hoy a las 3:15 p. m. por Marta Ríos", "…ayer…", "…el 10 de
 * diciembre…". Sin hora: "Guardada por Marta Ríos"; sin nada: "Ya está guardada".
 */
export function textoGuardada({ en = null, por = null } = {}, hoy) {
    const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})/.exec(String(en ?? ''));
    const quien = por ? ` por ${por}` : '';
    if (!m) return por ? `Guardada${quien}` : 'Ya está guardada';
    const [, dia, hh, mm] = m;
    let cuando;
    if (dia === hoy) cuando = 'hoy';
    else if (hoy && dia === diaAnterior(hoy)) cuando = 'ayer';
    else {
        const [a, mes, d] = dia.split('-').map(Number);
        cuando = `el ${d} de ${MESES[mes - 1]}` + (hoy && Number(hoy.slice(0, 4)) !== a ? ` de ${a}` : '');
    }
    return `Guardada ${cuando} a las ${horaLegible(hh, mm)}${quien}`;
}

const primerNombre = (n) => String(n?.nombres ?? '').trim().split(/\s+/)[0] || 'El niño';

/* ── Agenda Diaria ───────────────────────────────────────────── */

/** La franja verde: {titulo, texto}. */
export function avisoAgendaGuardada(nino, agenda, hoy) {
    return {
        titulo: `${primerNombre(nino)} ya tiene la agenda de este día`,
        texto: `${textoGuardada({ en: agenda?.guardadaEn, por: agenda?.autorNombre }, hoy)}. `
             + 'Está cargada abajo: cambie sólo lo que necesite y toque Guardar cambios.',
    };
}

/** La franja gris. */
export function avisoAgendaNueva(nino) {
    return {
        titulo: 'Agenda nueva',
        texto: `${primerNombre(nino)} todavía no tiene la agenda de este día. El formulario empieza vacío.`,
    };
}

export const BOTON_GUARDAR_CAMBIOS = 'Guardar cambios';
export const BOTON_GUARDAR_AGENDA  = 'Guardar Agenda Diaria';
export const BOTON_GUARDAR_ASISTENCIA = 'Guardar Asistencia';

/** Antes de cambiar de niño, de grupo o de fecha con cambios sin guardar. */
export function confirmacionSinGuardar(nino) {
    const nombre = primerNombre(nino);
    return {
        titulo: 'Hay cambios sin guardar',
        parrafos: [`Marcó cosas en la agenda de ${nombre} que todavía no ha guardado. Si sigue, se pierden.`],
        aceptar: 'Seguir sin guardar',
        cancelar: `Volver a ${nombre}`,
    };
}

/* ── Asistencia ──────────────────────────────────────────────── */

/**
 * La lista del grupo con lo ya registrado. `registros`: [{estudianteId, estado}].
 * Quien no tiene registro empieza en ASISTIO y va marcado `sinRegistrar`.
 * @returns {{estudiante, estado, sinRegistrar}[]}
 */
export function listaConRegistros(estudiantes = [], registros = [], estadoInicial = 'ASISTIO') {
    const porId = new Map(registros.map(r => [String(r.estudianteId), String(r.estado).toUpperCase()]));
    return estudiantes.map(e => {
        const estado = porId.get(String(e.id));
        return { estudiante: e, estado: estado ?? estadoInicial, sinRegistrar: registros.length > 0 && !estado };
    });
}

/** La franja de Asistencia: verde si ya hay registros, gris si es un día nuevo. */
export function avisoAsistencia(lista, guardada, hoy, nombreGrupo = '') {
    const registrados = lista.filter(i => !i.sinRegistrar).length;
    const hay = lista.length > 0 && lista.some(i => !i.sinRegistrar) && guardada !== undefined && guardada !== null;
    if (!hay) {
        return {
            tipo: 'nueva',
            titulo: 'Lista nueva',
            texto: `Aún no se ha pasado lista${nombreGrupo ? ` de ${nombreGrupo}` : ''} este día. `
                 + 'Todos empiezan en Asistio: cambie a los que llegaron tarde o faltaron.',
        };
    }
    const cuantos = registrados === lista.length
        ? (lista.length === 1 ? 'El niño' : `Los ${lista.length} niños`)
        : `${registrados} de ${lista.length} niños`;
    const faltan = lista.length - registrados;
    return {
        tipo: 'guardada',
        titulo: 'La asistencia de este día ya está registrada',
        texto: `${cuantos}. ${textoGuardada(guardada, hoy)}. Está cargada tal como se guardó: cambie sólo lo que necesite.`
             + (faltan ? ` ${faltan === 1 ? 'Un niño aparece' : `${faltan} niños aparecen`} como Sin registrar: empiezan en Asistio.` : ''),
    };
}

export const ETIQUETA_SIN_REGISTRAR = 'Sin registrar';
