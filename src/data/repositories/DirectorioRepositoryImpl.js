import { DirectorioRepository } from '../../domain/repositories/DirectorioRepository.js';
import { comoLista, aAcudienteDirectorio } from '../dto/mappers.js';

export class DirectorioRepositoryImpl extends DirectorioRepository {
    constructor({ apiDataSource }) {
        super();
        this.api = apiDataSource;
    }

    /** get_parents_by_student.php responde {success, 0:{…}, 1:{…}}: comoLista lo resuelve. */
    async acudientesDe(estudianteId) {
        return comoLista(await this.api.getAcudientesDeEstudiante(estudianteId)).map(aAcudienteDirectorio);
    }
}
