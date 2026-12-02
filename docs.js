/* Detector de Documentos — catálogo de documentos, portales oficiales y entidades.
   Vibras Positivas HM. Revisado: 2 dic 2026 (enlaces de la Registraduría actualizados).
   Nota: ninguna entidad colombiana ofrece una API pública para cotejar documentos de terceros.
   La app hace controles locales y guía la consulta en el portal oficial de cada entidad. */

const ENTIDADES = {
  registraduria: {
    nombre: 'Registraduría Nacional del Estado Civil',
    canal: 'form', url: 'https://www.registraduria.gov.co/',
    rol: { es: 'Expide la cédula y la tarjeta de identidad', en: 'Issues ID cards' }
  },
  cancilleria: {
    nombre: 'Ministerio de Relaciones Exteriores — Cancillería',
    canal: 'email', email: 'contactenos@cancilleria.gov.co',
    rol: { es: 'Expide el pasaporte colombiano', en: 'Issues Colombian passports' }
  },
  migracion: {
    nombre: 'Migración Colombia',
    canal: 'form', url: 'https://www.migracioncolombia.gov.co/',
    rol: { es: 'Expide cédula de extranjería y PPT', en: 'Issues foreigner IDs and PPT' }
  },
  mineducacion: {
    nombre: 'Ministerio de Educación Nacional',
    canal: 'email', email: 'atencionalciudadano@mineducacion.gov.co',
    rol: { es: 'Vigila a las instituciones y legaliza títulos', en: 'Oversees institutions, legalizes degrees' }
  },
  fiscalia: {
    nombre: 'Fiscalía General de la Nación',
    canal: 'email', email: 'ges.documentalpqrs@fiscalia.gov.co',
    rol: { es: 'Investiga la falsedad en documentos', en: 'Investigates document forgery' }
  },
  procuraduria: {
    nombre: 'Procuraduría General de la Nación',
    canal: 'email', email: 'quejas@procuraduria.gov.co',
    rol: { es: 'Control disciplinario de servidores públicos', en: 'Disciplinary control of public servants' }
  },
  copnia: {
    nombre: 'Consejo Profesional Nacional de Ingeniería — COPNIA',
    canal: 'email', email: 'contactenos@copnia.gov.co',
    rol: { es: 'Registro profesional de ingenieros y afines', en: 'Engineers registry' }
  },
  minsalud: {
    nombre: 'Ministerio de Salud y Protección Social (ReTHUS)',
    canal: 'form', url: 'https://www.minsalud.gov.co/',
    rol: { es: 'Registro del talento humano en salud', en: 'Health workforce registry' }
  },
  emisor: {
    nombre: '', canal: 'email', email: '', editable: true,
    rol: { es: 'Quien expidió el documento (universidad, colegio, consejo, empresa)', en: 'Whoever issued the document' }
  }
};

const PORTALES = {
  vigencia: { nombre: 'Registraduría — Certificado de vigencia de la cédula', url: 'https://www.registraduria.gov.co/', buscar: 'certificado de vigencia de la cédula Registraduría',
    ruta: { es: 'En la página de la Registraduría toca Cédulas → Certificado de vigencia. Si no lo ves, usa Buscar enlace actual', en: 'On the Registraduría site tap Cédulas → Certificado de vigencia, or use Find current link' },
    pide: { es: 'Número de cédula y fecha de expedición', en: 'ID number and issue date' },
    mira: { es: 'Que diga VIGENTE y que el lugar y la fecha de expedición coincidan con el documento', en: 'It must say VIGENTE and the issue place/date must match' } },
  estadoDoc: { nombre: 'Registraduría — Estado del documento', url: 'https://www.registraduria.gov.co/', buscar: 'consultar estado documento tarjeta de identidad Registraduría',
    ruta: { es: 'En registraduria.gov.co entra a Cédulas / Tarjeta de identidad → Consulta estado del documento', en: 'On registraduria.gov.co go to Cédulas → document status' },
    pide: { es: 'Número del documento', en: 'Document number' },
    mira: { es: 'Que el documento exista y su estado', en: 'That the document exists and its status' } },
  policia: { nombre: 'Policía Nacional — Antecedentes judiciales', url: 'https://antecedentes.policia.gov.co:7005/WebJudicial/',
    pide: { es: 'Tipo y número de documento', en: 'Document type and number' },
    mira: { es: 'El NOMBRE que devuelve debe ser el mismo del documento que te mostraron', en: 'The NAME returned must match the document shown' } },
  procuraduriaAnt: { nombre: 'Procuraduría — Certificado de antecedentes', url: 'https://www.procuraduria.gov.co/',
    pide: { es: 'Tipo y número de documento', en: 'Document type and number' },
    mira: { es: 'Nombre asociado al número y si tiene sanciones o inhabilidades', en: 'Name linked to the number and sanctions' } },
  cancilleria: { nombre: 'Cancillería — Pasaportes', url: 'https://www.cancilleria.gov.co/tramites_servicios/pasaportes',
    pide: { es: 'Número de pasaporte (por PQRS o correo)', en: 'Passport number (via request)' },
    mira: { es: 'Confirmación escrita de que el pasaporte fue expedido a esa persona', en: 'Written confirmation it was issued to that person' } },
  migracion: { nombre: 'Migración Colombia', url: 'https://www.migracioncolombia.gov.co/',
    pide: { es: 'Número del documento de extranjero o PPT', en: 'Foreigner ID or PPT number' },
    mira: { es: 'Que el documento aparezca y esté vigente', en: 'That it exists and is valid' } },
  snies: { nombre: 'MinEducación — SNIES (instituciones y programas)', url: 'https://snies.mineducacion.gov.co/',
    pide: { es: 'Nombre de la institución y del programa', en: 'Institution and program name' },
    mira: { es: 'Que la institución y el programa existan con registro calificado en la fecha del grado. Ojo: el SNIES NO certifica títulos de personas; eso lo hace la institución', en: 'That institution and program existed with accreditation. SNIES does NOT certify individual degrees' } },
  ies: { nombre: 'Secretaría General / Registro Académico de la institución', url: '',
    pide: { es: 'Nombre, cédula, programa, fecha de grado, número de diploma, acta y folio', en: 'Name, ID, program, date, diploma, record and folio numbers' },
    mira: { es: 'Certificación escrita de que el título fue otorgado. Es la única fuente válida según MinEducación', en: 'Written certification. The only valid source per the Ministry' } },
  colegio: { nombre: 'Colegio o Secretaría de Educación certificada', url: '',
    pide: { es: 'Nombre, documento, año de grado, número de acta y folio', en: 'Name, ID, year, record and folio' },
    mira: { es: 'Que el acta de grado exista en el libro de registro', en: 'That the record exists in the registry book' } },
  copnia: { nombre: 'COPNIA — Registro profesional', url: 'https://www.copnia.gov.co/',
    pide: { es: 'Número de cédula o matrícula', en: 'ID or license number' },
    mira: { es: 'Que la matrícula exista, a nombre de esa persona y vigente', en: 'License exists, same name, valid' } },
  rethus: { nombre: 'ReTHUS — SISPRO (profesionales de la salud)', url: 'https://web.sispro.gov.co/',
    pide: { es: 'Número de documento o nombre', en: 'ID number or name' },
    mira: { es: 'Profesión, institución y estado del registro', en: 'Profession, institution and status' } },
  jcc: { nombre: 'Junta Central de Contadores', url: 'https://www.jcc.gov.co/',
    pide: { es: 'Número de tarjeta profesional o cédula', en: 'License or ID number' },
    mira: { es: 'Que la tarjeta exista y esté vigente', en: 'License exists and is valid' } },
  sirna: { nombre: 'Rama Judicial — Registro Nacional de Abogados (SIRNA)', url: 'https://sirna.ramajudicial.gov.co/',
    pide: { es: 'Número de cédula o de tarjeta profesional', en: 'ID or license number' },
    mira: { es: 'Que la tarjeta esté vigente y sin sanciones', en: 'License valid and without sanctions' } },
  cpnaa: { nombre: 'CPNAA — Arquitectos', url: 'https://cpnaa.gov.co/',
    pide: { es: 'Número de cédula o matrícula', en: 'ID or license number' },
    mira: { es: 'Matrícula vigente a nombre de esa persona', en: 'Valid license, same name' } },
  runt: { nombre: 'RUNT — Licencias de conducción', url: 'https://www.runt.gov.co/',
    pide: { es: 'Tipo y número de documento', en: 'Document type and number' },
    mira: { es: 'Que la licencia, categorías y vigencia coincidan', en: 'License, categories and validity match' } },
  libreta: { nombre: 'Ejército — Libreta militar', url: 'https://www.libretamilitar.mil.co/',
    pide: { es: 'Número de cédula', en: 'ID number' },
    mira: { es: 'Situación militar definida y número de libreta', en: 'Military status and booklet number' } },
  rues: { nombre: 'RUES — Registro Único Empresarial', url: 'https://www.rues.org.co/',
    pide: { es: 'NIT o nombre de la empresa', en: 'Company tax ID or name' },
    mira: { es: 'Que la empresa exista, esté activa y quién es su representante legal', en: 'Company exists, is active, legal representative' } },
  empresa: { nombre: 'Llamada o correo a la empresa (teléfono del RUES, no el del certificado)', url: '',
    pide: { es: 'Nombre, cédula, cargo, fechas', en: 'Name, ID, position, dates' },
    mira: { es: 'Que talento humano confirme por escrito el vínculo', en: 'HR confirms in writing' } },
  codigo: { nombre: 'Página del emisor con el código de verificación del certificado', url: '',
    pide: { es: 'Código de verificación impreso en el certificado', en: 'Verification code printed on it' },
    mira: { es: 'Que el certificado que sale sea idéntico al que te mostraron', en: 'The certificate shown must be identical' } }
};

const F = (id, es, en, type = 'text', extra = {}) => ({ id, es, en, type, ...extra });
const BASE_PERSONA = [
  F('nombres', 'Nombres', 'First names'),
  F('apellidos', 'Apellidos', 'Last names'),
  F('numero', 'Número del documento', 'Document number', 'text', { inputmode: 'numeric' })
];

const DOCUMENTOS = [
  { id: 'cedula', es: 'Cédula de ciudadanía', en: 'Citizen ID card', tono: 'amber',
    sub: { es: 'Amarilla con hologramas o digital', en: 'Yellow or digital' },
    campos: [...BASE_PERSONA, F('nacimiento', 'Fecha de nacimiento', 'Date of birth', 'date'),
      F('expedicion', 'Fecha de expedición', 'Issue date', 'date'), F('lugar', 'Lugar de expedición', 'Issue place')],
    portales: ['vigencia', 'policia', 'procuraduriaAnt'], entidades: ['registraduria', 'fiscalia'],
    senales: { es: ['Holograma que no cambia al inclinarla', 'Letra o foto pegada, bordes levantados', 'El número no coincide con el del código de barras (amarilla) o del QR (digital)', 'Fecha de expedición antes de cumplir 18 años', 'Huella borrosa o impresa encima'],
      en: ['Hologram does not shift when tilted', 'Glued photo or text', 'Number differs from barcode/QR', 'Issued before age 18', 'Blurry or overprinted fingerprint'] } },
  { id: 'ti', es: 'Tarjeta de identidad', en: 'Minor ID card', tono: 'teal',
    sub: { es: 'Menores de edad', en: 'Under 18' },
    campos: [...BASE_PERSONA, F('nacimiento', 'Fecha de nacimiento', 'Date of birth', 'date'), F('expedicion', 'Fecha de expedición', 'Issue date', 'date')],
    portales: ['estadoDoc'], entidades: ['registraduria', 'fiscalia'],
    senales: { es: ['El titular ya tiene más de 18 años', 'Número de NUIP que no corresponde a la fecha', 'Fotocopia a color presentada como original'], en: ['Holder already over 18', 'NUIP inconsistent', 'Color photocopy shown as original'] } },
  { id: 'pasaporte', es: 'Pasaporte', en: 'Passport', tono: 'navy',
    sub: { es: 'Con zona de lectura mecánica', en: 'Machine readable' },
    campos: [...BASE_PERSONA, F('nacimiento', 'Fecha de nacimiento', 'Date of birth', 'date'), F('vence', 'Fecha de vencimiento', 'Expiry date', 'date'),
      F('mrz1', 'Línea 1 de la franja de abajo (P<COL...)', 'Bottom strip line 1 (P<COL...)', 'mrz'), F('mrz2', 'Línea 2 de la franja de abajo', 'Bottom strip line 2', 'mrz')],
    portales: ['cancilleria', 'policia'], entidades: ['cancilleria', 'fiscalia'],
    senales: { es: ['Los dígitos de control de la franja no cuadran', 'Datos de la franja distintos a los de la página', 'Página de datos laminada a mano o con burbujas', 'Foto sin la marca de seguridad encima'], en: ['MRZ check digits fail', 'MRZ differs from data page', 'Hand-laminated data page', 'Photo without security overlay'] } },
  { id: 'extranjeria', es: 'Cédula de extranjería / PPT', en: 'Foreigner ID / PPT', tono: 'violet',
    sub: { es: 'Migración Colombia', en: 'Migration office' },
    campos: [...BASE_PERSONA, F('vence', 'Fecha de vencimiento', 'Expiry date', 'date')],
    portales: ['migracion'], entidades: ['migracion', 'fiscalia'],
    senales: { es: ['Documento vencido', 'Formato distinto al oficial vigente', 'QR que no abre una página de Migración'], en: ['Expired', 'Wrong format', 'QR does not open a Migration page'] } },
  { id: 'diploma', es: 'Diploma universitario', en: 'University diploma', tono: 'rose',
    sub: { es: 'Técnico, tecnólogo, pregrado, posgrado', en: 'Any higher-ed degree' },
    campos: [...BASE_PERSONA, F('institucion', 'Institución que lo expidió', 'Issuing institution'), F('programa', 'Título / programa', 'Degree / program'),
      F('fechaGrado', 'Fecha de grado', 'Graduation date', 'date'), F('diploma', 'Número de diploma', 'Diploma number'), F('libro', 'Libro / folio / acta', 'Book / folio / record')],
    portales: ['snies', 'ies'], entidades: ['emisor', 'mineducacion', 'fiscalia'],
    senales: { es: ['Programa que no existía con registro calificado en esa fecha', 'Firmas de rector o secretario que ya no estaban en el cargo', 'Sin número de diploma, libro o folio', 'Papel común sin marca de agua ni relieve', 'Institución que no aparece en el SNIES'], en: ['Program not accredited at that date', 'Signatures of officials not in office', 'No diploma/book/folio number', 'Plain paper, no watermark', 'Institution not in SNIES'] } },
  { id: 'acta', es: 'Acta de grado', en: 'Graduation record', tono: 'rose',
    sub: { es: 'Universidad o colegio', en: 'University or school' },
    campos: [...BASE_PERSONA, F('institucion', 'Institución', 'Institution'), F('programa', 'Título / programa', 'Degree / program'),
      F('fechaGrado', 'Fecha de grado', 'Graduation date', 'date'), F('libro', 'Número de acta, libro y folio', 'Record, book and folio')],
    portales: ['snies', 'ies'], entidades: ['emisor', 'mineducacion', 'fiscalia'],
    senales: { es: ['Número de acta repetido o fuera de secuencia', 'Fecha de grado en domingo o festivo sin ceremonia', 'Distinta tipografía en el nombre del graduado'], en: ['Repeated record number', 'Odd graduation date', 'Different font in the name'] } },
  { id: 'bachiller', es: 'Diploma de bachiller', en: 'High-school diploma', tono: 'green',
    sub: { es: 'Colegio oficial o privado', en: 'Public or private school' },
    campos: [...BASE_PERSONA, F('institucion', 'Colegio', 'School'), F('municipio', 'Municipio', 'Town'), F('fechaGrado', 'Año / fecha de grado', 'Graduation date', 'date'), F('libro', 'Acta, libro y folio', 'Record, book, folio')],
    portales: ['colegio'], entidades: ['emisor', 'fiscalia'],
    senales: { es: ['Colegio cerrado o sin licencia en ese año', 'Sello del colegio pixelado', 'Firmas idénticas en distintos diplomas'], en: ['School closed or unlicensed', 'Pixelated seal', 'Identical signatures across diplomas'] } },
  { id: 'tarjeta', es: 'Tarjeta o matrícula profesional', en: 'Professional license', tono: 'blue',
    sub: { es: 'Ingenieros, salud, contadores, abogados, arquitectos', en: 'Engineers, health, accountants, lawyers, architects' },
    campos: [...BASE_PERSONA, F('consejo', 'Consejo o registro', 'Licensing body', 'select', { opciones: [['copnia', 'COPNIA — Ingenierías'], ['rethus', 'ReTHUS — Salud'], ['jcc', 'Junta Central de Contadores'], ['sirna', 'Abogados (Rama Judicial)'], ['cpnaa', 'CPNAA — Arquitectos'], ['otro', 'Otro consejo']] }),
      F('matricula', 'Número de tarjeta o matrícula', 'License number'), F('profesion', 'Profesión', 'Profession')],
    portales: ['@consejo'], entidades: ['@consejo', 'fiscalia'],
    senales: { es: ['No aparece en el registro del consejo', 'Aparece pero con otra profesión', 'Tarjeta física de un consejo que ya solo expide digital'], en: ['Not in the registry', 'Different profession', 'Physical card from a digital-only body'] } },
  { id: 'licencia', es: 'Licencia de conducción', en: 'Driver license', tono: 'teal',
    sub: { es: 'Verificable en el RUNT', en: 'Checked in RUNT' },
    campos: [...BASE_PERSONA, F('categoria', 'Categorías', 'Categories'), F('vence', 'Vence', 'Expiry', 'date')],
    portales: ['runt'], entidades: ['fiscalia'],
    senales: { es: ['No aparece en el RUNT', 'Categoría distinta a la del RUNT'], en: ['Not in RUNT', 'Different category'] } },
  { id: 'libreta', es: 'Libreta militar', en: 'Military card', tono: 'green',
    sub: { es: 'Situación militar', en: 'Military status' },
    campos: [...BASE_PERSONA, F('libretaNum', 'Número de libreta', 'Card number')],
    portales: ['libreta'], entidades: ['fiscalia'],
    senales: { es: ['No coincide con la consulta en línea'], en: ['Does not match online check'] } },
  { id: 'laboral', es: 'Certificado laboral', en: 'Employment letter', tono: 'amber',
    sub: { es: 'Experiencia y cargos', en: 'Experience and positions' },
    campos: [...BASE_PERSONA, F('empresa', 'Empresa', 'Company'), F('nit', 'NIT', 'Tax ID'), F('cargo', 'Cargo', 'Position'), F('desde', 'Desde', 'From', 'date'), F('hasta', 'Hasta', 'To', 'date'), F('firma', 'Quién firma', 'Signed by')],
    portales: ['rues', 'empresa'], entidades: ['emisor', 'fiscalia'],
    senales: { es: ['La empresa no existía en esas fechas (RUES)', 'El teléfono del certificado es un celular personal', 'Firma de alguien que no trabaja allí', 'Correo de Gmail en vez del dominio de la empresa'], en: ['Company did not exist then', 'Phone is a personal mobile', 'Signed by a non-employee', 'Gmail instead of company domain'] } },
  { id: 'certificado', es: 'Certificado con código', en: 'Certificate with code', tono: 'violet',
    sub: { es: 'Antecedentes, cursos, SENA, notarías', en: 'Background, courses, notaries' },
    campos: [...BASE_PERSONA, F('emisorNombre', 'Entidad que lo expide', 'Issuer'), F('codigo', 'Código de verificación', 'Verification code'), F('fechaCert', 'Fecha del certificado', 'Certificate date', 'date')],
    portales: ['codigo'], entidades: ['emisor', 'fiscalia'],
    senales: { es: ['El código no abre el mismo certificado', 'Fecha del certificado posterior a la consulta'], en: ['Code does not open the same certificate', 'Future date'] } }
];

const CONSEJOS = {
  copnia: { portal: 'copnia', entidad: 'copnia' },
  rethus: { portal: 'rethus', entidad: 'minsalud' },
  jcc: { portal: 'jcc', entidad: 'emisor' },
  sirna: { portal: 'sirna', entidad: 'emisor' },
  cpnaa: { portal: 'cpnaa', entidad: 'emisor' },
  otro: { portal: 'codigo', entidad: 'emisor' }
};
