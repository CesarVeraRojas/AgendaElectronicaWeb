/**
 * Matricula.js — Matricular hermanos (2026-12-14): elegir un acudiente que ya
 * está registrado en el jardín en vez de crearlo otra vez.
 *
 * Aquí viven TODOS los textos y reglas de la pantalla (Crear Estudiante), sin
 * tocar el DOM ni la red: Android 3.0 los copia tal cual.
 *
 * Un acudiente del jardín, como lo da acudientes_del_jardin.php (ya mapeado):
 *   { id, tipoDocumento, documento, nombres, apellidos, parentesco, telefono,
 *     email, activo, hijos: [ { id, nombre, grupos: ['Exploradores'] } ] }
 */

export const MODO_NUEVO = 'nuevo';
export const MODO_REGISTRADO = 'registrado';

export const PISTA_HERMANO = '¿Es hermano de un niño del jardín? Toque Ya registrado y busque a la mamá o al papá: '
    + 'no hay que volver a escribir sus datos ni crearle otra contraseña.';
export const ETIQUETA_BUSCAR = 'Buscar acudiente del jardín';
export const AYUDA_BUSCAR = 'Por nombre, apellido o documento del acudiente, o por el nombre del hermano.';
export const SIN_RESULTADOS = 'No hay acudientes del jardín con ese nombre o documento. Si es una familia nueva, toque Nuevo.';
export const ESCRIBA_PARA_BUSCAR = 'Escriba al menos 2 letras o números.';
export const NOTA_DESACTIVADA = 'Su cuenta está desactivada: no podrá entrar a la app hasta que soporte la reactive.';
/** Familia de otro jardín que soporte autorizó (2026-12-15). */
export const AUTORIZADO_POR_SOPORTE = 'Autorizado por soporte · aún sin hijos en este jardín';
export const ACUDIENTE_DE_RETIRADO = 'Acudiente de un niño retirado del jardín';
export const MAXIMO_RESULTADOS = 8;
export const MINIMO_BUSQUEDA = 2;

export const AVISO_OTRO_JARDIN = Object.freeze({
    titulo: 'Este acudiente ya tiene cuenta en AgendaKids, en otro jardín',
    texto: 'Por seguridad no se puede vincular desde aquí. Escriba a soporte: lo autorizamos y podrá matricular con su misma cuenta.',
});

/** "  María  GÓMEZ " → "maria gomez": para buscar sin tildes, mayúsculas ni espacios de más. */
export function normalizar(texto) {
    return String(texto ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '')
        .toLowerCase().replace(/\s+/g, ' ').trim();
}

export const nombreCompleto = (a) => `${a?.nombres ?? ''} ${a?.apellidos ?? ''}`.replace(/\s+/g, ' ').trim();

/** Primer nombre: "María José" → "María". */
export const primerNombre = (texto) => String(texto ?? '').trim().split(/\s+/)[0] ?? '';

/** Iniciales del acudiente: nombre y primer apellido ("MG"). */
export function inicialesAcudiente(a) {
    const n = primerNombre(a?.nombres).charAt(0);
    const p = primerNombre(a?.apellidos).charAt(0);
    return (n + p).toUpperCase() || '?';
}

/** "Andrea", "Andrea y Tomás", "Andrea, Sara y Tomás". */
export function enLista(nombres) {
    const n = nombres.filter(Boolean);
    if (n.length <= 1) return n[0] ?? '';
    return `${n.slice(0, -1).join(', ')} y ${n.at(-1)}`;
}

/** "Mamá · CC 52345678" */
export function textoParentescoDocumento(a) {
    return [a?.parentesco, [a?.tipoDocumento, a?.documento].filter(Boolean).join(' ')].filter(Boolean).join(' · ');
}

/** "310 555 1234 · maria@correo.com" (lo que haya). */
export function textoContacto(a) {
    return [a?.telefono, a?.email].map(v => String(v ?? '').trim()).filter(Boolean).join(' · ');
}

/** "Acudiente de Andrea Ramírez Gómez (Exploradores)"; con varios niños, cada uno con su grupo. */
export function textoHijos(a) {
    if (a?.autorizado && !a.hijos?.length) return AUTORIZADO_POR_SOPORTE;
    if (a?.deRetirado && !a.hijos?.length) return ACUDIENTE_DE_RETIRADO;
    const hijos = (a?.hijos ?? []).map(h => h.grupos?.length ? `${h.nombre} (${h.grupos.join(', ')})` : h.nombre);
    return hijos.length ? `Acudiente de ${enLista(hijos)}` : '';
}

/**
 * Los acudientes que coinciden con lo escrito: nombre, apellido, documento o
 * nombre de alguno de sus niños. Sin tildes ni mayúsculas, todas las palabras
 * tienen que aparecer. `excluir`: ids ya elegidos en la otra sección.
 */
export function buscarAcudientes(lista, texto, excluir = []) {
    const palabras = normalizar(texto).split(' ').filter(Boolean);
    if (normalizar(texto).replace(/\s/g, '').length < MINIMO_BUSQUEDA) return [];
    const fuera = new Set(excluir.map(String));
    return (lista ?? [])
        .filter(a => !fuera.has(String(a.id)))
        .filter(a => {
            const pajar = normalizar([a.nombres, a.apellidos, a.documento,
                                      ...(a.hijos ?? []).map(h => h.nombre)].join(' '));
            return palabras.every(p => pajar.includes(p));
        })
        .slice(0, MAXIMO_RESULTADOS);
}

/**
 * La nota verde bajo el acudiente elegido:
 * "Se vincula con su cuenta actual: María entra con el mismo correo y
 *  contraseña, y verá a Andrea y a Tomás."
 */
export function notaVinculo(a, nombreNino) {
    const quien = primerNombre(a?.nombres) || 'El acudiente';
    const ninos = [...(a?.hijos ?? []).map(h => primerNombre(h.nombre)), primerNombre(nombreNino)].filter(Boolean);
    const lista = enLista(ninos.map((n, i) => (i === 0 ? n : `a ${n}`)));   // "Andrea y a Tomás"
    const veraA = !lista ? 'verá al niño que está matriculando'
        : primerNombre(nombreNino) ? `verá a ${lista}`
        : `verá a ${lista} y al niño que está matriculando`;
    return `Se vincula con su cuenta actual: ${quien} entra con el mismo correo y contraseña, y ${veraA}.`;
}

/** El aviso naranja cuando, en "Nuevo", se escribe un documento que ya es de un acudiente del jardín. */
export function avisoDocumentoDelJardin(a) {
    const quien = nombreCompleto(a);
    const parentesco = a?.parentesco ? ` (${a.parentesco})` : '';
    const hijos = enLista((a?.hijos ?? []).map(h => h.nombre));
    return {
        titulo: 'Este documento ya está registrado',
        texto: `Es de ${quien}${parentesco}${hijos ? `, acudiente de ${hijos}` : ''}. Si es la misma persona, `
             + 'use su cuenta: no hace falta escribir el resto.',
        usar: 'Usar su cuenta',
        revisar: 'Revisar el número',
    };
}

/** ¿Vale la pena preguntar al servidor por este documento? (como lo valida el servidor). */
export const documentoConsultable = (doc) => /^[0-9A-Za-z]{5,}$/.test(String(doc ?? '').trim());

/**
 * El diálogo final: "Tomás quedó matriculado".
 * @param {object} r   respuesta mapeada de la matrícula
 * @param {string} genero  'Masculino' | 'Femenino' | 'Otro' (del formulario)
 */
export function resumenMatricula(r, genero = '') {
    const nombre = primerNombre(r?.nombre) || 'El niño';
    const terminacion = genero === 'Femenino' ? 'matriculada' : 'matriculado';
    const parrafos = [];
    if (r?.grupo?.nombre) parrafos.push(`Grupo: ${r.grupo.nombre}.`);

    const ya = (r?.acudientes ?? []).filter(a => a.reutilizado);
    const nuevos = (r?.acudientes ?? []).filter(a => !a.reutilizado);
    if (ya.length) {
        const ninos = enLista([...new Set(ya.flatMap(a => a.hijos ?? []).map(primerNombre))]
            .map((n, i) => (i === 0 ? n : `a ${n}`)));
        parrafos.push(`${ya.length > 1 ? 'Acudientes' : 'Acudiente'}: ${enLista(ya.map(a => a.nombre))}, `
            + `con ${ya.length > 1 ? 'sus cuentas' : 'su cuenta'} de siempre. `
            + `Desde ahora ${ya.length > 1 ? 'ven' : 've'} a ${ninos} en la app.`);
    }
    if (nuevos.length) {
        parrafos.push(`${nuevos.length > 1 ? 'Cuentas nuevas' : 'Cuenta nueva'}: ${enLista(nuevos.map(a => a.nombre))}. `
            + `${nuevos.length > 1 ? 'Entran a la app con su correo y la contraseña que les' : 'Entra a la app con su correo y la contraseña que le'} puso.`);
    }
    return {
        titulo: `${nombre} quedó ${terminacion}`,
        parrafos,
        otro: 'Matricular otro',
        ficha: 'Ver su ficha',
    };
}

export const ERROR_MISMO_ACUDIENTE = 'Eligió dos veces al mismo acudiente.';
export const ERROR_PRIMER_ACUDIENTE = 'Complete los datos obligatorios (*) del primer acudiente, o elija uno ya registrado.';
