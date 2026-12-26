/* Plaza del Reino · FOTOS: solo JPEG, tamaño máximo, y sin nada escondido dentro (ubicación GPS, modelo del teléfono, fecha…). */
'use strict';
const MAX_BYTES = 300 * 1024, MAX_LADO = 1600;
function revisarFoto(base64) {
  if (typeof base64 !== 'string' || base64.length > MAX_BYTES * 1.4) throw new Error('foto-grande');
  const b = Buffer.from(base64, 'base64');
  if (b.length > MAX_BYTES) throw new Error('foto-grande');
  if (b.length < 200 || b[0] !== 0xff || b[1] !== 0xd8 || b[2] !== 0xff) throw new Error('foto-mala');
  const partes = [b.subarray(0, 2)]; let i = 2, w = 0, h = 0, fin = -1;
  while (i + 4 <= b.length) {
    if (b[i] !== 0xff) throw new Error('foto-mala');
    const m = b[i + 1]; if (m === 0xff) { i++; continue; }
    const l = b.readUInt16BE(i + 2); if (l < 2 || i + 2 + l > b.length) throw new Error('foto-mala');
    if (m === 0xda) { fin = i; break; }
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) { h = b.readUInt16BE(i + 5); w = b.readUInt16BE(i + 7); }
    /* APP1…APP15 (EXIF, GPS, XMP…) y comentarios: fuera. Se queda APP0 (cabecera normal) y APP14 (color) */
    if (!((m >= 0xe1 && m <= 0xef && m !== 0xee) || m === 0xfe)) partes.push(b.subarray(i, i + 2 + l));
    i += 2 + l;
  }
  if (fin < 0 || !w || !h) throw new Error('foto-mala');
  if (w > MAX_LADO || h > MAX_LADO || w < 40 || h < 40) throw new Error('foto-grande');
  const eoi = b.lastIndexOf(Buffer.from([0xff, 0xd9])); /* lo que venga pegado detrás del final también se quita */
  if (eoi < fin) throw new Error('foto-mala');
  partes.push(b.subarray(fin, eoi + 2));
  return { datos: Buffer.concat(partes), w, h };
}
module.exports = { revisarFoto, MAX_BYTES, MAX_LADO };
