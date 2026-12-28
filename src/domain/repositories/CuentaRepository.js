import { noImplementado } from './_contract.js';

/** Las cuentas de los jardines, para soporte (2026-11-20). */
export class CuentaRepository {
    /** @returns {Promise<{cuentas: import('../entities/Cuenta.js').Cuenta[], hayMas: boolean, puedeDesactivar: boolean}>} */
    buscar(q)                     { noImplementado('CuentaRepository', 'buscar'); }
    /** @returns {Promise<{contrasena: string, sesionesCerradas: number, activo: boolean, usuario: {nombre, email}}>} */
    restablecerContrasena(cuenta) { noImplementado('CuentaRepository', 'restablecerContrasena'); }
    /** @returns {Promise<{activo: boolean, sesionesCerradas: number}>} */
    cambiarEstado(cuenta, activo) { noImplementado('CuentaRepository', 'cambiarEstado'); }
    /** @returns {Promise<void>} */
    desbloquear(cuenta)           { noImplementado('CuentaRepository', 'desbloquear'); }
    /** @returns {Promise<{id, nombre, email, tipoDocumento, documentoFinal, jardines: string[]}>} */
    verParaCorregir(id)           { noImplementado('CuentaRepository', 'verParaCorregir'); }
    /** @returns {Promise<{mensaje: string}>} */
    corregir(id, nuevo)           { noImplementado('CuentaRepository', 'corregir'); }
    /** @returns {Promise<{hoy: string, hayMas: boolean, anotaciones: import('../entities/HistorialSoporte.js').AnotacionSoporte[]}>} */
    historial(filtros)            { noImplementado('CuentaRepository', 'historial'); }
}
