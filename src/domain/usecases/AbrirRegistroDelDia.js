import { ValidationError } from '../../core/errors.js';
import { listaConRegistros } from '../entities/RegistroGuardado.js';

/**
 * AbrirRegistroDelDia — Lo ya guardado de un día, para corregir sólo lo
 * necesario (2026-12-12).
 *
 *  - agenda(estudianteId, fecha): la AgendaDiaria guardada (con autorNombre y
 *    guardadaEn) o null si ese día no tiene.
 *  - asistencia(grupoId, fecha): la lista del grupo con lo registrado
 *    ([{estudiante, estado, sinRegistrar}]) y `guardada` {en, por} | null.
 *    Si no se puede leer lo registrado, la lista sale como día nuevo y
 *    `sinLeer` = true: la pantalla sigue sirviendo para pasar lista.
 */
export class AbrirRegistroDelDia {
    constructor({ agendaDiariaRepository, asistenciaRepository, estudianteRepository }) {
        this.agendas     = agendaDiariaRepository;
        this.asistencias = asistenciaRepository;
        this.estudiantes = estudianteRepository;
    }

    agenda(estudianteId, fecha) {
        if (!estudianteId) throw new ValidationError('Toque al niño.');
        if (!fecha) throw new ValidationError('Elija la fecha.');
        return this.agendas.obtener(estudianteId, fecha);
    }

    async asistencia(grupoId, fecha) {
        if (!grupoId) throw new ValidationError('Elija un grupo.');
        if (!fecha) throw new ValidationError('Elija la fecha.');
        const [estudiantes, delDia] = await Promise.all([
            this.estudiantes.listarPorGrupo(grupoId),
            this.asistencias.delDia(grupoId, fecha).catch(() => null),
        ]);
        return {
            lista: listaConRegistros(estudiantes, delDia?.registros ?? []),
            guardada: delDia?.guardada ?? null,
            sinLeer: delDia === null,
        };
    }
}
