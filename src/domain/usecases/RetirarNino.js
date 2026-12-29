import { ValidationError } from '../../core/errors.js';
import { MAX_MOTIVO } from '../entities/Retiro.js';

/**
 * RetirarNino — Retirar a un niño del jardín, consultarlo y reintegrarlo
 * (2026-12-29). No borra nada. Que sea el director, y de su jardín, lo decide
 * el servidor (retirar_estudiante.php, reintegrar_estudiante.php).
 */
export class RetirarNino {
    constructor({ directorioRepository }) {
        this.repo = directorioRepository;
    }

    async retirar(estudianteId, motivo = '') {
        if (!estudianteId) throw new ValidationError('No se indicó el niño.');
        if (motivo.length > MAX_MOTIVO) throw new ValidationError(`El motivo puede tener hasta ${MAX_MOTIVO} letras.`);
        await this.repo.retirar(estudianteId, motivo);
    }

    async listar() { return this.repo.retirados(); }

    /** { nino, historial, acudientes } */
    async ficha(estudianteId) {
        if (!estudianteId) throw new ValidationError('No se indicó el niño.');
        return this.repo.fichaDeRetirado(estudianteId);
    }

    async reintegrar(estudianteId, grupoId) {
        if (!estudianteId) throw new ValidationError('No se indicó el niño.');
        if (!grupoId) throw new ValidationError('Elija el grupo al que entra.');
        await this.repo.reintegrar(estudianteId, grupoId);
    }
}
