import { noImplementado } from './_contract.js';

export class AgendaDiariaRepository {
    /** @returns {Promise<void>} */
    guardar(agendaDiaria)              { noImplementado('AgendaDiariaRepository', 'guardar'); }
    /** @returns {Promise<AgendaDiaria|null>} */
    obtener(estudianteId, fecha)       { noImplementado('AgendaDiariaRepository', 'obtener'); }
    /** @returns {Promise<AgendaDiaria[]>} */
    listarPorRango(estudianteId, desde, hasta) { noImplementado('AgendaDiariaRepository', 'listarPorRango'); }
    /** Ids de los niños del grupo con agenda ese día (2026-12-11). @returns {Promise<number[]>} */
    idsConAgenda(grupoId, fecha)       { noImplementado('AgendaDiariaRepository', 'idsConAgenda'); }
}
