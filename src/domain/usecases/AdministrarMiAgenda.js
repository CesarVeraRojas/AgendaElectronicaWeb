import { ValidationError } from '../../core/errors.js';
import { validarActividad } from '../entities/MiAgenda.js';

/**
 * AdministrarMiAgenda — La agenda personal del director (2026-12-11).
 *
 * Que cada director vea y toque sólo lo suyo lo decide el servidor. Aquí se
 * valida antes de enviar, con las mismas palabras.
 */
export class AdministrarMiAgenda {
    constructor({ miAgendaRepository }) {
        this.miAgendaRepository = miAgendaRepository;
    }

    listar(rango = {}) {
        return this.miAgendaRepository.listar(rango);
    }

    async guardar(nueva, { hoy = null } = {}) {
        const error = validarActividad(nueva, hoy);
        if (error) throw new ValidationError(error);
        return this.miAgendaRepository.guardar(nueva);
    }

    async marcar(actividadId, hecha) {
        if (!actividadId) throw new ValidationError('No se indicó qué actividad marcar.');
        return this.miAgendaRepository.marcar(actividadId, hecha === true);
    }

    async eliminar(actividadId) {
        if (!actividadId) throw new ValidationError('No se indicó qué actividad eliminar.');
        await this.miAgendaRepository.eliminar(actividadId);
        return 'Actividad eliminada.';
    }
}
