import { EspacioRepository } from '../../domain/repositories/EspacioRepository.js';
import { aEspacio } from '../dto/mappers.js';

export class EspacioRepositoryImpl extends EspacioRepository {
    constructor({ apiDataSource }) {
        super();
        this.api = apiDataSource;
    }

    async ver()   { return aEspacio(await this.api.getEspacio()); }
    async medir() { return aEspacio(await this.api.medirEspacio()); }
}
