import { EstudianteRepository } from '../../domain/repositories/EstudianteRepository.js';
import {
    comoLista, aEstudiante, desdeNuevoEstudiante, desdeAcudiente, desdeCambiosEstudiante,
    aAcudienteDelJardin, desdeMatricula, aResultadoMatricula,
} from '../dto/mappers.js';

export class EstudianteRepositoryImpl extends EstudianteRepository {
    constructor({ apiDataSource }) {
        super();
        this.api = apiDataSource;
    }

    async listarPorGrupo(grupoId) {
        // estudiantes_por_grupo.php devuelve {grupo:{...}, estudiantes:[...]}
        const json = await this.api.getEstudiantesPorGrupo(grupoId);
        return comoLista(json).map(aEstudiante);
    }

    async listarPorPadre(padreId) {
        return comoLista(await this.api.getEstudiantesPorPadre(padreId)).map(aEstudiante);
    }

    /** estudiantes.php devuelve la ficha completa de todos los del colegio. */
    async listar() {
        return comoLista(await this.api.getEstudiantes()).map(aEstudiante);
    }

    async actualizar(id, cambios) {
        await this.api.actualizarEstudiante({ id, ...desdeCambiosEstudiante(cambios) });
    }

    async crear(nuevoEstudiante) {
        const json = await this.api.crearEstudiante(desdeNuevoEstudiante(nuevoEstudiante));
        return json?.id ?? json?.estudiante_id ?? null;
    }

    async crearAcudiente(acudiente) {
        const json = await this.api.crearPadre(desdeAcudiente(acudiente));
        return json?.id ?? json?.padre_id ?? null;
    }

    async asignarAcudientes(estudianteId, acudienteIds) {
        await this.api.asignarPadres({
            estudiante_id: estudianteId,
            padre_id:      acudienteIds,
        });
    }

    async asignarAGrupo(estudianteId, grupoId) {
        await this.api.asignarGrupo({
            estudiante_id: estudianteId,
            grupo_id:      grupoId,
        });
    }

    /** Matrícula completa, todo o nada (matricular_estudiante.php, 2026-12-14). */
    async matricular({ estudiante, grupoId, acudientes }) {
        try {
            return aResultadoMatricula(await this.api.matricular(desdeMatricula({ estudiante, grupoId, acudientes })));
        } catch (e) {
            // 409 "acudiente_ya_registrado": trae al acudiente del jardín, para "Usar su cuenta".
            if (e?.datos?.acudiente) e.acudiente = aAcudienteDelJardin(e.datos.acudiente);
            throw e;
        }
    }

    /** Los acudientes del jardín, con sus niños y grupos, para matricular un hermano. */
    async acudientesDelJardin() {
        const json = await this.api.getAcudientesDelJardin();
        return (Array.isArray(json?.acudientes) ? json.acudientes : []).map(aAcudienteDelJardin);
    }

    /** De quién es un documento de acudiente: {estado: 'libre'|'jardin'|'otro_jardin', acudiente?}. */
    async situacionDocumentoAcudiente(documento) {
        const json = await this.api.getAcudientesDelJardin(String(documento).trim());
        return {
            estado:    json?.estado ?? 'libre',
            acudiente: json?.acudiente ? aAcudienteDelJardin(json.acudiente) : null,
        };
    }
}
