/** ConsultarEspacio — Cuánto ocupa cada jardín en el hosting (soporte, 2026-12-29). */
export class ConsultarEspacio {
    constructor({ espacioRepository }) {
        this.espacioRepository = espacioRepository;
    }

    ver()   { return this.espacioRepository.ver(); }
    medir() { return this.espacioRepository.medir(); }
}
