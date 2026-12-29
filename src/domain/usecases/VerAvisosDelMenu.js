import { avisosPorMostrar, claveDeAviso } from '../entities/AvisoGeneral.js';
import { recortarClaves } from '../entities/Novedad.js';

/**
 * VerAvisosDelMenu — Los avisos de soporte que se pintan en el menú (2026-12-29).
 * "Entendido" se recuerda en este navegador y por persona: en un computador
 * compartido, que uno lo cierre no se lo esconde al otro.
 */
export class VerAvisosDelMenu {
    constructor({ avisoGeneralRepository, sesionRepository }) {
        this.avisoGeneralRepository = avisoGeneralRepository;
        this.sesionRepository = sesionRepository;
    }

    _prefijo() {
        const s = this.sesionRepository.obtener();
        return `${s?.userType}:${s?.userId}:`;
    }

    async ejecutar() {
        const { ahora, avisos } = await this.avisoGeneralRepository.delMenu();
        const yo = this._prefijo();
        const cerrados = this.avisoGeneralRepository.cerrados().filter(c => c.startsWith(yo)).map(c => c.slice(yo.length));
        return { ahora, avisos: avisosPorMostrar(avisos, ahora, cerrados) };
    }

    cerrar(aviso) {
        this.avisoGeneralRepository.cerrar(recortarClaves([...this.avisoGeneralRepository.cerrados(), this._prefijo() + claveDeAviso(aviso)]));
    }
}
