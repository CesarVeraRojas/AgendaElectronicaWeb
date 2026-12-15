import { ValidationError } from '../../core/errors.js';
import { validarNuevoJardin, validarJardinEditado } from '../entities/Jardin.js';
import { validarPrueba } from '../entities/EstadoJardin.js';

/**
 * AdministrarJardines — Lo que hace soporte (BL-74): ver los jardines y dar de
 * alta uno nuevo con su primer director. Sólo en la web.
 *
 * El servidor sólo lo permite al rol soporte; aquí se valida antes de enviar
 * con las mismas reglas, para decirlo sin esperar la respuesta.
 */
export class AdministrarJardines {
    constructor({ jardinRepository }) {
        this.jardinRepository = jardinRepository;
    }

    listar() {
        return this.jardinRepository.listar();
    }

    async darDeAlta(nuevo, hoy = null) {
        const error = validarNuevoJardin(nuevo)
            ?? (nuevo.prueba ? validarPrueba(nuevo.prueba.inicio, nuevo.prueba.fin, hoy ?? nuevo.prueba.inicio) : null);
        if (error) throw new ValidationError(error);
        return this.jardinRepository.darDeAlta(nuevo);
    }

    /** Corregir los datos del jardín y de sus directores (2026-11-20). */
    async editar(editado) {
        const error = validarJardinEditado(editado);
        if (error) throw new ValidationError(error);
        return this.jardinRepository.editar(editado);
    }

    // ── Pruebas y clientes (2026-12-15) ──

    /** La ficha de un jardín recién leída; null si ya no existe. */
    async ver(id) {
        const r = await this.listar();
        const jardin = r.jardines.find(j => j.id === id);
        return jardin ? { ...r, jardin } : null;
    }

    uso(id)               { return this.jardinRepository.uso(id); }
    activar(id)           { return this.jardinRepository.cambiarEstado({ id, accion: 'activar' }); }
    suspender(id, motivo) { return this.jardinRepository.cambiarEstado({ id, accion: 'suspender', motivo: String(motivo ?? '').trim() }); }
    guardarNota(id, nota) { return this.jardinRepository.cambiarEstado({ id, accion: 'nota', nota: String(nota ?? '').trim() }); }

    /** Poner en prueba o dar más días. */
    async ponerEnPrueba(id, { inicio, fin }, hoy) {
        const error = validarPrueba(inicio, fin, hoy);
        if (error) throw new ValidationError(error);
        return this.jardinRepository.cambiarEstado({ id, accion: 'prueba', inicio, fin });
    }
}
