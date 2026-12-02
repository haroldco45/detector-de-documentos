# Detector de Documentos

App (PWA) de **Vibras Positivas HM** para revisar si una cédula, tarjeta de identidad, pasaporte, cédula de extranjería, diploma, acta de grado, tarjeta profesional, licencia, libreta militar, certificado laboral o certificado con código es auténtico, y para enviar un **derecho de petición** a todas las entidades a la vez si sale sospechoso.

## Qué hace
1. **Foto y datos**: toma la foto con la cámara o súbela, y copia los datos del documento.
2. **Revisión en el celular** (nada se sube a internet):
   - Dígitos de control de la franja del pasaporte (norma OACI 9303).
   - Lectura de QR y código de barras, y comparación con el número escrito.
   - Metadatos de la foto: detecta si fue guardada con Photoshop, Canva, PicsArt, etc.
   - Reglas de fechas y números (cédula expedida a menor de 18, fechas futuras, números en secuencia…).
   - Lista de señales visuales por tipo de documento.
3. **Cotejo oficial guiado**: Registraduría, Policía, Procuraduría, Cancillería, Migración, SNIES, COPNIA, ReTHUS, Junta Central de Contadores, SIRNA, CPNAA, RUNT, Libreta Militar, RUES. La app copia los datos, abre el portal y la persona marca el resultado.
4. **Semáforo**: verde, amarillo o rojo.
5. **Derecho de petición** (Art. 23 C.P., Ley 1755 de 2015) a la entidad emisora, Fiscalía, MinEducación y Procuraduría (si es servidor público), con envío a todas por correo de una vez, compartir con la foto, copiar o guardar PDF.

Ninguna entidad colombiana permite que una app privada consulte sus bases de datos de forma automática; por eso el cotejo es guiado.

## Fotos reales
Sube tres fotos a la carpeta `img/` con estos nombres y aparecen solas en la portada:
`img/hero-1.jpg`, `img/hero-2.jpg`, `img/hero-3.jpg`.
Para la vista previa al compartir el enlace, reemplaza `og-image.jpg` (1200 × 630) por una foto real.

## Archivos
`index.html` · `styles.css` · `app.js` · `docs.js` (documentos, portales y entidades) · `checks.js` (controles locales) · `i18n.js` (español / inglés) · `vendor/jsQR.js` · `sw.js` · `manifest.webmanifest`
