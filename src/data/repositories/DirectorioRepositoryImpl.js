import { DirectorioRepository } from '../../domain/repositories/DirectorioRepository.js';
import { comoLista, aAcudienteDirectorio, aPertenenciaGrupo, aGrupoDeNino } from '../dto/mappers.js';

export class DirectorioRepositoryImpl extends DirectorioRepository {
    constructor({ apiDataSource }) {
        super();
        this.api = apiDataSource;
    }

    /** get_parents_by_student.php responde {success, 0:{…}, 1:{…}}: comoLista lo resuelve. */
    async acudientesDe(estudianteId) {
        return comoLista(await this.api.getAcudientesDeEstudiante(estudianteId)).map(aAcudienteDirectorio);
    }

    async pertenencias() {
        const json = await this.api.getGruposDeEstudiante();
        return (Array.isArray(json?.pertenencias) ? json.pertenencias : []).map(aPertenenciaGrupo);
    }

    async gruposDe(estudianteId) {
        const json = await this.api.getGruposDeEstudiante(estudianteId);
        return (Array.isArray(json?.grupos) ? json.grupos : []).map(aGrupoDeNino);
    }

    /** asignar_estudiante_grupo.php acepta uno o varios grupo_id para un niño. */
    async agregarAGrupos(estudianteId, grupoIds) {
        await this.api.asignarGrupo({ estudiante_id: estudianteId, grupo_id: grupoIds });
    }

    async quitarDeGrupo(estudianteId, grupoId) {
        await this.api.quitarEstudianteDeGrupo(estudianteId, grupoId);
    }
}
