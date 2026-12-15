import { noImplementado } from './_contract.js';

/** Jardines clientes de AgendaKids, para soporte (BL-74). */
export class JardinRepository {
    /** @returns {Promise<{jardines: import('../entities/Jardin.js').Jardin[], hoy: string, hayEstados: boolean}>} */
    listar()          { noImplementado('JardinRepository', 'listar'); }
    /** @returns {Promise<{jardin:{id,nombre}, director:{id,nombre,email}, logoEsperado:string}>} */
    darDeAlta(nuevo)  { noImplementado('JardinRepository', 'darDeAlta'); }
    /** @returns {Promise<{jardin:{id,nombre}, directoresActualizados:number}>} */
    editar(editado)   { noImplementado('JardinRepository', 'editar'); }
    /** Cuánto lo usan, sólo en cantidades (2026-12-15). */
    uso(id)               { noImplementado('JardinRepository', 'uso'); }
    /** @param {{id:number, accion:'activar'|'prueba'|'suspender'|'nota', inicio?, fin?, motivo?, nota?}} cuerpo */
    cambiarEstado(cuerpo) { noImplementado('JardinRepository', 'cambiarEstado'); }
}
