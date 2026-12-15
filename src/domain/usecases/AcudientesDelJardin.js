import { documentoConsultable } from '../entities/Matricula.js';

/**
 * AcudientesDelJardin — Para matricular hermanos (2026-12-14): la lista de
 * acudientes del jardín (para buscar entre ellos) y de quién es un documento
 * que se está escribiendo como "Nuevo".
 */
export class AcudientesDelJardin {
    constructor({ estudianteRepository }) {
        this.estudianteRepository = estudianteRepository;
    }

    /** @returns {Promise<object[]>} */
    listar() {
        return this.estudianteRepository.acudientesDelJardin();
    }

    /**
     * {estado: 'libre'|'jardin'|'otro_jardin', acudiente}. Un documento corto o
     * con símbolos no se consulta (es 'libre' hasta que el servidor diga otra
     * cosa al guardar).
     */
    async situacionDe(documento) {
        if (!documentoConsultable(documento)) return { estado: 'libre', acudiente: null };
        return this.estudianteRepository.situacionDocumentoAcudiente(documento);
    }
}
