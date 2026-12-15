/**
 * Padre — El acudiente ya registrado, tal como lo devuelven
 * `listar_padres.php` y `obtener_padre.php`.
 *
 * `Acudiente` (en Estudiante.js) es distinto: representa el alta que se hace
 * junto al estudiante y exige contraseña. Éste es el registro existente.
 */

/**
 * Cuenta que también se usa en otro jardín (2026-12-15): lo que sirve para
 * entrar sólo lo cambia soporte, para que un jardín no deje a la familia sin
 * acceso al otro. El servidor hace cumplir lo mismo.
 */
export const CAMPOS_SOLO_SOPORTE = ['tipoDocumento', 'documento', 'email'];
export const AVISO_COMPARTIDA = {
    fuerte: 'Esta cuenta también se usa en otro jardín. ',
    texto:  'Para cambiar el documento, el correo o la contraseña, o para eliminarla, escriba a soporte.',
};

export class Padre {
    constructor({
        id, tipoDocumento = null, documento = null, nombres = '', apellidos = '',
        parentesco = null, telefono = null, email = null, direccion = null, compartido = false,
    }) {
        this.id            = id;
        this.tipoDocumento = tipoDocumento;
        this.documento     = documento;
        this.nombres       = nombres;
        this.apellidos     = apellidos;
        this.parentesco    = parentesco;
        this.telefono      = telefono;
        this.email         = email;
        this.direccion     = direccion;
        this.compartido    = compartido;   // también se usa en otro jardín (2026-12-15)
    }

    get nombreCompleto() {
        return `${this.nombres} ${this.apellidos}`.trim();
    }
}
