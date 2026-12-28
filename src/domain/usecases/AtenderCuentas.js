import { ValidationError } from '../../core/errors.js';
import { validarBusqueda, validarCorreccion } from '../entities/Cuenta.js';

/**
 * AtenderCuentas — Lo que hace soporte con las cuentas de los jardines
 * (2026-11-20): buscarlas, restablecer la contraseña, desactivar y reactivar.
 * Sólo en la web. El servidor sólo lo permite al rol soporte.
 */
export class AtenderCuentas {
    constructor({ cuentaRepository }) {
        this.cuentaRepository = cuentaRepository;
    }

    async buscar(q) {
        const error = validarBusqueda(q);
        if (error) throw new ValidationError(error);
        return this.cuentaRepository.buscar(String(q).trim());
    }

    restablecerContrasena(cuenta) {
        return this.cuentaRepository.restablecerContrasena(cuenta);
    }

    desactivar(cuenta) {
        return this.cuentaRepository.cambiarEstado(cuenta, false);
    }

    reactivar(cuenta) {
        return this.cuentaRepository.cambiarEstado(cuenta, true);
    }

    // ── Seguridad (2026-12-28) ──

    /** Quita la pausa por contraseñas equivocadas. */
    desbloquear(cuenta) {
        return this.cuentaRepository.desbloquear(cuenta);
    }

    verParaCorregir(id) {
        return this.cuentaRepository.verParaCorregir(id);
    }

    async corregir(actual, nuevo, confirmado) {
        const error = validarCorreccion(actual, nuevo);
        if (error) throw new ValidationError(error);
        if (confirmado !== true) throw new ValidationError('Confirme primero con la familia el dato correcto.');
        return this.cuentaRepository.corregir(actual.id, nuevo);
    }

    historial(filtros) {
        return this.cuentaRepository.historial(filtros);
    }
}
