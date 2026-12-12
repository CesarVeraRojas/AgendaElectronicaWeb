/**
 * FotoPerfil — La foto de perfil del niño (2026-12-11).
 *
 * La pone, cambia o quita el director desde la ficha del Directorio: una foto
 * nueva (cámara o archivo) o una de su galería. Se ve en el Directorio, la
 * ficha, Asistencia y Agenda Diaria; sin foto, las iniciales de siempre.
 * Fijadas en tests/foto-perfil.test.mjs.
 */

/** Tipos que acepta el servidor (tipos_de_imagen_permitidos() en helpers.php). */
export const TIPOS_FOTO = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
/** El tope del servidor (FOTO_MAX_BYTES_SUBIDA). */
export const FOTO_MAX_BYTES = 15 * 1024 * 1024;

/** null si el archivo sirve; si no, el texto para el director. */
export function problemaConArchivo(archivo) {
    if (!archivo) return 'No eligió ninguna foto.';
    if (archivo.type && !TIPOS_FOTO.includes(archivo.type)) return 'Ese archivo no es una foto. Elija una imagen JPG, PNG o WebP.';
    if (archivo.size > FOTO_MAX_BYTES) {
        const mb = (archivo.size / (1024 * 1024)).toFixed(1).replace('.', ',');
        return `La foto pesa ${mb} MB y el máximo es 15 MB.`;
    }
    return null;
}

const primerNombre = (n) => String(n?.nombres ?? '').trim().split(/\s+/)[0] || 'el niño';

export const tituloOpciones = (n) => `Foto de perfil de ${primerNombre(n)}`;
export const tituloElegir   = (n) => `Elegir foto de ${primerNombre(n)}`;
export const tituloConfirmar = (n) => `¿Usar esta foto para ${primerNombre(n)}?`;

/** Lo que dice la opción "Elegir de sus fotos" según cuántas tiene en la galería. */
export function textoOpcionGaleria(n, cuantas, hayMas = false) {
    const nombre = primerNombre(n);
    if (!cuantas) return `${nombre} todavía no tiene fotos en la galería`;
    if (hayMas) return `Una de las fotos de ${nombre} en la galería`;
    return cuantas === 1 ? `La foto de ${nombre} en la galería` : `Una de las ${cuantas} fotos de ${nombre} en la galería`;
}

export const TEXTO_CONFIRMAR = 'Así se verá en la ficha, el Directorio, Asistencia y Agenda Diaria.';
export const TEXTO_CONFIRMAR_GALERIA = TEXTO_CONFIRMAR + ' Su foto queda también en la galería, como siempre.';

export function confirmacionQuitarFoto(n) {
    return {
        titulo: `¿Quitar la foto de ${primerNombre(n)}?`,
        parrafos: ['Volverán a verse sus iniciales. No se borra ninguna foto de la galería.'],
    };
}

/**
 * Nombre corto bajo cada foto en Agenda Diaria: el primer nombre; si dos niños
 * del grupo lo comparten, se agrega la inicial del apellido ("Sofía R.").
 * @returns {Map<string, string>} id (texto) → nombre corto
 */
export function nombresCortos(ninos = []) {
    const primero = (n) => String(n.nombres ?? '').trim().split(/\s+/)[0] || '?';
    const cuenta = new Map();
    for (const n of ninos) cuenta.set(primero(n).toLowerCase(), (cuenta.get(primero(n).toLowerCase()) ?? 0) + 1);
    return new Map(ninos.map(n => {
        const p = primero(n);
        const inicial = String(n.apellidos ?? '').trim().charAt(0);
        return [String(n.id), cuenta.get(p.toLowerCase()) > 1 && inicial ? `${p} ${inicial.toUpperCase()}.` : p];
    }));
}

export const TEXTO_YA_TIENE_AGENDA = 'ya tiene la agenda de este día';
