window.FOLIOMAKK = {
  herramientas: {
    "convertir-a-pdf": {
      titulo: "Convertir a PDF",
      bajada: "Convertí tus archivos en PDF de manera local (sin subirlos a ningún servidor).",
      zona: [ "Soltá acá tus archivos: imágenes, fotos, archivos de texto y PDF", "o elegilos desde tu equipo" ],
      secciones: [ {
        t: "Opciones",
        l: [ "Orden: arrastrá los archivos para ordenarlos.", "Tamaño de hoja: la del original · A4 · Carta · Oficio · la que indiques.", "Orientación: una por una, con las páginas apaisadas marcadas · todas verticales · todas horizontales.", "Margen: sin margen · chico · grande.", "Imágenes por hoja: una · varias.", "Calidad de las imágenes: original · reducir el peso (ajustable).", "Formato: PDF común · PDF/A (el de archivo que piden algunos organismos).", "Resultado: un PDF por archivo · todos juntos en uno." ]
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tus archivos en la zona de arriba.", "2. Ordenalos arrastrándolos.", "3. Elegí las opciones. Las miniaturas muestran cómo queda cada página.", '4. Tocá "Convertir". Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Qué archivos acepta?",
        r: [ "PDF, archivos de texto (.txt) e imágenes: JPG, PNG, WebP, GIF, BMP, AVIF, SVG, HEIC del iPhone, TIFF y RAW de cámara. Es la misma herramienta que JPG a PDF e Imagen a PDF. Los documentos de Word, Excel y PowerPoint se pasan a PDF en sus propias páginas: Word a PDF, Excel a PDF y PowerPoint a PDF." ]
      }, {
        p: "¿Pierde calidad?",
        r: [ 'No, si elegís "Original": las JPG y PNG entran tal cual están, y los demás formatos se convierten sin compresión que reste calidad. Si elegís "Reducir el peso", vos decidís cuánto.' ]
      }, {
        p: "¿Hay un límite de archivos?",
        r: [ "No. Depende solamente de la memoria de tu equipo." ]
      } ],
      comunes: [ "¿Mis archivos se suben a algún lado?" ],
      categoria: "Convertir",
      nombre: "Convertir a PDF",
      icono: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/><path d="M3 12h8m-3-3 3 3-3 3"/>',
      acepta: [ "pdf", "img" ]
    },
    "pdf-a-word": {
      titulo: "PDF a Word",
      bajada: "Convertí tu PDF en un documento de Word que puedas editar, de manera local (sin subirlo a ningún servidor).",
      zona: [ "Soltá acá tu PDF", "o elegilo desde tu equipo" ],
      secciones: [ {
        t: "Opciones",
        l: [ "Páginas: todas · elegir cuáles.", "Páginas escaneadas: reconocer el texto para poder editarlo · dejarlas como imagen.", "Idioma del texto escaneado: se detecta solo · el que elijas.", "Salida: archivos sueltos · todos juntos en un ZIP.", "Formato: .docx · .odt.", "Diseño: conservar el aspecto del PDF · texto corrido, más fácil de editar." ]
      }, {
        t: "Qué queda para editar",
        l: [ "El Word sale con los títulos, los párrafos, las listas, las tablas y las imágenes del PDF en su lugar, listo para corregir o completar. Con «Conservar el aspecto del PDF» se mantienen las sangrías y los márgenes; con «Texto corrido» queda más simple de editar, como un documento escrito desde cero." ],
        llano: true
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tu PDF en la zona de arriba.", "2. Elegí a qué formato convertirlo y qué páginas.", '3. Tocá "Convertir".', '4. Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Se conservan los títulos?",
        r: [ "Sí: el texto con letra más grande pasa a ser título, hasta en tres niveles. Así el documento queda con su estructura y podés armar un índice en Word." ]
      }, {
        p: "¿Queda igual que el PDF?",
        r: [ "Muy parecido, pero no siempre idéntico. Un PDF guarda dónde va cada letra, no cómo estaba armado el documento, así que párrafos, tablas e imágenes se reconstruyen." ]
      }, {
        p: "¿Y si el PDF es escaneado?",
        r: [ "Se reconoce el texto para que lo puedas editar. El idioma se detecta solo o lo elegís vos." ]
      } ],
      comunes: [ "¿Mis archivos se suben a algún lado?", "¿Funciona con un PDF que tiene contraseña?" ],
      categoria: "Convertir",
      nombre: "PDF a Word",
      icono: '<path d="M6 3h8l4 4v14H6z"/><path d="M9 11l1.5 6 1.5-4 1.5 4L15 11"/>',
      acepta: [ "pdf" ]
    },
    "pdf-a-excel": {
      titulo: "PDF a Excel",
      bajada: "Pasá las tablas de tu PDF a una planilla de Excel, de manera local (sin subirlo a ningún servidor).",
      zona: [ "Soltá acá tu PDF", "o elegilo desde tu equipo" ],
      secciones: [ {
        t: "Opciones",
        l: [ "Páginas: todas · elegir cuáles.", "Páginas escaneadas: reconocer el texto para poder editarlo · dejarlas como imagen.", "Idioma del texto escaneado: se detecta solo · el que elijas.", "Salida: archivos sueltos · todos juntos en un ZIP.", "Tablas: cada una en su propia hoja · todas en una sola hoja.", "Texto fuera de las tablas: dejarlo afuera · incluirlo." ]
      }, {
        t: "Cómo se encuentran las tablas",
        l: [ "Se buscan los datos alineados en columnas a lo largo de varios renglones, como en un extracto bancario, una factura o un listado. Cada tabla pasa a su propia hoja, o todas a una sola, y los importes quedan como números: se pueden sumar y ordenar en Excel." ],
        llano: true
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tu PDF en la zona de arriba.", "2. Elegí a qué formato convertirlo y qué páginas.", '3. Tocá "Convertir".', '4. Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Y el texto que no está en tablas?",
        r: [ "Por defecto queda afuera. Si lo querés, elegí «Incluirlo» en «Texto fuera de las tablas»: va en una hoja aparte." ]
      }, {
        p: "¿Queda igual que el PDF?",
        r: [ "Muy parecido, pero no siempre idéntico. Un PDF guarda dónde va cada letra, no cómo estaba armado el documento, así que párrafos, tablas e imágenes se reconstruyen." ]
      }, {
        p: "¿Y si el PDF es escaneado?",
        r: [ "Se reconoce el texto para que lo puedas editar. El idioma se detecta solo o lo elegís vos." ]
      } ],
      comunes: [ "¿Mis archivos se suben a algún lado?", "¿Funciona con un PDF que tiene contraseña?" ],
      categoria: "Convertir",
      nombre: "PDF a Excel",
      icono: '<path d="M6 3h8l4 4v14H6z"/><path d="M9.5 11l5 6M14.5 11l-5 6"/>',
      acepta: [ "pdf" ]
    },
    "pdf-a-powerpoint": {
      titulo: "PDF a PowerPoint",
      bajada: "Convertí cada página de tu PDF en una diapositiva de PowerPoint, de manera local (sin subirlo a ningún servidor).",
      zona: [ "Soltá acá tu PDF", "o elegilo desde tu equipo" ],
      secciones: [ {
        t: "Opciones",
        l: [ "Páginas: todas · elegir cuáles.", "Páginas escaneadas: reconocer el texto para poder editarlo · dejarlas como imagen.", "Idioma del texto escaneado: se detecta solo · el que elijas.", "Salida: archivos sueltos · todos juntos en un ZIP.", "Contenido: editable · cada página como imagen, idéntica al PDF." ]
      }, {
        t: "Editable o idéntica al PDF",
        l: [ "Con «Editable», cada párrafo queda en su propio cuadro de texto y cada imagen en su lugar, para cambiar lo que haga falta antes de presentar. Con «Cada página como imagen», cada diapositiva es la página tal cual, sin nada que se mueva, pero el texto no se puede editar." ],
        llano: true
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tu PDF en la zona de arriba.", "2. Elegí a qué formato convertirlo y qué páginas.", '3. Tocá "Convertir".', '4. Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Para qué sirve pasar un PDF a PowerPoint?",
        r: [ "Para presentar en una reunión o en clase un documento que solo tenés en PDF, o para usar sus páginas en una presentación propia." ]
      }, {
        p: "¿Queda igual que el PDF?",
        r: [ "Muy parecido, pero no siempre idéntico. Un PDF guarda dónde va cada letra, no cómo estaba armado el documento, así que párrafos, tablas e imágenes se reconstruyen." ]
      }, {
        p: "¿Y si el PDF es escaneado?",
        r: [ "Se reconoce el texto para que lo puedas editar. El idioma se detecta solo o lo elegís vos." ]
      } ],
      comunes: [ "¿Mis archivos se suben a algún lado?", "¿Funciona con un PDF que tiene contraseña?" ],
      categoria: "Convertir",
      nombre: "PDF a PowerPoint",
      icono: '<path d="M6 3h8l4 4v14H6z"/><path d="M10 17v-6h2.5a2 2 0 0 1 0 4H10"/>',
      acepta: [ "pdf" ]
    },
    "pdf-a-jpg": {
      titulo: "PDF a JPG",
      bajada: "Convertí las páginas de tu PDF en imágenes JPG de manera local (sin subirlo a ningún servidor).",
      zona: [ "Soltá acá tu PDF", "o elegilo desde tu equipo" ],
      secciones: [ {
        t: "Opciones",
        l: [ "Páginas: todas · elegir cuáles.", "Formato: JPG · PNG.", "Resolución: normal (para pantalla) · alta (para imprimir).", "Calidad: ajustable.", "Salida: todas juntas en un ZIP · imágenes sueltas." ]
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tu PDF en la zona de arriba.", "2. Elegí qué páginas querés convertir.", "3. Elegí el formato, la resolución y la salida.", '4. Tocá "Convertir". Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Mi PDF se sube a algún lado?",
        r: [ "No. Se procesa en tu navegador y no sale de tu equipo." ]
      }, {
        p: "¿Qué resolución elijo?",
        r: [ "Normal, para ver en pantalla o mandar por mensaje. Alta, para imprimir o ampliar." ]
      }, {
        p: "¿Por qué el navegador me pregunta si permito descargar varios archivos?",
        r: [ 'Porque se descargan varios archivos seguidos, por ejemplo con "Descargar todos". Es un aviso del navegador.' ]
      }, {
        p: "¿Funciona con un PDF que tiene contraseña?",
        r: [ "Sí. Te la pide antes de convertirlo." ]
      }, {
        p: "¿Puedo sacar solo las fotos que tiene adentro el PDF?",
        r: [ 'Sí, con "Extraer imágenes".' ]
      } ],
      comunes: [],
      categoria: "Convertir",
      nombre: "PDF a JPG",
      icono: '<rect x="4" y="5" width="16" height="14" rx="1"/><circle cx="9" cy="10" r="1.5"/><path d="m4 17 5-4 4 3 3-2 4 3"/>',
      acepta: [ "pdf" ]
    },
    "pdf-a-texto": {
      titulo: "PDF a texto",
      bajada: "Sacá todo el texto de tu PDF en un archivo de texto, de manera local (sin subirlo a ningún servidor).",
      zona: [ "Soltá acá tu PDF", "o elegilo desde tu equipo" ],
      secciones: [ {
        t: "Opciones",
        l: [ "Páginas: todas · elegir cuáles.", "Páginas escaneadas: reconocer el texto para poder editarlo · dejarlas como imagen.", "Idioma del texto escaneado: se detecta solo · el que elijas.", "Salida: archivos sueltos · todos juntos en un ZIP.", "Saltos de página: marcarlos · texto continuo." ]
      }, {
        t: "Para qué sirve el texto solo",
        l: [ "Un archivo de texto (.txt) se abre en cualquier equipo y en cualquier programa, pesa muy poco y sirve para copiar, buscar o llevar el contenido a otro lado sin el formato del PDF. Los renglones quedan como están en la página." ],
        llano: true
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tu PDF en la zona de arriba.", "2. Elegí a qué formato convertirlo y qué páginas.", '3. Tocá "Convertir".', '4. Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Se puede saber de qué página es cada parte?",
        r: [ "Sí: con «Marcarlos» en «Saltos de página», antes de cada página va una línea con su número. Con «Texto continuo», todo sigue de corrido." ]
      }, {
        p: "¿Queda igual que el PDF?",
        r: [ "Muy parecido, pero no siempre idéntico. Un PDF guarda dónde va cada letra, no cómo estaba armado el documento, así que párrafos, tablas e imágenes se reconstruyen." ]
      }, {
        p: "¿Y si el PDF es escaneado?",
        r: [ "Se reconoce el texto para que lo puedas editar. El idioma se detecta solo o lo elegís vos." ]
      } ],
      comunes: [ "¿Mis archivos se suben a algún lado?", "¿Funciona con un PDF que tiene contraseña?" ],
      categoria: "Convertir",
      nombre: "PDF a texto",
      icono: '<path d="M6 3h8l4 4v14H6z"/><path d="M9 11h6M9 14h6M9 17h4"/>',
      acepta: [ "pdf" ]
    },
    "reconocer-texto-ocr": {
      titulo: "Reconocer texto (OCR)",
      bajada: "Hacé que el texto de tus escaneos se pueda buscar, seleccionar y copiar, de manera local (sin subirlos a ningún servidor).",
      zona: [ "Soltá acá tus archivos: PDF escaneados, fotos e imágenes", "o elegilos desde tu equipo" ],
      secciones: [ {
        t: "Opciones",
        l: [ "Idioma: se detecta solo · los que elijas (pueden ser varios).", "Páginas: todas · elegir cuáles.", "Páginas que ya tienen texto: dejarlas como están · reconocerlas de nuevo.", "Páginas torcidas: enderezarlas antes · dejarlas como están.", "Resultado: PDF con el texto que se puede buscar · solo un archivo de texto · también un archivo de texto aparte." ]
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tus archivos en la zona de arriba.", "2. Elegí el idioma, o dejá que se detecte solo.", '3. Tocá "Reconocer". Mientras trabaja ves el avance, página por página.', '4. Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Cambia cómo se ve el documento?",
        r: [ "No. El texto reconocido queda invisible debajo de la imagen: se ve igual, pero lo podés buscar y copiar." ]
      }, {
        p: "¿Reconoce letra manuscrita?",
        r: [ "Muy poco. Funciona bien con letra impresa." ]
      }, {
        p: "¿Por qué la primera vez tarda más?",
        r: [ "La primera vez se descarga el reconocedor de cada idioma, unos pocos MB, y queda guardado en tu navegador." ]
      } ],
      comunes: [ "¿Mis archivos se suben a algún lado?", "¿Funciona con un PDF que tiene contraseña?", "¿Qué pasa si tiene firma digital?" ],
      categoria: "Convertir",
      nombre: "Reconocer texto (OCR)",
      icono: '<path d="M4 8V5h3M20 8V5h-3M4 16v3h3M20 16v3h-3"/><path d="M8 10h8M8 14h5"/>',
      acepta: [ "pdf", "img" ]
    },
    "preparar-para-la-ia": {
      titulo: "Preparar un PDF para la IA",
      bajada: "Dejá tu PDF listo para cargarlo en un asistente de inteligencia artificial, de manera local (sin subirlo a ningún servidor).",
      zona: [ "Soltá acá tus archivos: PDF, escaneos y fotos", "o elegilos desde tu equipo" ],
      secciones: [ {
        t: "Opciones",
        l: [ "Resultado: texto con formato (títulos, listas y tablas) · texto simple · PDF más liviano.", "Encabezados, pies y números de página repetidos: quitarlos · dejarlos.", "Páginas escaneadas: reconocer el texto · dejarlas como imagen.", "Tablas: como tablas · como texto corrido.", "Documentos largos: en un solo archivo · en partes del tamaño que indiques." ]
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tu archivo en la zona de arriba.", "2. Elegí cómo lo querés. La vista previa muestra el resultado.", '3. Tocá "Preparar". Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Para qué sirve?",
        r: [ "Los asistentes de IA entienden mejor un texto limpio y ordenado que un PDF con columnas, encabezados repetidos o páginas escaneadas. Además, algunos tienen un límite de tamaño." ]
      }, {
        p: "¿Foliomakk le manda mi documento a alguna IA?",
        r: [ "No. Solo lo prepara en tu equipo. Vos decidís si lo cargás y dónde." ]
      } ],
      comunes: [ "¿Mis archivos se suben a algún lado?", "¿Funciona con un PDF que tiene contraseña?" ],
      categoria: "Convertir",
      nombre: "Preparar para la IA",
      icono: '<path d="M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8z"/><path d="M18 15l.8 1.7L20.5 17.5l-1.7.8L18 20l-.8-1.7-1.7-.8 1.7-.8z"/>',
      acepta: [ "pdf", "img" ]
    },
    "unir-a-pdf": {
      titulo: "Unir a PDF",
      bajada: "Juntá en un solo PDF tus PDF, imágenes y archivos de texto, de manera local (sin subirlos a ningún servidor).",
      zona: [ "Soltá acá tus archivos: PDF, imágenes, fotos y archivos de texto", "o elegilos desde tu equipo" ],
      secciones: [ {
        t: "Opciones",
        l: [ "Orden: arrastrá los archivos para ordenarlos.", "Páginas: todas · elegir cuáles de cada archivo.", "Imágenes: tamaño de hoja (igual a la imagen · A4 · Carta · Oficio), orientación, margen y calidad (original · reducir el peso, ajustable).", "Marcadores: conservar los que traen · agregar uno por archivo · ninguno.", "Formularios: conservarlos completables · fijarlos como texto.", "Separación: ninguna · una página en blanco entre archivos.", "Nombre del archivo final: a elección." ]
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tus archivos en la zona de arriba.", "2. Ordenalos arrastrándolos.", "3. Si querés, elegí qué páginas de cada uno entran.", '4. Tocá "Unir". Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Mis archivos se suben a algún lado?",
        r: [ "No. Se procesan en tu navegador y no salen de tu equipo." ]
      }, {
        p: "¿Qué tipos de archivo puedo unir?",
        r: [ "PDF, archivos de texto (.txt) e imágenes: JPG, PNG, WebP, GIF, BMP, AVIF, SVG, HEIC del iPhone, TIFF y RAW de cámara. Todos terminan en un mismo PDF." ]
      }, {
        p: "¿Puedo unir documentos de Word, Excel o PowerPoint?",
        r: [ 'Se pasan antes a PDF en sus propias páginas: Word a PDF, Excel a PDF y PowerPoint a PDF. En el resultado, "Usar en otra herramienta" abre Unir a PDF con ese PDF ya cargado.' ]
      }, {
        p: "¿Hay un límite de archivos o de páginas?",
        r: [ "No. Depende solamente de la memoria de tu equipo." ]
      }, {
        p: "¿Se pierde el texto seleccionable?",
        r: [ "No. Los PDF se juntan tal cual están, y el texto de los archivos .txt también se puede seleccionar y buscar." ]
      }, {
        p: "¿Las imágenes pierden calidad?",
        r: [ 'No, si elegís "Original". Si elegís "Reducir el peso", vos decidís cuánto.' ]
      }, {
        p: "¿Puedo unir un PDF que tiene contraseña?",
        r: [ "Sí. Te la pide antes de unirlo." ]
      }, {
        p: "¿Qué pasa si uno tiene firma digital?",
        r: [ "El PDF unido es un archivo nuevo, así que no conserva esa firma. Te avisamos antes de unir." ]
      } ],
      comunes: [],
      categoria: "Organizar",
      nombre: "Unir a PDF",
      icono: '<path d="M5 4h6v7H5zM13 4h6v7h-6z"/><path d="M8 11v3h8v-3M12 14v6m-2-2 2 2 2-2"/>',
      acepta: [ "pdf", "img" ]
    },
    "dividir-en-pdf": {
      titulo: "Dividir en PDF",
      bajada: "Separá tus archivos en varios PDF, de manera local (sin subirlos a ningún servidor).",
      zona: [ "Soltá acá tus archivos: PDF, imágenes, fotos y archivos de texto", "o elegilos desde tu equipo" ],
      secciones: [ {
        t: "Opciones",
        l: [ "Cómo dividir:", "· por rangos (por ejemplo 1-3, 5, 8-10);", "· eligiendo las páginas en las miniaturas;", "· cada N páginas;", "· cada página en un PDF aparte;", "· páginas pares e impares por separado;", "· por marcadores, si el PDF los tiene;", "· por peso máximo: partes que no pasen de los MB que indiques.", "Nombres de las partes: a elección, con numeración automática.", "Salida: todos juntos en un ZIP · archivos sueltos." ]
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tu archivo en la zona de arriba.", "2. Elegí cómo dividirlo. Las miniaturas muestran dónde se corta cada parte, salvo al dividir por peso, que se calcula al dividir.", '3. Tocá "Dividir". Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Mis archivos se suben a algún lado?",
        r: [ "No. Se procesan en tu navegador y no salen de tu equipo." ]
      }, {
        p: "¿Para qué sirve dividir por peso máximo?",
        r: [ "Para cuando no te aceptan archivos de más de cierto tamaño: el documento sale en partes que sí entran." ]
      }, {
        p: "¿Qué pasa si una sola página pesa más que el máximo que pedí?",
        r: [ "Esa página sale sola en su propia parte, y te avisamos cuánto pesa." ]
      }, {
        p: "¿Se pierde el texto seleccionable?",
        r: [ "No. Las páginas se separan tal cual están, sin convertirlas en imagen." ]
      }, {
        p: "¿Funciona con un PDF que tiene contraseña?",
        r: [ "Sí. Te la pide antes de dividirlo." ]
      }, {
        p: "¿Qué pasa si tiene firma digital?",
        r: [ "Cada parte es un archivo nuevo, así que no conserva esa firma. Te avisamos antes de dividir." ]
      } ],
      comunes: [],
      categoria: "Organizar",
      nombre: "Dividir en PDF",
      icono: '<path d="M9 4h6v7H9z"/><path d="M12 11v3M8 14h8M8 14v6M16 14v6"/>',
      acepta: [ "pdf", "img" ]
    },
    "ordenar-paginas": {
      titulo: "Ordenar páginas de un PDF",
      bajada: "Reordená, duplicá, girá y sacá páginas arrastrándolas, de manera local (sin subir tus documentos a ningún servidor).",
      zona: [ "Soltá acá tu archivo: PDF, imagen, foto o archivo de texto", "o elegilo desde tu equipo" ],
      secciones: [ {
        t: "Qué podés hacer",
        l: [ "Mover: arrastrá una página o varias juntas a otro lugar.", "Duplicar · girar · borrar: con un toque sobre cada página.", "Agregar: una página en blanco.", "Ordenar todo de una vez: invertir el orden." ]
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tu archivo en la zona de arriba.", "2. Arrastrá las páginas hasta dejarlas en el orden que querés.", '3. Tocá "Guardar". Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Mis archivos se suben a algún lado?",
        r: [ "No. Se procesan en tu navegador y no salen de tu equipo." ]
      }, {
        p: "¿Puedo ordenar páginas de varios archivos juntos?",
        r: [ "Primero juntalos con Unir a PDF y después ordená el resultado. También podés armar una secuencia con los dos pasos." ]
      }, {
        p: "¿Puedo deshacer un cambio?",
        r: [ "Sí, antes de guardar. Tu archivo original queda en tu equipo tal como estaba." ]
      }, {
        p: "¿Se pierde el texto seleccionable?",
        r: [ "No. Las páginas se mueven tal cual están, sin convertirlas en imagen." ]
      }, {
        p: "¿El resultado es siempre un PDF?",
        r: [ "Sí. Si soltás imágenes, se convierten en PDF y se ordenan." ]
      }, {
        p: "¿Qué pasa si tiene firma digital?",
        r: [ "El PDF ordenado es un archivo nuevo, así que no conserva esa firma. Te avisamos antes de guardar." ]
      } ],
      comunes: [],
      categoria: "Organizar",
      nombre: "Ordenar páginas",
      icono: '<path d="M6 5h9M6 10h9M6 15h9"/><path d="M19 8V20m-2-2 2 2 2-2"/>',
      acepta: [ "pdf", "img" ],
      cantidad: 1
    },
    "intercalar-paginas": {
      titulo: "Intercalar páginas",
      bajada: "Armá un solo PDF tomando una página de cada archivo por turno, de manera local (sin subirlos a ningún servidor).",
      zona: [ "Soltá acá tus archivos: PDF, imágenes, fotos y archivos de texto", "o elegilos desde tu equipo" ],
      secciones: [ {
        t: "Opciones",
        l: [ "Orden: arrastrá los archivos para ordenarlos. El primero de la lista pone la primera página.", "Segundo archivo: en orden · al revés (con dos archivos).", "Nombre del archivo final: a elección." ]
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tus archivos en la zona de arriba.", "2. Ordenalos arrastrándolos.", '3. Tocá "Intercalar". Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Para qué sirve?",
        r: [ "Para juntar los frentes y los dorsos de un documento escaneado por separado: frente 1, dorso 1, frente 2, dorso 2. También para poner página por página las versiones de un documento en varios idiomas." ]
      }, {
        p: "¿Qué hago si los dorsos quedaron al revés?",
        r: [ 'Elegí "Segundo archivo: al revés". Sirve cuando la pila se escaneó dada vuelta y los dorsos quedaron del último al primero.' ]
      }, {
        p: "¿Qué pasa si un archivo tiene menos páginas?",
        r: [ "Cuando se le terminan, siguen las de los demás. Te avisamos antes de intercalar." ]
      }, {
        p: "¿Se pierde el texto seleccionable?",
        r: [ "No. Las páginas pasan tal cual están, sin convertirlas en imagen." ]
      }, {
        p: "¿Qué pasa si tiene firma digital?",
        r: [ "El PDF intercalado es un archivo nuevo, así que no conserva esa firma. Te avisamos antes de intercalar." ]
      } ],
      comunes: [ "¿Mis archivos se suben a algún lado?", "¿Funciona con un PDF que tiene contraseña?" ],
      categoria: "Organizar",
      nombre: "Intercalar páginas",
      icono: '<path d="M4 5h7M13 8h7M4 11h7M13 14h7M4 17h7M13 20h7"/>',
      acepta: [ "pdf", "img" ]
    },
    "borrar-paginas": {
      titulo: "Borrar páginas",
      bajada: "Quitá las páginas que no querés de tus documentos, de manera local (sin subirlos a ningún servidor).",
      zona: [ "Soltá acá tus archivos: PDF, imágenes, fotos y archivos de texto", "o elegilos desde tu equipo" ],
      secciones: [ {
        t: "Opciones",
        l: [ "Cómo elegir: tocando las miniaturas · escribiendo los números (por ejemplo 2, 5-8, 12).", "Qué hacer con las páginas elegidas:", "· Extraer a un PDF nuevo: las páginas elegidas salen juntas en un PDF nuevo.", "· Extraer cada página a un PDF individual: cada página elegida sale en su propio PDF. Si son varias, salen juntas en un ZIP.", "· Eliminar: sale el documento completo, sin las páginas elegidas.", "Páginas en blanco: que se marquen solas · elegirlas a mano.", "Resultado: un PDF por archivo · todos juntos en uno.", "Nombre del archivo final: a elección." ]
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tu archivo en la zona de arriba.", "2. Marcá las páginas que querés borrar. Se ven tachadas antes de confirmar.", "3. Elegí qué hacer con ellas.", '4. Tocá el botón, que dice lo que va a pasar (por ejemplo, "Eliminar 3 páginas"). Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Mis archivos se suben a algún lado?",
        r: [ "No. Se procesan en tu navegador y no salen de tu equipo." ]
      }, {
        p: "¿El resultado es siempre un PDF?",
        r: [ "Sí. Si soltás una imagen o un archivo de texto, se convierte en PDF y se le quitan las páginas que marcaste. Los documentos de Word, Excel y PowerPoint se pasan antes a PDF en sus propias páginas: Word a PDF, Excel a PDF y PowerPoint a PDF." ]
      }, {
        p: "¿Mi archivo original cambia?",
        r: [ "No. Se descarga una copia nueva sin esas páginas; el original queda como estaba." ]
      }, {
        p: "¿Puedo deshacer antes de descargar?",
        r: [ "Sí. Tocá de nuevo una página marcada y vuelve a quedar." ]
      }, {
        p: "¿Se pierde el texto seleccionable?",
        r: [ "No. Las páginas que quedan se conservan tal cual están." ]
      }, {
        p: "¿Funciona con un PDF que tiene contraseña?",
        r: [ "Sí. Te la pide antes de abrirlo." ]
      }, {
        p: "¿Qué pasa si tiene firma digital?",
        r: [ "El PDF que se descarga es un archivo nuevo, así que no conserva esa firma. Te avisamos antes de borrar." ]
      } ],
      comunes: [],
      categoria: "Organizar",
      nombre: "Borrar páginas",
      icono: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
      acepta: [ "pdf", "img" ]
    },
    "extraer-paginas": {
      titulo: "Extraer páginas",
      bajada: "Sacá las páginas que necesitás de tus documentos y guardalas en un PDF nuevo, de manera local (sin subirlos a ningún servidor).",
      zona: [ "Soltá acá tus archivos: PDF, imágenes, fotos y archivos de texto", "o elegilos desde tu equipo" ],
      secciones: [ {
        t: "Opciones",
        l: [ "Cómo elegir: tocando las miniaturas · escribiendo los números (por ejemplo 2, 5-8, 12).", "Qué hacer con las páginas elegidas:", "· Extraer a un PDF nuevo: las páginas elegidas salen juntas en un PDF nuevo.", "· Extraer cada página a un PDF individual: cada página elegida sale en su propio PDF. Si son varias, salen juntas en un ZIP.", "· Eliminar: sale el documento completo, sin las páginas elegidas.", "Resultado: todos juntos en uno · un PDF por archivo.", "Nombre del archivo final: a elección." ]
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tu archivo en la zona de arriba.", "2. Marcá las páginas que querés sacar.", "3. Elegí qué hacer con ellas.", '4. Tocá el botón, que dice lo que va a pasar (por ejemplo, "Extraer 3 páginas"). Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Mis archivos se suben a algún lado?",
        r: [ "No. Se procesan en tu navegador y no salen de tu equipo." ]
      }, {
        p: "¿Mi archivo original cambia?",
        r: [ "No. Las páginas extraídas salen en un PDF nuevo y el original queda completo, como estaba." ]
      }, {
        p: '¿Qué diferencia hay con "Dividir en PDF"?',
        r: [ "Extraer saca solo las páginas que elegís. Dividir corta el documento entero en partes." ]
      }, {
        p: "¿Se pierde el texto seleccionable?",
        r: [ "No. Las páginas salen tal cual están, sin convertirlas en imagen." ]
      }, {
        p: "¿El resultado es siempre un PDF?",
        r: [ "Sí. Si soltás una imagen o un archivo de texto, se convierte en PDF y se extraen las páginas. Los documentos de Word, Excel y PowerPoint se pasan antes a PDF en sus propias páginas: Word a PDF, Excel a PDF y PowerPoint a PDF." ]
      }, {
        p: "¿Funciona con un PDF que tiene contraseña?",
        r: [ "Sí. Te la pide antes de abrirlo." ]
      } ],
      comunes: [],
      categoria: "Organizar",
      nombre: "Extraer páginas",
      icono: '<path d="M5 4h9l4 4v12H5z"/><path d="M11 17V10m-3 3 3-3 3 3"/>',
      acepta: [ "pdf", "img" ]
    },
    "imprimir-paginas": {
      titulo: "Imprimir páginas",
      bajada: "Imprimí solo las páginas que necesitás de uno o varios PDF, en una sola impresión, de manera local (sin subirlos a ningún servidor).",
      zona: [ "Soltá acá tus PDF", "o elegilos desde tu equipo" ],
      secciones: [ {
        t: "Opciones",
        l: [ "Qué imprimir: la primera página de cada archivo · todas las páginas · las páginas que elija." ]
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tus PDF en la zona de arriba.", "2. Elegí qué páginas imprimir.", '3. Tocá "Imprimir".', '4. En la ventana de impresión, elegí la impresora o "Guardar como PDF" y confirmá.' ]
      } ],
      faq: [ {
        p: "¿Sirve para un PDF que no deja extraer páginas?",
        r: [ "Sí, si deja imprimir. Imprimir es un permiso distinto del de extraer páginas, y la web respeta lo que el PDF permite." ]
      }, {
        p: "¿Qué pasa si un PDF no deja imprimir?",
        r: [ "Queda afuera de la impresión y la web te avisa cuál es." ]
      }, {
        p: "¿En qué orden salen las páginas?",
        r: [ "En el orden en que están los archivos en la lista." ]
      }, {
        p: "¿Se descarga algún archivo?",
        r: [ 'No. La web prepara las páginas y abre la ventana de impresión de tu navegador. Si elegís "Guardar como PDF", el archivo lo crea tu navegador, con todas las páginas en uno solo.' ]
      }, {
        p: "¿Por qué no puedo seleccionar el texto en el PDF que guardé?",
        r: [ "Porque es una impresión: cada página se imprime como imagen, igual que una hoja impresa." ]
      }, {
        p: "¿Se imprime en buena calidad?",
        r: [ "Sí, en alta calidad. Si un PDF solo permite imprimir en baja calidad, se imprime en baja calidad." ]
      } ],
      comunes: [ "¿Mis archivos se suben a algún lado?", "¿Funciona con un PDF que tiene contraseña?" ],
      categoria: "Organizar",
      nombre: "Imprimir páginas",
      icono: '<path d="M7 8V3h10v5"/><path d="M7 17H4V9h16v8h-3"/><path d="M7 14h10v7H7z"/>',
      acepta: [ "pdf" ]
    },
    rotar: {
      titulo: "Rotar PDF",
      bajada: "Girá las páginas de tus documentos de manera local (sin subirlos a ningún servidor).",
      zona: [ "Soltá acá tus archivos: PDF, imágenes, fotos y archivos de texto", "o elegilos desde tu equipo" ],
      secciones: [ {
        t: "Opciones",
        l: [ "Páginas acostadas o al revés: que se marquen solas · elegirlas a mano.", "Qué girar: una página · varias elegidas · todas.", "Cuánto: 90° a la derecha · 90° a la izquierda · 180°.", "Nombre del archivo final: a elección." ]
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tu archivo en la zona de arriba.", "2. Las páginas acostadas o al revés aparecen ya giradas. Girá cualquier otra con un toque, o todas juntas.", '3. Tocá "Guardar". Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Mis archivos se suben a algún lado?",
        r: [ "No. Se procesan en tu navegador y no salen de tu equipo." ]
      }, {
        p: "¿Cómo sabe qué páginas están acostadas?",
        r: [ "Mira hacia dónde corre el texto de cada página. En los escaneos y las fotos, que no tienen texto, lo reconoce en la imagen. Si está de costado o al revés, la gira." ]
      }, {
        p: "¿Pierde calidad al girar?",
        r: [ "No. Girar solo cambia la orientación de la página, sin tocar su contenido." ]
      }, {
        p: "¿Y si la página está apenas torcida, como un escaneo?",
        r: [ 'Para eso está "Enderezar escaneos": la endereza sola, y si querés ajustás el ángulo a mano.' ]
      }, {
        p: "¿El resultado es siempre un PDF?",
        r: [ "Sí. Si soltás una imagen o un archivo de texto, se convierte en PDF y se gira. Los documentos de Word, Excel y PowerPoint se pasan antes a PDF en sus propias páginas: Word a PDF, Excel a PDF y PowerPoint a PDF." ]
      }, {
        p: "¿Qué pasa si tiene firma digital?",
        r: [ "El PDF que se descarga es un archivo nuevo, así que no conserva esa firma. Te avisamos antes de guardar." ]
      } ],
      comunes: [],
      categoria: "Organizar",
      nombre: "Rotar",
      icono: '<path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v5h-5"/>',
      acepta: [ "pdf", "img" ]
    },
    "ajustar-a-la-hoja": {
      titulo: "Ajustar a la hoja",
      bajada: "Acomodá tu documento en la hoja: que entre en menos hojas, en varias como póster o en un cuadernillo, viendo antes cómo queda la letra, de manera local (sin subirlo a ningún servidor).",
      zona: [ "Soltá acá tus archivos: PDF, imágenes, fotos y archivos de texto", "o elegilos desde tu equipo" ],
      secciones: [ {
        t: "Opciones",
        l: [ "Cómo ajustar: que entre en la cantidad de hojas que indiques · varias páginas por hoja (2, 4, 6, 9 o 16) · cada página a la hoja elegida · cada página en varias hojas, como póster · cuadernillo para doblar y abrochar · cada página cortada en dos · todas en una sola página larga.", "Hoja: A4 · Carta · Oficio · la que indiques.", "Orientación: vertical · apaisada · elegida página por página.", "Márgenes: normales · angostos · sin márgenes.", "Orden de las páginas en la hoja: de izquierda a derecha · de arriba abajo.", "Separación entre páginas: con línea divisoria · sin línea.", "Resultado: un PDF por archivo · todos juntos en uno." ]
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tu archivo en la zona de arriba.", "2. Elegí cómo ajustarlo. Las miniaturas muestran cómo queda cada hoja y el tamaño de la letra.", '3. Tocá "Ajustar".', '4. Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Hasta cuánto se puede achicar?",
        r: [ 'Hasta donde se siga leyendo. Para cada cantidad de hojas te mostramos cómo queda la letra impresa, por ejemplo: "Con 3 hojas la letra queda en 4,5 pt. Con 5 hojas queda en 7 pt." Desde 8 pt se lee bien. Entre 7 y 8 pt es letra chica. Por debajo de 7 pt cuesta leerla. Vos decidís.' ]
      }, {
        p: "¿Se puede acomodar una tabla que queda cortada?",
        r: [ "No. El contenido de un PDF o una imagen ya está armado, así que la página se achica entera y lo cortado sigue cortado." ]
      }, {
        p: "¿Qué pasa con una tabla muy ancha?",
        r: [ "Si la página es más ancha que alta, esa hoja arranca apaisada. Lo podés cambiar hoja por hoja." ]
      }, {
        p: "¿Cómo funciona el póster?",
        r: [ "La página se agranda y se reparte en varias hojas, con un borde para pegarlas." ]
      }, {
        p: "¿Cómo funciona el cuadernillo?",
        r: [ "Las páginas se ordenan para imprimir doble faz, doblar al medio y abrochar, y quedan en el orden correcto." ]
      }, {
        p: "¿Se pierde el texto seleccionable?",
        r: [ "No. Las páginas se achican sin convertirse en imagen." ]
      } ],
      comunes: [ "¿Mis archivos se suben a algún lado?", "¿Funciona con un PDF que tiene contraseña?", "¿Qué pasa si tiene firma digital?" ],
      categoria: "Organizar",
      nombre: "Ajustar a la hoja",
      icono: '<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M8 9V8h1M16 9V8h-1M8 15v1h1M16 15v1h-1"/>',
      acepta: [ "pdf", "img" ]
    },
    recortar: {
      titulo: "Recortar un PDF",
      bajada: "Recortá los bordes de las páginas de tu PDF, de manera local (sin subirlo a ningún servidor).",
      zona: [ "Soltá acá tus archivos: PDF, imágenes y fotos", "o elegilos desde tu equipo" ],
      secciones: [ {
        t: "Opciones",
        l: [ "Cómo recortar: arrastrando el recuadro sobre la página · indicando los márgenes en milímetros · solo, quitando los bordes en blanco.", "Páginas: todas iguales · cada una por separado · pares e impares por separado.", "Lo recortado: oculto, se puede recuperar después · eliminado del archivo." ]
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tu archivo en la zona de arriba.", "2. Marcá el recorte. La vista previa muestra cómo queda.", '3. Tocá "Recortar". Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Lo recortado desaparece?",
        r: [ 'Depende de lo que elijas. Si queda "oculto", no se ve pero sigue en el archivo y se puede recuperar. Si queda "eliminado", se borra del archivo.' ]
      }, {
        p: "¿Sirve para quitar datos sensibles?",
        r: [ 'No es la herramienta para eso. Para quitar datos de verdad está "Tachar datos".' ]
      } ],
      comunes: [ "¿Mis archivos se suben a algún lado?", "¿Funciona con un PDF que tiene contraseña?", "¿Qué pasa si tiene firma digital?" ],
      categoria: "Organizar",
      nombre: "Recortar",
      icono: '<path d="M7 3v14h14"/><path d="M3 7h14v14"/>',
      acepta: [ "pdf", "img" ]
    },
    "editar-pdf": {
      titulo: "Editar PDF",
      bajada: "Cambiá el texto, agregá imágenes y marcá tu PDF de manera local (sin subirlo a ningún servidor).",
      zona: [ "Soltá acá tu PDF", "o elegilo desde tu equipo" ],
      secciones: [ {
        t: "Herramientas",
        l: [ "Texto: corregir el que ya está · agregar texto nuevo, con la letra, el tamaño y el color que elijas.", "Imágenes: agregarlas, moverlas y cambiarles el tamaño.", "Marcar: resaltar · subrayar · tachar.", "Formas: rectángulos · círculos · líneas · flechas · a mano alzada.", "Notas: comentarios sobre la página.", "Tapar: cubrir una parte con blanco o con el color que elijas.", "Sellos: Aprobado · Recibido · Pagado · el que escribas · una imagen de tu sello.", "Deshacer y rehacer." ]
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tu PDF en la zona de arriba.", "2. Elegí una herramienta y hacé clic en la página, donde va el cambio.", '3. Tocá "Guardar".', '4. Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Puedo cambiar el texto que ya tiene?",
        r: [ "Sí, en los PDF con texto. Si la letra original no está disponible, se usa una parecida, y te avisamos. En un PDF escaneado no se puede, porque el texto es parte de la imagen: podés taparlo y escribir encima." ]
      }, {
        p: "¿Tapar oculta los datos?",
        r: [ 'No. Lo que está debajo sigue en el archivo. Para quitar datos de verdad está "Tachar datos".' ]
      } ],
      comunes: [ "¿Mis archivos se suben a algún lado?", "¿Funciona con un PDF que tiene contraseña?", "¿Qué pasa si tiene firma digital?" ],
      categoria: "Editar",
      nombre: "Editar PDF",
      icono: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>',
      acepta: [ "pdf" ]
    },
    firmar: {
      titulo: "Firmar PDF",
      bajada: "Firmá tus documentos de manera local (sin subirlos a ningún servidor).",
      zona: [ "Soltá acá tus archivos: PDF, imágenes, fotos y archivos de texto", "o elegilos desde tu equipo" ],
      secciones: [ {
        t: "Opciones",
        l: [ "Cómo hacer la firma: dibujarla con el mouse o el panel táctil · escribirla y elegir una letra manuscrita · subir una foto de tu firma (el fondo se quita solo).", "Color: negro · azul · otro a elección.", "Ubicación: arrastrala sobre la hoja y ajustá el tamaño.", "Páginas: la última · la primera · solo esta · todas · elegir cuáles.", "Agregar: fecha · iniciales · texto libre.", "Iniciales en: las páginas que no llevan la firma · todas las páginas.", "Alineación: al centro · izquierda · derecha.", "Firmas guardadas: guardarla en este navegador para la próxima vez · no guardarla." ]
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tu documento en la zona de arriba.", "2. Hacé tu firma, o elegí una que ya tengas guardada.", "3. Arrastrala hasta el lugar donde va y ajustá el tamaño.", '4. Tocá "Firmar". Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Mis archivos se suben a algún lado?",
        r: [ "No. Se procesan en tu navegador y no salen de tu equipo." ]
      }, {
        p: "¿Dónde queda guardada mi firma?",
        r: [ "Solo en este navegador, en tu equipo, y solo si elegís guardarla. La podés borrar cuando quieras." ]
      }, {
        p: "¿Es lo mismo que una firma digital?",
        r: [ "No. Es tu firma dibujada sobre la hoja, como cuando firmás en papel. Una firma digital con certificado es otra cosa, y Foliomakk no la hace." ]
      }, {
        p: "¿Se pierde el texto seleccionable?",
        r: [ "No. La firma se agrega encima y el resto del documento queda tal cual." ]
      }, {
        p: "¿Funciona con un PDF que tiene contraseña?",
        r: [ "Sí. Te la pide antes de abrirlo." ]
      }, {
        p: "¿Qué pasa si ya tiene una firma digital?",
        r: [ "El PDF firmado es un archivo nuevo, así que no conserva esa firma digital. Te avisamos antes de firmar." ]
      } ],
      comunes: [],
      categoria: "Editar",
      nombre: "Firmar",
      icono: '<path d="M3 17c3-6 5-9 6-6s-2 6 1 5 4-7 6-5 0 5 5 3"/><path d="M3 21h18"/>',
      acepta: [ "pdf", "img" ]
    },
    "rellenar-formulario": {
      titulo: "Rellenar formulario PDF",
      bajada: "Completá cualquier formulario, tenga campos o no, de manera local (sin subirlo a ningún servidor).",
      zona: [ "Soltá acá tu formulario: PDF, imagen o escaneo", "o elegilo desde tu equipo" ],
      secciones: [ {
        t: "Qué detecta",
        l: [ "Al soltarlo, Foliomakk te dice qué tipo de formulario es:", "· Con campos: se completan escribiendo en cada uno, y se pasa de uno a otro con la tecla Tab.", "· Sin campos (un PDF común, un escaneo o una foto): se marcan solos los renglones y casilleros en blanco, y escribís directamente sobre ellos." ]
      }, {
        t: "Qué podés agregar",
        l: [ "Texto · tildes ✓ · cruces ✗ · círculos · fechas · tu firma (también la guardada en este navegador).", "Letra: tamaño, color y tipo." ]
      }, {
        t: "Opciones",
        l: [ "Al terminar: dejar los campos completables · fijarlos como texto, para que nadie los cambie.", "Guardar lo escrito en este navegador para el próximo formulario (nombre, dirección, documento): sí · no." ]
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tu formulario en la zona de arriba.", "2. Completá los campos o escribí sobre los renglones marcados.", '3. Tocá "Guardar". Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Mis archivos se suben a algún lado?",
        r: [ "No. Se procesan en tu navegador y no salen de tu equipo. Lo que escribís, tampoco." ]
      }, {
        p: "¿Por qué hay formularios que no me dejan escribir?",
        r: [ "Porque no tienen campos: parecen un formulario, pero son un documento común. Acá se completan igual, escribiendo sobre la hoja." ]
      }, {
        p: '¿Qué es "fijar como texto"?',
        r: [ "Lo escrito queda como parte de la página y ya no se puede editar. Es lo que suelen pedir para presentar un formulario." ]
      }, {
        p: "¿Dónde quedan guardados mis datos para el próximo formulario?",
        r: [ "Solo en este navegador, en tu equipo, y solo si elegís guardarlos. Los podés borrar cuando quieras." ]
      }, {
        p: "¿Funciona con un PDF que tiene contraseña?",
        r: [ "Sí. Te la pide antes de abrirlo." ]
      }, {
        p: "¿Qué pasa si tiene firma digital?",
        r: [ "El formulario completo es un archivo nuevo, así que no conserva esa firma. Te avisamos antes de guardar." ]
      } ],
      comunes: [],
      categoria: "Editar",
      nombre: "Rellenar formulario",
      icono: '<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M7 9h2v2H7zM12 10h5M7 14h2v2H7zM12 15h5"/>',
      acepta: [ "pdf", "img" ]
    },
    "crear-formularios": {
      titulo: "Crear formularios PDF",
      bajada: "Convertí tu documento en un formulario que otros puedan completar en la computadora, de manera local (sin subirlo a ningún servidor).",
      zona: [ "Soltá acá tu formulario: PDF, imagen o escaneo", "o elegilo desde tu equipo" ],
      secciones: [ {
        t: "Opciones",
        l: [ "Campos: texto · casilla para tildar · opciones de las que se elige una · lista desplegable · fecha · lugar para firmar.", "Ubicarlos: arrastrándolos sobre la página · que se detecten solos las líneas y recuadros en blanco.", "Cada campo: nombre · si es obligatorio · tamaño y tipo de letra · texto de ayuda." ]
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tu documento en la zona de arriba.", "2. Agregá los campos o dejá que se detecten solos, y revisalos.", '3. Tocá "Guardar". Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Con qué se completa el formulario?",
        r: [ 'Con cualquier lector de PDF, sin instalar nada especial. También con "Rellenar formulario" de Foliomakk.' ]
      }, {
        p: "¿Puedo convertir un formulario escaneado?",
        r: [ "Sí. Las líneas y los recuadros en blanco se detectan solos, y vos revisás cada campo." ]
      } ],
      comunes: [ "¿Mis archivos se suben a algún lado?", "¿Funciona con un PDF que tiene contraseña?", "¿Qué pasa si tiene firma digital?" ],
      categoria: "Editar",
      nombre: "Crear formularios",
      icono: '<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M8 12h8M12 8v8"/>',
      acepta: [ "pdf", "img" ]
    },
    "numerar-paginas": {
      titulo: "Numerar páginas de un PDF",
      bajada: "Agregá números de página a tus documentos y, si querés, un encabezado o un pie con el texto que elijas, de manera local (sin subirlos a ningún servidor).",
      zona: [ "Soltá acá tus archivos: PDF, imágenes, fotos y archivos de texto", "o elegilos desde tu equipo" ],
      secciones: [ {
        t: "Opciones",
        l: [ "Formato: 3 · 3 / 12 · Página 3 · Página 3 de 12 · el que escribas.", "Estilo de los números: 1, 2, 3 · i, ii, iii · a, b, c.", "Posición: arriba o abajo · a la izquierda, al centro o a la derecha.", "Empezar en: el número que quieras.", "Páginas: todas · desde una página en adelante · elegir cuáles (por ejemplo, sin numerar la portada).", "Encabezado y pie: el texto que quieras, arriba o abajo de cada página (un título, la fecha, el nombre del archivo).", "Varios documentos: numeración propia en cada uno · numeración seguida a lo largo de todos, con un prefijo a elección (numeración Bates, por ejemplo EXP-000123).", "Letra: tamaño, color y tipo.", "Márgenes: distancia al borde, ajustable." ]
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tu archivo en la zona de arriba.", "2. Elegí el formato y la posición. La vista previa muestra cómo queda.", '3. Tocá "Numerar". Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Mis archivos se suben a algún lado?",
        r: [ "No. Se procesan en tu navegador y no salen de tu equipo." ]
      }, {
        p: '¿Para qué sirve "3 / 12"?',
        r: [ "El total prueba que no falta ninguna hoja: es útil en contratos y trámites." ]
      }, {
        p: "¿Puedo no numerar la portada?",
        r: [ "Sí. Elegís desde qué página se numera y con qué número empieza." ]
      }, {
        p: "¿Qué es la numeración Bates?",
        r: [ "Un número único para cada página de varios documentos juntos, que sigue de uno al otro. Se usa en estudios jurídicos y expedientes para citar cualquier hoja sin confusión." ]
      }, {
        p: "¿Se pierde el texto seleccionable?",
        r: [ "No. El número se agrega encima y el resto del documento queda tal cual." ]
      }, {
        p: "¿Qué pasa si tiene firma digital?",
        r: [ "El PDF numerado es un archivo nuevo, así que no conserva esa firma. Te avisamos antes de numerar." ]
      } ],
      comunes: [],
      categoria: "Editar",
      nombre: "Numerar páginas",
      icono: '<path d="M6 3h8l4 4v14H6z"/><path d="M10 17h4M12 13v4"/>',
      acepta: [ "pdf", "img" ]
    },
    "marca-de-agua": {
      titulo: "Marca de agua en PDF",
      bajada: "Agregá una marca de agua a tus documentos de manera local (sin subirlos a ningún servidor).",
      zona: [ "Soltá acá tus archivos: PDF, imágenes, fotos y archivos de texto", "o elegilos desde tu equipo" ],
      secciones: [ {
        t: "Opciones",
        l: [ "Qué poner: un texto (Confidencial · Borrador · Copia · el que escribas) · una imagen (tu logo o un sello) · otro PDF como fondo (por ejemplo, tu hoja membretada).", "Dónde: al centro · en diagonal · repetida por toda la hoja · en una esquina.", "Transparencia: ajustable.", "Letra: tamaño, color y tipo, en cualquier idioma y escritura.", "Páginas: todas · elegir cuáles.", "Fijarla: sí, como parte de la página · no, para que se pueda quitar después." ]
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tu archivo en la zona de arriba.", "2. Escribí el texto o elegí la imagen, y ubicala. La vista previa muestra cómo queda.", '3. Tocá "Agregar". Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Cómo uso mi hoja membretada?",
        r: [ "Soltás el PDF del membrete y queda de fondo en cada página de tu documento." ]
      }, {
        p: "¿Mis archivos se suben a algún lado?",
        r: [ "No. Se procesan en tu navegador y no salen de tu equipo." ]
      }, {
        p: "¿Sirve para marcar a quién le mando una copia?",
        r: [ 'Sí. Escribí, por ejemplo, "Copia para el banco · 17/11/2026": si el documento circula, se sabe de dónde salió.' ]
      }, {
        p: "¿Tapa el texto del documento?",
        r: [ "No, si la dejás translúcida: se lee la marca y también lo que hay debajo." ]
      }, {
        p: "¿Funciona en chino, árabe o ruso?",
        r: [ "Sí. La marca usa una letra que tiene esos caracteres." ]
      }, {
        p: "¿Se pierde el texto seleccionable?",
        r: [ "No. La marca se agrega encima y el resto del documento queda tal cual." ]
      }, {
        p: "¿Qué pasa si tiene firma digital?",
        r: [ "El PDF con la marca es un archivo nuevo, así que no conserva esa firma. Te avisamos antes de agregarla." ]
      } ],
      comunes: [],
      categoria: "Editar",
      nombre: "Marca de agua",
      icono: '<path d="M6 3h8l4 4v14H6z"/><path d="M9 15l6-6"/>',
      acepta: [ "pdf", "img" ]
    },
    colores: {
      titulo: "Cambiar los colores de un PDF",
      bajada: "Cambiá los colores de tu PDF de manera local (sin subirlo a ningún servidor).",
      zona: [ "Soltá acá tus archivos: PDF, imágenes, fotos y archivos de texto", "o elegilos desde tu equipo" ],
      secciones: [ {
        t: "Opciones",
        l: [ "Qué cambiar: escala de grises · blanco y negro puro · invertir los colores (fondo oscuro, letra clara) · color del fondo · color del texto · brillo, contraste y saturación · efecto escaneado.", "Páginas: todas · elegir cuáles." ]
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tu archivo en la zona de arriba.", "2. Elegí qué cambiar. La vista previa muestra cómo queda.", '3. Tocá "Aplicar".', '4. Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Para qué sirve invertir los colores?",
        r: [ "Para leer en pantalla con fondo oscuro y letra clara, por ejemplo de noche." ]
      }, {
        p: "¿La escala de grises baja el peso?",
        r: [ "Muchas veces sí, sobre todo si el documento tiene fotos." ]
      }, {
        p: "¿Qué es el efecto escaneado?",
        r: [ "Le da a la página el aspecto de una hoja pasada por un escáner: un leve gris, grano y una pequeña inclinación." ]
      }, {
        p: "¿Se pierde el texto seleccionable?",
        r: [ "No, salvo con el efecto escaneado, que convierte cada página en imagen." ]
      } ],
      comunes: [ "¿Mis archivos se suben a algún lado?", "¿Funciona con un PDF que tiene contraseña?", "¿Qué pasa si tiene firma digital?" ],
      categoria: "Editar",
      nombre: "Colores",
      icono: '<circle cx="12" cy="12" r="8"/><path d="M12 4v16"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" stroke="none"/>',
      acepta: [ "pdf", "img" ]
    },
    "marcadores-e-indice": {
      titulo: "Marcadores e índice de un PDF",
      bajada: "Creá, editá y ordená los marcadores de tu PDF, y armá un índice, de manera local (sin subirlo a ningún servidor).",
      zona: [ "Soltá acá tu PDF", "o elegilo desde tu equipo" ],
      secciones: [ {
        t: "Qué podés hacer",
        l: [ "Marcadores: crearlos en la página que elijas · cambiarles el nombre · ordenarlos arrastrando · meter uno dentro de otro o sacarlo con las flechas ‹ y › · borrarlos.", "Crearlos solos: a partir de los títulos del documento.", "Índice: agregar una página con el índice, armado con los marcadores y con el número de página de cada uno." ]
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tu archivo en la zona de arriba.", "2. Armá los marcadores. Al lado ves la página a la que lleva cada uno.", '3. Tocá "Guardar". Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Qué es un marcador?",
        r: [ "Un acceso directo a una página, que aparece en el panel lateral del lector de PDF. Sirve para moverse rápido en documentos largos." ]
      }, {
        p: "¿En el índice se puede hacer clic?",
        r: [ "Sí. Cada línea lleva a su página." ]
      } ],
      comunes: [ "¿Mis archivos se suben a algún lado?", "¿Funciona con un PDF que tiene contraseña?", "¿Qué pasa si tiene firma digital?" ],
      categoria: "Editar",
      nombre: "Marcadores e índice",
      icono: '<path d="M7 3h10v18l-5-4-5 4z"/>',
      acepta: [ "pdf" ]
    },
    adjuntos: {
      titulo: "Adjuntos de un PDF",
      bajada: "Mirá, agregá, sacá o quitá los archivos que lleva adentro tu PDF, de manera local (sin subirlo a ningún servidor).",
      zona: [ "Soltá acá tu PDF", "o elegilo desde tu equipo" ],
      secciones: [ {
        t: "Qué podés hacer",
        l: [ "Ver: la lista de archivos que lleva adentro, con su nombre y su peso.", "Agregar: soltá cualquier archivo y queda guardado dentro del PDF.", "Sacar: guardá en tu equipo los que elijas, sueltos o todos juntos en un archivo ZIP.", "Quitar: borrá del PDF los que elijas." ]
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tu PDF en la zona de arriba.", "2. Elegí qué hacer con cada adjunto.", '3. Tocá "Guardar". Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Qué es un adjunto dentro de un PDF?",
        r: [ "Un archivo que viaja guardado adentro del PDF, como una planilla o una foto. Muchos lectores no lo muestran a simple vista." ]
      }, {
        p: "¿Y si no tiene ninguno?",
        r: [ "Te lo dice." ]
      }, {
        p: "¿Es seguro abrir un adjunto que vino en un PDF?",
        r: [ "Es un archivo como cualquier otro. Si no sabés de dónde vino, tratalo con el mismo cuidado que un archivo adjunto en un correo." ]
      } ],
      comunes: [ "¿Mis archivos se suben a algún lado?", "¿Funciona con un PDF que tiene contraseña?", "¿Qué pasa si tiene firma digital?" ],
      categoria: "Editar",
      nombre: "Adjuntos",
      icono: '<path d="M8 12V7a4 4 0 0 1 8 0v9a2.5 2.5 0 0 1-5 0V8"/>',
      acepta: [ "pdf" ]
    },
    "enderezar-escaneos": {
      titulo: "Enderezar escaneos",
      bajada: "Enderezá las páginas que salieron torcidas al escanear, de manera local (sin subirlas a ningún servidor).",
      zona: [ "Soltá acá tus escaneos: PDF, imágenes y fotos", "o elegilos desde tu equipo" ],
      secciones: [ {
        t: "Opciones",
        l: [ "Páginas: todas · las que elijas en las miniaturas.", "Ángulo: automático (se mide la inclinación de cada página) · a mano, en grados.", "Páginas al revés o de costado: que se corrijan solas · dejarlas como están.", "Bordes que aparecen al girar: rellenar con blanco · recortarlos." ]
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tu archivo en la zona de arriba.", "2. Las miniaturas muestran cada página ya enderezada y cuántos grados se giró. Si querés, corregís el ángulo a mano.", '3. Tocá "Enderezar".', '4. Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Cómo sabe cuánto girar?",
        r: [ "Mide la inclinación de los renglones y de los bordes de la hoja." ]
      }, {
        p: "¿Qué pasa con una página que ya está derecha?",
        r: [ "Queda igual." ]
      }, {
        p: "¿Pierde calidad?",
        r: [ "No. Las páginas se giran tal cual están, sin volver a dibujarlas, así que conservan su calidad. Con las fotos e imágenes pasa lo mismo." ]
      } ],
      comunes: [ "¿Mis archivos se suben a algún lado?", "¿Funciona con un PDF que tiene contraseña?", "¿Qué pasa si tiene firma digital?" ],
      categoria: "Editar",
      nombre: "Enderezar escaneos",
      icono: '<rect x="6" y="5" width="12" height="15" rx="1" transform="rotate(-8 12 12)"/><path d="M3 21h18"/>',
      acepta: [ "pdf", "img" ]
    },
    "poner-contrasena": {
      titulo: "Poner contraseña a un PDF",
      bajada: "Protegé tus documentos con contraseña de manera local (sin subirlos a ningún servidor).",
      zona: [ "Soltá acá tus archivos: PDF, imágenes, fotos y archivos de texto", "o elegilos desde tu equipo" ],
      secciones: [ {
        t: "Opciones",
        l: [ "Contraseña para abrirlo: la que elijas.", "Restricciones, además: no imprimir · no copiar el texto · no editar · no completar formularios · no unir ni extraer páginas. Elegí las que quieras, o ninguna.", "Contraseña para cambiar las restricciones: la misma · otra distinta.", "Varios archivos: la misma contraseña para todos.", "Salida: archivos sueltos · todos juntos en un ZIP." ]
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tus archivos en la zona de arriba.", "2. Escribí la contraseña dos veces.", "3. Si querés, elegí restricciones.", '4. Tocá "Proteger". Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Mis archivos se suben a algún lado?",
        r: [ "No. Se procesan en tu navegador y no salen de tu equipo. La contraseña tampoco." ]
      }, {
        p: "¿Qué tan fuerte es la protección?",
        r: [ "El PDF queda cifrado con AES de 256 bits, el mismo estándar que usan los bancos y los gobiernos." ]
      }, {
        p: "¿Y si me olvido la contraseña?",
        r: [ "No hay forma de recuperarla: ni nosotros podemos, porque nunca la vemos. Tu archivo original, el que no tiene contraseña, queda en tu equipo tal como estaba. KeyArmor, de los creadores de Foliomakk, guarda tus contraseñas cifradas en tu teléfono." ]
      }, {
        p: "¿Qué diferencia hay entre la contraseña y las restricciones?",
        r: [ "La contraseña impide abrir el archivo. Las restricciones dejan abrirlo, pero piden a los programas que no lo impriman, copien o editen. Los programas que las respetan obedecen." ]
      }, {
        p: "¿El resultado es siempre un PDF?",
        r: [ "Sí. Si soltás una imagen o un archivo de texto, se convierte en PDF y se protege. Los documentos de Word, Excel y PowerPoint se pasan antes a PDF en sus propias páginas: Word a PDF, Excel a PDF y PowerPoint a PDF." ]
      }, {
        p: "¿Qué pasa si tiene firma digital?",
        r: [ "Protegerlo obliga a reescribir el archivo, y eso anula la firma digital. Te avisamos antes." ]
      } ],
      comunes: [],
      categoria: "Proteger y revisar",
      nombre: "Poner contraseña",
      icono: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
      acepta: [ "pdf", "img" ]
    },
    "quitar-contrasena": {
      titulo: "Quitar contraseña de un PDF",
      bajada: "Sacale la contraseña o las restricciones a tu PDF, de manera local (sin subirlo a ningún servidor).",
      zona: [ "Soltá acá tu PDF", "o elegilo desde tu equipo" ],
      secciones: [ {
        t: "Qué detecta",
        l: [ "Al soltarlo, Foliomakk te dice qué tipo de protección tiene:", "· Contraseña para abrirlo: escribila y se la sacamos.", "· Restricciones: se abre, pero no deja imprimir, copiar, editar o unir. Para quitarlas hace falta la contraseña de permisos, la que puso quien lo protegió.", "· Las dos cosas: con la contraseña de permisos se quitan ambas." ]
      }, {
        t: "Opciones",
        l: [ "Qué quitar: todo · solo las restricciones · solo la contraseña para abrirlo.", "Varios archivos con la misma contraseña: escribila una vez para todos.", "Salida: archivos sueltos · todos juntos en un ZIP." ]
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tu PDF en la zona de arriba.", "2. Mirá qué protección tiene y escribí la contraseña que pide.", '3. Tocá "Quitar". Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Mis archivos se suben a algún lado?",
        r: [ "No. Se procesan en tu navegador y no salen de tu equipo." ]
      }, {
        p: "¿Pueden quitar una contraseña que no sé?",
        r: [ "No. Para quitar la contraseña para abrirlo hace falta saberla, y para quitar las restricciones hace falta la contraseña de permisos." ]
      }, {
        p: "¿Por qué mi extracto bancario no me deja unirlo ni editarlo?",
        r: [ "Porque trae restricciones que puso quien lo emitió. Para quitarlas hace falta la contraseña de permisos." ]
      }, {
        p: "¿El PDF cambia en algo más?",
        r: [ "No. Se quita la protección y el contenido queda tal cual." ]
      }, {
        p: "¿Qué pasa si tiene firma digital?",
        r: [ "Quitarle la protección obliga a reescribir el archivo, y eso anula la firma digital. Te avisamos antes de quitarla." ]
      } ],
      comunes: [],
      categoria: "Proteger y revisar",
      nombre: "Quitar contraseña",
      icono: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/>',
      acepta: [ "pdf" ]
    },
    "tachar-datos": {
      titulo: "Tachar datos de un PDF",
      bajada: "Borrá de verdad los datos que no querés compartir, de manera local (sin subir tu documento a ningún servidor).",
      zona: [ "Soltá acá tus archivos: PDF, imágenes, fotos y archivos de texto", "o elegilos desde tu equipo" ],
      secciones: [ {
        t: "Cómo marcar lo que se tacha",
        l: [ "· Detección automática: Foliomakk busca correos, teléfonos, números de tarjeta, cuentas bancarias y números de documento de distintos países, y propone los tachados. Vos confirmás o descartás cada uno.", "· Buscar y tachar: escribís una palabra, un número o una frase, y se marcan todas las veces que aparece en el documento. Las miniaturas muestran en qué páginas está.", "· A mano: arrastrás un recuadro sobre lo que quieras tapar, también firmas, fotos o sellos." ]
      }, {
        t: "Opciones",
        l: [ "Qué detectar: correos · teléfonos · tarjetas · cuentas bancarias · números de documento. Elegí los que quieras.", "Al buscar: encontrar el número aunque esté escrito con espacios, guiones o puntos (por ejemplo, 20-12345678-9 y 20123456789) · solo escrito exactamente igual.", "Mayúsculas y acentos: no distinguir · distinguir.", "Color del tachado: negro · blanco · otro a elección.", 'Texto sobre el tachado: ninguno · "Tachado" · el que escribas.', "Lo que marques a mano: solo en esa página · en todas las páginas, en el mismo lugar." ]
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tu archivo en la zona de arriba.", "2. Revisá lo que se detectó solo, buscá lo que falte o marcalo a mano.", '3. Tocá "Tachar".', "4. Antes de descargar, el comprobante te confirma que ningún dato tachado quedó adentro del archivo." ]
      } ],
      faq: [ {
        p: "¿Mis archivos se suben a algún lado?",
        r: [ "No. Se procesan en tu navegador y no salen de tu equipo." ]
      }, {
        p: "¿Qué diferencia hay con poner un recuadro negro encima?",
        r: [ "Un recuadro negro encima no borra nada: el texto sigue debajo y se puede seleccionar y copiar. Acá el dato se elimina del archivo." ]
      }, {
        p: "¿Qué es el comprobante?",
        r: [ "Al terminar, Foliomakk vuelve a leer el archivo que se va a descargar y confirma que ninguno de los datos tachados quedó adentro, ni a la vista ni escondido. Si alguno quedara, te lo dice." ]
      }, {
        p: "¿Sirve para documentos escaneados?",
        r: [ "Sí. Primero se reconoce el texto de cada página y después se detectan los datos. Mientras tanto ves el avance." ]
      }, {
        p: "¿Puedo deshacer un tachado?",
        r: [ "Antes de descargar, sí: tocás el tachado y lo sacás. Después, no: esa es justamente la idea. Tu archivo original queda en tu equipo tal como estaba." ]
      }, {
        p: "¿El resto del documento cambia?",
        r: [ "Las páginas con tachados se reconstruyen para que el dato desaparezca. Las demás quedan tal cual." ]
      }, {
        p: "¿Qué pasa si tiene firma digital?",
        r: [ "El PDF tachado es un archivo nuevo, así que no conserva esa firma. Te avisamos antes de tachar." ]
      } ],
      comunes: [],
      categoria: "Proteger y revisar",
      nombre: "Tachar datos",
      icono: '<path d="M6 3h8l4 4v14H6z"/><rect x="8.5" y="11" width="7" height="3" fill="currentColor"/><path d="M9 17h5"/>',
      acepta: [ "pdf", "img" ]
    },
    radiografia: {
      titulo: "Radiografía de PDF",
      bajada: "Mirá todo lo que tu PDF lleva escondido antes de enviarlo, y eliminá lo que quieras, de manera local (sin subirlo a ningún servidor).",
      zona: [ "Soltá acá tu PDF", "o elegilo desde tu equipo" ],
      secciones: [ {
        t: "Qué revisa",
        l: [ "· Quién y cómo: el nombre del autor, la empresa, el programa con que se hizo y las fechas.", "· Versiones anteriores: textos que se borraron o cambiaron pero siguen guardados adentro del archivo.", "· Texto escondido: debajo de recuadros negros, en blanco sobre blanco o en letra diminuta.", "· Adjuntos: archivos metidos adentro del PDF.", "· Comentarios y notas de quienes lo revisaron.", "· Capas ocultas que no se ven en pantalla.", "· Fotos con ubicación: imágenes que guardan dónde y cuándo se tomaron.", "· Código y enlaces: instrucciones que se ejecutan al abrirlo y direcciones a las que llama.", "· Formularios con datos completados.", "· Las páginas: cuántas son, su tamaño en milímetros y su orientación." ]
      }, {
        t: "Cómo se ve",
        l: [ "Un informe en lenguaje simple, con cada hallazgo y dónde está. Al lado de cada uno elegís si lo eliminás o lo dejás.", "En los datos de quién y cómo (autor, título, palabras clave, fechas), además de eliminarlos podés cambiarlos." ]
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tu PDF en la zona de arriba.", "2. Leé el informe.", '3. Marcá lo que querés eliminar y tocá "Limpiar". Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Para qué sirve?",
        r: [ "Para no mandar sin querer información que no se ve: el nombre de quien redactó un contrato, una versión anterior con otro precio, o un dato que alguien creyó haber tapado." ]
      }, {
        p: "¿Si no encuentra nada?",
        r: [ 'Te lo dice: "No encontramos datos ocultos".' ]
      }, {
        p: "¿Puede cambiar cómo se ve el documento?",
        r: [ "Eliminar datos ocultos no cambia lo que se ve. Solo cambia si elegís eliminar los comentarios, que sí se ven." ]
      } ],
      comunes: [ "¿Mis archivos se suben a algún lado?", "¿Funciona con un PDF que tiene contraseña?", "¿Qué pasa si tiene firma digital?" ],
      categoria: "Proteger y revisar",
      nombre: "Radiografía",
      icono: '<path d="M6 3h8l4 4v14H6z"/><circle cx="11" cy="13" r="3"/><path d="m13.2 15.2 3 3"/>',
      acepta: [ "pdf" ]
    },
    "aplanar-y-limpiar": {
      titulo: "Aplanar y limpiar un PDF",
      bajada: "Fijá o quitá anotaciones, formularios y capas de tu PDF, de manera local (sin subirlo a ningún servidor).",
      zona: [ "Soltá acá tu PDF", "o elegilo desde tu equipo" ],
      secciones: [ {
        t: "Qué podés hacer",
        l: [ "Quitar: comentarios · resaltados · dibujos y formas · enlaces. Elegís cuáles.", "Aplanar: los formularios completados y las anotaciones pasan a ser parte de la página y ya no se pueden cambiar.", "Capas: verlas · mostrarlas u ocultarlas · fijarlas como están · quitarlas.", "Texto a dibujo: las letras se convierten en formas y se ven igual en cualquier equipo. El texto deja de poder seleccionarse.", "Todo a imagen: cada página pasa a ser una imagen, con la resolución que elijas." ]
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tu PDF en la zona de arriba.", "2. Elegí qué fijar o quitar. La vista previa muestra cómo queda.", '3. Tocá "Aplicar". Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Para qué sirve aplanar?",
        r: [ "Para que un formulario completado o un comentario no se puedan modificar después de enviarlos." ]
      }, {
        p: '¿Cuándo conviene "texto a dibujo" o "todo a imagen"?',
        r: [ "Cuando el documento tiene que verse idéntico en cualquier equipo o imprenta. A cambio, el texto ya no se puede seleccionar ni buscar." ]
      } ],
      comunes: [ "¿Mis archivos se suben a algún lado?", "¿Funciona con un PDF que tiene contraseña?", "¿Qué pasa si tiene firma digital?" ],
      categoria: "Proteger y revisar",
      nombre: "Aplanar y limpiar",
      icono: '<path d="M4 9l8-4 8 4-8 4z"/><path d="M4 14l8 4 8-4"/>',
      acepta: [ "pdf" ]
    },
    "comparar-pdf": {
      titulo: "Comparar PDF",
      bajada: "Encontrá las diferencias entre dos versiones de un documento, de manera local (sin subirlas a ningún servidor).",
      zona: [ "Soltá acá las dos versiones: PDF, imágenes o fotos", "o elegilas desde tu equipo" ],
      secciones: [ {
        t: "Opciones",
        l: [ "Qué comparar: el texto · cómo se ve cada página · las dos cosas.", "Cómo mostrarlo: lado a lado · una encima de la otra, con las diferencias marcadas.", "Resultado: verlo en pantalla · descargar un PDF con las diferencias marcadas." ]
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá las dos versiones en la zona de arriba.", '2. Tocá "Comparar".', "3. Mirá las diferencias: lo agregado, lo quitado y lo cambiado, cada uno con un color distinto.", "4. Andá de una diferencia a la siguiente con las flechas.", "5. Si querés, descargá el informe en PDF." ]
      } ],
      faq: [ {
        p: "¿Sirve para ver qué cambiaron en un contrato?",
        r: [ "Sí. Marca cada palabra agregada, quitada o cambiada, aunque esté en otra página." ]
      }, {
        p: "¿Funciona con documentos escaneados?",
        r: [ "Sí. Se reconoce el texto de cada versión y se compara, o se compara cómo se ve cada página." ]
      }, {
        p: "¿Pueden ser de formatos distintos?",
        r: [ "Sí. Por ejemplo, la foto de un documento contra su PDF: se reconoce el texto de la foto y se comparan. Los documentos de Word, Excel y PowerPoint se pasan antes a PDF en sus propias páginas: Word a PDF, Excel a PDF y PowerPoint a PDF." ]
      } ],
      comunes: [ "¿Mis archivos se suben a algún lado?", "¿Funciona con un PDF que tiene contraseña?" ],
      categoria: "Proteger y revisar",
      nombre: "Comparar PDF",
      icono: '<path d="M4 4h6v16H4zM14 4h6v16h-6z"/><path d="M7 9h0M17 12h0"/>',
      acepta: [ "pdf", "img" ],
      cantidad: 2
    },
    "comprimir-a-pdf": {
      titulo: "Comprimir a PDF",
      bajada: "Reducí el peso de tus archivos y llevalos a un PDF liviano, de manera local (sin subirlos a ningún servidor).",
      zona: [ "Soltá acá tus archivos: PDF, imágenes, fotos y archivos de texto", "o elegilos desde tu equipo" ],
      secciones: [ {
        t: "Opciones",
        l: [ "Nivel: sin pérdida · compresión baja · compresión media · compresión alta.", "Peso objetivo: el que necesites, en KB o MB.", "Imágenes: resolución máxima y calidad, ajustables.", "Color: original · escala de grises.", "Datos ocultos: conservarlos · quitarlos.", "Salida: archivos sueltos · todos juntos en un ZIP." ]
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tus archivos en la zona de arriba.", "2. Elegí el nivel, o escribí el peso que necesitás.", '3. Tocá "Comprimir".', "4. Antes de descargar ves el peso que tenía y el que tiene ahora." ]
      } ],
      faq: [ {
        p: "¿Mis archivos se suben a algún lado?",
        r: [ "No. Se procesan en tu navegador y no salen de tu equipo." ]
      }, {
        p: "¿El resultado es siempre un PDF?",
        r: [ "Sí. Si soltás una imagen o un archivo de texto, se convierte en PDF y se comprime en el mismo paso. Los documentos de Word, Excel y PowerPoint se pasan antes a PDF en sus propias páginas: Word a PDF, Excel a PDF y PowerPoint a PDF." ]
      }, {
        p: "¿Se pierde el texto seleccionable?",
        r: [ "No. Se achican las imágenes y el texto queda como texto: el PDF sigue siendo buscable." ]
      }, {
        p: "¿Qué pasa si no llega al peso que pedí?",
        r: [ "Te damos la versión más liviana posible y te decimos cuánto pesa." ]
      }, {
        p: "¿Qué hace cada nivel?",
        r: [ "Sin pérdida no toca las imágenes: solo ordena el archivo por dentro. Compresión baja deja las imágenes en 3000 píxeles de lado como máximo, con calidad 85 %; Compresión media, en 2000 píxeles y 72 %; Compresión alta, en 1400 píxeles y 55 %. Cuanto más alto el nivel, menos pesa el PDF y más se nota en las imágenes." ]
      }, {
        p: "¿Funciona con un PDF que tiene contraseña?",
        r: [ "Sí. Te la pide antes de comprimirlo." ]
      }, {
        p: "¿Qué pasa si tiene firma digital?",
        r: [ "El archivo comprimido es uno nuevo, así que no conserva esa firma. Te avisamos antes de comprimir." ]
      } ],
      comunes: [],
      categoria: "Reducir y reparar",
      nombre: "Comprimir a PDF",
      icono: '<path d="M6 3h8l4 4v14H6z"/><path d="M12 9v3m-2-1.5 2 1.5 2-1.5M12 18v-3m-2 1.5 2-1.5 2 1.5"/>',
      acepta: [ "pdf", "img" ]
    },
    "reparar-pdf": {
      titulo: "Reparar PDF",
      bajada: "Intentá recuperar un PDF dañado que no abre o se ve mal, de manera local (sin subirlo a ningún servidor).",
      zona: [ "Soltá acá tu PDF", "o elegilo desde tu equipo" ],
      secciones: [ {
        t: "Cómo se hace",
        l: [ "1. Soltá tu PDF en la zona de arriba.", '2. Tocá "Reparar": se revisa el archivo y se reconstruye lo que se pueda.', "3. Ves qué se recuperó: cuántas páginas, y si falta algo.", '4. Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Se recupera siempre?",
        r: [ "No siempre. Depende de cuánto se dañó el archivo. Te decimos qué se pudo recuperar y qué no." ]
      }, {
        p: "¿Toca mi archivo original?",
        r: [ "No. Se crea una copia reparada y el original queda en tu equipo tal como estaba." ]
      }, {
        p: "¿Por qué se daña un PDF?",
        r: [ "Casi siempre porque una descarga o una copia quedó cortada, o porque el programa que lo creó tuvo un error." ]
      } ],
      comunes: [ "¿Mis archivos se suben a algún lado?", "¿Funciona con un PDF que tiene contraseña?" ],
      categoria: "Reducir y reparar",
      nombre: "Reparar PDF",
      icono: '<path d="M14.5 5.5a4 4 0 0 0 4.9 4.9L11 18.8a2.2 2.2 0 0 1-3.1-3.1z"/>',
      acepta: [ "pdf" ]
    },
    "listo-para-el-tramite": {
      titulo: "Listo para el trámite",
      bajada: "Dejá tus documentos según un requerimiento, de una sola vez y de manera local (sin subirlos a ningún servidor).",
      zona: [ "Soltá acá tus archivos: PDF, imágenes, fotos y archivos de texto", "o elegilos desde tu equipo" ],
      secciones: [ {
        t: "Indicá los requisitos",
        l: [ "Peso máximo por archivo: el que te pidan, en KB o MB.", "Tamaño de hoja: A4 · Carta · Oficio · el que te pidan.", "Formato: PDF común · PDF/A (el de archivo que piden algunos organismos).", "Contraseña: quitarla · dejarla.", "Color: original · escala de grises.", "Archivos: un archivo por documento · todos juntos en uno.", "Nombre de cada archivo: a elección." ]
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tus archivos en la zona de arriba.", "2. Escribí los requisitos que te piden.", '3. Tocá "Preparar".', '4. Debajo de cada resultado ves qué archivos cumplen con los requisitos y cuáles no, y por qué. Después tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Por qué me rechazan un archivo al subirlo?",
        r: [ "Los motivos más comunes son que pesa más de lo permitido, tiene contraseña, la hoja es de otro tamaño o no es un PDF válido. Esta herramienta resuelve cada uno." ]
      }, {
        p: "¿Qué pasa si no llega al peso pedido?",
        r: [ "Te damos la versión más liviana posible, te decimos cuánto pesa y, si tiene más de una página, la partimos en varias partes que sí entren." ]
      }, {
        p: "¿Qué es PDF/A?",
        r: [ "Una variante del PDF pensada para guardarse por muchos años. Algunos organismos la exigen." ]
      }, {
        p: "¿Puedo guardar los requisitos para la próxima vez?",
        r: [ "Sí. Les ponés un nombre y quedan guardados en este navegador." ]
      } ],
      comunes: [ "¿Mis archivos se suben a algún lado?", "¿El resultado es un PDF?", "¿Qué pasa si tiene firma digital?" ],
      categoria: "Trámites",
      nombre: "Listo para el trámite",
      icono: '<path d="M6 3h8l4 4v14H6z"/><path d="m9 14 2 2 4-4"/>',
      acepta: [ "pdf", "img" ]
    },
    "pdf-a-pdfa": {
      titulo: "PDF a PDF/A",
      bajada: "Convertí tu PDF a PDF/A, el formato para archivar que piden muchos organismos y juzgados, de manera local (sin subirlo a ningún servidor).",
      zona: [ "Soltá acá tu PDF", "o elegilo desde tu equipo" ],
      secciones: [ {
        t: "Cómo se hace",
        l: [ "1. Soltá tu PDF en la zona de arriba.", '2. Tocá "Convertir a PDF/A".', '3. Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Qué es PDF/A?",
        r: [ "Es una versión del PDF pensada para guardarse durante años: lleva adentro todo lo que necesita para verse igual en cualquier equipo, como las letras y los colores." ]
      }, {
        p: "¿Qué versión genera?",
        r: [ "PDF/A-2b, la que acepta la mayoría de los organismos." ]
      }, {
        p: "¿Se ve igual que el original?",
        r: [ "Sí. Si una página tiene letras que no vienen dentro del archivo o colores de imprenta, esa página se pasa a imagen y el texto queda seleccionable encima." ]
      }, {
        p: "¿Qué pasa si tiene contraseña?",
        r: [ "PDF/A no admite contraseña, así que el archivo nuevo sale sin ella." ]
      }, {
        p: "¿Qué pasa si tiene firma digital?",
        r: [ "El PDF/A es un archivo nuevo, así que no conserva esa firma." ]
      } ],
      comunes: [ "¿Mis archivos se suben a algún lado?", "¿Funciona con un PDF que tiene contraseña?" ],
      categoria: "Trámites",
      nombre: "PDF a PDF/A",
      icono: '<path d="M6 3h8l4 4v14H6z"/><path d="m9.5 17 2.5-6 2.5 6M10.4 15h3.2"/>',
      acepta: [ "pdf" ]
    },
    "documento-de-identidad-en-una-hoja": {
      titulo: "Documento de identidad en una hoja",
      bajada: "Poné el frente y el dorso de tu documento en una sola hoja, a tamaño real y de manera local (sin subirlos a ningún servidor).",
      zona: [ "Soltá acá las fotos o escaneos del frente y del dorso", "o elegilos desde tu equipo" ],
      secciones: [ {
        t: "Opciones",
        l: [ "Tipo de documento: tarjeta (como un documento de identidad o una licencia de conducir) · pasaporte (página de datos) · otro: indicás las medidas de tu documento.", "Tamaño en la hoja: real · ampliado (para que se lea mejor).", "Recorte: automático por los bordes del documento · a mano.", "Hoja: A4 · Carta · Oficio.", "Ubicación: frente arriba y dorso abajo · uno al lado del otro.", "Documentos en la hoja: uno · varios (por ejemplo, los de toda la familia).", "Color: original · escala de grises.", "Resultado: un PDF por documento · todo en un PDF." ]
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá las imágenes del frente y del dorso en la zona de arriba.", "2. Revisá el recorte de cada lado. Si hace falta, ajustalo arrastrando las esquinas.", '3. Tocá "Armar hoja".', '4. Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Sale del tamaño real?",
        r: [ 'Sí, si elegís "real": impreso al 100 %, sin ajustar a la página, mide lo mismo que tu documento.' ]
      }, {
        p: "¿Y si la foto salió torcida o con fondo?",
        r: [ "Se recorta por los bordes del documento y se endereza sola. Si no queda bien, lo corregís a mano." ]
      }, {
        p: "¿Puedo usar una foto sacada con el celular?",
        r: [ "Sí. Sirve cualquier foto o escaneo, en cualquier formato de imagen o PDF." ]
      } ],
      comunes: [ "¿Mis archivos se suben a algún lado?", "¿Qué pasa si tiene firma digital?" ],
      categoria: "Trámites",
      nombre: "Documento de identidad en una hoja",
      icono: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="8.5" cy="12" r="2"/><path d="M13 10h5M13 14h4"/>',
      acepta: [ "pdf", "img" ]
    },
    "word-a-pdf": {
      titulo: "Word a PDF",
      bajada: "Convertí tus documentos de Word en PDF de manera local (sin subirlos a ningún servidor).",
      zona: [ "Soltá acá tus documentos de Word", "o elegilos desde tu equipo" ],
      secciones: [ {
        t: "Opciones",
        l: [ "Tamaño de hoja: la del original · A4 · Carta · Oficio.", "Orientación: una por una, con las páginas apaisadas marcadas · todas verticales · todas horizontales.", "Margen: sin margen · chico · grande.", "Comentarios y control de cambios: quitarlos · incluirlos.", "Marcadores a partir de los títulos: crearlos · sin marcadores.", "Resultado: un PDF por archivo · todos juntos en uno." ]
      }, {
        t: "Por qué mandar un Word como PDF",
        l: [ "Un PDF se ve igual en cualquier equipo, aunque no tenga Word ni las mismas letras, y nadie lo cambia sin querer. Es lo que conviene para un currículum, una carta, un contrato o un trabajo práctico que vas a enviar o imprimir." ],
        llano: true
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tus documentos en la zona de arriba.", "2. Elegí las opciones. Las miniaturas muestran cómo queda cada página.", '3. Tocá "Convertir". Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Los títulos sirven para moverse por el PDF?",
        r: [ "Sí: con «Crearlos» en «Marcadores a partir de los títulos», cada título del Word aparece en el panel de marcadores del lector de PDF, y con un toque vas a esa parte." ]
      }, {
        p: "¿Qué archivos acepta?",
        r: [ "Documentos de Word (.docx y .doc), y también .odt (LibreOffice), .rtf y .txt." ]
      }, {
        p: "¿Queda igual que el original?",
        r: [ "Casi siempre. Si un documento usa una letra que no está disponible, se reemplaza por una parecida, y te avisamos cuál." ]
      }, {
        p: "¿Por qué la primera vez tarda más?",
        r: [ "La primera vez se descarga el conversor, que pesa unos 250 MB, y queda guardado en tu navegador. Mientras se descarga ves el avance. Las siguientes veces arranca enseguida. Si el documento está en chino, japonés, coreano u otro alfabeto que el conversor no trae, la primera vez también se descargan sus letras: las de chino, japonés y coreano pesan unos 40 MB, y las de otros alfabetos, menos de 1 MB." ]
      }, {
        p: "¿Puedo unir, firmar o comprimir el PDF que sale?",
        r: [ 'Sí. En el resultado, "Usar en otra herramienta" abre la que elijas en una pestaña nueva, con el PDF ya cargado.' ]
      }, {
        p: "¿Hay un límite de archivos?",
        r: [ "No. Depende solamente de la memoria de tu equipo." ]
      } ],
      comunes: [ "¿Mis archivos se suben a algún lado?" ],
      categoria: "Convertir",
      nombre: "Word a PDF",
      icono: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/><path d="M3 12h8m-3-3 3 3-3 3"/>',
      acepta: [ "office" ]
    },
    "excel-a-pdf": {
      titulo: "Excel a PDF",
      bajada: "Convertí tus planillas de Excel en PDF de manera local (sin subirlas a ningún servidor).",
      zona: [ "Soltá acá tus planillas de Excel", "o elegilas desde tu equipo" ],
      secciones: [ {
        t: "Opciones",
        l: [ "Hojas del libro: todas · las que elijas.", "Tablas anchas: ajustadas al ancho de la hoja · tal cual el original.", "Líneas de cuadrícula: mostrarlas · ocultarlas.", "Tamaño de hoja: la del original · A4 · Carta · Oficio.", "Orientación: una por una, con las páginas apaisadas marcadas · todas verticales · todas horizontales.", "Margen: sin margen · chico · grande.", "Resultado: un PDF por archivo · todos juntos en uno." ]
      }, {
        t: "Una planilla que se lea en papel",
        l: [ "En la pantalla, una planilla se recorre desplazándose; impresa o en PDF, tiene que entrar en la hoja. Por eso podés elegir qué hojas del libro van, ajustar las tablas anchas al ancho de la hoja y decidir si se ven las líneas de la cuadrícula." ],
        llano: true
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tus planillas en la zona de arriba.", "2. Elegí las opciones. Las miniaturas muestran cómo queda cada página.", '3. Tocá "Convertir". Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Puedo convertir solo algunas hojas del libro?",
        r: [ "Sí: en «Hojas del libro», elegí «Las que elijas» y marcá las que van. Las demás quedan afuera del PDF." ]
      }, {
        p: "¿Qué archivos acepta?",
        r: [ "Planillas de Excel (.xlsx y .xls), y también .ods (LibreOffice) y .csv." ]
      }, {
        p: "¿Qué pasa con una planilla muy ancha?",
        r: [ "Te mostramos cómo queda en la hoja y el tamaño de la letra. Podés ajustarla al ancho o poner esa hoja apaisada. Vos decidís." ]
      }, {
        p: "¿Queda igual que el original?",
        r: [ "Casi siempre. Si una planilla usa una letra que no está disponible, se reemplaza por una parecida, y te avisamos cuál." ]
      }, {
        p: "¿Por qué la primera vez tarda más?",
        r: [ "La primera vez se descarga el conversor, que pesa unos 250 MB, y queda guardado en tu navegador. Mientras se descarga ves el avance. Las siguientes veces arranca enseguida. Si el documento está en chino, japonés, coreano u otro alfabeto que el conversor no trae, la primera vez también se descargan sus letras: las de chino, japonés y coreano pesan unos 40 MB, y las de otros alfabetos, menos de 1 MB." ]
      }, {
        p: "¿Puedo unir, firmar o comprimir el PDF que sale?",
        r: [ 'Sí. En el resultado, "Usar en otra herramienta" abre la que elijas en una pestaña nueva, con el PDF ya cargado.' ]
      }, {
        p: "¿Hay un límite de archivos?",
        r: [ "No. Depende solamente de la memoria de tu equipo." ]
      } ],
      comunes: [ "¿Mis archivos se suben a algún lado?" ],
      categoria: "Convertir",
      nombre: "Excel a PDF",
      icono: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/><path d="M3 12h8m-3-3 3 3-3 3"/>',
      acepta: [ "office" ]
    },
    "powerpoint-a-pdf": {
      titulo: "PowerPoint a PDF",
      bajada: "Convertí tus presentaciones de PowerPoint (PPT y PPTX) en PDF de manera local (sin subirlas a ningún servidor).",
      zona: [ "Soltá acá tus presentaciones de PowerPoint", "o elegilas desde tu equipo" ],
      secciones: [ {
        t: "Opciones",
        l: [ "Notas del orador: sin notas · debajo de cada diapositiva.", "Diapositivas ocultas: dejarlas afuera · incluirlas.", "Diapositivas por hoja: una · varias.", "Tamaño de hoja: la del original · A4 · Carta · Oficio.", "Orientación: una por una, con las páginas apaisadas marcadas · todas verticales · todas horizontales.", "Margen: sin margen · chico · grande.", "Resultado: un PDF por archivo · todos juntos en uno." ]
      }, {
        t: "Para repartir una presentación",
        l: [ "Un PDF se abre en cualquier computadora o teléfono sin PowerPoint, pesa menos y no se desarma. Sirve para mandar las diapositivas después de una clase o una reunión, o para imprimirlas como apunte." ],
        llano: true
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tus presentaciones en la zona de arriba.", "2. Elegí las opciones. Las miniaturas muestran cómo queda cada página.", '3. Tocá "Convertir". Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Puedo imprimirla con mis notas?",
        r: [ "Sí: elegí «Debajo de cada diapositiva» en «Notas del orador». Cada página lleva la diapositiva y, abajo, lo que anotaste para decir." ]
      }, {
        p: "¿Qué archivos acepta?",
        r: [ "Presentaciones de PowerPoint (.pptx y .ppt), y también .odp (LibreOffice)." ]
      }, {
        p: "¿Queda igual que el original?",
        r: [ "Casi siempre. Si una presentación usa una letra que no está disponible, se reemplaza por una parecida, y te avisamos cuál. Las animaciones no se ven: cada diapositiva muestra todo lo que tiene, también lo que en la presentación aparece o desaparece con una animación. Los videos no aparecen." ]
      }, {
        p: "¿Por qué la primera vez tarda más?",
        r: [ "La primera vez se descarga el conversor, que pesa unos 250 MB, y queda guardado en tu navegador. Mientras se descarga ves el avance. Las siguientes veces arranca enseguida. Si el documento está en chino, japonés, coreano u otro alfabeto que el conversor no trae, la primera vez también se descargan sus letras: las de chino, japonés y coreano pesan unos 40 MB, y las de otros alfabetos, menos de 1 MB." ]
      }, {
        p: "¿Puedo unir, firmar o comprimir el PDF que sale?",
        r: [ 'Sí. En el resultado, "Usar en otra herramienta" abre la que elijas en una pestaña nueva, con el PDF ya cargado.' ]
      }, {
        p: "¿Hay un límite de archivos?",
        r: [ "No. Depende solamente de la memoria de tu equipo." ]
      } ],
      comunes: [ "¿Mis archivos se suben a algún lado?" ],
      categoria: "Convertir",
      nombre: "PowerPoint a PDF",
      icono: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/><path d="M3 12h8m-3-3 3 3-3 3"/>',
      acepta: [ "office" ]
    },
    "jpg-a-pdf": {
      titulo: "JPG a PDF",
      bajada: "Convertí tus fotos JPG en un PDF de manera local (sin subirlas a ningún servidor).",
      zona: [ "Soltá acá tus imágenes JPG (o de cualquier otro formato)", "o elegilas desde tu equipo" ],
      secciones: [ {
        t: "Opciones",
        l: [ "Orden: arrastrá las imágenes para ordenarlas.", "Tamaño de hoja: igual a la imagen · A4 · Carta · Oficio.", "Orientación: una por una, con las fotos apaisadas marcadas · todas verticales · todas horizontales.", "Margen: sin margen · chico · grande.", "Imágenes por hoja: una · varias.", "Calidad: original · reducir el peso (ajustable).", "Resultado: un solo PDF con todas las imágenes · un PDF por imagen." ]
      }, {
        t: "Por qué pasar las fotos a PDF",
        l: [ "Muchos formularios y trámites piden un solo PDF en lugar de varias fotos sueltas. Con todas las páginas juntas, en orden y del mismo tamaño de hoja, el documento se envía en un solo archivo y se imprime sin sorpresas." ],
        llano: true
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tus imágenes en la zona de arriba.", "2. Ordenalas arrastrándolas.", "3. Elegí el tamaño de hoja, la orientación, el margen y la calidad.", '4. Tocá "Crear PDF". Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Puedo poner varias fotos en una misma hoja?",
        r: [ "Sí: en «Imágenes por hoja», elegí «Varias». Sirve para juntar fotos de tickets o comprobantes en pocas hojas." ]
      }, {
        p: "¿Mis fotos se suben a algún lado?",
        r: [ "No. Se procesan en tu navegador y no salen de tu equipo." ]
      }, {
        p: "¿Hay un límite de imágenes?",
        r: [ "No. Depende solamente de la memoria de tu equipo." ]
      }, {
        p: "¿Pierden calidad?",
        r: [ 'No, si elegís "Original": las JPG y PNG entran tal cual están, y los demás formatos se convierten sin compresión que reste calidad. Si elegís "Reducir el peso", vos decidís cuánto.' ]
      }, {
        p: "¿Sirve para el frente y el dorso de un documento de identidad?",
        r: [ 'Para ponerlos en una sola hoja y a tamaño real, usá "Documento de identidad en una hoja".' ]
      } ],
      comunes: [],
      categoria: "Convertir",
      nombre: "JPG a PDF",
      icono: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/><path d="M3 12h8m-3-3 3 3-3 3"/>',
      acepta: [ "img" ]
    },
    "imagen-a-pdf": {
      titulo: "Imagen a PDF",
      bajada: "Convertí tus imágenes en un PDF de manera local (sin subirlas a ningún servidor).",
      zona: [ "Soltá acá tus imágenes: JPG, PNG, HEIC, WebP, TIFF, GIF, BMP, SVG, fotos RAW o DNG y más", "o elegilas desde tu equipo" ],
      secciones: [ {
        t: "Opciones",
        l: [ "Orden: arrastrá las imágenes para ordenarlas.", "Tamaño de hoja: igual a la imagen · A4 · Carta · Oficio.", "Orientación: una por una, con las fotos apaisadas marcadas · todas verticales · todas horizontales.", "Margen: sin margen · chico · grande.", "Imágenes por hoja: una · varias.", "Calidad: original · reducir el peso (ajustable).", "Resultado: un solo PDF con todas las imágenes · un PDF por imagen." ]
      }, {
        t: "Cualquier formato en el mismo PDF",
        l: [ "Capturas de pantalla en PNG, fotos del iPhone en HEIC, imágenes de internet en WebP, escaneos en TIFF o fotos RAW de una cámara: todas entran juntas en el mismo PDF, en el orden que elijas, sin convertirlas antes." ],
        llano: true
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tus imágenes en la zona de arriba.", "2. Ordenalas arrastrándolas.", "3. Elegí el tamaño de hoja, la orientación, el margen y la calidad.", '4. Tocá "Crear PDF". Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Qué tamaño de hoja conviene?",
        r: [ "«Igual a la imagen» deja cada página del tamaño de su imagen, sin bordes. Si lo vas a imprimir o te lo piden en A4 o Carta, elegí ese tamaño: cada imagen entra entera en la hoja, sin deformarse." ]
      }, {
        p: "¿Mis imágenes se suben a algún lado?",
        r: [ "No. Se procesan en tu navegador y no salen de tu equipo." ]
      }, {
        p: "¿Puedo convertir las fotos de mi iPhone?",
        r: [ "Sí. Las fotos HEIC del iPhone se convierten directamente." ]
      }, {
        p: "¿Y las fotos RAW de una cámara?",
        r: [ "Sí. Se revelan con el color y la exposición que trae la foto y entran al PDF." ]
      }, {
        p: "¿Pierden calidad?",
        r: [ 'No, si elegís "Original": las JPG y PNG entran tal cual están, y los demás formatos se convierten sin compresión que reste calidad. Si elegís "Reducir el peso", vos decidís cuánto.' ]
      }, {
        p: "¿Hay un límite de imágenes?",
        r: [ "No. Depende solamente de la memoria de tu equipo." ]
      } ],
      comunes: [],
      categoria: "Convertir",
      nombre: "Imagen a PDF",
      icono: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/><path d="M3 12h8m-3-3 3 3-3 3"/>',
      acepta: [ "img" ]
    },
    "extraer-imagenes": {
      titulo: "Extraer imágenes",
      bajada: "Sacá las fotos e imágenes que tiene adentro tu PDF, de manera local (sin subirlo a ningún servidor).",
      zona: [ "Soltá acá tu PDF", "o elegilo desde tu equipo" ],
      secciones: [ {
        t: "Opciones",
        l: [ "Páginas: todas · elegir cuáles.", "Imágenes: todas · las que elijas en la vista previa.", "Formato: el original de cada imagen · todas en JPG · todas en PNG.", "Tamaño mínimo: ignorar las muy chicas, como íconos y logos · incluirlas.", "Repetidas: guardar una sola vez · guardar todas.", "Salida: todas juntas en un ZIP · imágenes sueltas." ]
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tu PDF en la zona de arriba.", "2. Mirá las imágenes que encontramos y elegí cuáles querés.", '3. Tocá "Extraer".', '4. Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Salen con la misma calidad?",
        r: [ 'Sí, si elegís "el original": salen tal cual están guardadas en el PDF, sin volver a comprimirlas.' ]
      }, {
        p: "¿En qué se diferencia de PDF a JPG?",
        r: [ "PDF a JPG convierte cada página entera en una imagen. Esta herramienta saca solo las fotos e imágenes que la página tiene adentro." ]
      }, {
        p: "¿Y si no encuentra ninguna?",
        r: [ "Te lo dice. Puede pasar si el PDF tiene solo texto." ]
      } ],
      comunes: [ "¿Mis archivos se suben a algún lado?", "¿Funciona con un PDF que tiene contraseña?" ],
      categoria: "Convertir",
      nombre: "Extraer imágenes",
      icono: '<path d="M6 3h8l4 4v14H6z"/><rect x="8.5" y="10" width="7" height="6" rx=".6"/><path d="m8.5 15 2.2-2 1.6 1.4 1.2-1 2 1.6"/>',
      acepta: [ "pdf" ]
    },
    "pdf-a-png": {
      titulo: "PDF a PNG",
      bajada: "Convertí las páginas de tu PDF en imágenes PNG de manera local (sin subirlo a ningún servidor).",
      zona: [ "Soltá acá tu PDF", "o elegilo desde tu equipo" ],
      secciones: [ {
        t: "Opciones",
        l: [ "Páginas: todas · elegir cuáles.", "Formato: JPG · *PNG.", "Resolución: normal (para pantalla) · alta (para imprimir).", "Calidad: ajustable.", "Salida: todas juntas en un ZIP · imágenes sueltas." ]
      }, {
        t: "Cuándo conviene PNG en vez de JPG",
        l: [ "PNG guarda cada página sin pérdida: el texto, las líneas y los gráficos quedan nítidos, sin las manchas que JPG agrega en los bordes. Conviene para páginas con texto, tablas, planos o gráficos que vas a editar o volver a usar. Para páginas con fotos que solo vas a compartir, JPG pesa mucho menos." ],
        llano: true
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tu PDF en la zona de arriba.", "2. Elegí qué páginas querés convertir.", "3. Elegí el formato, la resolución y la salida.", '4. Tocá "Convertir". Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Por qué el PNG pesa más que el JPG?",
        r: [ "Porque no descarta información. Una página con fotos puede pesar varias veces más en PNG. Una página de texto sobre fondo blanco, en cambio, suele quedar liviana." ]
      }, {
        p: "¿Mi PDF se sube a algún lado?",
        r: [ "No. Se procesa en tu navegador y no sale de tu equipo." ]
      }, {
        p: "¿Qué resolución elijo?",
        r: [ "Normal, para ver en pantalla o mandar por mensaje. Alta, para imprimir o ampliar." ]
      }, {
        p: "¿Por qué el navegador me pregunta si permito descargar varios archivos?",
        r: [ 'Porque se descargan varios archivos seguidos, por ejemplo con "Descargar todos". Es un aviso del navegador.' ]
      }, {
        p: "¿Funciona con un PDF que tiene contraseña?",
        r: [ "Sí. Te la pide antes de convertirlo." ]
      }, {
        p: "¿Puedo sacar solo las fotos que tiene adentro el PDF?",
        r: [ 'Sí, con "Extraer imágenes".' ]
      } ],
      comunes: [],
      categoria: "Convertir",
      nombre: "PDF a PNG",
      icono: '<rect x="4" y="5" width="16" height="14" rx="1"/><circle cx="9" cy="10" r="1.5"/><path d="m4 17 5-4 4 3 3-2 4 3"/>',
      acepta: [ "pdf" ]
    },
    "pdf-a-imagen": {
      titulo: "PDF a imagen",
      bajada: "Convertí las páginas de tu PDF en imágenes JPG o PNG de manera local (sin subirlo a ningún servidor).",
      zona: [ "Soltá acá tu PDF", "o elegilo desde tu equipo" ],
      secciones: [ {
        t: "Opciones",
        l: [ "Páginas: todas · elegir cuáles.", "Formato: JPG · PNG.", "Resolución: normal (para pantalla) · alta (para imprimir).", "Calidad: ajustable.", "Salida: todas juntas en un ZIP · imágenes sueltas." ]
      }, {
        t: "Para qué sirve pasar un PDF a imagen",
        l: [ "Una imagen se ve en cualquier teléfono sin abrir un lector de PDF, se comparte en un mensaje o en una red social y se pega en una presentación o un documento. Podés convertir todas las páginas o solo las que necesitás." ],
        llano: true
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tu PDF en la zona de arriba.", "2. Elegí qué páginas querés convertir.", "3. Elegí el formato, la resolución y la salida.", '4. Tocá "Convertir". Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿JPG o PNG?",
        r: [ "JPG para páginas con fotos: pesa menos. PNG para páginas con texto, tablas o gráficos: queda más nítido." ]
      }, {
        p: "¿Mi PDF se sube a algún lado?",
        r: [ "No. Se procesa en tu navegador y no sale de tu equipo." ]
      }, {
        p: "¿Qué resolución elijo?",
        r: [ "Normal, para ver en pantalla o mandar por mensaje. Alta, para imprimir o ampliar." ]
      }, {
        p: "¿Por qué el navegador me pregunta si permito descargar varios archivos?",
        r: [ 'Porque se descargan varios archivos seguidos, por ejemplo con "Descargar todos". Es un aviso del navegador.' ]
      }, {
        p: "¿Funciona con un PDF que tiene contraseña?",
        r: [ "Sí. Te la pide antes de convertirlo." ]
      }, {
        p: "¿Puedo sacar solo las fotos que tiene adentro el PDF?",
        r: [ 'Sí, con "Extraer imágenes".' ]
      } ],
      comunes: [],
      categoria: "Convertir",
      nombre: "PDF a imagen",
      icono: '<rect x="4" y="5" width="16" height="14" rx="1"/><circle cx="9" cy="10" r="1.5"/><path d="m4 17 5-4 4 3 3-2 4 3"/>',
      acepta: [ "pdf" ]
    },
    "png-a-pdf": {
      titulo: "PNG a PDF",
      bajada: "Convertí tus imágenes PNG en un PDF de manera local (sin subirlas a ningún servidor).",
      zona: [ "Soltá acá tus imágenes PNG (o de cualquier otro formato)", "o elegilas desde tu equipo" ],
      secciones: [ {
        t: "Opciones",
        l: [ "Orden: arrastrá las imágenes para ordenarlas.", "Tamaño de hoja: igual a la imagen · A4 · Carta · Oficio.", "Orientación: una por una, con las fotos apaisadas marcadas · todas verticales · todas horizontales.", "Margen: sin margen · chico · grande.", "Imágenes por hoja: una · varias.", "Calidad: original · reducir el peso (ajustable).", "Resultado: un solo PDF con todas las imágenes · un PDF por imagen." ]
      }, {
        t: "Capturas de pantalla en un solo PDF",
        l: [ "PNG es el formato de las capturas de pantalla, los gráficos y los diagramas. Al pasarlas a PDF entran tal cual, sin volver a comprimirse: el texto de la captura queda nítido y se lee igual que en la pantalla. Sirve para juntar en un solo archivo los pasos de un instructivo, un comprobante o una conversación." ],
        llano: true
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tus imágenes en la zona de arriba.", "2. Ordenalas arrastrándolas.", "3. Elegí el tamaño de hoja, la orientación, el margen y la calidad.", '4. Tocá "Crear PDF". Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Qué pasa con el fondo transparente?",
        r: [ "Se ve sobre el blanco de la hoja. El PNG entra al PDF con su transparencia, así que el logo o el gráfico queda limpio, sin un recuadro de otro color." ]
      }, {
        p: "¿Mis fotos se suben a algún lado?",
        r: [ "No. Se procesan en tu navegador y no salen de tu equipo." ]
      }, {
        p: "¿Hay un límite de imágenes?",
        r: [ "No. Depende solamente de la memoria de tu equipo." ]
      }, {
        p: "¿Pierden calidad?",
        r: [ 'No, si elegís "Original": las JPG y PNG entran tal cual están, y los demás formatos se convierten sin compresión que reste calidad. Si elegís "Reducir el peso", vos decidís cuánto.' ]
      }, {
        p: "¿Sirve para el frente y el dorso de un documento de identidad?",
        r: [ 'Para ponerlos en una sola hoja y a tamaño real, usá "Documento de identidad en una hoja".' ]
      } ],
      comunes: [],
      categoria: "Convertir",
      nombre: "PNG a PDF",
      icono: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/><path d="M3 12h8m-3-3 3 3-3 3"/>',
      acepta: [ "img" ]
    },
    "heic-a-pdf": {
      titulo: "HEIC a PDF",
      bajada: "Convertí las fotos de tu iPhone (HEIC) en un PDF de manera local (sin subirlas a ningún servidor).",
      zona: [ "Soltá acá tus fotos HEIC (o de cualquier otro formato)", "o elegilas desde tu equipo" ],
      secciones: [ {
        t: "Opciones",
        l: [ "Orden: arrastrá las imágenes para ordenarlas.", "Tamaño de hoja: igual a la imagen · A4 · Carta · Oficio.", "Orientación: una por una, con las fotos apaisadas marcadas · todas verticales · todas horizontales.", "Margen: sin margen · chico · grande.", "Imágenes por hoja: una · varias.", "Calidad: original · reducir el peso (ajustable).", "Resultado: un solo PDF con todas las imágenes · un PDF por imagen." ]
      }, {
        t: "Fotos del iPhone directo a PDF",
        l: [ "El iPhone guarda las fotos en HEIC, un formato que muchas computadoras con Windows, sitios y formularios no abren. No hace falta pasarlas antes a JPG: soltalas acá y salen en un PDF, en el orden que elijas, listo para enviar o imprimir." ],
        llano: true
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tus imágenes en la zona de arriba.", "2. Ordenalas arrastrándolas.", "3. Elegí el tamaño de hoja, la orientación, el margen y la calidad.", '4. Tocá "Crear PDF". Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Puedo juntar fotos HEIC con otras imágenes o PDF?",
        r: [ "Sí. Soltalas juntas y quedan todas en el mismo PDF, en el orden que elijas." ]
      }, {
        p: "¿Mis fotos se suben a algún lado?",
        r: [ "No. Se procesan en tu navegador y no salen de tu equipo." ]
      }, {
        p: "¿Hay un límite de imágenes?",
        r: [ "No. Depende solamente de la memoria de tu equipo." ]
      }, {
        p: "¿Pierden calidad?",
        r: [ 'No, si elegís "Original": las JPG y PNG entran tal cual están, y los demás formatos se convierten sin compresión que reste calidad. Si elegís "Reducir el peso", vos decidís cuánto.' ]
      }, {
        p: "¿Sirve para el frente y el dorso de un documento de identidad?",
        r: [ 'Para ponerlos en una sola hoja y a tamaño real, usá "Documento de identidad en una hoja".' ]
      } ],
      comunes: [],
      categoria: "Convertir",
      nombre: "HEIC a PDF",
      icono: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/><path d="M3 12h8m-3-3 3 3-3 3"/>',
      acepta: [ "pdf", "img" ]
    },
    "txt-a-pdf": {
      titulo: "TXT a PDF",
      bajada: "Convertí tus archivos de texto (.txt) en PDF de manera local (sin subirlos a ningún servidor).",
      zona: [ "Soltá acá tus archivos: imágenes, fotos, archivos de texto y PDF", "o elegilos desde tu equipo" ],
      secciones: [ {
        t: "Opciones",
        l: [ "Orden: arrastrá los archivos para ordenarlos.", "Tamaño de hoja: la del original · A4 · Carta · Oficio · la que indiques.", "Orientación: una por una, con las páginas apaisadas marcadas · todas verticales · todas horizontales.", "Margen: sin margen · chico · grande.", "Imágenes por hoja: una · varias.", "Calidad de las imágenes: original · reducir el peso (ajustable).", "Formato: PDF común · PDF/A (el de archivo que piden algunos organismos).", "Resultado: un PDF por archivo · todos juntos en uno." ]
      }, {
        t: "De texto simple a un documento para enviar",
        l: [ "Un archivo .txt no tiene formato: cada programa lo muestra a su manera y al imprimirlo los renglones se cortan distinto. En PDF queda armado en hojas A4, con una letra de ancho fijo como la del Bloc de notas, así las columnas armadas con espacios siguen alineadas. Sirve para notas, registros, listados o código." ],
        llano: true
      }, {
        t: "Cómo se hace",
        l: [ "1. Soltá tus archivos en la zona de arriba.", "2. Ordenalos arrastrándolos.", "3. Elegí las opciones. Las miniaturas muestran cómo queda cada página.", '4. Tocá "Convertir". Revisá el resultado y tocá "Descargar".' ]
      } ],
      faq: [ {
        p: "¿Se puede buscar y copiar el texto del PDF?",
        r: [ "Sí. El texto queda en el PDF, así que se puede buscar, seleccionar y copiar. Funciona en cualquier idioma y escritura." ]
      }, {
        p: "¿Qué archivos acepta?",
        r: [ "PDF, archivos de texto (.txt) e imágenes: JPG, PNG, WebP, GIF, BMP, AVIF, SVG, HEIC del iPhone, TIFF y RAW de cámara. Es la misma herramienta que JPG a PDF e Imagen a PDF. Los documentos de Word, Excel y PowerPoint se pasan a PDF en sus propias páginas: Word a PDF, Excel a PDF y PowerPoint a PDF." ]
      }, {
        p: "¿Pierde calidad?",
        r: [ 'No, si elegís "Original": las JPG y PNG entran tal cual están, y los demás formatos se convierten sin compresión que reste calidad. Si elegís "Reducir el peso", vos decidís cuánto.' ]
      }, {
        p: "¿Hay un límite de archivos?",
        r: [ "No. Depende solamente de la memoria de tu equipo." ]
      } ],
      comunes: [ "¿Mis archivos se suben a algún lado?" ],
      categoria: "Convertir",
      nombre: "TXT a PDF",
      icono: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/><path d="M3 12h8m-3-3 3 3-3 3"/>',
      acepta: [ "pdf", "img" ]
    }
  },
  orden: [ "convertir-a-pdf", "pdf-a-word", "pdf-a-excel", "pdf-a-powerpoint", "pdf-a-jpg", "pdf-a-texto", "reconocer-texto-ocr", "preparar-para-la-ia", "unir-a-pdf", "dividir-en-pdf", "ordenar-paginas", "intercalar-paginas", "borrar-paginas", "extraer-paginas", "imprimir-paginas", "rotar", "ajustar-a-la-hoja", "recortar", "editar-pdf", "firmar", "rellenar-formulario", "crear-formularios", "numerar-paginas", "marca-de-agua", "colores", "marcadores-e-indice", "adjuntos", "enderezar-escaneos", "poner-contrasena", "quitar-contrasena", "tachar-datos", "radiografia", "aplanar-y-limpiar", "comparar-pdf", "comprimir-a-pdf", "reparar-pdf", "listo-para-el-tramite", "pdf-a-pdfa", "documento-de-identidad-en-una-hoja" ],
  extra: [ "word-a-pdf", "excel-a-pdf", "powerpoint-a-pdf", "jpg-a-pdf", "imagen-a-pdf", "extraer-imagenes", "pdf-a-png", "pdf-a-imagen", "png-a-pdf", "heic-a-pdf", "txt-a-pdf" ],
  comunes: [ {
    p: "¿Es gratis?",
    r: [ "Sí. Todas las herramientas, sin límites, sin marca de agua, sin registro, y completamente local. La web se mantiene con anuncios." ]
  }, {
    p: "¿Tengo que crear una cuenta?",
    r: [ "No. Entrás y usás cualquier herramienta sin crear una cuenta ni identificarte." ]
  }, {
    p: "¿En qué navegadores funciona?",
    r: [ "En los navegadores actuales de computadora (Chrome, Edge, Firefox, Safari, Opera y otros), en Windows, Mac y Linux." ]
  }, {
    p: "¿Funciona sin conexión?",
    r: [ "Sí. Una vez cargada la página, las herramientas funcionan aunque te quedes sin internet. Lo que se descarga aparte necesita conexión la primera vez que lo usás, y después queda guardado en tu navegador: el conversor de Word, Excel y PowerPoint, el reconocedor de texto de cada idioma y los lectores de HEIC, TIFF y RAW." ]
  }, {
    p: "¿Mis archivos se suben a algún lado?",
    r: [ "No. Se procesan en tu navegador y no salen de tu equipo." ]
  }, {
    p: "¿Mi archivo original cambia?",
    r: [ "No. El resultado es siempre una copia nueva, y el original queda en tu equipo tal como estaba." ]
  }, {
    p: "¿Hay un límite de archivos o de tamaño?",
    r: [ "No. Depende solamente de la memoria de tu equipo." ]
  }, {
    p: "¿Funciona con un PDF que tiene contraseña?",
    r: [ "Sí. Te la pide antes de abrirlo." ]
  }, {
    p: "¿Qué pasa si tiene firma digital?",
    r: [ "El PDF que se descarga es un archivo nuevo, así que no conserva esa firma. Te avisamos antes." ]
  }, {
    p: "¿El resultado es siempre un PDF?",
    r: [ "Sí. Si soltás un Word, una planilla, una presentación o una imagen, se convierte en PDF antes de procesarlo." ]
  } ],
  paginas: {
    "acerca-de": [ [ "h1", "Acerca de Foliomakk" ], [ "p", "Foliomakk reúne las herramientas para trabajar con PDF que la gente necesita todos los días: convertir, unir, comprimir, firmar, tachar datos, preparar documentos para un trámite y mucho más." ], [ "p", "Todo pasa en tu navegador. Tus archivos no se suben a ningún servidor: se procesan en tu propio equipo, y vos decidís si enviarlos, a quién y cuándo." ], [ "p", "Es gratis, sin límites, sin marca de agua y sin registro. La web se mantiene con anuncios y con donaciones. Para quien quiera más, está la app de escritorio para Windows, con un pago único por versión, sin suscripción." ], [ "p", "Foliomakk es de Thormakk (thormakk.dev). El código de la web es abierto: cualquiera puede revisarlo y comprobar que tus archivos no salen de tu equipo." ] ],
    "politica-de-privacidad": [ [ "h1", "Política de privacidad" ], [ "p", "Última actualización: noviembre de 2026" ], [ "p", "Esta página está disponible en varios idiomas por conveniencia. Si hay diferencias entre la versión en inglés y una traducción, vale la versión en inglés." ], [ "h2", "1. Resumen" ], [ "p", "Foliomakk procesa tus archivos en tu navegador, en tu propio equipo. No tenemos servidores que reciban tus documentos, y no tenemos forma de verlos. La web se mantiene con anuncios de Google AdSense, que usan cookies, como explica la sección 5." ], [ "h2", "2. Tus archivos" ], [ "p", "Cuando soltás un archivo, tu navegador lo lee y lo procesa en la memoria de tu equipo. No se sube a ningún lado, ni para procesarlo ni para guardarlo. El resultado se descarga directo en tu equipo. Al cerrar la pestaña, lo que quedaba en memoria desaparece." ], [ "h2", "3. Lo que se guarda en tu navegador" ], [ "p", "Solo si lo elegís, Foliomakk guarda en tu navegador:" ], [ "li", "tus preferencias, como el tema y el idioma;" ], [ "li", "las firmas que decidas guardar;" ], [ "li", 'lo que escribas en los campos de "Rellenar formulario", si elegís guardarlo;' ], [ "li", "las secuencias que guardes;" ], [ "li", 'los requisitos guardados de "Listo para el trámite";' ], [ "li", "si compraste Foliomakk sin anuncios, tu clave y su fecha de vencimiento." ], [ "p", "Todo eso queda en tu equipo. Solo la clave se envía, como explica la sección 10. Lo podés borrar desde Foliomakk o borrando los datos del sitio en tu navegador." ], [ "h2", "4. Lo que se descarga para que las herramientas funcionen" ], [ "p", "La primera vez que abrís Foliomakk, tu navegador descarga el motor de las herramientas, para que funcionen también sin conexión. Algunas herramientas descargan además sus componentes la primera vez que las usás, como el conversor de Word, Excel y PowerPoint, el reconocedor de texto de cada idioma o los lectores de HEIC, TIFF y RAW. Todo se descarga desde la misma web de Foliomakk (folio.thormakk.dev), no desde sitios de terceros, y queda guardado en tu navegador para las próximas veces. Esas descargas traen las herramientas a tu equipo y no llevan nada tuyo." ], [ "h2", "5. Publicidad" ], [ "p", "Los anuncios los muestra Google AdSense. Google y sus socios usan cookies e identificadores para mostrarlos, medirlos y, si lo aceptás, personalizarlos. Si estás en el Espacio Económico Europeo, el Reino Unido o Suiza, antes te pedimos permiso con un aviso de consentimiento. Podés cambiar tu elección cuando quieras. Los anuncios aparecen en espacios propios de Google, y Foliomakk no les pasa tus archivos ni su contenido. Cómo usa Google estos datos: https://policies.google.com/technologies/ads" ], [ "p", "Google puede usar cookies para mostrarte anuncios según tus visitas a este y a otros sitios. Podés desactivar los anuncios personalizados en la Configuración de anuncios de Google: https://adssettings.google.com" ], [ "p", "Además de Google, otras empresas de publicidad aprobadas por Google pueden mostrar anuncios en esta web y usar sus propias cookies. La lista de esas empresas está en esta página de Google: https://support.google.com/adsense/answer/9012903" ], [ "p", "Para desactivar los de otros proveedores: https://www.aboutads.info" ], [ "h2", "6. Alojamiento" ], [ "p", "La web está alojada en Cloudflare. Como cualquier sitio, Cloudflare procesa datos técnicos de la conexión, como tu dirección IP y tu navegador, para entregarte la página y protegerla de ataques. Esos datos se rigen por la política de privacidad de Cloudflare: https://www.cloudflare.com/privacypolicy/" ], [ "h2", "7. Métricas de uso" ], [ "p", "Para mejorar Foliomakk medimos cómo se usa, sin saber quién la usa:" ], [ "li", "Visitas, con Cloudflare Web Analytics: qué páginas se visitan, desde qué países, con qué tipo de dispositivo y navegador, de dónde llegaron y cuánto tardan en cargar." ], [ "li", 'Uso de las herramientas: qué herramienta y qué opciones se usaron, si terminó bien o con error, rangos aproximados de cantidad y tamaño, y tu respuesta a "¿Te sirvió?".' ], [ "p", "Son números de conjunto. No usan cookies, no te identifican y no te siguen entre sitios. Nunca incluyen tus archivos, sus nombres, su contenido ni nada de lo que escribís." ], [ "h2", "8. Lo que Foliomakk no tiene" ], [ "li", "No hay cuentas ni registro." ], [ "li", "No vemos, guardamos ni analizamos tus documentos." ], [ "li", "No armamos perfiles de quién sos ni de lo que hacés." ], [ "h2", "9. Donaciones" ], [ "p", "Donar es voluntario: Foliomakk es gratis, dones o no. La web no procesa pagos. Elegir una criptomoneda copia una dirección a tu portapapeles, y transferís vos desde tu billetera. La opción de tarjeta abre Ko-fi en tu navegador. Ningún dato de pago pasa por Foliomakk. Lo que pasa en Ko-fi se rige por su política de privacidad: https://more.ko-fi.com/privacy" ], [ "h2", "10. Foliomakk sin anuncios" ], [ "p", "Si comprás Foliomakk sin anuncios, el pago lo procesa Polar (polar.sh), que también te manda la clave y la factura. Foliomakk no ve tus datos de pago. Al activar la clave, y cada vez que abrís Foliomakk, tu navegador envía la clave a Foliomakk para confirmar que sigue vigente, y Foliomakk la consulta con Polar. Polar guarda en qué navegadores activaste la clave, con el nombre del navegador y la fecha. Mientras la clave está activa, la web no carga el código de Google AdSense. Lo que pasa en Polar se rige por su política de privacidad: https://polar.sh/legal/privacy" ], [ "h2", "11. Contacto" ], [ "p", "Si nos escribís desde el formulario de la web o a support@thormakk.dev, guardamos tu mensaje y, si lo dejás, tu correo, solo para leerlo y responderte. Los mensajes del formulario se guardan en Cloudflare y no se publican ni se comparten. Para frenar el spam, el formulario usa una verificación de Cloudflare (Turnstile)." ], [ "h2", "12. Cambios" ], [ "p", "Si cambiamos esta política, actualizamos la fecha de arriba." ] ],
    "terminos-y-condiciones": [ [ "h1", "Términos y condiciones" ], [ "p", "Última actualización: noviembre de 2026" ], [ "p", "Esta página está disponible en varios idiomas por conveniencia. Si hay diferencias entre la versión en inglés y una traducción, vale la versión en inglés." ], [ "h2", "1. Aceptación" ], [ "p", "Al usar Foliomakk aceptás estos términos. Si no estás de acuerdo con alguna parte, no la uses." ], [ "h2", "2. Uso permitido" ], [ "p", "Foliomakk es para trabajar con tus documentos. Está prohibido usarla para actividades ilegales, para alterar documentos con el fin de engañar, o para abrir archivos protegidos sin tener derecho a hacerlo. Quitar una contraseña solo es posible si la conocés, y sos responsable de tener permiso para hacerlo." ], [ "h2", "3. Tus archivos son tu responsabilidad" ], [ "p", "Tus archivos se procesan en tu equipo y nosotros no los vemos. Por eso no podemos recuperar un archivo que perdiste ni un resultado que no descargaste. Revisá siempre el resultado antes de enviarlo o de borrar el original." ], [ "h2", "4. Los tachados son tu responsabilidad de verificar" ], [ "p", '"Tachar datos" quita del archivo lo que marcás y, al terminar, comprueba que no haya quedado adentro. Aun así, sos responsable de revisar el archivo antes de enviarlo. No garantizamos que un tachado alcance para ningún fin legal, regulatorio o probatorio.' ], [ "h2", "5. Las firmas son dibujos" ], [ "p", "Una firma puesta con Foliomakk es una imagen sobre la hoja. No es una firma electrónica en el sentido legal: no lleva certificado, no identifica a quien la puso y no prueba que el documento no se haya cambiado después. Que un destinatario o una institución la acepte es tu responsabilidad. Lo mismo vale para los formularios completados y cualquier texto o marca que agregues." ], [ "h2", "6. Resultados de las conversiones" ], [ "p", 'Convertir, reconocer texto, comprimir o ajustar un documento puede cambiar su aspecto. "Listo para el trámite" comprueba los requisitos que vos indicás, pero no garantiza que quien los pidió acepte el archivo.' ], [ "h2", "7. Publicidad y servicios de terceros" ], [ "p", "La web muestra anuncios de Google AdSense y está alojada en Cloudflare. Esos servicios se rigen por sus propios términos y no están bajo nuestro control." ], [ "h2", "8. Donaciones" ], [ "p", "Donar es voluntario y no es una compra: Foliomakk es gratis, dones o no. Las donaciones con tarjeta las maneja Ko-fi con sus propios términos. Las donaciones en cripto las hacés vos desde tu billetera y no se pueden revertir: una transferencia a una dirección mal escrita o por una red distinta de la indicada no la puede recuperar nadie." ], [ "h2", "9. Foliomakk sin anuncios" ], [ "p", "Foliomakk sin anuncios es un pago único que saca los anuncios durante un año. No cambia nada más: todas las herramientas siguen siendo gratis y sin límites para todos." ], [ "li", "La venta la hace Polar (polar.sh), que actúa como vendedor y emite la factura. La compra se rige también por sus términos para compradores: https://polar.sh/legal/checkout-buyer-terms" ], [ "li", "La clave se puede activar en hasta 3 navegadores a la vez, y se puede liberar uno para activarla en otro." ], [ "li", "No se renueva sola: al cumplirse el año, los anuncios vuelven." ], [ "li", "La clave es de quien la compró. Lo que se haga con ella es responsabilidad de esa persona." ], [ "li", "Dentro de los 14 días de la compra podés pedir la devolución, sin dar motivos, escribiendo a support@thormakk.dev. Se te devuelve lo que recibió Foliomakk por tu compra: lo que pagaste menos la comisión que se quedó el medio de pago. El dinero lo envía Polar, por el mismo medio con el que pagaste. Al devolverse, la clave se desactiva." ], [ "h2", "10. Código abierto" ], [ "p", "El código de la web se publica con la licencia AGPL-3.0. Usarlo en un producto de código cerrado requiere una licencia comercial. La app de escritorio de Foliomakk tiene su propia licencia." ], [ "h2", "11. Sin garantías" ], [ "p", 'Foliomakk se ofrece "tal cual", sin garantías de ningún tipo. No garantizamos que esté libre de errores, que funcione sin interrupciones ni que sirva para un fin en particular.' ], [ "h2", "12. Limitación de responsabilidad" ], [ "p", "En la medida máxima que permita la ley, el desarrollador no es responsable por la pérdida de documentos ni por ningún daño directo, indirecto, incidental, especial o consecuente que surja del uso de Foliomakk o de no poder usarla." ], [ "h2", "13. Cambios" ], [ "p", "Estos términos pueden actualizarse. Seguir usando Foliomakk después de publicada una actualización implica aceptar los nuevos términos." ], [ "h2", "14. Contacto" ], [ "p", "Dudas sobre estos términos: support@thormakk.dev" ] ],
    "codigo-abierto": [ [ "h1", "Código abierto" ], [ "p", "El código de la web de Foliomakk es abierto. Cualquiera puede leerlo y comprobar lo que prometemos: que tus archivos se procesan en tu equipo y no se envían a ningún lado." ], [ "p", "Código: https://github.com/Thormakk/Foliomakk" ], [ "h2", "Licencia AGPL-3.0" ], [ "p", "Podés usar, modificar y publicar el código, gratis, siempre que tu proyecto también sea de código abierto con la misma licencia. Si lo ofrecés como servicio en internet, también tenés que publicar el código, con todos tus cambios." ], [ "h2", "Licencia comercial" ], [ "p", "Si querés usar el código de Foliomakk en un producto cerrado, sin publicar tu código, necesitás una licencia comercial." ], [ "p", "Un solo pago de USD 49 por versión. Incluye para siempre los arreglos de errores y las mejoras de esa versión. Las versiones nuevas con funciones nuevas se podrán ofrecer como actualización por un adicional." ], [ "p", "Para pedirla: support@thormakk.dev" ], [ "p", "La licencia comercial cubre solo el código de Foliomakk. Los programas de otros que usa siguen con su propia licencia." ], [ "h2", "Programas de otros" ], [ "p", "Foliomakk usa programas de código abierto hechos por otros. Cada uno tiene su propia licencia y se usa tal cual, sin cambios:" ], [ "li", "pdf.js, de Mozilla: lee y muestra los PDF. Licencia Apache-2.0." ], [ "li", "pdf-lib: arma y modifica los PDF. Licencia MIT." ], [ "li", "fflate: arma y abre los archivos ZIP. Licencia MIT." ], [ "li", "HarfBuzz: acomoda las letras de escrituras como el árabe o el hindi. Licencia MIT." ], [ "li", "Letras Noto, de Google: licencia SIL Open Font 1.1." ], [ "li", "Tesseract: reconoce el texto de las páginas escaneadas. Licencia Apache-2.0." ], [ "li", "libheif: abre las fotos HEIC del iPhone. Licencia LGPL-3.0." ], [ "li", "UTIF.js: abre las imágenes TIFF. Licencia MIT." ], [ "li", "LibRaw: abre las fotos RAW de cámara. Licencia LGPL-2.1 o CDDL-1.0." ], [ "li", "LibreOffice, en la versión ZetaOffice de allotropia: pasa Word, Excel y PowerPoint a PDF. Licencia MPL-2.0; la parte de Qt que trae adentro, LGPL-3.0." ], [ "p", "El texto completo de cada licencia y dónde está el código de cada programa: Licencias de los programas de otros." ], [ "p", "La app de escritorio de Foliomakk no es de código abierto y tiene su propia licencia." ] ],
    "sin-anuncios": [ [ "h1", "Foliomakk sin anuncios" ], [ "p", "Usá Foliomakk sin anuncios durante un año, con un solo pago." ], [ "p", "Todas las herramientas de Foliomakk son gratis y sin límites, pagues o no. Lo único que cambia es que no se muestran anuncios." ], [ "h2", "Qué incluye" ], [ "li", "Un año sin anuncios en todas las páginas de Foliomakk." ], [ "li", "Una clave que se puede activar en hasta 3 navegadores a la vez, por ejemplo en tu computadora y en la del trabajo." ], [ "li", "Sin suscripción: no se renueva sola. Al cumplirse el año, los anuncios vuelven, salvo que compres otro año." ], [ "p", "Precio: USD 24 por un año." ], [ "h2", "Cómo se usa" ], [ "ol", 'Tocá "Comprar". El pago se hace en Polar, que lo procesa y te manda la factura.' ], [ "ol", "Polar te manda la clave por correo." ], [ "ol", 'Pegala acá abajo y tocá "Activar".' ], [ "widget", "" ], [ "h2", "Preguntas" ], [ "q", "¿Foliomakk ve mis datos de pago?", "No. El pago se hace en Polar. Foliomakk solo recibe la confirmación de que la clave es válida." ], [ "q", "¿Puedo pasar la clave a otra computadora?", "Sí. Si ya la activaste en 3 navegadores, al pegarla en otro ves la lista de los navegadores donde está activa, y podés liberar uno." ], [ "q", "¿Qué pasa si borro los datos del navegador?", "La clave se borra de ese navegador, pero su lugar sigue ocupado hasta que lo liberes. Para liberarlo, pegá la clave en otro navegador y elegilo en la lista." ], [ "q", "¿Se renueva sola?", "No. Al año, los anuncios vuelven, y si querés, comprás otro año." ], [ "q", "¿Puedo pedir la devolución?", "Sí, dentro de los 14 días de la compra, sin dar motivos, escribiendo a support@thormakk.dev. Se te devuelve lo que recibió Foliomakk por tu compra: lo que pagaste menos la comisión que se quedó el medio de pago. El dinero lo envía Polar, por el mismo medio con el que pagaste. Al devolverse, la clave se desactiva." ] ]
  },
  grupos: [ [ "Convertir", [ "convertir-a-pdf", "pdf-a-word", "pdf-a-excel", "pdf-a-powerpoint", "pdf-a-jpg", "extraer-imagenes", "pdf-a-texto", "reconocer-texto-ocr", "preparar-para-la-ia" ] ], [ "Organizar", [ "unir-a-pdf", "dividir-en-pdf", "ordenar-paginas", "intercalar-paginas", "borrar-paginas", "extraer-paginas", "imprimir-paginas", "rotar", "ajustar-a-la-hoja", "recortar" ] ], [ "Editar", [ "editar-pdf", "firmar", "rellenar-formulario", "crear-formularios", "numerar-paginas", "marca-de-agua", "colores", "marcadores-e-indice", "adjuntos", "enderezar-escaneos" ] ], [ "Proteger y revisar", [ "poner-contrasena", "quitar-contrasena", "tachar-datos", "radiografia", "aplanar-y-limpiar", "comparar-pdf" ] ], [ "Reducir y reparar", [ "comprimir-a-pdf", "reparar-pdf" ] ], [ "Trámites", [ "listo-para-el-tramite", "pdf-a-pdfa", "documento-de-identidad-en-una-hoja" ] ] ]
};