/**
 * AgendaApiDataSource — Los endpoints del backend, uno a uno.
 * Espejo de: network/ApiService.kt
 *
 * Sólo traduce llamadas a rutas. No mapea a entidades (de eso se encargan los
 * repositorios con los mappers de dto/) ni contiene reglas de negocio.
 */
export class AgendaApiDataSource {
    constructor({ httpClient }) {
        this.http = httpClient;
    }

    // ── Autenticación ───────────────────────────────────────────
    login(email, password) {
        return this.http.post('login.php', { email, password });
    }

    cerrarSesion() {
        return this.http.post('cerrar_sesion.php', {});
    }

    // ── Grupos ──────────────────────────────────────────────────
    getGrupos(colegioId)                { return this.http.get('grupos.php', colegioId != null ? { colegio_id: colegioId } : {}); }
    getGruposPorProfesional(profId)     { return this.http.get('get_grupos_por_profesional.php', { profesional_id: profId }); }
    /** Acudientes de un grupo, para el envío a todas las familias (BL-54). */
    getAcudientesDeGrupo(grupoId)       { return this.http.get('get_destinatarios_por_grupo.php', { grupo_id: grupoId }); }
    crearGrupo(grupo)                   { return this.http.post('grupos.php', grupo); }
    /** grupos.php despacha por método: la actualización va por PUT. */
    actualizarGrupo(grupo)              { return this.http.put('grupos.php', grupo); }

    // ── Estudiantes ─────────────────────────────────────────────
    getEstudiantesPorGrupo(grupoId)     { return this.http.get('estudiantes_por_grupo.php', { grupo_id: grupoId }); }
    getEstudiantesPorPadre(padreId)     { return this.http.get('get_estudiantes_por_padre.php', { padre_id: padreId }); }
    getEstudiantes()                    { return this.http.get('estudiantes.php'); }
    crearEstudiante(estudiante)         { return this.http.post('agregar_estudiante.php', estudiante); }
    /** editar_estudiante.php no valida REQUEST_METHOD: acepta POST con cuerpo JSON. */
    actualizarEstudiante(cuerpo)        { return this.http.post('editar_estudiante.php', cuerpo); }
    crearPadre(padre)                   { return this.http.post('agregar_padre.php', padre); }
    /** Matrícula completa en una transacción: niño + acudientes (nuevos o ya registrados) + grupo (2026-12-14). */
    matricular(cuerpo)                  { return this.http.post('matricular_estudiante.php', cuerpo); }
    /** Acudientes con algún niño en el jardín, con sus niños y grupos; o, con documento, de quién es. */
    getAcudientesDelJardin(documento = null) {
        return this.http.get('acudientes_del_jardin.php', documento != null ? { documento } : {});
    }

    // ── Acudientes ya registrados ───────────────────────────────
    getPadres()                         { return this.http.get('listar_padres.php'); }
    getPadre(id)                        { return this.http.get('obtener_padre.php', { id }); }
    actualizarPadre(cuerpo)             { return this.http.post('actualizar_padre.php', cuerpo); }
    asignarPadres(asignacion)           { return this.http.post('estudiante_padre.php', asignacion); }
    asignarGrupo(asignacion)            { return this.http.post('asignar_estudiante_grupo.php', asignacion); }

    // ── Profesionales ───────────────────────────────────────────
    getProfesionales(colegioId)         { return this.http.get('listar_profesionales.php', colegioId != null ? { colegio_id: colegioId } : {}); }
    getProfesional(id)                  { return this.http.get('obtener_profesional.php', { id }); }
    crearProfesional(profesional)       { return this.http.post('crear_profesional.php', profesional); }
    actualizarProfesional(cuerpo)       { return this.http.post('actualizar_profesional.php', cuerpo); }
    asignarGruposAProfesional(asig)     { return this.http.post('asignar_profesional_grupo.php', asig); }

    // ── Informes del director (E13) ─────────────────────────────
    /** Resumen agregado: cuentas, no registros. Sin grupo_id, el colegio entero. */
    getInformeAsistencia(anio, mes, grupoId = null) {
        const params = { anio, mes };
        if (grupoId !== null && grupoId !== '') params.grupo_id = grupoId;
        return this.http.get('informe_asistencia.php', params);
    }

    /** Las cifras del colegio para la portada del director (BL-58). */
    getResumenDelColegio()              { return this.http.get('resumen_colegio.php'); }

    // ── Asistencia ──────────────────────────────────────────────
    crearAsistencia(asistencia)         { return this.http.post('crear_asistencia.php', asistencia); }
    /** Lo registrado de un grupo en un día, con quién y cuándo (2026-12-12). */
    getAsistenciaDelDia(grupoId, fecha) { return this.http.get('asistencia_del_dia.php', { grupo_id: grupoId, fecha }); }
    /** Consulta del rol padre. listar_asistencias.php sólo admite profesional y director. */
    getAsistenciasPorHijo(estId, desde, hasta) {
        return this.http.get('get_asistencias_por_hijo.php', { estudiante_id: estId, desde, hasta });
    }

    // ── Observaciones ───────────────────────────────────────────
    crearObservacion(obs)               { return this.http.post('crear_observacion.php', obs); }
    getObservacionesPorHijo(estId)      { return this.http.get('get_observaciones_por_hijo.php', { estudiante_id: estId }); }

    // ── Agenda diaria ───────────────────────────────────────────
    guardarAgendaDiaria(agenda)         { return this.http.post('agenda_diaria.php', agenda); }
    getAgendaDiaria(estId, fecha)       { return this.http.get('agenda_diaria.php', { estudiante_id: estId, fecha }); }
    /**
     * Histórico por rango (BL-57). NO se manda `fecha`: con ella el endpoint
     * toma el camino del día suelto, que es el que no se podía cambiar.
     */
    getAgendaDiariaPorRango(estId, desde, hasta) {
        return this.http.get('agenda_diaria.php', { estudiante_id: estId, desde, hasta });
    }

    // ── Fotos ───────────────────────────────────────────────────
    /** Android usa subir_foto_estudiante.php (ver FotosViewModel.kt:119). */
    subirFotoEstudiante(estudianteId, archivo) {
        const fd = new FormData();
        fd.append('estudiante_id', estudianteId);
        fd.append('foto', archivo, archivo.name);
        return this.http.postMultipart('subir_foto_estudiante.php', fd);
    }
    getFotosPorHijo(padreId)            { return this.http.get('get_fotos_por_hijo.php', { padre_id: padreId }); }
    /** Galería del director (BL-60). Los filtros nulos no se envían; `antesDe` pide la página siguiente. */
    getFotosDelColegio({ grupoId = null, estudianteId = null, antesDe = null } = {}) {
        return this.http.get('fotos_colegio.php', { grupo_id: grupoId, estudiante_id: estudianteId, antes_de: antesDe });
    }
    /** Como los demás eliminar_*: POST con cuerpo JSON. Sólo director. */
    eliminarFoto(fotoId)                { return this.http.post('eliminar_foto.php', { foto_id: fotoId }); }

    // ── Mensajería ──────────────────────────────────────────────
    getUsuariosParaMensajes(uid, tipo)  { return this.http.get('get_usuarios_para_mensajes.php', { user_id: uid, user_type: tipo }); }
    getMensajes(uid, tipo, folder)      { return this.http.get('get_mensajes.php', { user_id: uid, user_type: tipo, folder }); }
    enviarMensaje(request)              { return this.http.post('enviar_mensaje.php', request); }

    /** Envío con adjunto. Espejo de enviarMensajeMultipart en ApiService.kt */
    enviarMensajeMultipart({ destinatariosJson, asunto, mensaje, adjunto }) {
        const fd = new FormData();
        fd.append('destinatarios_json', destinatariosJson);
        fd.append('asunto', asunto);
        fd.append('mensaje', mensaje);
        if (adjunto) fd.append('adjunto', adjunto, adjunto.name);
        return this.http.postMultipart('enviar_mensaje.php', fd);
    }

    marcarMensajeLeido(mensajeId)       { return this.http.post('marcar_mensaje_leido.php', { mensaje_id: mensajeId }); }
    getEstadoLectura(mensajeId)         { return this.http.get('get_estado_lectura.php', { mensaje_id: mensajeId }); }

    // ── Circulares (BL-70) ──────────────────────────────────────
    /** Las que puede ver quien tiene la sesión. `antesDe` pide la página siguiente. */
    getCirculares(antesDe = null)       { return this.http.get('circulares.php', { antes_de: antesDe }); }

    /** Sólo director. Siempre multipart: con o sin archivo, el servidor lee lo mismo. */
    publicarCircular({ titulo, texto, grupoId, adjunto }) {
        const fd = new FormData();
        fd.append('titulo', titulo);
        fd.append('texto', texto ?? '');
        if (grupoId !== null && grupoId !== undefined && grupoId !== '') fd.append('grupo_id', grupoId);
        if (adjunto) fd.append('adjunto', adjunto, adjunto.name);
        return this.http.postMultipart('publicar_circular.php', fd);
    }

    /** Como los demás eliminar_*: POST con cuerpo JSON. Sólo director. */
    eliminarCircular(circularId)        { return this.http.post('eliminar_circular.php', { circular_id: circularId }); }
    marcarCircularLeida(circularId)     { return this.http.post('marcar_circular_leida.php', { circular_id: circularId }); }
    /** Qué familias la leyeron. Sólo director. */
    getLecturaCircular(circularId)      { return this.http.get('lectura_circular.php', { circular_id: circularId }); }

    // ── Calendario de eventos (BL-76) ───────────────────────────
    /** Sin rango, el servidor da de hoy a 120 días. */
    getEventos(desde = null, hasta = null) { return this.http.get('eventos.php', { desde, hasta }); }
    /** Crear (sin evento_id) o editar. */
    guardarEvento(cuerpo)               { return this.http.post('guardar_evento.php', cuerpo); }
    /** Se cancela, no se borra: las familias reciben el aviso. */
    cancelarEvento(eventoId)            { return this.http.post('cancelar_evento.php', { evento_id: eventoId }); }

    // ── Directorio del director (2026-12-11) ────────────────────
    /** Los acudientes de un niño, con el contacto principal. Director (todo su jardín) y profesional (sus grupos). */
    getAcudientesDeEstudiante(estudianteId) { return this.http.get('get_parents_by_student.php', { student_id: estudianteId }); }

    // ── Niño en varios grupos (2026-12-11) ───────────────────────
    /** Con id: {grupos:[{id,nombre_grupo}]}. Sin id: {pertenencias:[{estudiante_id,grupo_id,nombre_grupo}]} del jardín. */
    getGruposDeEstudiante(estudianteId = null) { return this.http.get('grupos_de_estudiante.php', { estudiante_id: estudianteId }); }
    // ── Foto de perfil del niño (2026-12-11) — sólo director ─────
    subirFotoPerfil(estudianteId, archivo) {
        const fd = new FormData();
        fd.append('estudiante_id', estudianteId);
        fd.append('foto', archivo, archivo.name || 'foto.jpg');
        return this.http.postMultipart('foto_perfil_estudiante.php', fd);
    }
    usarFotoDeGaleriaComoPerfil(estudianteId, fotoId) {
        return this.http.post('foto_perfil_estudiante.php', { estudiante_id: estudianteId, foto_id: fotoId });
    }
    quitarFotoPerfil(estudianteId) {
        return this.http.post('foto_perfil_estudiante.php', { estudiante_id: estudianteId, quitar: 1 });
    }
    /** Qué niños del grupo ya tienen la agenda de ese día: {estudiante_ids:[…]}. */
    getAgendasDelDia(grupoId, fecha)    { return this.http.get('agendas_del_dia.php', { grupo_id: grupoId, fecha }); }

    /** Lo saca de un grupo; 409 si es su único grupo. */
    quitarEstudianteDeGrupo(estudianteId, grupoId) {
        return this.http.post('quitar_estudiante_grupo.php', { estudiante_id: estudianteId, grupo_id: grupoId });
    }

    // ── Retirar a un niño (2026-12-29) — sólo director ──────────
    retirarEstudiante(estudianteId, motivo)      { return this.http.post('retirar_estudiante.php', { estudiante_id: estudianteId, motivo }); }
    reintegrarEstudiante(estudianteId, grupoId)  { return this.http.post('reintegrar_estudiante.php', { estudiante_id: estudianteId, grupo_id: grupoId }); }
    /** Sin id: {retirados:[…]}. Con id: {nino, historial, acudientes}. */
    getEstudiantesRetirados(estudianteId = null) { return this.http.get('estudiantes_retirados.php', { estudiante_id: estudianteId }); }

    // ── Mi agenda del director (2026-12-11) ─────────────────────
    /** Sin rango, el servidor da de hoy a 30 días. Sólo director, sólo lo suyo. */
    getMiAgenda(desde = null, hasta = null) { return this.http.get('mi_agenda.php', { desde, hasta }); }
    /** Crear (sin actividad_id) o editar. */
    guardarActividadAgenda(cuerpo)      { return this.http.post('guardar_actividad_agenda.php', cuerpo); }
    marcarActividadAgenda(actividadId, hecha) { return this.http.post('marcar_actividad_agenda.php', { actividad_id: actividadId, hecha }); }
    /** Se borra de verdad: es una nota personal. */
    eliminarActividadAgenda(actividadId) { return this.http.post('eliminar_actividad_agenda.php', { actividad_id: actividadId }); }

    // ── Soporte (BL-74) ─────────────────────────────────────────
    getJardines()                       { return this.http.get('soporte_jardines.php'); }
    /** Jardín y primer director en una sola petición: el servidor los crea juntos o ninguno. */
    altaJardin(cuerpo)                  { return this.http.post('soporte_alta_jardin.php', cuerpo); }
    /** Jardín y sus directores, todo o nada (2026-11-20). */
    editarJardin(cuerpo)                { return this.http.post('soporte_editar_jardin.php', cuerpo); }
    /** Activar, poner en prueba, suspender o guardar la nota interna (2026-12-15). */
    estadoJardin(cuerpo)                { return this.http.post('soporte_estado_jardin.php', cuerpo); }
    getUsoJardin(id)                    { return this.http.get('soporte_uso_jardin.php', { id }); }
    // Fase 2 (2026-12-15): logo, otro director y acudientes de otro jardín.
    subirLogoJardin(colegioId, archivo) {
        const fd = new FormData();
        fd.append('colegio_id', colegioId);
        fd.append('logo', archivo, archivo.name || 'logo');
        return this.http.postMultipart('soporte_logo_jardin.php', fd);
    }
    quitarLogoJardin(colegioId)         { return this.http.post('soporte_logo_jardin.php', { colegio_id: colegioId, quitar: 1 }); }
    /** La contraseña la genera el servidor y sólo llega aquí. */
    agregarDirector(cuerpo)             { return this.http.post('soporte_agregar_director.php', cuerpo); }
    getAcudientesAutorizados(colegioId, documento = null) {
        return this.http.get('soporte_acudientes_autorizados.php', { colegio_id: colegioId, ...(documento != null ? { documento } : {}) });
    }
    cambiarAutorizacion(cuerpo)         { return this.http.post('soporte_acudientes_autorizados.php', cuerpo); }
    /** Directores, profesionales y acudientes de todos los jardines. */
    buscarCuentas(q)                    { return this.http.get('soporte_usuarios.php', { q }); }
    /** La contraseña temporal la genera el servidor y sólo llega aquí. */
    restablecerContrasena(tipo, id)     { return this.http.post('soporte_restablecer_contrasena.php', { tipo, id }); }
    cambiarEstadoCuenta(tipo, id, activo) { return this.http.post('soporte_estado_usuario.php', { tipo, id, activo }); }
    // Seguridad (2026-12-28)
    desbloquearCuenta(tipo, id)         { return this.http.post('soporte_desbloquear.php', { tipo, id }); }
    getCuentaPorCorregir(id)            { return this.http.get('soporte_corregir_cuenta.php', { id }); }
    corregirCuenta(cuerpo)              { return this.http.post('soporte_corregir_cuenta.php', cuerpo); }
    getHistorialSoporte(filtros)        { return this.http.get('soporte_historial.php', filtros); }
    // Fase 4 (2026-12-29): espacio y avisos. Medir puede tardar más que lo demás.
    getEspacio()                        { return this.http.get('soporte_espacio.php'); }
    medirEspacio()                      { return this.http.post('soporte_espacio.php', {}); }
    getAvisosDeSoporte()                { return this.http.get('soporte_avisos.php'); }
    getAlcanceDeAviso(filtros)          { return this.http.get('soporte_avisos.php', { alcance: 1, ...filtros }); }
    cambiarAvisoDeSoporte(cuerpo)       { return this.http.post('soporte_avisos.php', cuerpo); }
    /** Los que le tocan a quien tiene la sesión: director, profesional o acudiente. */
    getAvisosGenerales()                { return this.http.get('avisos_generales.php'); }
    /** La de quien tiene la sesión, en cualquiera de los cuatro roles. */
    cambiarMiContrasena(actual, nueva)  { return this.http.post('cambiar_mi_contrasena.php', { actual, nueva }); }

    // ── Avisos de novedades ─────────────────────────────────────
    /** `desde` es la hora que devolvió el servidor la vez anterior, o null la primera. */
    getNovedades(desde)                 { return this.http.get('get_novedades.php', { desde }); }

    // ── Colegio ─────────────────────────────────────────────────
    getColegioDetails(colegioId)        { return this.http.get('get_colegio_details.php', { colegio_id: colegioId }); }
    /** El logo del jardín de quien tiene la sesión (BL-75). El colegio lo decide el servidor. */
    getLogoColegio()                    { return this.http.get('logo_colegio.php'); }
}
