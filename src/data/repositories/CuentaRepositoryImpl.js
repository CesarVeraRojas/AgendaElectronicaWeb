import { CuentaRepository } from '../../domain/repositories/CuentaRepository.js';
import { aCuentas, aContrasenaRestablecida, aEstadoCuenta, aCuentaPorCorregir, aHistorialSoporte } from '../dto/mappers.js';

export class CuentaRepositoryImpl extends CuentaRepository {
    constructor({ apiDataSource }) {
        super();
        this.api = apiDataSource;
    }

    async buscar(q) {
        return aCuentas(await this.api.buscarCuentas(q));
    }

    async restablecerContrasena(cuenta) {
        return aContrasenaRestablecida(await this.api.restablecerContrasena(cuenta.tipo, cuenta.id));
    }

    async cambiarEstado(cuenta, activo) {
        return aEstadoCuenta(await this.api.cambiarEstadoCuenta(cuenta.tipo, cuenta.id, activo));
    }

    async desbloquear(cuenta) {
        await this.api.desbloquearCuenta(cuenta.tipo, cuenta.id);
    }

    async verParaCorregir(id) {
        return aCuentaPorCorregir(await this.api.getCuentaPorCorregir(id));
    }

    async corregir(id, { email, tipoDocumento, documento }) {
        const r = await this.api.corregirCuenta({ id, email, tipo_documento: tipoDocumento, documento, confirmado: true });
        return { mensaje: r?.message ?? 'Datos corregidos.' };
    }

    async historial({ colegioId = null, dias = 0, grupo = '', antes = null } = {}) {
        return aHistorialSoporte(await this.api.getHistorialSoporte({ colegio_id: colegioId, dias, grupo: grupo || null, antes }));
    }
}
