/*
 * NOUVELLE VISION — Moteur de rendu Canvas
 * Deux compositions 1080 x 1350 px, charte vert et blanc.
 * Le logo NOUVELLE VISION est dessiné à partir du fichier officiel,
 * sans déformation, sans recadrage, sur un fond blanc dédié.
 */
(function (global) {
  'use strict';

  var W = 1080;
  var H = 1350;
  var C = (global.NV_CONFIG && global.NV_CONFIG.theme) || {};
  var SITE = (global.NV_CONFIG && global.NV_CONFIG.site) || {};

  var GREEN = C.green || '#0B6B35';
  var DEEP = C.greenDeep || '#01451F';
  var BRIGHT = C.greenBright || '#0F9B55';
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
      // Le logo NOUVELLE VISION est prioritaire ; l'AEN reste facultatif.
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

  function fitFontSize(ctx, text, maxWidth, maxSize, minSize, fontFamily, weight) {
    var size = maxSize;
    var value = String(text || '');
    while (size > minSize) {
      ctx.font = (weight || 'bold') + ' ' + size + 'px ' + fontFamily;
      if (ctx.measureText(value).width <= maxWidth) { break; }
      size -= 2;
    }
    ctx.font = (weight || 'bold') + ' ' + size + 'px ' + fontFamily;
    return size;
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

  /** Logo officiel : proportion respectée, aucun rognage, fond blanc dédié. */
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

  function drawPhoto(ctx, photo, x, y, w, h, options) {
    ctx.save();
    roundRect(ctx, x, y, w, h, options.radius || 30);
    ctx.fillStyle = options.placeholder || PALE;
    ctx.fill();
    ctx.clip();
    if (usable(photo)) {
      drawImageCover(ctx, photo, x, y, w, h);
    } else if (options.monogramData) {
      drawMonogram(ctx, options.monogramData, x, y, Math.min(w, h));
    } else {
      ctx.fillStyle = DEEP;
      ctx.textAlign = 'center';
      ctx.font = '22px ' + SANS;
      ctx.fillText('Votre photo', x + w / 2, y + h / 2);
    }
    ctx.restore();
    fillRoundRect(ctx, x, y, w, h, options.radius || 30, null, options.border || GREEN, options.borderWidth || 6);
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
     Modèle 1 : membre du bureau — bandeau vert, portrait central, fond blanc
     ---------------------------------------------------------------------- */
  function drawMemberPoster(ctx, data, logos, photo) {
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
    ctx.font = 'bold 20px ' + SANS;
    ctx.fillText('CANDIDATURE — BUREAU DE L’AEN', 100, 250);
    ctx.restore();

    var px = 170, py = 272, pw = 740, ph = 780;
    fillRoundRect(ctx, px + 18, py + 18, pw, ph, 32, PALE, null);
    drawPhoto(ctx, photo, px, py, pw, ph, {
      radius: 32,
      border: GREEN,
      borderWidth: 7,
      placeholder: PALE
    });
    drawCornerAccents(ctx, px - 12, py - 12, pw + 24, ph + 24, MINT);

    fitFontSize(ctx, fullName(data), 880, 64, 34, SERIF, 'bold');
    ctx.fillStyle = DEEP;
    ctx.textAlign = 'center';
    ctx.fillText(fullName(data), W / 2, 1132);

    var position = String(data.position || 'Membre du bureau');
    ctx.font = 'bold 29px ' + SANS;
    var pillWidth = Math.min(900, ctx.measureText(position).width + 90);
    fillRoundRect(ctx, (W - pillWidth) / 2, 1156, pillWidth, 58, 29, GREEN, MINT, 3);
    ctx.fillStyle = WHITE;
    ctx.fillText(position, W / 2, 1195);

    ctx.font = '20px ' + SANS;
    var slogan = wrapLines(ctx, SITE.slogan, 900, 2);
    drawLinesCentered(ctx, slogan, 0, W, 1252, 27, DEEP);

    ctx.fillStyle = MINT;
    ctx.fillRect(80, 1300, 920, 3);
    ctx.textAlign = 'left';
    ctx.font = '16px ' + SANS;
    ctx.fillStyle = GREEN;
    ctx.fillText(SITE.motto, 80, 1330);
    ctx.textAlign = 'right';
    ctx.fillText(SITE.section, 1000, 1330);
  }

  /* ----------------------------------------------------------------------
     Modèle 2 : soutien — bandeau vert latéral, bloc de déclaration, fond blanc
     ---------------------------------------------------------------------- */
  function drawSupportPoster(ctx, data, logos, photo) {
    ctx.fillStyle = WHITE;
    ctx.fillRect(0, 0, W, H);

    var panel = ctx.createLinearGradient(0, 0, 340, H);
    panel.addColorStop(0, GREEN);
    panel.addColorStop(1, DEEP);
    ctx.fillStyle = panel;
    ctx.fillRect(0, 0, 340, H);

    ctx.save();
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = MINT;
    ctx.beginPath(); ctx.arc(330, 470, 170, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, 1080, 190, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    drawLogoPanel(ctx, logos.nv, 60, 60, 220);

    ctx.save();
    ctx.textAlign = 'left';
    ctx.fillStyle = WHITE;
    ctx.font = 'bold 30px ' + SANS;
    ctx.fillText('AEN', 60, 352);
    ctx.fillStyle = MINT;
    ctx.font = 'bold 16px ' + SANS;
    ctx.fillText('SECTION ABOMEY-CALAVI', 60, 384);
    ctx.translate(72, 920);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = 'rgba(255,255,255,.45)';
    ctx.font = 'bold 20px ' + SANS;
    ctx.textAlign = 'center';
    ctx.fillText('NOUVELLE VISION', 0, 0);
    ctx.restore();

    ctx.save();
    ctx.textAlign = 'left';
    ctx.fillStyle = GREEN;
    ctx.font = 'bold 20px ' + SANS;
    ctx.fillText('CAMPAGNE DE SOUTIEN', 400, 122);
    ctx.restore();

    var px = 400, py = 160, pw = 270, ph = 338;
    if (usable(photo)) {
      drawPhoto(ctx, photo, px, py, pw, ph, {
        radius: 24,
        border: GREEN,
        borderWidth: 6,
        placeholder: PALE
      });
    } else {
      drawMonogram(ctx, data, px, py, Math.min(pw, ph));
      ctx.save();
      ctx.beginPath();
      ctx.arc(px + pw / 2, py + ph / 2, Math.min(pw, ph) / 2, 0, Math.PI * 2);
      ctx.lineWidth = 6;
      ctx.strokeStyle = GREEN;
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.textAlign = 'left';
    fitFontSize(ctx, fullName(data), 310, 38, 23, SERIF, 'bold');
    ctx.fillStyle = DEEP;
    ctx.fillText(fullName(data), 710, 250);

    var profession = String(data.profession || 'Étudiant(e)');
    fitFontSize(ctx, profession, 310, 25, 18, SANS, 'bold');
    ctx.fillStyle = GREEN;
    ctx.fillText(profession, 710, 302);

    ctx.fillStyle = MINT;
    ctx.fillRect(710, 336, 100, 5);
    ctx.fillStyle = DEEP;
    ctx.font = '18px ' + SANS;
    ctx.fillText('Engagement · AEN Abomey-Calavi', 710, 378);
    ctx.restore();

    fillRoundRect(ctx, 400, 550, 620, 300, 28, GREEN, MINT, 3);
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.font = 'bold 90px ' + SERIF;
    ctx.textAlign = 'left';
    ctx.fillText('“', 430, 622);

    ctx.font = 'bold 36px ' + SERIF;
    var statementLines = wrapLines(ctx, "Je soutiens l'équipe NOUVELLE VISION", 530, 3);
    var startY = 700 - (statementLines.length - 1) * 27;
    ctx.textAlign = 'center';
    ctx.fillStyle = WHITE;
    for (var s = 0; s < statementLines.length; s++) {
      ctx.fillText(statementLines[s], 710, startY + s * 54);
    }
    ctx.restore();

    ctx.save();
    ctx.textAlign = 'left';
    ctx.font = '20px ' + SANS;
    var lines = wrapLines(ctx, SITE.slogan, 620, 2);
    ctx.fillStyle = DEEP;
    for (var j = 0; j < lines.length; j++) {
      ctx.fillText(lines[j], 400, 930 + j * 29);
    }
    ctx.fillStyle = MINT;
    ctx.fillRect(400, 1008, 620, 3);
    ctx.font = '18px ' + SANS;
    ctx.fillStyle = GREEN;
    ctx.fillText(SITE.motto, 400, 1078);
    ctx.fillStyle = DEEP;
    ctx.fillText(SITE.section, 400, 1118);
    ctx.restore();

    ctx.fillStyle = GREEN;
    ctx.fillRect(0, 1300, W, 50);
    ctx.fillStyle = WHITE;
    for (var d = 60; d < W; d += 120) {
      ctx.beginPath();
      ctx.arc(d, 1325, 5, 0, Math.PI * 2);
      ctx.fill();
    }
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
    var role = normalized.role === 'soutien' ? 'soutien' : 'bureau';

    // Les images (logo + photo) sont chargées avant tout dessin et avant export.
    return Promise.all([
      getLogos(),
      imageFromSource(normalized.photo)
    ]).then(function (results) {
      var logos = results[0];
      var photo = results[1];
      if (role === 'soutien') {
        drawSupportPoster(ctx, normalized, logos, photo);
      } else {
        drawMemberPoster(ctx, normalized, logos, photo);
      }
      return canvas;
    });
  }

  global.NVPoster = {
    WIDTH: W,
    HEIGHT: H,
    render: render
  };
})(window);
