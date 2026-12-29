import { AvisoGeneralRepository } from '../../domain/repositories/AvisoGeneralRepository.js';
import { aAvisosGenerales } from '../dto/mappers.js';

const CLAVE_CERRADOS = 'agenda_avisos_cerrados';

export class AvisoGeneralRepositoryImpl extends AvisoGeneralRepository {
    constructor({ apiDataSource, localStorageDataSource }) {
        super();
        this.api     = apiDataSource;
        this.storage = localStorageDataSource;
    }

    async delMenu() { return aAvisosGenerales(await this.api.getAvisosGenerales()); }

    cerrados() {
        const guardados = this.storage.leer(CLAVE_CERRADOS);
        return Array.isArray(guardados) ? guardados : [];
    }

    cerrar(claves) { this.storage.escribir(CLAVE_CERRADOS, claves); }

    async listar() { return aAvisosGenerales(await this.api.getAvisosDeSoporte()); }

    async alcance(a) {
        const r = (await this.api.getAlcanceDeAviso({
            colegio_id: a.colegioId, direccion: a.direccion ? 1 : 0, profesionales: a.profesionales ? 1 : 0, familias: a.familias ? 1 : 0,
        }))?.alcance ?? {};
        const n = (c) => Number(r[c] ?? 0);
        return { directores: n('directores'), profesionales: n('profesionales'), acudientes: n('acudientes'), jardines: n('jardines') };
    }

    async publicar(a) {
        const r = await this.api.cambiarAvisoDeSoporte({
            accion: 'publicar', ...(a.id ? { id: a.id } : {}), tipo: a.tipo, titulo: a.titulo.trim(), mensaje: a.mensaje.trim(),
            empieza: a.empieza, termina: a.termina, colegio_id: a.colegioId,
            direccion: a.direccion, profesionales: a.profesionales, familias: a.familias, al_celular: a.alCelular,
        });
        return { mensaje: r?.message ?? 'Aviso publicado.' };
    }

    async quitar(id) { await this.api.cambiarAvisoDeSoporte({ accion: 'quitar', id }); }
}
