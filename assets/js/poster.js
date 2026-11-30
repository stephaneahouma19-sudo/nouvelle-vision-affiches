/*
 * NOUVELLE VISION — Moteur de rendu Canvas
 * UN SEUL modèle graphique 1080 x 1350 px pour les deux profils.
 * Charte vert et blanc, logo officiel dessiné sans déformation.
 */
(function (global) {
  'use strict';

  var W = 1080;
  var H = 1350;
  var C = (global.NV_CONFIG && global.NV_CONFIG.theme) || {};
  var SITE = (global.NV_CONFIG && global.NV_CONFIG.site) || {};

  var GREEN = C.green || '#0B6B35';
  var DEEP = C.greenDeep || '#01451F';
  var MINT = C.lightGreen || '#8FE0A6';
  var PALE = C.paleGreen || '#EAF7EE';
  var WHITE = C.white || '#FFFFFF';

  var SANS = 'Arial, Helvetica, sans-serif';
  var SERIF = 'Georgia, "Times New Roman", serif';

  var logoCache = null;
  var photoCache = {};

  function loadImage(src) {
    return new Promise(function (resolve) {
      if (!src) { resolve(null); return; }
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = src;
    });
  }

  function getLogos() {
    if (!logoCache) {
      var assets = (global.NV_CONFIG && global.NV_CONFIG.assets) || {};
      // Le logo NOUVELLE VISION est le seul utilisé sur les affiches.
      logoCache = loadImage(assets.logoNv).then(function (nv) {
        return { nv: nv };
      });
    }
    return logoCache;
  }

  function usable(img) {
    return !!img && !!img.complete && img.naturalWidth > 0;
  }

  function imageFromSource(source) {
    if (!source) { return Promise.resolve(null); }
    if (usable(source)) { return Promise.resolve(source); }
    if (typeof source === 'string') {
      if (photoCache[source]) { return photoCache[source]; }
      photoCache[source] = loadImage(source);
      return photoCache[source];
    }
    return Promise.resolve(null);
  }

  function roundRect(ctx, x, y, w, h, r) {
    var radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  function fillRoundRect(ctx, x, y, w, h, r, fill, stroke, lineWidth) {
    roundRect(ctx, x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) {
      ctx.lineWidth = lineWidth || 2;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }

  function truncateToWidth(ctx, text, maxWidth) {
    var value = String(text || '');
    if (ctx.measureText(value).width <= maxWidth) { return value; }
    var out = value;
    while (out.length > 1 && ctx.measureText(out + '…').width > maxWidth) {
      out = out.slice(0, -1);
    }
    return out.replace(/\s+$/, '') + '…';
  }

  /**
   * Ajuste la taille d'une ligne puis, si nécessaire, la tronque proprement.
   * Retourne le texte réellement dessiné pour que le rendu reste dans le cadre.
   */
  function fitText(ctx, text, maxWidth, maxSize, minSize, fontFamily, weight) {
    var style = weight || 'bold';
    var value = String(text || '');
    var size = maxSize;
    ctx.font = style + ' ' + size + 'px ' + fontFamily;
    while (size > minSize && ctx.measureText(value).width > maxWidth) {
      size -= 2;
      ctx.font = style + ' ' + size + 'px ' + fontFamily;
    }
    return { text: truncateToWidth(ctx, value, maxWidth), size: size };
  }

  function wrapLines(ctx, text, maxWidth, maxLines) {
    var words = String(text || '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
    var lines = [];
    var line = '';
    var limit = Math.max(1, maxLines || 1);

    for (var i = 0; i < words.length; i++) {
      var test = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width <= maxWidth) {
        line = test;
      } else {
        if (line) { lines.push(line); }
        line = words[i];
      }
    }
    if (line) { lines.push(line); }

    if (lines.length <= limit) { return lines; }

    var kept = lines.slice(0, limit);
    var last = kept[limit - 1];
    while (last.length > 1 && ctx.measureText(last + '…').width > maxWidth) {
      last = last.slice(0, -1);
    }
    kept[limit - 1] = last.trimEnd() + '…';
    return kept;
  }

  function drawLinesCentered(ctx, lines, x, width, y, lineHeight, color) {
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    for (var i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], x + width / 2, y + i * lineHeight);
    }
  }

  /** Logo officiel : proportions respectées, aucun rognage, panneau blanc. */
  function drawLogoPanel(ctx, logo, x, y, box) {
    fillRoundRect(ctx, x, y, box, box, Math.round(box * 0.16), WHITE, MINT, 3);
    if (usable(logo)) {
      var pad = Math.round(box * 0.07);
      var inner = box - pad * 2;
      var scale = Math.min(inner / logo.naturalWidth, inner / logo.naturalHeight);
      var w = logo.naturalWidth * scale;
      var h = logo.naturalHeight * scale;
      ctx.drawImage(logo, x + (box - w) / 2, y + (box - h) / 2, w, h);
    } else {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.fillStyle = DEEP;
      ctx.font = 'bold ' + Math.round(box * 0.11) + 'px ' + SANS;
      ctx.fillText('NOUVELLE', x + box / 2, y + box * 0.48);
      ctx.fillText('VISION', x + box / 2, y + box * 0.66);
      ctx.restore();
    }
  }

  function drawImageCover(ctx, img, x, y, w, h) {
    var imgRatio = img.naturalWidth / img.naturalHeight;
    var frameRatio = w / h;
    var sx, sy, sw, sh;
    if (imgRatio > frameRatio) {
      sh = img.naturalHeight;
      sw = sh * frameRatio;
      sx = (img.naturalWidth - sw) / 2;
      sy = 0;
    } else {
      sw = img.naturalWidth;
      sh = sw / frameRatio;
      sx = 0;
      sy = (img.naturalHeight - sh) / 2;
    }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  }

  function initials(data) {
    var first = String(data.prenoms || '').trim().charAt(0);
    var last = String(data.name || '').trim().charAt(0);
    return (first + last || 'NV').toUpperCase();
  }

  function drawMonogram(ctx, data, x, y, size) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
    ctx.fillStyle = GREEN;
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = MINT;
    ctx.stroke();
    ctx.fillStyle = WHITE;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold ' + Math.round(size * 0.4) + 'px ' + SERIF;
    ctx.fillText(initials(data), x + size / 2, y + size / 2 + 4);
    ctx.restore();
  }

  /** Traitement photo identique pour les deux profils. */
  function drawPhoto(ctx, photo, data, x, y, w, h) {
    var radius = 32;
    ctx.save();
    roundRect(ctx, x, y, w, h, radius);
    ctx.fillStyle = PALE;
    ctx.fill();
    ctx.clip();
    if (usable(photo)) {
      drawImageCover(ctx, photo, x, y, w, h);
    } else {
      var size = Math.min(w, h) * 0.72;
      drawMonogram(ctx, data, x + (w - size) / 2, y + (h - size) / 2, size);
    }
    ctx.restore();
    fillRoundRect(ctx, x, y, w, h, radius, null, GREEN, 7);
  }

  function drawCornerAccents(ctx, x, y, w, h, color) {
    var len = 44;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y + len); ctx.lineTo(x, y); ctx.lineTo(x + len, y);
    ctx.moveTo(x + w - len, y + h); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w, y + h - len);
    ctx.stroke();
    ctx.restore();
  }

  function fullName(data) {
    var value = [data.prenoms, data.name].filter(Boolean).map(function (s) { return String(s).trim(); }).join(' ');
    return value || 'Votre nom complet';
  }

  /* ----------------------------------------------------------------------
     MODÈLE UNIQUE — identique pour les membres du bureau et les soutiens.
     Seuls les contenus des champs changent :
       - sous-titre : candidature (membre) ou profession (soutien) ;
       - pastille   : poste convoité (membre) ou déclaration de soutien.
     ---------------------------------------------------------------------- */
  function drawPoster(ctx, data, logos, photo) {
    var isSupport = data.role === 'soutien';

    ctx.fillStyle = WHITE;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = PALE;
    ctx.beginPath(); ctx.arc(1020, 180, 230, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(70, 1230, 210, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = MINT;
    ctx.lineWidth = 4;
    for (var i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(-60 + i * 45, 430);
      ctx.lineTo(180 + i * 45, 260);
      ctx.stroke();
    }
    ctx.restore();

    var banner = ctx.createLinearGradient(60, 60, 1020, 230);
    banner.addColorStop(0, GREEN);
    banner.addColorStop(1, DEEP);
    fillRoundRect(ctx, 60, 60, 960, 170, 28, banner, MINT, 3);

    ctx.save();
    ctx.textAlign = 'left';
    ctx.fillStyle = WHITE;
    ctx.font = 'bold 46px ' + SANS;
    ctx.fillText('NOUVELLE VISION', 100, 132);
    ctx.fillStyle = MINT;
    ctx.font = 'bold 20px ' + SANS;
    ctx.fillText('AEN · ABOMEY-CALAVI', 102, 170);
    ctx.restore();

    drawLogoPanel(ctx, logos.nv, 870, 76, 138);

    ctx.save();
    ctx.textAlign = 'left';
    ctx.fillStyle = GREEN;
    ctx.font = 'bold 19px ' + SANS;
    ctx.fillText('ÉQUIPE NOUVELLE VISION · AEN ABOMEY-CALAVI', 100, 258);
    ctx.restore();

    var px = 200, py = 280, pw = 680, ph = 760;
    fillRoundRect(ctx, px + 18, py + 18, pw, ph, 32, PALE, null);
    drawPhoto(ctx, photo, data, px, py, pw, ph);
    drawCornerAccents(ctx, px - 12, py - 12, pw + 24, ph + 24, MINT);

    var nameFit = fitText(ctx, fullName(data), 860, 62, 28, SERIF, 'bold');
    ctx.fillStyle = DEEP;
    ctx.textAlign = 'center';
    ctx.fillText(nameFit.text, W / 2, 1105);

    var subline = isSupport
      ? String(data.profession || 'Étudiant(e)')
      : "Candidat(e) au bureau de l'AEN";
    var subFit = fitText(ctx, subline, 860, 26, 16, SANS, 'bold');
    ctx.fillStyle = GREEN;
    ctx.fillText(subFit.text, W / 2, 1148);

    var badgeText = isSupport
      ? "Je soutiens l'équipe NOUVELLE VISION"
      : String(data.position || 'Membre du bureau');
    var badgeFit = fitText(ctx, badgeText, 820, 30, 16, SANS, 'bold');
    var pillWidth = Math.min(900, ctx.measureText(badgeFit.text).width + 80);
    fillRoundRect(ctx, (W - pillWidth) / 2, 1170, pillWidth, 58, 29, GREEN, MINT, 3);
    ctx.fillStyle = WHITE;
    ctx.fillText(badgeFit.text, W / 2, 1209);

    ctx.font = '20px ' + SANS;
    var slogan = wrapLines(ctx, SITE.slogan, 900, 2);
    drawLinesCentered(ctx, slogan, 0, W, 1266, 27, DEEP);

    ctx.fillStyle = MINT;
    ctx.fillRect(80, 1312, 920, 3);
    ctx.textAlign = 'left';
    ctx.font = '16px ' + SANS;
    ctx.fillStyle = GREEN;
    ctx.fillText(SITE.motto, 80, 1340);
    ctx.textAlign = 'right';
    ctx.fillText(SITE.section, 1000, 1340);
  }

  /**
   * Rend l'affiche dans le canvas fourni.
   * @param {HTMLCanvasElement} canvas
   * @param {{role:string,name?:string,prenoms?:string,position?:string,profession?:string,photo?:any}} data
   * @returns {Promise<HTMLCanvasElement>}
   */
  function render(canvas, data) {
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, W, H);
    ctx.textBaseline = 'alphabetic';

    var normalized = data || {};

    // Les images (logo + photo) sont chargées avant tout dessin et avant export.
    return Promise.all([
      getLogos(),
      imageFromSource(normalized.photo)
    ]).then(function (results) {
      drawPoster(ctx, normalized, results[0], results[1]);
      return canvas;
    });
  }

  global.NVPoster = {
    WIDTH: W,
    HEIGHT: H,
    render: render
  };
})(window);
