/**
 * Jardin — Un jardín cliente de AgendaKids, visto por soporte (BL-74).
 *
 * Sólo existe en la web: dar de alta jardines es trabajo de soporte, desde el
 * computador. Las reglas del alta repiten con las MISMAS palabras las de
 * soporte_alta_jardin.php, para avisar antes de enviar; el servidor vuelve a
 * comprobarlo todo.
 */

/** Documentos de una persona adulta (el servidor acepta los mismos). */
export const TIPOS_DOCUMENTO_DIRECTOR = [
    { valor: 'CC',  etiqueta: 'Cédula de ciudadanía' },
    { valor: 'CE',  etiqueta: 'Cédula de extranjería' },
    { valor: 'PA',  etiqueta: 'Pasaporte' },
    { valor: 'PPT', etiqueta: 'Permiso por Protección Temporal' },
];

export const MIN_CONTRASENA_DIRECTOR = 8;

export class Jardin {
    constructor({ id, nombre, direccion = null, correo = null, creado = null, directores = [],
                  alumnos = 0, grupos = 0, profesionales = 0, familias = 0, logo = null, logoUrl = null,
                  estado = 'activo', pruebaInicio = null, pruebaFin = null, suspendidoEn = null,
                  motivoSuspension = null, nota = null, ultimaActividad = null }) {
        this.id            = id;
        this.nombre        = nombre;
        this.direccion     = direccion;
        this.correo        = correo;
        this.creado        = creado;
        this.directores    = directores;     // [{ id, nombre, nombres, apellidos, email, telefono }]
        this.alumnos       = alumnos;
        this.grupos        = grupos;
        this.profesionales = profesionales;
        this.familias      = familias;
        this.logo          = logo;           // "colegio_7.png" o null si aún no tiene
        this.logoUrl       = logoUrl;        // para verlo en "Ver jardín" (2026-12-15)
        // Pruebas y clientes (2026-12-15): las reglas están en EstadoJardin.js
        Object.assign(this, { estado, pruebaInicio, pruebaFin, suspendidoEn, motivoSuspension, nota, ultimaActividad });
    }
}

/** Lo que soporte escribe en el formulario de alta. */
export class NuevoJardin {
    constructor({ nombre = '', direccion = '', correo = '',
                  director = { nombres: '', apellidos: '', tipoDocumento: 'CC', documento: '', email: '', telefono: '', password: '' },
                  prueba = null } = {}) {
        this.nombre    = nombre;
        this.direccion = direccion;
        this.correo    = correo;
        this.director  = director;
        this.prueba    = prueba;   // { inicio, fin } o null si nace como cliente activo
    }
}

const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const t = (x) => String(x ?? '').trim();

/** Los datos de un director nuevo, en el alta o al agregar otro (2026-12-15). Sin la contraseña. */
export function validarDirector(d) {
    if (!t(d?.nombres) || !t(d?.apellidos)) return 'Los nombres y apellidos del director son obligatorios.';
    if (!TIPOS_DOCUMENTO_DIRECTOR.some(x => x.valor === d.tipoDocumento) || !t(d.documento))
                                            return 'El tipo y el número de documento del director son obligatorios.';
    if (!CORREO.test(t(d.email)))           return 'El correo del director no es válido.';
    return null;
}

// ── El logo, desde "Ver jardín" (2026-12-15) ──

export const TIPOS_LOGO = ['image/png', 'image/jpeg', 'image/webp'];
export const MAX_MB_LOGO = 10;

/** ¿Sirve este archivo como logo? El texto del error, o null. El servidor lo vuelve a mirar por dentro. */
export function validarLogo(archivo) {
    if (!archivo)                                     return 'Elija la imagen del logo.';
    if (!TIPOS_LOGO.includes(archivo.type))           return 'El logo debe ser una imagen PNG, JPG o WebP.';
    if (archivo.size > MAX_MB_LOGO * 1024 * 1024)     return `El logo pesa más de ${MAX_MB_LOGO} MB. Use una imagen más liviana.`;
    return null;
}

/**
 * Lo que se exige antes de dar de alta: el texto del primer error, o null si
 * está bien. Mismas palabras que el servidor.
 */
export function validarNuevoJardin(n) {
    const d = n?.director ?? {};
    if (!t(n?.nombre))                                         return 'El nombre del jardín es obligatorio.';
    if (t(n?.correo) && !CORREO.test(t(n.correo)))             return 'El correo del jardín no es válido.';
    const error = validarDirector(d);
    if (error)                                                 return error;
    if (String(d.password ?? '').length < MIN_CONTRASENA_DIRECTOR)
                                                               return `La contraseña inicial debe tener al menos ${MIN_CONTRASENA_DIRECTOR} caracteres.`;
    return null;
}

/**
 * Lo que soporte corrige de un jardín ya creado (2026-11-20): sus datos y los
 * de sus directores. Ni el documento ni la contraseña del director.
 */
export class JardinEditado {
    constructor({ id, nombre = '', direccion = '', correo = '', directores = [] }) {
        this.id         = id;
        this.nombre     = nombre;
        this.direccion  = direccion;
        this.correo     = correo;
        this.directores = directores;   // [{ id, nombres, apellidos, email, telefono }]
    }

    /** El formulario arranca con lo que hay. */
    static desde(j) {
        return new JardinEditado({
            id: j.id, nombre: j.nombre ?? '', direccion: j.direccion ?? '', correo: j.correo ?? '',
            directores: j.directores.map(d => ({ id: d.id, nombres: d.nombres ?? '', apellidos: d.apellidos ?? '',
                                                 email: d.email ?? '', telefono: d.telefono ?? '' })),
        });
    }
}

/** El primer error de la edición, o null. Mismas palabras que soporte_editar_jardin.php. */
export function validarJardinEditado(e) {
    if (!t(e?.nombre))                             return 'El nombre del jardín es obligatorio.';
    if (t(e?.correo) && !CORREO.test(t(e.correo))) return 'El correo del jardín no es válido.';
    const vistos = new Set();
    for (const d of e?.directores ?? []) {
        if (!t(d.nombres) || !t(d.apellidos))      return 'Los nombres y apellidos del director son obligatorios.';
        if (!CORREO.test(t(d.email)))              return 'El correo del director no es válido.';
        const correo = t(d.email).toLowerCase();
        if (vistos.has(correo))                    return 'Dos directores no pueden tener el mismo correo.';
        vistos.add(correo);
    }
    return null;
}

/** "2 alumnos · 1 grupo · 1 profesional · 1 familia", con singulares bien puestos. */
export function textoCifras(j) {
    const c = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
    return [c(j.alumnos, 'alumno', 'alumnos'), c(j.grupos, 'grupo', 'grupos'),
            c(j.profesionales, 'profesional', 'profesionales'), c(j.familias, 'familia', 'familias')].join(' · ');
}

/** Qué decir del logo en la lista: si ya está, y si no, dónde se pone. */
export function textoLogo(j) {
    return j.logo ? 'Con logo' : 'Sin logo: súbalo desde Ver jardín';
}

/**
 * Una contraseña inicial para el director: 12 caracteres sin los que se
 * confunden al dictarlos (0/O, 1/l/I). Se la entrega soporte al director.
 */
export function generarContrasena(aleatorio = (n) => crypto.getRandomValues(new Uint32Array(n))) {
    const letras = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    return Array.from(aleatorio(12), v => letras[v % letras.length]).join('');
}
