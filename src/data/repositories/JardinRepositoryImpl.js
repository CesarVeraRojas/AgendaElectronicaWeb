import { JardinRepository } from '../../domain/repositories/JardinRepository.js';
import { aJardines, aUsoDeJardin, aAltaDeJardin, aJardinEditado } from '../dto/mappers.js';

/** Sólo si el servidor aún no manda la fecha (versión anterior). */
const fechaDeHoy = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date());

export class JardinRepositoryImpl extends JardinRepository {
    constructor({ apiDataSource }) {
        super();
        this.api = apiDataSource;
    }

    async listar() {
        const json = await this.api.getJardines();
        return { jardines: aJardines(json), hoy: json?.hoy ?? fechaDeHoy(), hayEstados: json?.hay_estados === true };
    }

    async uso(id) {
        return aUsoDeJardin(await this.api.getUsoJardin(id));
    }

    async cambiarEstado(cuerpo) {
        await this.api.estadoJardin(cuerpo);
    }

    async darDeAlta(n) {
        const d = n.director;
        return aAltaDeJardin(await this.api.altaJardin({
            jardin:   { nombre: n.nombre.trim(), direccion: n.direccion.trim(), correo: n.correo.trim() },
            director: { nombres: d.nombres.trim(), apellidos: d.apellidos.trim(), tipo_documento: d.tipoDocumento,
                        documento: d.documento.trim(), email: d.email.trim(), telefono: d.telefono.trim(), password: d.password },
            ...(n.prueba ? { prueba: n.prueba } : {}),
        }));
    }

    async editar(e) {
        const t = (x) => String(x ?? '').trim();
        return aJardinEditado(await this.api.editarJardin({
            id: e.id, nombre: t(e.nombre), direccion: t(e.direccion), correo: t(e.correo),
            directores: e.directores.map(d => ({ id: d.id, nombres: t(d.nombres), apellidos: t(d.apellidos),
                                                 email: t(d.email), telefono: t(d.telefono) })),
        }));
    }
}
