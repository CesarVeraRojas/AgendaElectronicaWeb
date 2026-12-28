import { ValidationError } from '../../core/errors.js';
import { validarCambioContrasena } from '../entities/Contrasena.js';

/** CambiarMiContrasena — Cada quien la suya; de quién es lo dice la sesión (2026-12-28). */
export class CambiarMiContrasena {
    constructor({ authRepository }) {
        this.authRepository = authRepository;
    }

    /** @returns {Promise<{sesionesCerradas: number}>} */
    async ejecutar(datos) {
        const error = validarCambioContrasena(datos);
        if (error) throw new ValidationError(error);
        return this.authRepository.cambiarContrasena(datos.actual, datos.nueva);
    }
}
