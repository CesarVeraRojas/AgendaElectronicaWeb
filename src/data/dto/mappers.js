/**
 * mappers.js — Traducción entre el JSON del backend PHP y las entidades del dominio.
 *
 * Equivale a las anotaciones @SerializedName de Gson en Android: aísla al dominio
 * de los nombres snake_case del PHP. Si el backend cambia un nombre de campo,
 * sólo se toca este archivo.
 */
import { NinoRetirado } from '../../domain/entities/Retiro.js';
import { Sesion }                     from '../../domain/entities/Sesion.js';
import { Estudiante }                 from '../../domain/entities/Estudiante.js';
import { Grupo }                      from '../../domain/entities/Grupo.js';
import { Profesional }                from '../../domain/entities/Profesional.js';
import { Colegio }                    from '../../domain/entities/Colegio.js';
import { Observacion }                from '../../domain/entities/Observacion.js';
import { AsistenciaRegistrada }       from '../../domain/entities/Asistencia.js';
import { AgendaDiaria }               from '../../domain/entities/AgendaDiaria.js';
import { Mensaje, UsuarioMensaje, DestinatarioLectura } from '../../domain/entities/Mensaje.js';
import { Foto, FotosDeHijo }          from '../../domain/entities/Foto.js';
import { FotoDelColegio, PaginaDeFotos } from '../../domain/entities/FotoDelColegio.js';
import { Novedad }                    from '../../domain/entities/Novedad.js';
import { Padre }                      from '../../domain/entities/Padre.js';
import { InformeAsistencia, FilaAlumnoInforme } from '../../domain/entities/InformeAsistencia.js';
import { ResumenColegio, AsistenciaDeHoy } from '../../domain/entities/ResumenColegio.js';
import { Circular, PaginaDeCirculares, LecturaDeCircular, FamiliaLectora } from '../../domain/entities/Circular.js';
import { Jardin } from '../../domain/entities/Jardin.js';
import { Cuenta } from '../../domain/entities/Cuenta.js';
import { AnotacionSoporte } from '../../domain/entities/HistorialSoporte.js';
import { AvisoGeneral } from '../../domain/entities/AvisoGeneral.js';
import { Evento, CalendarioDeEventos } from '../../domain/entities/Evento.js';
import { ActividadAgenda, MiAgenda } from '../../domain/entities/MiAgenda.js';
import { AcudienteDirectorio } from '../../domain/entities/Directorio.js';
import { Config } from '../../core/config.js';

/**
 * Ruta de un archivo del servidor → URL completa (2026-12-11). La foto de perfil
 * llega relativa (uploads/fotos_perfil/…), como se guarda en la base de datos.
 */
export function urlDeArchivo(ruta, base = Config.BASE_URL) {
    const r = String(ruta ?? '').trim();
    if (!r) return null;
    if (/^https?:\/\//i.test(r)) return r;
    return base.replace(/\/+$/, '') + '/' + r.replace(/^\/+/, '');
}

/** Algunos endpoints devuelven listas, otros {data:[...]}; normaliza a array. */
export function comoLista(json) {
    if (Array.isArray(json)) return json;
    if (Array.isArray(json?.data)) return json.data;
    if (Array.isArray(json?.estudiantes)) return json.estudiantes;

    // `respondWithSuccess($filas)` hace `array_merge(["success"=>true], $filas)`.
    // Cuando $filas es una lista, sus índices 0,1,2… sobreviven como claves y el
    // conjunto deja de ser un array PHP: json_encode escupe un OBJETO
    //     {"success":true,"0":{…},"1":{…}}
    // en vez de un array. Le pasa a listar_padres.php y a estudiantes.php;
    // listar_profesionales.php no, porque usa json_response($filas) directamente.
    if (json && typeof json === 'object') {
        const filas = Object.keys(json)
            .filter(k => /^\d+$/.test(k))
            .sort((a, b) => Number(a) - Number(b))
            .map(k => json[k]);
        if (filas.length) return filas;
    }
    return [];
}

export function aSesion(json) {
    const u = json?.user ?? {};
    return new Sesion({
        token:     json?.token ?? null,
        userType:  json?.user_type,
        userId:    u.id,
        colegioId: u.colegio_id ?? null,
        nombres:   u.nombres,
        apellidos: u.apellidos,
        email:     u.email ?? null,
    });
}

export function aEstudiante(j) {
    return new Estudiante({
        id:              j.id,
        nombres:         j.nombres,
        apellidos:       j.apellidos,
        colegioId:       j.colegio_id ?? null,
        // estudiantes.php devuelve la ficha completa; los endpoints por grupo
        // o por padre sólo el nombre, y entonces estos quedan en null.
        tipoDocumento:   j.tipo_documento ?? null,
        documento:       j.documento ?? null,
        fechaNacimiento: j.fecha_nacimiento ?? null,
        genero:          j.genero ?? null,
        direccion:       j.direccion ?? null,
        telefono:        j.telefono ?? null,
        email:           j.email ?? null,
        fotoPerfil:      urlDeArchivo(j.foto_perfil),
    });
}

export function aPadre(j) {
    return new Padre({
        id:            j.id,
        tipoDocumento: j.tipo_documento ?? null,
        documento:     j.documento ?? null,
        nombres:       j.nombres ?? '',
        apellidos:     j.apellidos ?? '',
        parentesco:    j.parentesco ?? null,
        telefono:      j.telefono ?? null,
        email:         j.email ?? null,
        direccion:     j.direccion ?? null,
        compartido:    j.compartido === true,
    });
}

export function aGrupo(j) {
    return new Grupo({
        id:          j.id,
        nombreGrupo: j.nombre_grupo,
        descripcion: j.descripcion ?? null,
    });
}

export function aProfesional(j) {
    return new Profesional({
        id:            j.id,
        nombres:       j.nombres,
        apellidos:     j.apellidos,
        email:         j.email ?? null,
        documento:     j.documento ?? null,
        tipoDocumento: j.tipo_documento ?? null,
        telefono:      j.telefono ?? null,
    });
}

export function aColegio(j) {
    return new Colegio({
        nombre:    j?.nombre ?? '',
        direccion: j?.direccion ?? '',
    });
}

export function aObservacion(j) {
    return new Observacion({
        id:                j.id,
        observacion:       j.observacion,
        fecha:             j.fecha,
        tipo:              j.tipo ?? null,
        profesionalNombre: j.profesional_nombre ?? null,
    });
}

export function aAsistenciaDeHijo(j) {
    return new AsistenciaRegistrada({
        id:                j.id,
        fecha:             j.fecha,
        estado:            j.estado,
        profesionalNombre: j.profesional_nombre ?? null,
    });
}

/**
 * El backend puede devolver estado_animo como array o como cadena separada
 * por comas; se normaliza siempre a array.
 */
function aListaEstadoAnimo(valor) {
    if (Array.isArray(valor)) return valor;
    if (typeof valor === 'string' && valor.trim()) {
        return valor.split(',').map(s => s.trim()).filter(Boolean);
    }
    return [];
}

export function aAgendaDiaria(j) {
    if (!j) return null;
    return new AgendaDiaria({
        estudianteId:                 j.estudiante_id,
        profesionalId:                j.profesional_id,
        fecha:                        j.fecha,
        alimentacionSnackAM:          j.alimentacion_snack_am ?? null,
        alimentacionAlmuerzo:         j.alimentacion_almuerzo ?? null,
        alimentacionSnackPM:          j.alimentacion_snack_pm ?? null,
        controlEsfinteresMiccion:     j.control_esfinteres_miccion ?? null,
        controlEsfinteresDeposicion:  j.control_esfinteres_deposicion ?? null,
        controlEsfinteresCambioPanal: j.control_esfinteres_cambio_panal ?? null,
        estadoAnimo:                  aListaEstadoAnimo(j.estado_animo),
        desarrolloCompetencias:       j.desarrollo_competencias ?? null,
        enLaClase:                    j.en_la_clase ?? null,
        rolSocial:                    j.rol_social ?? null,
        comentariosDelDia:            j.comentarios_del_dia ?? null,
        autorNombre:                  j.autor_nombre ?? null,
        guardadaEn:                   j.guardada_en ?? null,
    });
}

/**
 * La respuesta del rango (BL-57): {success, desde, hasta, dias:[…]}.
 *
 * Es una forma DISTINTA de la del día suelto, que llega como objeto pelado.
 * Son dos caminos del mismo endpoint a propósito: el del día no se podía tocar
 * sin romper la web y Android a la vez.
 */
export function aSemanaDeAgenda(json) {
    const dias = Array.isArray(json?.dias) ? json.dias : [];
    return dias.map(aAgendaDiaria).filter(Boolean);
}

export function desdeAgendaDiaria(a) {
    return {
        estudiante_id:                   a.estudianteId,
        profesional_id:                  a.profesionalId,
        fecha:                           a.fecha,
        alimentacion_snack_am:           a.alimentacionSnackAM,
        alimentacion_almuerzo:           a.alimentacionAlmuerzo,
        alimentacion_snack_pm:           a.alimentacionSnackPM,
        control_esfinteres_miccion:      a.controlEsfinteresMiccion,
        control_esfinteres_deposicion:   a.controlEsfinteresDeposicion,
        control_esfinteres_cambio_panal: a.controlEsfinteresCambioPanal,
        estado_animo:                    a.estadoAnimo,
        desarrollo_competencias:         a.desarrolloCompetencias,
        en_la_clase:                     a.enLaClase,
        rol_social:                      a.rolSocial,
        comentarios_del_dia:             a.comentariosDelDia,
    };
}

export function aMensaje(j) {
    return new Mensaje({
        id:                 j.id,
        remitenteId:        j.remitente_id,
        remitenteType:      j.remitente_type,
        destinatarioId:     j.destinatario_id,
        destinatarioType:   j.destinatario_type,
        asunto:             j.asunto ?? '',
        mensaje:            j.mensaje ?? '',
        fechaEnvio:         j.fecha_envio,
        leido:              j.leido,
        remitenteNombre:    j.remitente_nombre ?? null,
        destinatarioNombre: j.destinatario_nombre ?? null,
        adjuntoUrl:         j.adjunto_url ?? null,
        // Sólo vienen en Enviados, que agrupa las filas de un mismo envío.
        totalDestinatarios: j.total_destinatarios ?? null,
        totalLeidos:        j.total_leidos ?? null,
    });
}

export function aDestinatarioLectura(j) {
    return new DestinatarioLectura({
        mensajeId:        j.id,
        destinatarioId:   j.destinatario_id,
        destinatarioType: j.destinatario_type,
        nombre:           j.destinatario_nombre ?? 'Desconocido',
        leido:            j.leido,
    });
}

export function aNovedad(j) {
    return new Novedad({
        tipo:             j.tipo,
        clave:            j.clave,
        titulo:           j.titulo ?? '',
        texto:            j.texto ?? '',
        fecha:            j.fecha,
        referenciaId:     j.referencia_id,
        estudianteId:     j.estudiante_id ?? null,
        estudianteNombre: j.estudiante_nombre ?? null,
    });
}

export function aUsuarioMensaje(j) {
    return new UsuarioMensaje({
        id:          j.id,
        userType:    j.user_type,
        displayName: j.display_name,
    });
}

export function aFoto(j) {
    return new Foto({
        id:          j.id,
        fotoUrl:     j.foto_url,
        fechaSubida: j.fecha_subida,
    });
}

export function aFotosDeHijo(j) {
    return new FotosDeHijo({
        hijoId:     j.hijo_id,
        nombreHijo: j.nombre_hijo,
        fotos:      (j.fotos ?? []).map(aFoto),
    });
}

export function desdeNuevoEstudiante(e) {
    return {
        colegio_id:       e.colegioId,
        tipo_documento:   e.tipoDocumento,
        documento:        e.documento,
        nombres:          e.nombres,
        apellidos:        e.apellidos,
        fecha_nacimiento: e.fechaNacimiento,
        genero:           e.genero,
        direccion:        e.direccion,
        telefono:         e.telefono,
        email:            e.email,
    };
}

export function desdeAcudiente(a) {
    return {
        tipo_documento: a.tipoDocumento,
        documento:      a.documento,
        nombres:        a.nombres,
        apellidos:      a.apellidos,
        parentesco:     a.parentesco,
        telefono:       a.telefono,
        email:          a.email,
        direccion:      a.direccion,
        password:       a.password,
    };
}

/**
 * Un acudiente del jardín (acudientes_del_jardin.php), para matricular un
 * hermano (2026-12-14). Sin contraseña: el servidor no la manda.
 */
export function aAcudienteDelJardin(a) {
    return {
        id:            Number(a?.id),
        tipoDocumento: a?.tipo_documento ?? '',
        documento:     a?.documento ?? '',
        nombres:       a?.nombres ?? '',
        apellidos:     a?.apellidos ?? '',
        parentesco:    a?.parentesco ?? '',
        telefono:      a?.telefono ?? '',
        email:         a?.email ?? '',
        activo:        a?.activo !== false,
        deRetirado:    a?.de_retirado === true,  // sus niños de aquí fueron retirados (2026-12-29)
        autorizado:    a?.autorizado === true,   // por soporte, y aún sin niños aquí (2026-12-15)
        hijos:         (Array.isArray(a?.hijos) ? a.hijos : []).map(h => ({
            id:     Number(h?.id),
            nombre: h?.nombre ?? '',
            grupos: Array.isArray(h?.grupos) ? h.grupos : [],
        })),
    };
}

/** El cuerpo de matricular_estudiante.php. Cada acudiente: {padreId} (ya registrado) o un Acudiente nuevo. */
export function desdeMatricula({ estudiante, grupoId, acudientes }) {
    const e = desdeNuevoEstudiante(estudiante);
    delete e.colegio_id;   // el servidor usa el de la sesión
    return {
        estudiante: e,
        grupo_id:   grupoId,
        acudientes: acudientes.map(a => (a.padreId != null ? { padre_id: a.padreId } : desdeAcudiente(a))),
    };
}

/** La respuesta de matricular_estudiante.php. */
export function aResultadoMatricula(json) {
    return {
        estudianteId: Number(json?.estudiante_id),
        nombre:       json?.nombre ?? '',
        grupo:        json?.grupo ? { id: Number(json.grupo.id), nombre: json.grupo.nombre_grupo ?? '' } : null,
        acudientes:   (Array.isArray(json?.acudientes) ? json.acudientes : []).map(a => ({
            id:          Number(a?.id),
            nombre:      a?.nombre ?? '',
            reutilizado: a?.reutilizado === true,
            hijos:       Array.isArray(a?.hijos) ? a.hijos : [],
        })),
    };
}

export function desdeProfesional(p) {
    return {
        colegio_id:     p.colegioId,
        tipo_documento: p.tipoDocumento,
        documento:      p.documento,
        nombres:        p.nombres,
        apellidos:      p.apellidos,
        telefono:       p.telefono,
        email:          p.email,
        password:       p.password,
    };
}


/**
 * Traducción de los diffs de actualización: nombre de dominio → columna del PHP.
 * Se listan sólo los campos que cada endpoint declara actualizables, así un
 * campo de más en el formulario nunca llega al backend.
 */
const COLUMNAS_PADRE = {
    tipoDocumento: 'tipo_documento', documento: 'documento',
    nombres: 'nombres', apellidos: 'apellidos', parentesco: 'parentesco',
    telefono: 'telefono', email: 'email', direccion: 'direccion',
};

const COLUMNAS_PROFESIONAL = {
    tipoDocumento: 'tipo_documento', documento: 'documento',
    nombres: 'nombres', apellidos: 'apellidos',
    telefono: 'telefono', email: 'email',
};

const COLUMNAS_ESTUDIANTE = {
    tipoDocumento: 'tipo_documento', documento: 'documento',
    nombres: 'nombres', apellidos: 'apellidos',
    fechaNacimiento: 'fecha_nacimiento', genero: 'genero',
    direccion: 'direccion', telefono: 'telefono', email: 'email',
};

function aColumnas(cambios, columnas) {
    const salida = {};
    for (const [campo, valor] of Object.entries(cambios)) {
        const columna = columnas[campo];
        if (columna) salida[columna] = valor;
    }
    return salida;
}

export const desdeCambiosPadre       = (c) => aColumnas(c, COLUMNAS_PADRE);
export const desdeCambiosProfesional = (c) => aColumnas(c, COLUMNAS_PROFESIONAL);
export const desdeCambiosEstudiante  = (c) => aColumnas(c, COLUMNAS_ESTUDIANTE);

/**
 * aInformeAsistencia — Resumen de asistencia por grupo y mes (BL-55).
 *
 * `respondWithSuccess()` fusiona en la raíz, así que las claves cuelgan del
 * objeto directamente: {success, periodo, grupo, totales, alumnos}. No hay
 * `data` que abrir.
 *
 * Los porcentajes llegan como número o como null, y null NO es 0: significa que
 * no se tomó asistencia. Convertirlo a 0 aquí sería inventarse un dato.
 */
export function aInformeAsistencia(json) {
    const totales = json?.totales ?? {};

    return new InformeAsistencia({
        periodo: {
            anio:  Number(json?.periodo?.anio ?? 0),
            mes:   Number(json?.periodo?.mes ?? 0),
            desde: json?.periodo?.desde ?? null,
            hasta: json?.periodo?.hasta ?? null,
        },
        grupo: json?.grupo
            ? { id: Number(json.grupo.id), nombreGrupo: json.grupo.nombre_grupo ?? '' }
            : null,
        totales: {
            asistio:              Number(totales.asistio ?? 0),
            tarde:                Number(totales.tarde ?? 0),
            ausente:              Number(totales.ausente ?? 0),
            registros:            Number(totales.registros ?? 0),
            diasConRegistro:      Number(totales.dias_con_registro ?? 0),
            porcentajeAsistencia: totales.porcentaje_asistencia ?? null,
        },
        totalAlumnos: Number(json?.total_alumnos ?? 0),
        alumnos: (Array.isArray(json?.alumnos) ? json.alumnos : []).map(a => new FilaAlumnoInforme({
            estudianteId:         Number(a.estudiante_id),
            nombres:              a.nombres,
            apellidos:            a.apellidos,
            asistio:              Number(a.asistio ?? 0),
            tarde:                Number(a.tarde ?? 0),
            ausente:              Number(a.ausente ?? 0),
            registros:            Number(a.registros ?? 0),
            porcentajeAsistencia: a.porcentaje_asistencia ?? null,
        })),
    });
}

/** aResumenColegio — Las cifras de la portada del director (BL-58). */
export function aResumenColegio(json) {
    const t = json?.totales ?? {};
    const a = json?.asistencia_hoy ?? {};

    return new ResumenColegio({
        colegioId:     json?.colegio_id ?? null,
        estudiantes:   Number(t.estudiantes ?? 0),
        grupos:        Number(t.grupos ?? 0),
        profesionales: Number(t.profesionales ?? 0),
        acudientes:    Number(t.acudientes ?? 0),
        asistenciaHoy: new AsistenciaDeHoy({
            fecha:        a.fecha ?? null,
            asistio:      Number(a.asistio ?? 0),
            tarde:        Number(a.tarde ?? 0),
            ausente:      Number(a.ausente ?? 0),
            registros:    Number(a.registros ?? 0),
            sinRegistrar: Number(a.sin_registrar ?? 0),
        }),
    });
}

/**
 * aPaginaDeFotos — Una página de la galería del director (BL-60).
 *
 * Como el resto de respuestas de `respondWithSuccess()`, las claves cuelgan de
 * la raíz: {success, hoy, fotos, hay_mas, siguiente}. `subido_por` es null en
 * las fotos anteriores a BL-60 y se deja null: no se sabe, no es un error.
 */
export function aPaginaDeFotos(json) {
    return new PaginaDeFotos({
        hoy:       json?.hoy ?? null,
        hayMas:    json?.hay_mas === true,
        siguiente: json?.siguiente ?? null,
        fotos: (Array.isArray(json?.fotos) ? json.fotos : []).map(f => new FotoDelColegio({
            id:               Number(f.id),
            fotoUrl:          f.foto_url,
            fechaSubida:      f.fecha_subida ?? null,
            dia:              f.dia ?? String(f.fecha_subida ?? '').slice(0, 10),
            estudianteId:     Number(f.estudiante_id),
            estudianteNombre: f.estudiante_nombre ?? '',
            grupos:           Array.isArray(f.grupos) ? f.grupos : [],
            subidoPor:        f.subido_por?.nombre
                                ? { tipo: f.subido_por.tipo, nombre: f.subido_por.nombre }
                                : null,
        })),
    });
}

/**
 * aLogoDelColegio — La URL del logo de logo_colegio.php (BL-75), o null si el
 * jardín no tiene. Sólo se acepta una URL http(s): cualquier otra cosa se trata
 * como "sin logo" y se queda el de AgendaKids.
 */
export function aLogoDelColegio(json) {
    const url = json?.logo_url;
    return (typeof url === 'string' && /^https?:\/\//.test(url)) ? url : null;
}

/**
 * aCircular — Una circular tal como la devuelven circulares.php y
 * publicar_circular.php (BL-70).
 *
 * `leida` sólo llega al acudiente y el acuse (`total_*`) sólo al director: a
 * los demás se les deja en null, que quiere decir "este rol no lleva la
 * cuenta", no "nadie la ha leído".
 */
export function aCircular(j) {
    const numeroONull = (v) => (v === null || v === undefined || v === '') ? null : Number(v);
    return new Circular({
        id:                 Number(j.id),
        titulo:             j.titulo ?? '',
        texto:              j.texto ?? '',
        adjuntoUrl:         j.adjunto_url ?? null,
        adjuntoNombre:      j.adjunto_nombre ?? null,
        adjuntoTipo:        j.adjunto_tipo ?? null,
        grupoId:            numeroONull(j.grupo_id),
        grupoNombre:        j.grupo_nombre ?? null,
        fechaPublicacion:   j.fecha_publicacion ?? null,
        dia:                j.dia ?? String(j.fecha_publicacion ?? '').slice(0, 10),
        publicadaPor:       j.publicada_por ?? null,
        leida:              typeof j.leida === 'boolean' ? j.leida : null,
        totalDestinatarios: numeroONull(j.total_destinatarios),
        totalLeidas:        numeroONull(j.total_leidas),
    });
}

/** Una página del listado: {success, hoy, circulares, hay_mas, siguiente}. */
export function aPaginaDeCirculares(json) {
    return new PaginaDeCirculares({
        hoy:        json?.hoy ?? null,
        hayMas:     json?.hay_mas === true,
        siguiente:  json?.siguiente ?? null,
        circulares: (Array.isArray(json?.circulares) ? json.circulares : []).map(aCircular),
    });
}

/** El acuse del director: {success, total, leidas, destinatarios:[…]}. */
export function aLecturaDeCircular(json) {
    return new LecturaDeCircular({
        total:  Number(json?.total ?? 0),
        leidas: Number(json?.leidas ?? 0),
        destinatarios: (Array.isArray(json?.destinatarios) ? json.destinatarios : []).map(d => new FamiliaLectora({
            padreId:     Number(d.padre_id),
            nombre:      d.nombre ?? '',
            estudiantes: Array.isArray(d.estudiantes) ? d.estudiantes : [],
            leida:       d.leida === true,
            leidaEn:     d.leida_en ?? null,
        })),
    });
}

/** La lista de soporte_jardines.php (BL-74): {success, jardines:[…]}. */
export function aJardines(json) {
    return (Array.isArray(json?.jardines) ? json.jardines : []).map(j => new Jardin({
        id:            Number(j.id),
        nombre:        j.nombre ?? '',
        direccion:     j.direccion ?? null,
        correo:        j.correo ?? null,
        creado:        j.creado ?? null,
        directores:    Array.isArray(j.directores) ? j.directores.map(d => ({
                           id: Number(d.id ?? 0), nombre: d.nombre ?? '', nombres: d.nombres ?? '', apellidos: d.apellidos ?? '',
                           email: d.email ?? '', telefono: d.telefono ?? '' })) : [],
        alumnos:       Number(j.alumnos ?? 0),
        grupos:        Number(j.grupos ?? 0),
        profesionales: Number(j.profesionales ?? 0),
        familias:      Number(j.familias ?? 0),
        logo:          j.logo ?? null,
        logoUrl:       j.logo_url ?? null,
        estado:           j.estado ?? 'activo',
        pruebaInicio:     j.prueba_inicio ?? null,
        pruebaFin:        j.prueba_fin ?? null,
        suspendidoEn:     j.suspendido_en ?? null,
        motivoSuspension: j.motivo_suspension ?? null,
        nota:             j.nota ?? null,
        ultimaActividad:  j.ultima_actividad ?? null,
    }));
}

/** soporte_uso_jardin.php (2026-12-15): sólo cantidades. */
export function aUsoDeJardin(json) {
    const u = json?.uso ?? {};
    const n = (x) => Number(x ?? 0);
    return {
        profesionales: n(u.profesionales), profesionalesEntraron: n(u.profesionales_entraron),
        acudientes: n(u.acudientes), acudientesEntraron: n(u.acudientes_entraron),
        diasConAgenda: n(u.dias_con_agenda), fotos: n(u.fotos), circulares: n(u.circulares),
        ultimaActividad: u.ultima_actividad ?? null,
    };
}

/** La respuesta de soporte_alta_jardin.php. */
export function aAltaDeJardin(json) {
    return {
        jardin:       { id: Number(json?.jardin?.id), nombre: json?.jardin?.nombre ?? '' },
        director:     { id: Number(json?.director?.id), nombre: json?.director?.nombre ?? '', email: json?.director?.email ?? '' },
    };
}

/** soporte_agregar_director.php (2026-12-15). La contraseña sólo llega aquí, una vez. */
export function aDirectorAgregado(json) {
    return {
        director:   { id: Number(json?.director?.id), nombre: json?.director?.nombre ?? '', email: json?.director?.email ?? '' },
        contrasena: json?.contrasena ?? '',
    };
}

/** soporte_acudientes_autorizados.php (2026-12-15): la lista y la búsqueda por documento. */
export function aAutorizados(json) {
    return (Array.isArray(json?.autorizados) ? json.autorizados : []).map(a => ({
        id: Number(a.id), nombre: a.nombre ?? '', autorizadoEn: a.autorizado_en ?? null, matriculado: a.matriculado === true,
    }));
}
export function aAcudientePorAutorizar(json) {
    const a = json?.acudiente ?? {};
    return { id: Number(a.id), nombre: a.nombre ?? '', activo: a.activo !== false,
             jardines: Array.isArray(a.jardines) ? a.jardines : [], estado: a.estado ?? '' };
}

/** La respuesta de soporte_editar_jardin.php (2026-11-20). */
export function aJardinEditado(json) {
    return {
        jardin:                 { id: Number(json?.jardin?.id), nombre: json?.jardin?.nombre ?? '' },
        directoresActualizados: Number(json?.directores_actualizados ?? 0),
    };
}

/** El buscador de soporte_usuarios.php (2026-11-20). */
export function aCuentas(json) {
    return {
        cuentas: (Array.isArray(json?.usuarios) ? json.usuarios : []).map(u => new Cuenta({
            tipo:             u.tipo ?? '',
            id:               Number(u.id),
            nombre:           u.nombre ?? '',
            email:            u.email ?? '',
            jardines:         Array.isArray(u.jardines) ? u.jardines.map(j => ({ id: Number(j.id), nombre: j.nombre ?? '' })) : [],
            activo:           u.activo !== false,
            tieneContrasena:  u.tiene_contrasena !== false,
            ultimoIngreso:    u.ultimo_ingreso ?? null,
            ultimaActividad:  u.ultima_actividad ?? null,
            sesionesAbiertas: Number(u.sesiones_abiertas ?? 0),
            pausa:            u.pausa ? { minutos: Number(u.pausa.minutos), hora: u.pausa.hora ?? '' } : null,
        })),
        hayMas:          json?.hay_mas === true,
        puedeDesactivar: json?.puede_desactivar === true,
    };
}

/** La respuesta de soporte_restablecer_contrasena.php. */
export function aContrasenaRestablecida(json) {
    return {
        usuario:          { nombre: json?.usuario?.nombre ?? '', email: json?.usuario?.email ?? '' },
        contrasena:       json?.contrasena ?? '',
        sesionesCerradas: Number(json?.sesiones_cerradas ?? 0),
        activo:           json?.activo !== false,
    };
}

/** GET de soporte_corregir_cuenta.php (2026-12-28). */
export function aCuentaPorCorregir(json) {
    const c = json?.cuenta ?? {};
    return {
        id:             Number(c.id),
        nombre:         c.nombre ?? '',
        email:          c.email ?? '',
        tipoDocumento:  c.tipo_documento ?? '',
        documentoFinal: c.documento_final ?? '',
        jardines:       Array.isArray(c.jardines) ? c.jardines : [],
    };
}

/** soporte_historial.php (2026-12-28). */
export function aHistorialSoporte(json) {
    return {
        hoy:    json?.hoy ?? null,
        hayMas: json?.hay_mas === true,
        anotaciones: (Array.isArray(json?.historial) ? json.historial : []).map(h => new AnotacionSoporte({
            id: Number(h.id), soporte: h.soporte_nombre ?? '', accion: h.accion ?? '', jardines: h.jardines ?? '',
            personaTipo: h.persona_tipo ?? null, personaNombre: h.persona_nombre ?? null,
            detalle: h.detalle ?? null, cuando: h.creado_en ?? '',
        })),
    };
}

/** soporte_espacio.php (2026-12-29). Todo en bytes. */
export function aEspacio(json) {
    const e = json?.espacio ?? {};
    const n = (v) => Number(v ?? 0) || 0;
    const partes = (o) => ({ fotos: n(o?.fotos), videos: n(o?.videos), adjuntos: n(o?.adjuntos) });
    return {
        hoy: e.hoy ?? null, medidoEn: e.medido_en ?? null, completa: e.completa === true,
        plan: n(e.plan), total: n(e.total), avisoPorcentaje: n(e.aviso_porcentaje) || 80,
        partes: { ...partes(e.partes), copias: n(e.partes?.copias), otros: n(e.partes?.otros) },
        nuevos: n(e.nuevos), copiasFotos: n(e.copias_fotos), meses: e.meses === null || e.meses === undefined ? null : n(e.meses),
        sinDueno: n(e.sin_dueno),
        jardines: (Array.isArray(e.jardines) ? e.jardines : []).map(j => ({
            id: Number(j.id), nombre: j.nombre ?? '', total: n(j.total), ...partes(j), nuevos: n(j.nuevos) })),
    };
}

/** avisos_generales.php y soporte_avisos.php (2026-12-29). */
export function aAvisosGenerales(json) {
    return {
        ahora:  json?.ahora ?? '',
        avisos: (Array.isArray(json?.avisos) ? json.avisos : []).map(a => new AvisoGeneral({
            id: Number(a.id), tipo: a.tipo, titulo: a.titulo ?? '', mensaje: a.mensaje ?? '', empieza: a.empieza ?? '', termina: a.termina ?? '',
            enCurso: a.en_curso === true, version: a.version ?? '', colegioId: a.colegio_id == null ? null : Number(a.colegio_id), jardin: a.jardin ?? null,
            direccion: a.direccion === true, profesionales: a.profesionales === true, familias: a.familias === true, alCelular: a.al_celular === true,
            creadoEn: a.creado_en ?? null, quitadoEn: a.quitado_en ?? null, vigente: a.vigente !== false,
        })),
    };
}

/** La respuesta de soporte_estado_usuario.php. */
export function aEstadoCuenta(json) {
    return { activo: json?.activo === true, sesionesCerradas: Number(json?.sesiones_cerradas ?? 0) };
}

/** Un evento de eventos.php o guardar_evento.php (BL-76). */
export function aEvento(j) {
    return new Evento({
        id:          Number(j.id),
        tipo:        j.tipo ?? 'otro',
        tipoNombre:  j.tipo_nombre ?? 'Otro',
        color:       j.color ?? 'gris',
        titulo:      j.titulo ?? '',
        descripcion: j.descripcion ?? '',
        lugar:       j.lugar ?? null,
        fechaInicio: j.fecha_inicio,
        fechaFin:    j.fecha_fin ?? j.fecha_inicio,
        horaInicio:  j.hora_inicio ?? null,
        horaFin:     j.hora_fin ?? null,
        grupoId:     j.grupo_id === null || j.grupo_id === undefined ? null : Number(j.grupo_id),
        grupoNombre: j.grupo_nombre ?? null,
        autor:       j.autor ?? null,
        puedeEditar: j.puede_editar === true,
    });
}

/** La respuesta de eventos.php: eventos + lo que hace falta para crear uno. */
export function aCalendarioDeEventos(json) {
    return new CalendarioDeEventos({
        hoy:             json?.hoy ?? null,
        tipos:           (Array.isArray(json?.tipos) ? json.tipos : []).map(t => ({ clave: t.clave, nombre: t.nombre, color: t.color ?? 'gris' })),
        puedeCrear:      json?.puede_crear === true,
        gruposParaCrear: (Array.isArray(json?.grupos_para_crear) ? json.grupos_para_crear : []).map(g => ({ id: Number(g.id), nombre: g.nombre })),
        eventos:         (Array.isArray(json?.eventos) ? json.eventos : []).map(aEvento),
    });
}

/** Una actividad de mi_agenda.php y compañía (2026-12-11). */
export function aActividadAgenda(j) {
    return new ActividadAgenda({
        id:              Number(j?.id),
        categoria:       j?.categoria ?? 'otro',
        categoriaNombre: j?.categoria_nombre ?? 'Otro',
        color:           j?.color ?? 'gris',
        titulo:          j?.titulo ?? '',
        lugar:           j?.lugar ?? null,
        nota:            j?.nota ?? '',
        fecha:           j?.fecha,
        horaInicio:      j?.hora_inicio ?? null,
        horaFin:         j?.hora_fin ?? null,
        hecha:           j?.hecha === true,
    });
}

/** La respuesta de mi_agenda.php: sus actividades + los eventos del jardín, para consulta. */
export function aMiAgenda(json) {
    return new MiAgenda({
        hoy:         json?.hoy ?? null,
        desde:       json?.desde ?? null,
        hasta:       json?.hasta ?? null,
        categorias:  (Array.isArray(json?.categorias) ? json.categorias : []).map(c => ({ clave: c.clave, nombre: c.nombre, color: c.color ?? 'gris' })),
        actividades: (Array.isArray(json?.actividades) ? json.actividades : []).map(aActividadAgenda),
        eventos:     (Array.isArray(json?.eventos) ? json.eventos : []).map(aEvento),
    });
}

/** Un acudiente de get_parents_by_student.php (directorio, 2026-12-11). */
/** Una fila de grupos_de_estudiante.php sin parámetro (2026-12-11). */
export function aPertenenciaGrupo(j) {
    return { estudianteId: Number(j?.estudiante_id), grupoId: Number(j?.grupo_id), nombreGrupo: String(j?.nombre_grupo ?? '') };
}

/** Un grupo de grupos_de_estudiante.php?estudiante_id=N (2026-12-11). */
export function aGrupoDeNino(j) {
    return { id: Number(j?.id), nombre: String(j?.nombre_grupo ?? '') };
}

/** estudiantes_retirados.php (2026-12-29). */
export function aNinoRetirado(j) {
    return new NinoRetirado({
        id:              Number(j?.id),
        nombres:         j?.nombres ?? '',
        apellidos:       j?.apellidos ?? '',
        tipoDocumento:   j?.tipo_documento ?? null,
        documento:       j?.documento ?? null,
        fechaNacimiento: j?.fecha_nacimiento ?? null,
        genero:          j?.genero ?? null,
        fotoPerfil:      urlDeArchivo(j?.foto_perfil),
        retiradoEn:      j?.retirado_en ?? null,
        motivo:          j?.motivo ?? null,
        retiradoPor:     j?.retirado_por ?? '',
        grupos:          Array.isArray(j?.grupos) ? j.grupos : [],
    });
}

export function aFichaDeRetirado(json) {
    const h = json?.historial ?? {};
    return {
        nino:       aNinoRetirado(json?.nino),
        historial:  { asistencia: Number(h.asistencia ?? 0), agenda: Number(h.agenda ?? 0),
                      observaciones: Number(h.observaciones ?? 0), fotos: Number(h.fotos ?? 0) },
        acudientes: (Array.isArray(json?.acudientes) ? json.acudientes : []).map(aAcudienteDirectorio),
    };
}

export function aAcudienteDirectorio(j) {
    return new AcudienteDirectorio({
        id:            Number(j?.id),
        nombres:       j?.nombres ?? '',
        apellidos:     j?.apellidos ?? '',
        parentesco:    j?.parentesco ?? null,
        tipoDocumento: j?.tipo_documento ?? null,
        documento:     j?.documento ?? null,
        telefono:      j?.telefono ?? null,
        email:         j?.email ?? null,
        direccion:     j?.direccion ?? null,
        esPrincipal:   Number(j?.is_primary_contact ?? 0) === 1,
        // Sin la migración de soporte (2026-11-20) no viene: se toma como activa.
        activo:        j?.activo === undefined || j?.activo === null ? true : Number(j.activo) === 1,
        ultimoIngreso: j?.ultimo_ingreso ?? null,
    });
}

/**
 * asistencia_del_dia.php (2026-12-12) → {registros:[{estudianteId, estado}],
 * guardada:{en, por}|null}.
 */
export function aAsistenciaDelDia(json) {
    const registros = (Array.isArray(json?.registros) ? json.registros : []).map(r => ({
        estudianteId: Number(r.estudiante_id),
        estado:       String(r.estado ?? '').toUpperCase(),
    }));
    const g = json?.guardada;
    return { registros, guardada: g ? { en: g.en ?? null, por: g.por ?? null } : null };
}
