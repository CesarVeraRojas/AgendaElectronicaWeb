import { AuthError, ValidationError } from '../../core/errors.js';
import { ERROR_MISMO_ACUDIENTE, ERROR_PRIMER_ACUDIENTE } from '../entities/Matricula.js';

/**
 * CrearEstudianteCompleto — La matrícula de un niño desde Crear Estudiante.
 *
 * Desde el 2026-12-14 (matricular hermanos) es UNA sola llamada,
 * matricular_estudiante.php, que guarda el niño, sus acudientes y su grupo en
 * una transacción: o queda todo o no queda nada. Antes eran 5 llamadas
 * encadenadas y, si fallaba un acudiente (por ejemplo, porque ya estaba
 * registrado: un hermano), el niño quedaba huérfano (BL-12).
 *
 * Cada acudiente es:
 *   - { padreId }      → uno ya registrado en el jardín (el hermano), o
 *   - un Acudiente     → uno nuevo, con todos sus datos obligatorios.
 * El primero es el contacto principal. El segundo es opcional: se manda sólo
 * si se eligió uno ya registrado o si sus datos vienen completos.
 *
 * Android 2.0 sigue con el camino viejo (agregar_padre.php, que ya reutiliza al
 * acudiente del jardín); Android 3.0 debe pasarse a esta llamada.
 */
export class CrearEstudianteCompleto {
    constructor({ estudianteRepository }) {
        this.estudianteRepository = estudianteRepository;
    }

    async ejecutar({ sesion, estudiante, acudiente1, acudiente2, grupoId }) {
        if (!sesion?.colegioId) {
            throw new AuthError('No se encontró el colegio del director. Inicie sesión de nuevo.');
        }
        if (!grupoId) {
            throw new ValidationError('Por favor, seleccione un grupo.');
        }

        const elegido = (a) => a?.padreId != null && a.padreId !== '';
        const cuenta  = (a) => elegido(a) || Boolean(a?.estaCompleto?.());

        if (!cuenta(acudiente1)) {
            throw new ValidationError(ERROR_PRIMER_ACUDIENTE);
        }
        const acudientes = [acudiente1];
        if (cuenta(acudiente2)) acudientes.push(acudiente2);

        if (acudientes.length === 2 && elegido(acudientes[0]) && elegido(acudientes[1])
            && String(acudientes[0].padreId) === String(acudientes[1].padreId)) {
            throw new ValidationError(ERROR_MISMO_ACUDIENTE);
        }

        return this.estudianteRepository.matricular({
            estudiante,
            grupoId,
            acudientes: acudientes.map(a => (elegido(a) ? { padreId: Number(a.padreId) } : a)),
        });
    }
}
