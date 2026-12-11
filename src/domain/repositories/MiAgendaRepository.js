import { noImplementado } from './_contract.js';

/** La agenda personal del director (2026-12-11). */
export class MiAgendaRepository {
    /** @returns {Promise<import('../entities/MiAgenda.js').MiAgenda>} */
    listar({ desde = null, hasta = null } = {}) { noImplementado('MiAgendaRepository', 'listar'); }
    /** @returns {Promise<import('../entities/MiAgenda.js').ActividadAgenda>} */
    guardar(nueva)                              { noImplementado('MiAgendaRepository', 'guardar'); }
    /** @returns {Promise<import('../entities/MiAgenda.js').ActividadAgenda>} */
    marcar(actividadId, hecha)                  { noImplementado('MiAgendaRepository', 'marcar'); }
    /** @returns {Promise<void>} */
    eliminar(actividadId)                       { noImplementado('MiAgendaRepository', 'eliminar'); }
}
