import { ValidationError } from '../../core/errors.js';
import { agruparPertenencias, puedeQuitarse, avisoUltimoGrupo, grupoCorto } from '../entities/GruposDelNino.js';

/**
 * GestionarGruposDelNino — Un niño en varios grupos (2026-12-11).
 *
 * Consultar en qué grupos está cada niño, agregar niños a un grupo y quitarlos
 * de él. Que el director sólo toque su jardín lo decide el servidor
 * (grupos_de_estudiante.php, asignar_estudiante_grupo.php y
 * quitar_estudiante_grupo.php).
 */
export class GestionarGruposDelNino {
    constructor({ directorioRepository }) {
        this.repo = directorioRepository;
    }

    /** Map(estudianteId → [{id, nombre}]) de todo el jardín, en una sola llamada. */
    async gruposPorNino() {
        return agruparPertenencias(await this.repo.pertenencias());
    }

    async gruposDe(estudianteId) {
        if (!estudianteId) throw new ValidationError('No se indicó el niño.');
        return [...await this.repo.gruposDe(estudianteId)].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    }

    /**
     * Varios niños a un grupo. Se envían uno por uno (el servidor agrega un niño
     * por llamada); si alguno falla, los demás siguen.
     * @returns {Promise<{agregados:number, fallidos:{estudianteId:number, error:string}[]}>}
     */
    async agregarNinosAGrupo(grupoId, estudianteIds = []) {
        if (!grupoId) throw new ValidationError('No se indicó el grupo.');
        if (!estudianteIds.length) throw new ValidationError('Marque al menos un niño.');
        let agregados = 0;
        const fallidos = [];
        for (const id of estudianteIds) {
            try {
                await this.repo.agregarAGrupos(id, [grupoId]);
                agregados++;
            } catch (e) {
                fallidos.push({ estudianteId: Number(id), error: e.message });
            }
        }
        return { agregados, fallidos };
    }

    /** Un niño a uno o varios grupos. */
    async agregarAGrupos(estudianteId, grupoIds = []) {
        if (!estudianteId) throw new ValidationError('No se indicó el niño.');
        if (!grupoIds.length) throw new ValidationError('Marque al menos un grupo.');
        await this.repo.agregarAGrupos(estudianteId, grupoIds);
    }

    /**
     * Lo saca de un grupo. Con sus grupos actuales se avisa antes de llamar si
     * es el último (el servidor también lo impide, con 409).
     */
    async quitarDeGrupo(nino, grupo, gruposDelNino = null) {
        if (!nino?.id || !grupo?.id) throw new ValidationError('No se indicó el niño o el grupo.');
        if (gruposDelNino && !puedeQuitarse(gruposDelNino)) {
            throw new ValidationError(avisoUltimoGrupo(nino, grupoCorto(grupo)).parrafos.join(' '));
        }
        await this.repo.quitarDeGrupo(nino.id, grupo.id);
    }
}
