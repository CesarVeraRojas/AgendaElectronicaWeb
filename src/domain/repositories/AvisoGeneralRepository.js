import { noImplementado } from './_contract.js';

/** Avisos de soporte a los jardines (2026-12-29). */
export class AvisoGeneralRepository {
    /** @returns {Promise<{ahora: string, avisos: import('../entities/AvisoGeneral.js').AvisoGeneral[]}>} */
    delMenu()         { noImplementado('AvisoGeneralRepository', 'delMenu'); }
    /** @returns {string[]} */
    cerrados()        { noImplementado('AvisoGeneralRepository', 'cerrados'); }
    cerrar(claves)    { noImplementado('AvisoGeneralRepository', 'cerrar'); }
    listar()          { noImplementado('AvisoGeneralRepository', 'listar'); }
    /** @returns {Promise<{directores: number, profesionales: number, acudientes: number, jardines: number}>} */
    alcance(aviso)    { noImplementado('AvisoGeneralRepository', 'alcance'); }
    publicar(aviso)   { noImplementado('AvisoGeneralRepository', 'publicar'); }
    quitar(id)        { noImplementado('AvisoGeneralRepository', 'quitar'); }
}
