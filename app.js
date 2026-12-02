/* Detector de Documentos — Vibras Positivas HM */
(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (_) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} } };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const S = {
    lang: store.get('dd_lang', 'es'),
    doc: null, data: {}, fotos: [], publico: false, contexto: '',
    local: [], senales: new Set(), oficial: {}, extra: [],
    yo: store.get('dd_yo', {}), emisor: { nombre: '', email: '' }, quitar: new Set()
  };
  const t = (k, v) => ((T[S.lang][k] ?? T.es[k] ?? k) + '').replace('{v}', v ?? '');
  const L = o => o ? (o[S.lang] ?? o.es) : '';

  // ---------- idioma ----------
  function aplicarIdioma() {
    document.documentElement.lang = S.lang;
    $$('[data-i18n]').forEach(el => el.textContent = t(el.dataset.i18n));
    $$('[data-i18n-ph]').forEach(el => el.placeholder = t(el.dataset.i18nPh));
    $$('.lang button').forEach(b => b.classList.toggle('on', b.dataset.l === S.lang));
    $('#statDocs').textContent = DOCUMENTOS.length;
    $('#statPortales').textContent = Object.keys(PORTALES).filter(k => PORTALES[k].url).length;
    pintarTipos(); pintarGuia(); pintarHistorial();
    if (S.doc) { pintarCampos(); if (!$('#s3').hidden) { pintarLocal(); pintarOficial(); } if (!$('#s5').hidden) veredicto(); if (!$('#s6').hidden) pintarPeticion(); }
  }
  $$('.lang button').forEach(b => b.onclick = () => { S.lang = b.dataset.l; store.set('dd_lang', S.lang); aplicarIdioma(); });

  // ---------- navegación ----------
  function mostrar(id) {
    const order = ['s1', 's2', 's3', 's5', 's6'];
    const i = order.indexOf(id);
    order.forEach((s, j) => { const el = $('#' + s); if (el) el.hidden = j > i; });
    $('#s4').hidden = $('#s3').hidden;
    $$('.stepper i').forEach((d, j) => d.classList.toggle('on', j <= Math.max(i, 0)));
    $('#' + id).scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  $('#btnStart').onclick = () => mostrar('s1');
  $('#btnGuia').onclick = () => $('#guia').scrollIntoView({ behavior: 'smooth' });

  // ---------- paso 1 ----------
  function pintarTipos() {
    $('#tipos').innerHTML = DOCUMENTOS.map((d, i) => `
      <button class="tipo t-${d.tono}${S.doc?.id === d.id ? ' sel' : ''}" data-id="${d.id}" style="--d:${i * 40}ms">
        <span class="num">${String(i + 1).padStart(2, '0')}</span>
        <b>${esc(L(d))}</b><small>${esc(L(d.sub))}</small>
      </button>`).join('');
    $$('.tipo').forEach(b => b.onclick = () => {
      S.doc = DOCUMENTOS.find(d => d.id === b.dataset.id);
      S.data = {}; S.senales.clear(); S.oficial = {};
      pintarTipos(); pintarCampos(); mostrar('s2');
    });
  }

  // ---------- paso 2 ----------
  function pintarCampos() {
    const d = S.doc;
    $('#docNombre').textContent = L(d);
    $('#campos').innerHTML = d.campos.map(c => {
      const lab = S.lang === 'en' ? c.en : c.es, v = esc(S.data[c.id] || '');
      if (c.type === 'select') return `<label class="${c.id}"><span>${esc(lab)}</span><select data-f="${c.id}">${c.opciones.map(([k, n]) => `<option value="${k}"${S.data[c.id] === k ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`;
      if (c.type === 'mrz') return `<label class="full"><span>${esc(lab)}</span><input data-f="${c.id}" class="mono" maxlength="48" autocapitalize="characters" spellcheck="false" value="${v}" placeholder="${c.id === 'mrz1' ? 'P<COLAPELLIDO<<NOMBRE<<<<<<<<<<<<<<<<<<<<<<<' : 'AB1234567<4COL8501012M3001018<<<<<<<<<<<<<<02'}"></label>`;
      return `<label><span>${esc(lab)}</span><input data-f="${c.id}" type="${c.type}" ${c.inputmode ? `inputmode="${c.inputmode}"` : ''} value="${v}"></label>`;
    }).join('');
    $$('#campos [data-f]').forEach(el => {
      if (el.tagName === 'SELECT' && !S.data[el.dataset.f]) S.data[el.dataset.f] = el.value;
      el.oninput = el.onchange = () => { S.data[el.dataset.f] = el.value; };
    });
  }

  const fileIn = $('#foto');
  $('#btnFoto').onclick = () => fileIn.click();
  $('#btnReverso').onclick = () => fileIn.click();
  fileIn.onchange = async () => {
    for (const f of fileIn.files) {
      const buf = await f.arrayBuffer(), url = URL.createObjectURL(f);
      const img = new Image(); img.src = url; await img.decode().catch(() => {});
      S.fotos.push({ file: f, buf, url, img });
    }
    fileIn.value = ''; pintarFotos();
  };
  function pintarFotos() {
    $('#fotos').innerHTML = S.fotos.map((f, i) => `<figure class="foto"><img src="${f.url}" alt=""><div class="scan"></div><button data-i="${i}" aria-label="x">×</button></figure>`).join('');
    $$('#fotos button').forEach(b => b.onclick = () => { URL.revokeObjectURL(S.fotos[+b.dataset.i].url); S.fotos.splice(+b.dataset.i, 1); pintarFotos(); });
    $('#btnReverso').hidden = !S.fotos.length;
    $('#hero').classList.toggle('con-foto', !!S.fotos.length);
  }

  $('#btnAnalizar').onclick = async () => {
    S.publico = $('#publico').checked; S.contexto = $('#contexto').value.trim();
    if (!S.data.numero && !S.data.nombres && !S.data.apellidos && !S.data.mrz2 && !S.fotos.length) { toast(t('faltan')); return; }
    $('#btnAnalizar').classList.add('cargando');
    await analizar();
    $('#btnAnalizar').classList.remove('cargando');
    pintarLocal(); pintarOficial(); mostrar('s3');
  };

  // ---------- paso 3: análisis local ----------
  async function analizar() {
    const d = S.doc, out = [];
    if (d.id === 'pasaporte') {
      const m = Checks.mrz(S.data.mrz1, S.data.mrz2);
      out.push(...m.out);
      if (m.data) {
        for (const k of ['numero', 'nacimiento', 'vence']) {
          const a = (S.data[k] || '').replace(/[\s-]/g, '').toUpperCase(), b = (m.data[k] || '').replace(/[\s-]/g, '').toUpperCase();
          if (a && b && a !== b) out.push({ s: 'bad', k: 'mrzDiff', v: `${m.data[k]}` });
        }
        const ap = (S.data.apellidos || '').toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Z ]/g, '').trim();
        if (ap && m.data.apellidos && !m.data.apellidos.startsWith(ap.split(' ')[0])) out.push({ s: 'bad', k: 'mrzDiff', v: m.data.apellidos });
        ['numero', 'apellidos', 'nombres', 'nacimiento', 'vence'].forEach(k => { if (!S.data[k] && m.data[k]) S.data[k] = m.data[k]; });
      }
    }
    out.push(...Checks.datos(d.id, S.data));
    for (const f of S.fotos) {
      const x = Checks.exif(f.buf);
      if (x.formato === 'no-jpeg') out.push({ s: 'info', k: 'exifPdf' });
      else if (x.software && Checks.EDITORES.test(x.software)) out.push({ s: 'bad', k: 'exifEditor', v: x.software });
      else if (x.marca || x.modelo) out.push({ s: 'ok', k: 'exifCam', v: `${x.marca || ''} ${x.modelo || ''}${x.fechaOriginal ? ' · ' + x.fechaOriginal : ''}`.trim() });
      else out.push({ s: 'info', k: 'exifNada' });
      if (f.img.naturalWidth) {
        const cods = await Checks.codigos(f.img);
        if (!cods.length && ['cedula', 'pasaporte', 'extranjeria', 'certificado', 'diploma'].includes(d.id)) out.push({ s: 'info', k: 'codNinguno' });
        for (const c of cods) {
          out.push({ s: 'info', k: 'codLeido', v: c.tipo.replace('_', ' ').toUpperCase(), extra: c.texto.slice(0, 180) });
          const n = (S.data.numero || '').replace(/\D/g, '');
          if (n.length >= 5) out.push(c.texto.replace(/\D/g, '').includes(n) ? { s: 'ok', k: 'codCoincide' } : { s: 'bad', k: 'codNoCoincide' });
          const u = c.texto.match(/https?:\/\/[^\s]+/i);
          if (u) { let host = ''; try { host = new URL(u[0]).hostname; } catch (_) {}
            out.push(/\.gov\.co$|\.edu\.co$|\.mil\.co$/.test(host) ? { s: 'ok', k: 'codUrl', v: host, url: u[0] } : { s: 'warn', k: 'codUrlRaro', v: host || u[0], url: u[0] }); }
        }
      }
    }
    S.local = out;
  }

  function pintarLocal() {
    const items = S.local.map(r => `<li class="r-${r.s}"><em>${r.s === 'info' ? 'i' : t(r.s)}</em><div>${esc(t(r.k, r.v))}${r.extra ? `<code>${esc(r.extra)}</code>` : ''}${r.url ? ` <a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.url.slice(0, 60))}</a>` : ''}</div></li>`).join('');
    $('#local').innerHTML = (S.fotos.length ? '' : `<li class="r-info"><em>i</em><div>${t('fotoNo')}</div></li>`) + items;
    $('#senalesT').textContent = t('explicaChecks');
    $('#senales').innerHTML = L(S.doc.senales).map((s, i) => `<label class="chip${S.senales.has(i) ? ' on' : ''}"><input type="checkbox" data-i="${i}"${S.senales.has(i) ? ' checked' : ''}>${esc(s)}</label>`).join('');
    $$('#senales input').forEach(c => c.onchange = () => { c.checked ? S.senales.add(+c.dataset.i) : S.senales.delete(+c.dataset.i); c.parentElement.classList.toggle('on', c.checked); });
  }

  // ---------- paso 4: portales oficiales ----------
  const consejo = () => CONSEJOS[S.data.consejo || 'copnia'];
  const portalesDoc = () => S.doc.portales.map(p => p === '@consejo' ? consejo().portal : p);
  const entidadesDoc = () => {
    const e = S.doc.entidades.map(x => x === '@consejo' ? consejo().entidad : x);
    if (S.publico) e.push('procuraduria');
    return [...new Set(e)];
  };
  const resumenDatos = () => S.doc.campos.filter(c => c.type !== 'mrz' && c.type !== 'select' && S.data[c.id]).map(c => `${S.lang === 'en' ? c.en : c.es}: ${S.data[c.id]}`).join('\n');

  function pintarOficial() {
    $('#oficial').innerHTML = portalesDoc().map((k, i) => {
      const p = PORTALES[k], r = S.oficial[k] || 'pend';
      return `<article class="portal" style="--d:${i * 60}ms">
        <header><span class="n">${i + 1}</span><h4>${esc(p.nombre)}</h4></header>
        <p><b>${t('pide')}:</b> ${esc(L(p.pide))}</p><p><b>${t('mira')}:</b> ${esc(L(p.mira))}</p>${p.ruta ? `<p class="ruta">${esc(L(p.ruta))}</p>` : ''}
        <div class="acc"><button class="ghost" data-copy="${k}">${t('copiar')}</button>${p.url ? `<a class="btn" href="${p.url}" target="_blank" rel="noopener noreferrer">${t('abrir')}</a>` : ''}<a class="btn ghost" href="https://www.google.com/search?q=${encodeURIComponent(p.buscar || p.nombre)}" target="_blank" rel="noopener noreferrer">${S.lang === 'en' ? 'Find current link' : 'Buscar enlace actual'}</a></div>
        <div class="res" data-k="${k}">${[['ok', 'rCoincide'], ['bad', 'rNo'], ['miss', 'rNoAparece'], ['pend', 'rPend']].map(([v, l]) => `<button class="${r === v ? 'on ' : ''}v-${v}" data-v="${v}">${t(l)}</button>`).join('')}</div>
      </article>`;
    }).join('');
    $$('[data-copy]').forEach(b => b.onclick = () => copiar(resumenDatos(), b));
    $$('.res button').forEach(b => b.onclick = () => { S.oficial[b.parentElement.dataset.k] = b.dataset.v; pintarOficial(); });
  }
  $('#btnVer').onclick = () => { veredicto(); mostrar('s5'); };

  // ---------- paso 5: veredicto ----------
  function puntaje() {
    let rojo = 0, amar = 0;
    S.local.forEach(r => { if (r.s === 'bad') rojo++; if (r.s === 'warn') amar++; });
    rojo += S.senales.size >= 2 ? 1 : 0; amar += S.senales.size === 1 ? 1 : 0;
    const of = Object.values(S.oficial);
    rojo += of.filter(v => v === 'bad').length; amar += of.filter(v => v === 'miss').length;
    const consultados = of.filter(v => v !== 'pend').length;
    const nivel = rojo ? 'rojo' : (amar || !consultados) ? 'amarillo' : 'verde';
    return { nivel, rojo, amar, consultados };
  }
  function veredicto() {
    const p = puntaje(), V = { verde: ['vVerde', 'vVerdeT'], amarillo: ['vAmarillo', 'vAmarilloT'], rojo: ['vRojo', 'vRojoT'] }[p.nivel];
    $('#veredicto').className = 'veredicto ' + p.nivel;
    $('#veredicto').innerHTML = `<div class="luz"><i></i><i></i><i></i></div><div><h3>${t(V[0])}</h3><p>${t(V[1])}</p>
      <dl><div><dt>${p.rojo}</dt><dd>${t('bad')}</dd></div><div><dt>${p.amar}</dt><dd>${t('warn')}</dd></div><div><dt>${p.consultados}/${portalesDoc().length}</dt><dd>${S.lang === 'en' ? 'portals' : 'portales'}</dd></div></dl></div>`;
    $('#btnPeticion').hidden = p.nivel === 'verde';
  }
  $('#btnPeticion').onclick = () => { pintarPeticion(); mostrar('s6'); };
  $('#btnGuardar').onclick = () => {
    const h = store.get('dd_hist', []);
    h.unshift({ f: new Date().toISOString(), doc: S.doc.id, nombre: `${S.data.nombres || ''} ${S.data.apellidos || ''}`.trim(), numero: S.data.numero || '', nivel: puntaje().nivel });
    store.set('dd_hist', h.slice(0, 50)); pintarHistorial(); toast(t('guardado'));
  };
  $('#btnNueva').onclick = () => { S.doc = null; S.data = {}; S.fotos = []; S.senales.clear(); S.oficial = {}; S.local = []; pintarFotos(); $('#contexto').value = ''; $('#publico').checked = false; pintarTipos(); mostrar('s1'); };

  // ---------- paso 6: derecho de petición ----------
  function destinatarios() {
    return entidadesDoc().filter(k => !S.quitar.has(k)).map(k => {
      const e = ENTIDADES[k];
      return k === 'emisor' ? { k, nombre: S.emisor.nombre || S.data.institucion || S.data.empresa || S.data.emisorNombre || 'Entidad emisora', canal: 'email', email: S.emisor.email } : { k, ...e };
    }).concat(S.extra.map(m => ({ k: m, nombre: m, canal: 'email', email: m })));
  }
  function pintarPeticion() {
    const yo = S.yo;
    ['nombre', 'cedula', 'correo', 'tel', 'ciudad'].forEach(k => { const el = $('#yo_' + k); if (el && !el.value) el.value = yo[k] || ''; });
    if (!S.emisor.nombre) S.emisor.nombre = S.data.institucion || S.data.empresa || S.data.emisorNombre || '';
    const ents = entidadesDoc();
    $('#dest').innerHTML = ents.map(k => {
      const e = ENTIDADES[k], on = !S.quitar.has(k);
      if (k === 'emisor') return `<div class="dest emisor${on ? ' on' : ''}"><label class="ck"><input type="checkbox" data-q="emisor"${on ? ' checked' : ''}><span>${esc(L(e.rol))}</span></label>
        <input id="em_nom" placeholder="${t('emisorNombre')}" value="${esc(S.emisor.nombre)}"><input id="em_mail" type="email" placeholder="${t('emisorCorreo')}" value="${esc(S.emisor.email)}"></div>`;
      return `<div class="dest${on ? ' on' : ''}"><label class="ck"><input type="checkbox" data-q="${k}"${on ? ' checked' : ''}><span><b>${esc(e.nombre)}</b><small>${esc(L(e.rol))} · ${e.canal === 'email' ? esc(e.email) : (S.lang === 'en' ? 'web form' : 'formulario web')}</small></span></label></div>`;
    }).join('') + S.extra.map((m, i) => `<div class="dest on"><span><b>${esc(m)}</b></span><button class="x" data-x="${i}">×</button></div>`).join('');
    $$('[data-q]').forEach(c => c.onchange = () => { c.checked ? S.quitar.delete(c.dataset.q) : S.quitar.add(c.dataset.q); pintarPeticion(); });
    $$('[data-x]').forEach(b => b.onclick = () => { S.extra.splice(+b.dataset.x, 1); pintarPeticion(); });
    const n = $('#em_nom'), m = $('#em_mail');
    if (n) n.oninput = () => { S.emisor.nombre = n.value; generar(); };
    if (m) m.oninput = () => { S.emisor.email = m.value.trim(); generar(); };
    generar();
  }
  $('#btnAgregar').onclick = () => { const v = $('#otro').value.trim(); if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) && !S.extra.includes(v)) { S.extra.push(v); $('#otro').value = ''; pintarPeticion(); } };
  $$('#yo input').forEach(i => i.oninput = () => { S.yo[i.id.slice(3)] = i.value; store.set('dd_yo', S.yo); generar(); });

  const fechaCol = () => new Intl.DateTimeFormat('es-CO', { timeZone: 'America/Bogota', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());

  function generar() {
    const d = S.doc, yo = S.yo, dest = destinatarios();
    const nombreTit = `${S.data.nombres || ''} ${S.data.apellidos || ''}`.trim() || '[nombre del titular]';
    const datos = d.campos.filter(c => S.data[c.id] && c.type !== 'select').map(c => `   - ${c.es}: ${S.data[c.id]}`).join('\n');
    const hallazgos = [
      ...S.local.filter(r => r.s === 'bad' || r.s === 'warn').map(r => (T.es[r.k] || r.k).replace('{v}', r.v ?? '')),
      ...[...S.senales].map(i => d.senales.es[i]),
      ...Object.entries(S.oficial).filter(([, v]) => v === 'bad' || v === 'miss').map(([k, v]) => `Al consultar en ${PORTALES[k].nombre} el resultado fue: ${v === 'bad' ? 'los datos NO coinciden con el documento' : 'el documento NO aparece'}.`)
    ];
    const emisor = dest.find(x => x.k === 'emisor' || ['registraduria', 'cancilleria', 'migracion', 'copnia', 'minsalud'].includes(x.k));
    let n = 1; const pet = [];
    pet.push(`${n++}. A ${emisor ? emisor.nombre : 'la entidad que expidió el documento'}: certificar por escrito si expidió el documento descrito, con los datos señalados, a nombre de ${nombreTit}. Si no lo expidió, o si los datos no corresponden, indicarlo de forma expresa.`);
    pet.push(`${n++}. Si el documento no fue expedido por ustedes, adelantar las actuaciones de su competencia y dar traslado a la Fiscalía General de la Nación.`);
    if (dest.some(x => x.k === 'mineducacion')) pet.push(`${n++}. Al Ministerio de Educación Nacional: informar si la institución y el programa contaban con reconocimiento y registro calificado vigente en la fecha de grado señalada, y adelantar las acciones de inspección y vigilancia que correspondan.`);
    if (dest.some(x => x.k === 'fiscalia')) pet.push(`${n++}. A la Fiscalía General de la Nación: conocer estos hechos por la posible comisión de conductas como falsedad material en documento público (art. 287 C.P.), obtención de documento público falso (art. 288), falsedad en documento privado (art. 289), uso de documento falso (art. 291) o falsedad personal (art. 296), e informarme el número de noticia criminal asignado.`);
    if (dest.some(x => x.k === 'procuraduria')) pet.push(`${n++}. A la Procuraduría General de la Nación: verificar si el documento fue usado para acceder a un cargo o contrato público y adelantar las actuaciones disciplinarias que correspondan.`);
    pet.push(`${n++}. Informarme el número de radicado de esta petición y dar respuesta dentro de los términos del artículo 14 de la Ley 1437 de 2011, sustituido por la Ley 1755 de 2015.`);

    const txt = `${yo.ciudad || '[Ciudad]'}, ${fechaCol()}

Señores
${dest.map(x => x.nombre).join('\n')}
E. S. D.

Asunto: Derecho de petición — verificación de autenticidad de ${d.es.toLowerCase()} a nombre de ${nombreTit}${S.data.numero ? ', No. ' + S.data.numero : ''}

Yo, ${yo.nombre || '[tu nombre]'}, identificado(a) con cédula de ciudadanía No. ${yo.cedula || '[tu cédula]'}, en ejercicio del derecho fundamental de petición consagrado en el artículo 23 de la Constitución Política y regulado por la Ley 1755 de 2015, presento de manera respetuosa la siguiente petición:

HECHOS

1. ${S.contexto ? `Se presentó el siguiente documento en este contexto: ${S.contexto}.` : 'Se me presentó el siguiente documento.'} Tipo: ${d.es}. Datos que contiene:
${datos || '   - (ver anexo fotográfico)'}
${S.publico ? '\n2. La persona titular ejerce, aspira o contrata con el Estado, por lo cual la autenticidad del documento compromete recursos y funciones públicas.\n' : ''}
${S.publico ? '3' : '2'}. Al revisar el documento y consultar los canales oficiales encontré lo siguiente:
${hallazgos.length ? hallazgos.map(h => '   - ' + h).join('\n') : '   - No pude confirmar su autenticidad por los canales públicos disponibles.'}

No afirmo que el documento sea falso; solicito que la autoridad competente lo verifique.

PETICIONES

${pet.join('\n')}

ANEXOS

   - Fotografía del documento.
   - Capturas de las consultas realizadas en los portales oficiales (si las tengo).

NOTIFICACIONES

Correo electrónico: ${yo.correo || '[tu correo]'}
Teléfono: ${yo.tel || '[tu teléfono]'}

Atentamente,


${yo.nombre || '[tu nombre]'}
C.C. ${yo.cedula || '[tu cédula]'}`;
    $('#texto').value = txt;
    const forms = dest.filter(x => x.canal === 'form');
    $('#forms').innerHTML = forms.length ? `<p>${t('formsNota')}</p>` + forms.map(f => `<a class="btn ghost" href="${f.url}" target="_blank" rel="noopener noreferrer">${esc(f.nombre)}</a>`).join('') : '';
  }

  const asunto = () => `Derecho de petición — verificación de ${S.doc.es.toLowerCase()} ${S.data.numero ? 'No. ' + S.data.numero : ''}`.trim();
  $('#btnEnviar').onclick = () => {
    const mails = destinatarios().filter(x => x.canal === 'email' && x.email).map(x => x.email);
    if (S.yo.correo) mails.push(S.yo.correo);
    toast(t('adjunta'));
    setTimeout(() => location.href = `mailto:${mails.join(',')}?subject=${encodeURIComponent(asunto())}&body=${encodeURIComponent($('#texto').value)}`, 600);
  };
  $('#btnCompartir').onclick = async () => {
    const files = S.fotos.map(f => f.file);
    const data = { title: asunto(), text: $('#texto').value };
    try {
      if (files.length && navigator.canShare && navigator.canShare({ files })) await navigator.share({ ...data, files });
      else if (navigator.share) await navigator.share(data);
      else copiar($('#texto').value, $('#btnCompartir'));
    } catch (_) {}
  };
  $('#btnCopiarTexto').onclick = e => copiar($('#texto').value, e.target);
  $('#btnPDF').onclick = () => {
    const w = window.open('', '_blank'); if (!w) return;
    w.document.write(`<html><head><title>${esc(asunto())}</title><style>body{font:12pt/1.5 Georgia,serif;margin:2.5cm;white-space:pre-wrap}img{max-width:100%;margin-top:1cm;page-break-before:always}</style></head><body>${esc($('#texto').value)}${S.fotos.map(f => `<img src="${f.url}">`).join('')}</body></html>`);
    w.document.close(); setTimeout(() => w.print(), 500);
  };

  // ---------- guía e historial ----------
  function pintarGuia() {
    $('#guiaLista').innerHTML = DOCUMENTOS.map(d => `<details><summary>${esc(L(d))}</summary><ul>${L(d.senales).map(s => `<li>${esc(s)}</li>`).join('')}</ul></details>`).join('');
  }
  function pintarHistorial() {
    const h = store.get('dd_hist', []);
    $('#hist').innerHTML = h.length ? h.map(x => { const d = DOCUMENTOS.find(y => y.id === x.doc); return `<li class="h-${x.nivel}"><i></i><div><b>${esc(x.nombre || '—')}</b><small>${esc(L(d))} ${esc(x.numero)} · ${new Date(x.f).toLocaleDateString(S.lang === 'en' ? 'en-US' : 'es-CO', { timeZone: 'America/Bogota' })}</small></div></li>`; }).join('') : `<li class="vacio">${t('nada')}</li>`;
  }
  $('#btnBorrar').onclick = () => { store.set('dd_hist', []); pintarHistorial(); };

  // ---------- utilidades ----------
  function copiar(txt, btn) {
    (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).catch(() => { const a = document.createElement('textarea'); a.value = txt; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); })
      .finally(() => { if (btn) { const o = btn.textContent; btn.textContent = t('copiado'); setTimeout(() => btn.textContent = o, 1400); } });
  }
  let tt; function toast(m) { const el = $('#toast'); el.textContent = m; el.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('on'), 3200); }

  // contador animado del héroe
  function contar() { $$('.stats dt').forEach(dt => { const fin = +dt.textContent || 0; let i = 0; const st = setInterval(() => { dt.textContent = Math.min(++i, fin); if (i >= fin) clearInterval(st); }, 60); }); }

  // fotos reales del héroe (carpeta img/). Si no existen, queda el fondo animado.
  ['img/hero-1.jpg', 'img/hero-2.jpg', 'img/hero-3.jpg'].forEach((src, i) => {
    const im = new Image(); im.onload = () => { const d = document.createElement('div'); d.className = 'slide'; d.style.backgroundImage = `url(${src})`; d.style.animationDelay = `${i * 6}s`; $('#slides').append(d); $('#hero').classList.add('con-slides'); }; im.src = src;
  });

  aplicarIdioma(); contar();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
