/**
 * ConsultarAgendasDelDia — Qué niños de un grupo ya tienen la agenda de un día
 * (2026-12-11): la ✓ verde de Agenda Diaria. Si falla, no hay ✓ (la pantalla
 * sigue funcionando).
 */
export class ConsultarAgendasDelDia {
    constructor({ agendaDiariaRepository }) {
        this.repo = agendaDiariaRepository;
    }

    async ejecutar(grupoId, fecha) {
        if (!grupoId || !fecha) return new Set();
        try {
            return new Set(await this.repo.idsConAgenda(grupoId, fecha));
        } catch {
            return new Set();
        }
    }
}
