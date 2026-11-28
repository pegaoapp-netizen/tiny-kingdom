// v10.24 (auditoría del combate): el informe de batalla se lee bien en el teléfono.
// Antes las dos columnas (Atacantes y Defensores) iban lado a lado en 390 px: los números largos se cortaban
// («10.651.51…», «51.36…») y las etiquetas se partían en tres líneas («Se / pueden / revivir»).
// Ahora: en pantallas estrechas cada bando ocupa todo el ancho, las etiquetas no se parten y los números nunca se cortan.
(function () {
  var css = [
    '.ib-lados { min-width: 0; }',
    '.ib-lado { min-width: 0; overflow: hidden; }',
    '.ib-nom { overflow-wrap: anywhere; }',
    '.ib-filas { grid-template-columns: minmax(0, 1fr) auto !important; align-items: baseline; }',
    '.ib-filas > span { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
    '.ib-filas > b, .ib-tr > b { white-space: nowrap; font-variant-numeric: tabular-nums; text-align: right; }',
    '.ib-tr { grid-template-columns: minmax(0, 1fr) auto auto !important; align-items: baseline; }',
    '.ib-tr > span { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
    '.ib-botin { overflow-wrap: anywhere; }',
    '.ib-mej { grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr) !important; } .ib-mej > * { white-space: nowrap; }',
    '@media (max-width: 560px) { .ib-lados { grid-template-columns: 1fr !important; } .ib-lado { padding: 8px 10px; } }'
  ].join('\n');
  var st = document.createElement('style'); st.id = 'tk-informe-batalla'; st.textContent = css;
  (document.head || document.documentElement).appendChild(st);
})();
