import { ValidationError } from '../../core/errors.js';
import { validarAviso } from '../entities/AvisoGeneral.js';

/** AdministrarAvisos — Lo que hace soporte con los avisos a los jardines (2026-12-29). */
export class AdministrarAvisos {
    constructor({ avisoGeneralRepository }) {
        this.avisoGeneralRepository = avisoGeneralRepository;
    }

    listar() { return this.avisoGeneralRepository.listar(); }

    /** Revisa el aviso y dice a cuántas personas llegaría, antes de publicarlo. */
    async preparar(aviso, ahora) {
        const error = validarAviso(aviso, ahora);
        if (error) throw new ValidationError(error);
        return this.avisoGeneralRepository.alcance(aviso);
    }

    publicar(aviso) { return this.avisoGeneralRepository.publicar(aviso); }
    quitar(aviso)   { return this.avisoGeneralRepository.quitar(aviso.id); }
}
