/**
 * Cuenta — La cuenta de un director, profesional o acudiente, vista por
 * soporte (2026-11-20): para atender "no puedo entrar", restablecer la
 * contraseña y desactivar o reactivar el acceso.
 *
 * Sólo existe en la web, como todo lo de soporte. El servidor
 * (soporte_usuarios.php) no manda documento, teléfono ni nada de niños.
 */

export const MIN_LETRAS_BUSQUEDA = 3;

export const TIPOS_CUENTA = {
    director:    'Director(a)',
    profesional: 'Profesional',
    padre:       'Acudiente',
};

export class Cuenta {
    constructor({ tipo, id, nombre, email = '', jardines = [], activo = true, tieneContrasena = true,
                  ultimoIngreso = null, ultimaActividad = null, sesionesAbiertas = 0, pausa = null }) {
        this.tipo             = tipo;              // 'director' | 'profesional' | 'padre'
        this.id               = id;
        this.nombre           = nombre;
        this.email            = email;
        this.jardines         = jardines;          // [{ id, nombre }]
        this.activo           = activo;
        this.tieneContrasena  = tieneContrasena;
        this.ultimoIngreso    = ultimoIngreso;     // 'AAAA-MM-DD HH:MM:SS' o null
        this.ultimaActividad  = ultimaActividad;
        this.sesionesAbiertas = sesionesAbiertas;
        this.pausa            = pausa;             // { minutos, hora } si está en pausa por escribir mal la contraseña
    }
}

/** Mismo texto que el servidor. */
export function validarBusqueda(q) {
    return String(q ?? '').trim().length < MIN_LETRAS_BUSQUEDA
        ? `Escriba al menos ${MIN_LETRAS_BUSQUEDA} letras para buscar.`
        : null;
}

export const textoTipo = (c) => TIPOS_CUENTA[c.tipo] ?? c.tipo;

/** "Happy Children" · "Happy Children, Arcoíris" · "Sin jardín". */
export function textoJardines(c) {
    return c.jardines.length ? c.jardines.map(j => j.nombre).join(', ') : 'Sin jardín';
}

/**
 * Lo primero que soporte necesita saber del estado de la cuenta, de lo más
 * grave a lo normal.
 */
export function estadoCuenta(c) {
    if (!c.activo)          return { texto: 'Desactivada: no puede entrar', aviso: true };
    if (!c.tieneContrasena) return { texto: 'Sin contraseña: todavía no puede entrar', aviso: true };
    return { texto: 'Activa', aviso: false };
}

/** "Podrá entrar de nuevo a las 3:25 p. m. (faltan 11 minutos)." */
export function textoPausa(c) {
    const { minutos, hora } = c.pausa;
    return `Podrá entrar de nuevo a las ${hora} (${minutos === 1 ? 'falta 1 minuto' : `faltan ${minutos} minutos`}).`;
}

// ── Corregir correo o documento (2026-12-28) ──
// Sólo la de un acudiente con hijos en más de un jardín: la de uno solo la
// corrige su dirección. Mismos textos que soporte_corregir_cuenta.php.

export const sePuedeCorregir = (c) => c.tipo === 'padre' && c.jardines.length > 1;

export const TIPOS_DOCUMENTO_CUENTA = [
    { valor: 'CC', etiqueta: 'Cédula de ciudadanía' },
    { valor: 'CE', etiqueta: 'Cédula de extranjería' },
    { valor: 'PA', etiqueta: 'Pasaporte' },
];
export const nombreTipoDocumento = (t) => TIPOS_DOCUMENTO_CUENTA.find(x => x.valor === t)?.etiqueta ?? (t || 'Documento');

/** Lo que de verdad cambia: [{ campo, antes, ahora }]. */
export function cambiosDeCuenta(actual, nuevo) {
    const cambios = [];
    if (nuevo.email && nuevo.email.toLowerCase() !== String(actual.email ?? '').toLowerCase())
        cambios.push({ campo: 'Correo', antes: actual.email || 'Sin correo', ahora: nuevo.email.toLowerCase() });
    if (nuevo.tipoDocumento && nuevo.tipoDocumento !== actual.tipoDocumento)
        cambios.push({ campo: 'Tipo de documento', antes: nombreTipoDocumento(actual.tipoDocumento), ahora: nombreTipoDocumento(nuevo.tipoDocumento) });
    if (nuevo.documento)
        cambios.push({ campo: 'Número de documento', antes: `Termina en ${actual.documentoFinal}`, ahora: nuevo.documento });
    return cambios;
}

export function validarCorreccion(actual, nuevo) {
    if (nuevo.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nuevo.email)) return 'El correo nuevo no es válido.';
    if (nuevo.documento && !/^[0-9A-Za-z]{1,50}$/.test(nuevo.documento)) return 'Escriba el número de documento, sin puntos ni espacios.';
    return cambiosDeCuenta(actual, nuevo).length ? null : 'Escriba el dato que quiere corregir.';
}

/** "1 sesión abierta" · "3 sesiones abiertas" · "Sin sesiones abiertas". */
export function textoSesiones(c) {
    const n = c.sesionesAbiertas;
    if (!n) return 'Sin sesiones abiertas';
    return n === 1 ? '1 sesión abierta' : `${n} sesiones abiertas`;
}

/** Qué pasará, para la confirmación. */
export function textoConfirmarDesactivar(c) {
    const base = `${c.nombre} no podrá entrar a AgendaKids y se cerrarán sus sesiones abiertas. No se borra nada de lo que escribió o subió.`;
    return c.tipo === 'director'
        ? `${base} Si es el único director, nadie podrá administrar el jardín.`
        : base;
}
