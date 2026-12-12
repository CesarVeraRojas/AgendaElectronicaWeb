/**
 * foto-perfil.test.mjs — Foto de perfil del niño y la ✓ de Agenda Diaria (2026-12-11).
 *
 * Se ejecuta con:  node tests/foto-perfil.test.mjs
 */
import { problemaConArchivo, textoOpcionGaleria, tituloOpciones, tituloElegir, tituloConfirmar, confirmacionQuitarFoto,
         nombresCortos, FOTO_MAX_BYTES } from '../src/domain/entities/FotoPerfil.js';
import { urlDeArchivo, aEstudiante } from '../src/data/dto/mappers.js';
import { DirectorioRepositoryImpl } from '../src/data/repositories/DirectorioRepositoryImpl.js';
import { AgendaDiariaRepositoryImpl } from '../src/data/repositories/AgendaDiariaRepositoryImpl.js';
import { GestionarFotoPerfil } from '../src/domain/usecases/GestionarFotoPerfil.js';
import { ConsultarAgendasDelDia } from '../src/domain/usecases/ConsultarAgendasDelDia.js';
import { avatarNino } from '../src/presentation/components/avatarNino.js';
import { ValidationError } from '../src/core/errors.js';

let ok = 0, fail = 0;
const check = (n, c, x = '') => { if (c) { ok++; console.log(`  ✅ ${n}`); } else { fail++; console.log(`  ❌ ${n} ${x}`); } };
const eq = (n, real, esperado) => check(n, JSON.stringify(real) === JSON.stringify(esperado),
                                        `→ ${JSON.stringify(real)} (esperado ${JSON.stringify(esperado)})`);
const lanza = async (f) => { try { await f(); return null; } catch (e) { return e; } };
const BASE = 'https://ejemplo.invalid/api/agenda/';

console.log('\n── La ruta de la foto → URL completa');
eq('ruta relativa', urlDeArchivo('uploads/fotos_perfil/perfil_a.jpg', BASE), 'https://ejemplo.invalid/api/agenda/uploads/fotos_perfil/perfil_a.jpg');
eq('sin barras dobles', urlDeArchivo('/uploads/x.jpg', 'https://e.invalid/api/'), 'https://e.invalid/api/uploads/x.jpg');
eq('ya completa: se deja', urlDeArchivo('https://otro.invalid/x.jpg', BASE), 'https://otro.invalid/x.jpg');
eq('null, vacía o espacios: null', [urlDeArchivo(null), urlDeArchivo(''), urlDeArchivo('  ')], [null, null, null]);
const e1 = aEstudiante({ id: 1, nombres: 'Ana', apellidos: 'Ruiz', foto_perfil: 'uploads/fotos_perfil/p.jpg' });
check('aEstudiante lleva la foto como URL completa', typeof e1.fotoPerfil === 'string' && e1.fotoPerfil.endsWith('/uploads/fotos_perfil/p.jpg') && /^https?:/.test(e1.fotoPerfil), e1.fotoPerfil);
eq('sin foto: null', aEstudiante({ id: 2, nombres: 'Ana', apellidos: 'Ruiz' }).fotoPerfil, null);

console.log('\n── El archivo elegido');
eq('una foto JPG sirve', problemaConArchivo({ type: 'image/jpeg', size: 2e6 }), null);
eq('WebP y PNG también', [problemaConArchivo({ type: 'image/webp', size: 1 }), problemaConArchivo({ type: 'image/png', size: 1 })], [null, null]);
eq('sin tipo (algunos celulares): se deja al servidor', problemaConArchivo({ type: '', size: 10 }), null);
check('un PDF no', problemaConArchivo({ type: 'application/pdf', size: 10 })?.includes('no es una foto'));
eq('más de 15 MB: dice cuánto pesa', problemaConArchivo({ type: 'image/jpeg', size: FOTO_MAX_BYTES + 3 * 1024 * 1024 }), 'La foto pesa 18,0 MB y el máximo es 15 MB.');
check('ninguna', problemaConArchivo(null) === 'No eligió ninguna foto.');

console.log('\n── Textos');
const mariana = { id: 4, nombres: 'Mariana Sofía', apellidos: 'Castro León' };
eq('títulos con el primer nombre', [tituloOpciones(mariana), tituloElegir(mariana), tituloConfirmar(mariana)],
   ['Foto de perfil de Mariana', 'Elegir foto de Mariana', '¿Usar esta foto para Mariana?']);
eq('galería vacía', textoOpcionGaleria(mariana, 0), 'Mariana todavía no tiene fotos en la galería');
eq('una foto', textoOpcionGaleria(mariana, 1), 'La foto de Mariana en la galería');
eq('varias', textoOpcionGaleria(mariana, 12), 'Una de las 12 fotos de Mariana en la galería');
eq('más de una página: sin número', textoOpcionGaleria(mariana, 30, true), 'Una de las fotos de Mariana en la galería');
eq('quitar', confirmacionQuitarFoto(mariana).titulo, '¿Quitar la foto de Mariana?');

console.log('\n── Nombres cortos bajo las fotos');
const cortos = nombresCortos([{ id: 1, nombres: 'Sofía', apellidos: 'Ruiz' }, { id: 2, nombres: 'sofía Elena', apellidos: 'Mora' },
                              { id: 3, nombres: 'Emilio José', apellidos: 'Rojas' }, { id: 4, nombres: '', apellidos: 'X' }]);
eq('repetidos: con la inicial del apellido', [cortos.get('1'), cortos.get('2')], ['Sofía R.', 'sofía M.']);
eq('únicos: sólo el primer nombre', cortos.get('3'), 'Emilio');
eq('sin nombre no rompe', cortos.get('4'), '?');

console.log('\n── El círculo del niño');
const conFoto = avatarNino({ id: 5, nombres: 'Ana', apellidos: 'Ruiz', fotoPerfil: 'https://e.invalid/a".jpg' }, 'nino__avatar--lista');
check('con foto: una imagen con su clase', conFoto.includes('<img') && conFoto.includes('nino__avatar--foto') && conFoto.includes('nino__avatar--lista'));
check('la URL va escapada', !conFoto.includes('a".jpg') && conFoto.includes('a&quot;.jpg'), conFoto);
check('lleva las iniciales por si la foto no carga', conFoto.includes('data-iniciales="AR"'));
const sinFoto = avatarNino({ id: 5, nombres: 'Ana', apellidos: '<b>Ruiz</b>' });
check('sin foto: las iniciales en un círculo de color', sinFoto.includes('<span class="nino__avatar') && sinFoto.includes('background:') && !sinFoto.includes('<img'));
check('nada sin escapar', !sinFoto.includes('<b>'));

console.log('\n── Repositorios contra un servidor falso');
const llamadas = [];
const api = {
    subirFotoPerfil: async (id, a) => { llamadas.push(['subir', id, a.name]); return { success: true, foto_perfil: 'uploads/fotos_perfil/n.jpg' }; },
    usarFotoDeGaleriaComoPerfil: async (id, f) => { llamadas.push(['galeria', id, f]); return { success: true, foto_perfil: 'uploads/fotos_perfil/g.jpg' }; },
    quitarFotoPerfil: async (id) => { llamadas.push(['quitar', id]); return { success: true, foto_perfil: null }; },
    getAgendasDelDia: async (g, f) => { llamadas.push(['agendas', g, f]); return { success: true, estudiante_ids: ['3', 8] }; },
};
const repo = new DirectorioRepositoryImpl({ apiDataSource: api });
check('subir devuelve la URL completa', (await repo.subirFotoPerfil(1, { name: 'a.jpg' })).endsWith('/uploads/fotos_perfil/n.jpg'));
check('galería también', (await repo.usarFotoDeGaleria(1, 9)).endsWith('/uploads/fotos_perfil/g.jpg'));
eq('quitar devuelve null', await repo.quitarFotoPerfil(1), null);
eq('ids con agenda, como números', await new AgendaDiariaRepositoryImpl({ apiDataSource: api }).idsConAgenda(1, '2026-12-11'), [3, 8]);

console.log('\n── Casos de uso');
const fotosFalsas = { listarDelColegio: async (f) => { llamadas.push(['fotos', f]); return { fotos: [{ id: 1 }], hayMas: false }; } };
const casos = new GestionarFotoPerfil({ directorioRepository: repo, fotoRepository: fotosFalsas });
llamadas.length = 0;
await casos.subir(7, { name: 'x.jpg', type: 'image/jpeg', size: 100 });
eq('subir llama al servidor', llamadas, [['subir', 7, 'x.jpg']]);
llamadas.length = 0;
const err = await lanza(() => casos.subir(7, { name: 'x.pdf', type: 'application/pdf', size: 100 }));
check('un PDF se rechaza antes de enviarlo', err instanceof ValidationError && llamadas.length === 0, err?.message);
check('galería sin foto elegida → ValidationError', (await lanza(() => casos.usarDeGaleria(7, null))) instanceof ValidationError);
llamadas.length = 0;
await casos.fotosDeGaleria(7);
eq('las fotos de galería son las de ESE niño', llamadas, [['fotos', { estudianteId: 7, antesDe: null }]]);
check('quitar sin niño → ValidationError', (await lanza(() => casos.quitar(null))) instanceof ValidationError);

const consultar = new ConsultarAgendasDelDia({ agendaDiariaRepository: { idsConAgenda: async () => [3, 8] } });
const s = await consultar.ejecutar(1, '2026-12-11');
check('la ✓: un conjunto con los ids', s instanceof Set && s.has(3) && s.has(8) && s.size === 2);
const fallo = new ConsultarAgendasDelDia({ agendaDiariaRepository: { idsConAgenda: async () => { throw new Error('caído'); } } });
eq('si el servidor falla: sin ✓, sin error', (await fallo.ejecutar(1, '2026-12-11')).size, 0);
eq('sin grupo o fecha: vacío y sin llamar', (await consultar.ejecutar('', '2026-12-11')).size, 0);

console.log(`\n${ok} pasan, ${fail} fallan`);
if (fail) process.exit(1);
