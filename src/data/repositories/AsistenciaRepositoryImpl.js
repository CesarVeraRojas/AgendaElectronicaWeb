import { AsistenciaRepository } from '../../domain/repositories/AsistenciaRepository.js';
import { comoLista, aAsistenciaDeHijo, aAsistenciaDelDia } from '../dto/mappers.js';

export class AsistenciaRepositoryImpl extends AsistenciaRepository {
    constructor({ apiDataSource }) {
        super();
        this.api = apiDataSource;
    }

    async registrar(registro) {
        await this.api.crearAsistencia({
            estudiante_id:  registro.estudianteId,
            fecha:          registro.fecha,
            estado:         registro.estado,
            registrado_por: registro.registradoPor,
        });
    }

    async listarPorHijo(estudianteId, desde, hasta) {
        return comoLista(await this.api.getAsistenciasPorHijo(estudianteId, desde, hasta)).map(aAsistenciaDeHijo);
    }

    async delDia(grupoId, fecha) {
        return aAsistenciaDelDia(await this.api.getAsistenciaDelDia(grupoId, fecha));
    }
}
