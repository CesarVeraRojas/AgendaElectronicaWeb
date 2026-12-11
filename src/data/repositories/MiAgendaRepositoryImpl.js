import { MiAgendaRepository } from '../../domain/repositories/MiAgendaRepository.js';
import { aMiAgenda, aActividadAgenda } from '../dto/mappers.js';

export class MiAgendaRepositoryImpl extends MiAgendaRepository {
    constructor({ apiDataSource }) {
        super();
        this.api = apiDataSource;
    }

    async listar({ desde = null, hasta = null } = {}) {
        return aMiAgenda(await this.api.getMiAgenda(desde, hasta));
    }

    async guardar(n) {
        const t = (x) => String(x ?? '').trim();
        const json = await this.api.guardarActividadAgenda({
            actividad_id: n.actividadId ?? null, categoria: t(n.categoria), titulo: t(n.titulo), lugar: t(n.lugar),
            nota: t(n.nota), fecha: t(n.fecha), hora_inicio: t(n.horaInicio), hora_fin: t(n.horaFin),
        });
        return aActividadAgenda(json?.actividad ?? {});
    }

    async marcar(actividadId, hecha) {
        const json = await this.api.marcarActividadAgenda(actividadId, hecha);
        return aActividadAgenda(json?.actividad ?? {});
    }

    async eliminar(actividadId) {
        await this.api.eliminarActividadAgenda(actividadId);
    }
}
