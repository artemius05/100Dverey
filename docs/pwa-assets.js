/* Shared exact URL list, used by page and service worker. */
(function(g){const js='https://cdn.jsdelivr.net/npm/';const tess=js+'tesseract.js@5.1.1/dist/',core=js+'tesseract.js-core@5.0.0/';g.DOOR_ASSETS={
'xlsx.full.min.js':'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js',
'pdf.min.js':js+'pdfjs-dist@3.11.174/build/pdf.min.js',
'pdf.worker.min.js':js+'pdfjs-dist@3.11.174/build/pdf.worker.min.js',
 'tesseract.min.js':tess+'tesseract.min.js','worker.min.js':tess+'worker.min.js',
 'tesseract-core-lstm.wasm.js':core+'tesseract-core-lstm.wasm.js','tesseract-core-lstm.wasm':core+'tesseract-core-lstm.wasm',
 ...Object.fromEntries(['ukr','eng','rus'].map(l=>[l+'.traineddata.gz',js+'@tesseract.js-data/'+l+'@1.0.0/4.0.0_best_int/'+l+'.traineddata.gz']))};})(globalThis);
