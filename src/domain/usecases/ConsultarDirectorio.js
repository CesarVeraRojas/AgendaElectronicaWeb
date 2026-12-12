import { ValidationError } from '../../core/errors.js';
import { ordenarNinos, ordenarAcudientes } from '../entities/Directorio.js';

/**
 * ConsultarDirectorio — Los niños de un grupo y los acudientes de cada uno
 * (2026-12-11). Sólo lectura. Que el director vea sólo su jardín lo decide el
 * servidor (estudiantes_por_grupo.php y get_parents_by_student.php).
 */
export class ConsultarDirectorio {
    constructor({ estudianteRepository, directorioRepository }) {
        this.estudianteRepository = estudianteRepository;
        this.directorioRepository = directorioRepository;
    }

    async ninosDelGrupo(grupoId) {
        if (!grupoId) throw new ValidationError('Elija un grupo.');
        return ordenarNinos(await this.estudianteRepository.listarPorGrupo(grupoId));
    }

    async acudientesDe(estudianteId) {
        if (!estudianteId) throw new ValidationError('No se indicó el niño.');
        return ordenarAcudientes(await this.directorioRepository.acudientesDe(estudianteId));
    }
}
