/**
 * Contrasena — Cambiar mi contraseña (2026-12-28), para los cuatro roles.
 * Las reglas y los textos son los de cambiar_mi_contrasena.php.
 */
export const MIN_CONTRASENA = 8;

/** Lo que se va marcando mientras se escribe. */
export function reglasContrasena(nueva, repetida) {
    const n = String(nueva ?? '');
    return {
        largo:   [...n].length >= MIN_CONTRASENA,
        mezcla:  /\p{L}/u.test(n) && /[0-9]/.test(n),
        iguales: n !== '' && n === String(repetida ?? ''),
    };
}

/** El primer problema, o null si se puede enviar. */
export function validarCambioContrasena({ actual, nueva, repetida }) {
    if (!actual) return 'Escriba su contraseña actual.';
    const r = reglasContrasena(nueva, repetida);
    if (!r.largo)   return `La contraseña nueva debe tener al menos ${MIN_CONTRASENA} caracteres.`;
    if (!r.mezcla)  return 'La contraseña nueva debe tener al menos una letra y un número.';
    if (new TextEncoder().encode(nueva).length > 72) return 'La contraseña nueva es demasiado larga.';
    if (!r.iguales) return 'Las dos contraseñas nuevas no son iguales.';
    if (nueva === actual) return 'La contraseña nueva debe ser distinta de la actual.';
    return null;
}

export function textoSesionesCerradas(n) {
    if (!n) return 'No había otras sesiones abiertas.';
    return n === 1 ? 'Se cerró la sesión que tenía abierta en otro equipo.'
                   : `Se cerraron las ${n} sesiones que tenía abiertas en otros equipos.`;
}
