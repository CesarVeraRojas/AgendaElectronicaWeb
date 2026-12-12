/**
 * Estudiante — Espejo de data.EstudianteAsistencia y data.Estudiante.
 */
export class Estudiante {
    constructor({
        id, nombres, apellidos, colegioId = null,
        tipoDocumento = null, documento = null, fechaNacimiento = null,
        genero = null, direccion = null, telefono = null, email = null,
        fotoPerfil = null,   // URL completa de la foto de perfil (2026-12-11) o null
    }) {
        this.id              = id;
        this.nombres         = nombres;
        this.apellidos       = apellidos;
        this.colegioId       = colegioId;
        this.tipoDocumento   = tipoDocumento;
        this.documento       = documento;
        this.fechaNacimiento = fechaNacimiento;
        this.genero          = genero;
        this.direccion       = direccion;
        this.telefono        = telefono;
        this.email           = email;
        this.fotoPerfil      = fotoPerfil;
    }

    /** Espejo de EstudianteAsistencia.nombreCompleto */
    get nombreCompleto() {
        return `${this.nombres} ${this.apellidos}`.trim();
    }
}

/** Datos completos para dar de alta un estudiante. Espejo de data.Estudiante. */
export class NuevoEstudiante {
    constructor(datos) {
        Object.assign(this, datos);
    }
}

/** Espejo de data.Padre — el acudiente que se crea junto al estudiante. */
export class Acudiente {
    constructor(datos) {
        Object.assign(this, datos);
    }

    /** Un acudiente sólo cuenta si TODOS sus campos vienen llenos (regla de CrearEstudianteActivity). */
    estaCompleto() {
        // La dirección es opcional desde el 2026-12-11; teléfono y correo, no
        // (con el correo entra a la app). El servidor exige lo mismo.
        const requeridos = [
            'tipoDocumento', 'documento', 'nombres', 'apellidos',
            'parentesco', 'telefono', 'email', 'password',
        ];
        return requeridos.every(c => String(this[c] ?? '').trim() !== '');
    }
}
