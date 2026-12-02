/* Controles locales: todo corre en el celular, nada se sube a internet. */

const Checks = (() => {
  // ---------- MRZ (pasaporte, norma OACI 9303, TD3) ----------
  const val = c => c === '<' ? 0 : /[0-9]/.test(c) ? +c : c.charCodeAt(0) - 55;
  const checkDigit = s => [...s].reduce((sum, c, i) => sum + val(c) * [7, 3, 1][i % 3], 0) % 10;
  const cleanMrz = s => (s || '').toUpperCase().replace(/\s/g, '').replace(/[«‹]/g, '<');

  function mrz(l1, l2) {
    l1 = cleanMrz(l1); l2 = cleanMrz(l2);
    const out = [];
    if (!l1 && !l2) return { out, data: null };
    if (l1.length !== 44 || l2.length !== 44) {
      out.push({ s: 'warn', k: 'mrzLen', v: `${l1.length} / ${l2.length}` });
      return { out, data: null };
    }
    const parts = {
      doc: [l2.slice(0, 9), l2[9]], dob: [l2.slice(13, 19), l2[19]],
      exp: [l2.slice(21, 27), l2[27]], per: [l2.slice(28, 42), l2[42]]
    };
    for (const [k, [f, cd]] of Object.entries(parts)) {
      if (k === 'per' && /^<+$/.test(f) && (cd === '<' || cd === '0')) continue;
      out.push({ s: String(checkDigit(f)) === cd ? 'ok' : 'bad', k: 'mrz_' + k });
    }
    const comp = l2.slice(0, 10) + l2.slice(13, 20) + l2.slice(21, 43);
    out.push({ s: String(checkDigit(comp)) === l2[43] ? 'ok' : 'bad', k: 'mrz_comp' });
    out.push({ s: l1.slice(2, 5) === 'COL' && l2.slice(10, 13) === 'COL' ? 'ok' : 'warn', k: 'mrz_col' });
    const [ap, no] = l1.slice(5).split('<<');
    const yy = (s, future) => { const y = +s.slice(0, 2); const now = new Date().getFullYear() % 100; const c = future ? 2000 : (y > now ? 1900 : 2000); return `${c + y}-${s.slice(2, 4)}-${s.slice(4, 6)}`; };
    return { out, data: {
      numero: parts.doc[0].replace(/</g, ''), apellidos: (ap || '').replace(/</g, ' ').trim(), nombres: (no || '').replace(/</g, ' ').trim(),
      nacimiento: yy(parts.dob[0], false), vence: yy(parts.exp[0], true)
    } };
  }

  // ---------- EXIF (metadatos de la foto) ----------
  const EDITORES = /photoshop|gimp|canva|picsart|snapseed|lightroom|pixlr|photopea|affinity|illustrator|corel|paint\.net|remini|facetune|inshot/i;
  function exif(buf) {
    const v = new DataView(buf);
    if (v.getUint16(0) !== 0xFFD8) return { formato: 'no-jpeg' };
    let o = 2;
    while (o < v.byteLength - 4) {
      const m = v.getUint16(o);
      if (m === 0xFFE1 && v.getUint32(o + 4) === 0x45786966) return parseTiff(v, o + 10);
      if ((m & 0xFF00) !== 0xFF00) break;
      o += 2 + v.getUint16(o + 2);
    }
    return {};
  }
  function parseTiff(v, t) {
    const le = v.getUint16(t) === 0x4949, u16 = p => v.getUint16(p, le), u32 = p => v.getUint32(p, le);
    const res = {}, tags = { 0x010F: 'marca', 0x0110: 'modelo', 0x0131: 'software', 0x0132: 'fecha', 0x9003: 'fechaOriginal' };
    const str = (off, n) => { let s = ''; for (let i = 0; i < n - 1 && off + i < v.byteLength; i++) s += String.fromCharCode(v.getUint8(off + i)); return s.trim(); };
    const readIfd = (ifd, depth) => {
      if (ifd + 2 > v.byteLength || depth > 2) return;
      const n = u16(ifd);
      for (let i = 0; i < n; i++) {
        const e = ifd + 2 + i * 12; if (e + 12 > v.byteLength) return;
        const tag = u16(e), type = u16(e + 2), cnt = u32(e + 4);
        if (tag === 0x8769) readIfd(t + u32(e + 8), depth + 1);
        else if (tags[tag] && type === 2) res[tags[tag]] = str(cnt > 4 ? t + u32(e + 8) : e + 8, cnt);
      }
    };
    try { readIfd(t + u32(t + 4), 0); } catch (_) {}
    return res;
  }

  // ---------- Lectura de QR y código de barras ----------
  async function codigos(img) {
    const found = [];
    if ('BarcodeDetector' in window) {
      try {
        const bd = new BarcodeDetector({ formats: ['qr_code', 'pdf417', 'code_128', 'data_matrix'] });
        (await bd.detect(img)).forEach(c => found.push({ tipo: c.format, texto: c.rawValue }));
      } catch (_) {}
    }
    if (!found.length && window.jsQR) {
      const c = document.createElement('canvas'), w = Math.min(img.naturalWidth, 1600), h = Math.round(img.naturalHeight * w / img.naturalWidth);
      c.width = w; c.height = h; const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0, w, h);
      const q = jsQR(ctx.getImageData(0, 0, w, h).data, w, h);
      if (q) found.push({ tipo: 'qr_code', texto: q.data });
    }
    return found;
  }

  // ---------- Reglas de datos ----------
  const edad = (a, b) => { const x = new Date(a), y = new Date(b); let e = y.getFullYear() - x.getFullYear(); if (y.getMonth() < x.getMonth() || (y.getMonth() === x.getMonth() && y.getDate() < x.getDate())) e--; return e; };
  const hoy = () => new Date().toISOString().slice(0, 10);

  function datos(docId, d) {
    const out = [];
    const num = (d.numero || '').replace(/[.\s-]/g, '');
    if (num) {
      if (['cedula', 'ti', 'licencia', 'libreta'].includes(docId)) {
        if (!/^\d+$/.test(num)) out.push({ s: 'bad', k: 'numLetras' });
        else if (docId === 'cedula' && (num.length < 3 || num.length > 10)) out.push({ s: 'bad', k: 'numLargo', v: num.length });
        else if (docId === 'ti' && !(num.length === 10 || num.length === 11)) out.push({ s: 'warn', k: 'nuip', v: num.length });
        else out.push({ s: 'ok', k: 'numFormato' });
        if (/^(\d)\1+$/.test(num) || /^(0123456789|1234567890)/.test(num)) out.push({ s: 'bad', k: 'numPatron' });
      }
    }
    const f = k => d[k] && /^\d{4}-\d{2}-\d{2}$/.test(d[k]) ? d[k] : null;
    for (const k of ['nacimiento', 'expedicion', 'fechaGrado', 'desde', 'hasta', 'fechaCert'])
      if (f(k) && f(k) > hoy()) out.push({ s: 'bad', k: 'futuro', v: k });
    if (docId === 'cedula' && f('nacimiento') && f('expedicion')) {
      const e = edad(d.nacimiento, d.expedicion);
      out.push(e >= 18 ? { s: 'ok', k: 'mayorEdad', v: e } : { s: 'bad', k: 'menorEdad', v: e });
    }
    if (docId === 'ti' && f('nacimiento')) { const e = edad(d.nacimiento, hoy()); if (e >= 18) out.push({ s: 'warn', k: 'tiMayor', v: e }); }
    if (f('vence')) out.push(d.vence < hoy() ? { s: 'warn', k: 'vencido' } : { s: 'ok', k: 'vigente' });
    if (f('nacimiento') && f('fechaGrado')) { const e = edad(d.nacimiento, d.fechaGrado); if (e < 15) out.push({ s: 'bad', k: 'gradoJoven', v: e }); }
    if (f('desde') && f('hasta') && d.hasta < d.desde) out.push({ s: 'bad', k: 'fechasCruzadas' });
    if (docId === 'laboral' && d.nit && !/^\d{6,10}(-?\d)?$/.test(d.nit.replace(/[.\s]/g, ''))) out.push({ s: 'warn', k: 'nit' });
    const nom = `${d.nombres || ''} ${d.apellidos || ''}`;
    if (/\d/.test(nom)) out.push({ s: 'bad', k: 'nombreNum' });
    return out;
  }

  return { mrz, exif, EDITORES, codigos, datos, cleanMrz };
})();
