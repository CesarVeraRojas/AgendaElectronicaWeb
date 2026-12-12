import { noImplementado } from './_contract.js';

/** El directorio del director (2026-12-11): los acudientes de un niño. */
export class DirectorioRepository {
    /** @returns {Promise<import('../entities/Directorio.js').AcudienteDirectorio[]>} */
    acudientesDe(estudianteId) { noImplementado('DirectorioRepository', 'acudientesDe'); }

    // ── Niño en varios grupos (2026-12-11) ──
    /** @returns {Promise<{estudianteId:number, grupoId:number, nombreGrupo:string}[]>} las de todo el jardín */
    pertenencias()             { noImplementado('DirectorioRepository', 'pertenencias'); }
    /** @returns {Promise<{id:number, nombre:string}[]>} */
    gruposDe(estudianteId)     { noImplementado('DirectorioRepository', 'gruposDe'); }
    /** Agrega UN niño a uno o varios grupos. */
    agregarAGrupos(estudianteId, grupoIds) { noImplementado('DirectorioRepository', 'agregarAGrupos'); }
    quitarDeGrupo(estudianteId, grupoId)   { noImplementado('DirectorioRepository', 'quitarDeGrupo'); }

    // ── Foto de perfil (2026-12-11): cada uno devuelve la URL nueva o null ──
    subirFotoPerfil(estudianteId, archivo)      { noImplementado('DirectorioRepository', 'subirFotoPerfil'); }
    usarFotoDeGaleria(estudianteId, fotoId)     { noImplementado('DirectorioRepository', 'usarFotoDeGaleria'); }
    quitarFotoPerfil(estudianteId)              { noImplementado('DirectorioRepository', 'quitarFotoPerfil'); }
}
