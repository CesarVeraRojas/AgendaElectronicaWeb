import { AgendaDiariaRepository } from '../../domain/repositories/AgendaDiariaRepository.js';
import { aAgendaDiaria, aSemanaDeAgenda, desdeAgendaDiaria } from '../dto/mappers.js';
import { ServerError } from '../../core/errors.js';

export class AgendaDiariaRepositoryImpl extends AgendaDiariaRepository {
    constructor({ apiDataSource }) {
        super();
        this.api = apiDataSource;
    }

    async guardar(agenda) {
        await this.api.guardarAgendaDiaria(desdeAgendaDiaria(agenda));
    }

    async obtener(estudianteId, fecha) {
        let json;
        try {
            json = await this.api.getAgendaDiaria(estudianteId, fecha);
        } catch (e) {
            // Cuando no hay agenda para ese día, agenda_diaria.php responde 404.
            // Es el caso normal (aún no se ha rellenado), no un fallo: se traduce
            // a "sin datos" para que la pantalla muestre su estado vacío.
            if (e instanceof ServerError && e.status === 404) return null;
            throw e;
        }
        // Sin registro para ese día el backend devuelve vacío o un objeto sin fecha
        if (!json || Array.isArray(json) && json.length === 0) return null;
        const datos = Array.isArray(json) ? json[0] : (json.data ?? json);
        if (!datos || Object.keys(datos).length === 0) return null;
        return aAgendaDiaria(datos);
    }

    /**
     * Histórico por rango (BL-57).
     *
     * Aquí NO hay que traducir ningún 404: el rango responde 200 con la lista
     * vacía cuando no hay nada, porque una semana sin agenda no es un error.
     */
    async listarPorRango(estudianteId, desde, hasta) {
        return aSemanaDeAgenda(await this.api.getAgendaDiariaPorRango(estudianteId, desde, hasta));
    }

    async idsConAgenda(grupoId, fecha) {
        const json = await this.api.getAgendasDelDia(grupoId, fecha);
        return (Array.isArray(json?.estudiante_ids) ? json.estudiante_ids : []).map(Number);
    }
}
