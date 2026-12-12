import { ValidationError } from '../../core/errors.js';
import { problemaConArchivo } from '../entities/FotoPerfil.js';

/**
 * GestionarFotoPerfil — La foto de perfil del niño (2026-12-11).
 *
 * Poner una foto nueva, usar una de su galería o quitarla. Cada acción devuelve
 * la URL nueva (o null). Que sólo el director de ese jardín pueda, lo decide el
 * servidor (foto_perfil_estudiante.php).
 */
export class GestionarFotoPerfil {
    constructor({ directorioRepository, fotoRepository }) {
        this.repo = directorioRepository;
        this.fotos = fotoRepository;
    }

    async subir(estudianteId, archivo) {
        if (!estudianteId) throw new ValidationError('No se indicó el niño.');
        const problema = problemaConArchivo(archivo);
        if (problema) throw new ValidationError(problema);
        return this.repo.subirFotoPerfil(estudianteId, archivo);
    }

    async usarDeGaleria(estudianteId, fotoId) {
        if (!estudianteId) throw new ValidationError('No se indicó el niño.');
        if (!fotoId) throw new ValidationError('Toque la foto que quiere usar.');
        return this.repo.usarFotoDeGaleria(estudianteId, fotoId);
    }

    async quitar(estudianteId) {
        if (!estudianteId) throw new ValidationError('No se indicó el niño.');
        return this.repo.quitarFotoPerfil(estudianteId);
    }

    /** Las fotos del niño en la galería (primera página; `antesDe` = la siguiente). */
    fotosDeGaleria(estudianteId, antesDe = null) {
        if (!estudianteId) throw new ValidationError('No se indicó el niño.');
        return this.fotos.listarDelColegio({ estudianteId, antesDe });
    }
}
