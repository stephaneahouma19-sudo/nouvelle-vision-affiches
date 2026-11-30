/*
 * NOUVELLE VISION — Interface et interactions
 * JavaScript natif : formulaire, recadrage photo, aperçu, export et partage.
 */
(function () {
  'use strict';

  var CONFIG = window.NV_CONFIG;
  var SITE = CONFIG.site;
  var POSTER = window.NVPoster;

  var $ = function (id) { return document.getElementById(id); };

  var el = {};
  var state = {
    role: null,
    photos: { bureau: null, soutien: null },
    crop: null,
    renderToken: 0,
    renderTimer: null,
    toastTimer: null,
    lastFocus: null
  };

  function loadImage(src) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = src;
    });
  }

  function toast(message) {
    if (!el.toast) { return; }
    el.toast.textContent = message;
    el.toast.classList.add('is-visible');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () {
      el.toast.classList.remove('is-visible');
    }, 5000);
  }

  function setStatus(message) {
    if (el.previewStatus) { el.previewStatus.textContent = message; }
  }

  function setFieldError(input, message) {
    if (!input) { return; }
    var field = input.closest ? input.closest('.field') : null;
    if (field) {
      var error = field.querySelector('.field-error');
      if (error) { error.textContent = message || ''; }
    }
    if (input.setAttribute) {
      if (message) { input.setAttribute('aria-invalid', 'true'); }
      else { input.removeAttribute('aria-invalid'); }
    }
  }

  function clearErrors() {
    var errors = document.querySelectorAll('.field-error');
    for (var i = 0; i < errors.length; i++) { errors[i].textContent = ''; }
    var invalid = document.querySelectorAll('[aria-invalid="true"]');
    for (var j = 0; j < invalid.length; j++) { invalid[j].removeAttribute('aria-invalid'); }
  }

  function populate(select, values, placeholder) {
    if (!select) { return; }
    select.innerHTML = '';
    var first = document.createElement('option');
    first.value = '';
    first.textContent = placeholder;
    select.appendChild(first);
    (values || []).forEach(function (value) {
      var option = document.createElement('option');
      option.value = value;
      option.textContent = value;
      select.appendChild(option);
    });
  }

  function fillDatalist(list, values) {
    if (!list) { return; }
    list.innerHTML = '';
    (values || []).forEach(function (value) {
      var option = document.createElement('option');
      option.value = value;
      list.appendChild(option);
    });
  }

  function publicUrl() {
    var configured = String(SITE.siteUrl || '').trim().replace(/\/$/, '');
    if (configured) { return configured; }
    if (location.protocol === 'http:' || location.protocol === 'https:') {
      return location.origin + location.pathname;
    }
    return String(location.href || '').split('#')[0];
  }

  function shareText() {
    return SITE.shareLead + ' ' + SITE.slogan + ' — ' + SITE.section;
  }

  function slug(value) {
    return String(value || '')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase();
  }

  function fileName() {
    var data = buildData();
    var who = slug([data.prenoms, data.name].filter(Boolean).join('-')) || 'affiche';
    var kind = state.role === 'soutien' ? 'soutien' : 'bureau';
    return 'affiche-nouvelle-vision-' + kind + '-' + who + '.png';
  }

  function buildData() {
    if (state.role === 'soutien') {
      return {
        role: 'soutien',
        name: el.supportName ? el.supportName.value.trim() : '',
        prenoms: el.supportFirstname ? el.supportFirstname.value.trim() : '',
        profession: el.supportProfession ? el.supportProfession.value.trim() : '',
        photo: state.photos.soutien && state.photos.soutien.image
      };
    }
    return {
      role: 'bureau',
      name: el.memberName ? el.memberName.value.trim() : '',
      prenoms: el.memberFirstname ? el.memberFirstname.value.trim() : '',
      position: el.memberPosition ? el.memberPosition.value : '',
      photo: state.photos.bureau && state.photos.bureau.image
    };
  }

  function updatePreview() {
    if (!state.role || !el.posterCanvas) { return; }
    var token = ++state.renderToken;
    setStatus('Mise à jour de l’aperçu…');
    POSTER.render(el.posterCanvas, buildData()).then(function () {
      if (token !== state.renderToken) { return; }
      setStatus('Aperçu prêt — format 1080 × 1350 px.');
    }).catch(function () {
      if (token !== state.renderToken) { return; }
      setStatus('Impossible de générer l’aperçu. Réessayez.');
    });
  }

  function schedulePreview() {
    clearTimeout(state.renderTimer);
    state.renderTimer = setTimeout(updatePreview, 130);
  }

  function showStep(step) {
    if (el.stepRole) { el.stepRole.hidden = step !== 'role'; }
    if (el.stepForm) { el.stepForm.hidden = step !== 'form'; }
    if (el.stepPreview) { el.stepPreview.hidden = step !== 'preview'; }
    var indicators = document.querySelectorAll('[data-step]');
    for (var i = 0; i < indicators.length; i++) {
      var active = indicators[i].getAttribute('data-step') === step;
      indicators[i].classList.toggle('is-active', active);
    }
  }

  function scrollToWizard() {
    if (el.wizard && el.wizard.scrollIntoView) {
      el.wizard.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function chooseRole() {
    var role = el.roleSelect ? el.roleSelect.value : '';
    if (role !== 'bureau' && role !== 'soutien') {
      setFieldError(el.roleSelect, 'Choisissez « Membre du bureau » ou « Je soutiens l’équipe ».');
      if (el.roleSelect) { el.roleSelect.focus(); }
      return;
    }
    clearErrors();
    state.role = role;
    var bureau = role === 'bureau';
    if (el.memberForm) { el.memberForm.hidden = !bureau; }
    if (el.supportForm) { el.supportForm.hidden = bureau; }
    if (el.formTitle) { el.formTitle.textContent = bureau ? 'Votre candidature' : 'Votre soutien'; }
    if (el.formIntro) {
      el.formIntro.textContent = bureau
        ? 'Renseignez vos informations pour générer votre affiche de candidature.'
        : 'Affichez votre soutien à l’équipe NOUVELLE VISION en quelques secondes.';
    }
    showStep('form');
    scrollToWizard();
    setTimeout(function () {
      var first = bureau ? el.memberName : el.supportName;
      if (first) { first.focus(); }
    }, 350);
  }

  function backToRole() {
    clearErrors();
    showStep('role');
    scrollToWizard();
    if (el.roleSelect) { el.roleSelect.focus(); }
  }

  function validateForm() {
    clearErrors();
    var valid = true;
    var firstInvalid = null;
    var data = buildData();

    function check(input, condition, message) {
      if (!condition) {
        setFieldError(input, message);
        valid = false;
        if (!firstInvalid) { firstInvalid = input; }
      }
    }

    var nameInput = state.role === 'bureau' ? el.memberName : el.supportName;
    check(nameInput,
      data.name.length >= 2 && data.name.length <= 80,
      'Indiquez votre nom (2 à 80 caractères).');

    var firstnameInput = state.role === 'bureau' ? el.memberFirstname : el.supportFirstname;
    check(firstnameInput, data.prenoms.length >= 2 && data.prenoms.length <= 120,
      'Indiquez vos prénoms (2 à 120 caractères).');

    if (state.role === 'bureau') {
      check(el.memberPosition, !!data.position, 'Choisissez le poste convoité.');
      if (!state.photos.bureau) {
        setFieldError(el.memberPhoto, 'Une photo est obligatoire pour une affiche de membre du bureau.');
        valid = false;
        if (!firstInvalid) { firstInvalid = el.memberPhotoDrop; }
      }
    } else {
      check(el.supportProfession, data.profession.length >= 2 && data.profession.length <= 80,
        'Indiquez votre profession (2 à 80 caractères).');
    }

    if (!valid && firstInvalid && firstInvalid.focus) { firstInvalid.focus(); }
    return valid;
  }

  function requireValid() {
    if (validateForm()) { return true; }
    showStep('form');
    scrollToWizard();
    toast('Vérifiez les champs signalés avant de continuer.');
    return false;
  }

  function generate() {
    if (!requireValid()) { return; }
    showStep('preview');
    scrollToWizard();
    updatePreview();
  }

  function openModal(modal, focusTarget) {
    if (!modal) { return; }
    state.lastFocus = document.activeElement;
    modal.hidden = false;
    document.body.classList.add('modal-open');
    var target = focusTarget || modal.querySelector('button, input, canvas');
    if (target && target.focus) { target.focus(); }
  }

  function closeModal(modal) {
    if (!modal) { return; }
    modal.hidden = true;
    var open = document.querySelector('.modal:not([hidden])');
    if (!open) { document.body.classList.remove('modal-open'); }
    if (state.lastFocus && state.lastFocus.focus) { state.lastFocus.focus(); }
  }

  function cropDimensions() {
    return { w: 640, h: 800 };
  }

  function cropTransform(crop) {
    var dim = cropDimensions();
    var base = Math.max(dim.w / crop.image.naturalWidth, dim.h / crop.image.naturalHeight);
    var scale = base * crop.zoom;
    var maxX = Math.max(0, (crop.image.naturalWidth * scale - dim.w) / 2);
    var maxY = Math.max(0, (crop.image.naturalHeight * scale - dim.h) / 2);
    crop.offsetX = Math.max(-maxX, Math.min(maxX, crop.offsetX));
    crop.offsetY = Math.max(-maxY, Math.min(maxY, crop.offsetY));
    return {
      scale: scale,
      x: (dim.w - crop.image.naturalWidth * scale) / 2 + crop.offsetX,
      y: (dim.h - crop.image.naturalHeight * scale) / 2 + crop.offsetY,
      w: crop.image.naturalWidth * scale,
      h: crop.image.naturalHeight * scale
    };
  }

  function drawCrop() {
    if (!state.crop || !el.cropCanvas) { return; }
    var dim = cropDimensions();
    var ctx = el.cropCanvas.getContext('2d');
    ctx.fillStyle = '#061228';
    ctx.fillRect(0, 0, dim.w, dim.h);
    var t = cropTransform(state.crop);
    ctx.drawImage(state.crop.image, t.x, t.y, t.w, t.h);

    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,.28)';
    ctx.lineWidth = 2;
    for (var i = 1; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo((dim.w / 3) * i, 0); ctx.lineTo((dim.w / 3) * i, dim.h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, (dim.h / 3) * i); ctx.lineTo(dim.w, (dim.h / 3) * i); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(242,193,78,.85)';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, dim.w - 6, dim.h - 6);
    ctx.restore();
  }

  function openCrop(file, which) {
    if (!file) { return; }
    if (!/^image\//.test(file.type)) {
      toast('Choisissez un fichier image (JPG, PNG ou WebP).');
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      toast('La photo ne doit pas dépasser 12 Mo.');
      return;
    }
    var objectUrl = URL.createObjectURL(file);
    loadImage(objectUrl).then(function (image) {
      if (!image) {
        URL.revokeObjectURL(objectUrl);
        toast('Cette image n’a pas pu être lue. Essayez un autre fichier.');
        return;
      }
      state.crop = { image: image, url: objectUrl, zoom: 1, offsetX: 0, offsetY: 0, which: which, pointer: null };
      if (el.cropZoom) { el.cropZoom.value = '100'; }
      if (el.cropZoomValue) { el.cropZoomValue.textContent = '100 %'; }
      if (el.cropHint) {
        el.cropHint.textContent = which === 'bureau'
          ? 'Positionnez le visage dans le cadre, puis appliquez.'
          : 'Positionnez votre photo dans le cadre, puis appliquez.';
      }
      drawCrop();
      openModal(el.cropModal, el.cropApply);
    });
  }

  function closeCrop(apply) {
    var crop = state.crop;
    if (!crop) { return; }
    if (apply) {
      var source = el.cropCanvas;
      var dim = cropDimensions();
      var factor = 800 / dim.w;
      var out = document.createElement('canvas');
      out.width = 800;
      out.height = 1000;
      var ctx = out.getContext('2d');
      ctx.scale(factor, factor);
      var t = cropTransform(crop);
      ctx.drawImage(crop.image, t.x, t.y, t.w, t.h);
      var dataUrl = out.toDataURL('image/jpeg', 0.92);
      loadImage(dataUrl).then(function (image) {
        state.photos[crop.which] = { image: image, dataUrl: dataUrl };
        syncPhoto(crop.which);
        schedulePreview();
        toast('Photo recadrée et ajoutée à l’affiche.');
      });
    } else {
      var input = crop.which === 'bureau' ? el.memberPhoto : el.supportPhoto;
      if (input) { input.value = ''; }
    }
    URL.revokeObjectURL(crop.url);
    state.crop = null;
    closeModal(el.cropModal);
  }

  function syncPhoto(which) {
    var photo = state.photos[which];
    var thumb = which === 'bureau' ? el.memberPhotoThumb : el.supportPhotoThumb;
    var drop = which === 'bureau' ? el.memberPhotoDrop : el.supportPhotoDrop;
    var modify = which === 'bureau' ? el.memberPhotoModify : el.supportPhotoModify;
    var remove = which === 'bureau' ? el.memberPhotoRemove : el.supportPhotoRemove;
    var hint = which === 'bureau' ? el.memberPhotoHint : el.supportPhotoHint;

    if (thumb) {
      if (photo) { thumb.src = photo.dataUrl; thumb.hidden = false; }
      else { thumb.removeAttribute('src'); thumb.hidden = true; }
    }
    if (drop) { drop.hidden = !!photo; }
    if (modify) { modify.hidden = !photo; }
    if (remove) { remove.hidden = !photo; }
    if (hint) {
      hint.textContent = photo
        ? 'Photo prête. Vous pouvez la modifier ou la retirer.'
        : (which === 'bureau' ? 'Photo obligatoire · JPG, PNG ou WebP · 12 Mo max.'
          : 'Facultative : sans photo, vos initiales seront affichées.');
    }
    setFieldError(which === 'bureau' ? el.memberPhoto : el.supportPhoto, '');
  }

  function removePhoto(which) {
    state.photos[which] = null;
    var input = which === 'bureau' ? el.memberPhoto : el.supportPhoto;
    if (input) { input.value = ''; }
    syncPhoto(which);
    schedulePreview();
  }

  function canvasToBlob(canvas) {
    return new Promise(function (resolve, reject) {
      canvas.toBlob(function (blob) {
        if (blob) { resolve(blob); } else { reject(new Error('Export PNG impossible.')); }
      }, 'image/png');
    });
  }

  function downloadBlob(blob, name) {
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  function withBusy(button, task) {
    if (!button) { return Promise.resolve().then(task); }
    button.disabled = true;
    return Promise.resolve().then(task).then(function (result) {
      button.disabled = false;
      return result;
    }, function (error) {
      button.disabled = false;
      throw error;
    });
  }

  function download() {
    if (!requireValid()) { return; }
    withBusy(el.btnDownload, function () {
      return POSTER.render(el.posterCanvas, buildData())
        .then(canvasToBlob)
        .then(function (blob) {
          downloadBlob(blob, fileName());
          toast('Affiche téléchargée en PNG (1080 × 1350 px).');
        })
        .catch(function () { toast('Le téléchargement a échoué. Réessayez.'); });
    });
  }

  function nativeShare() {
    if (!requireValid()) { return; }
    withBusy(el.btnShare, function () {
      return POSTER.render(el.posterCanvas, buildData())
        .then(canvasToBlob)
        .then(function (blob) {
          var name = fileName();
          var file = typeof File === 'function'
            ? new File([blob], name, { type: 'image/png' })
            : blob;
          var text = shareText() + ' ' + publicUrl();
          var payload = { title: 'NOUVELLE VISION — AEN Abomey-Calavi', text: text };

          if (navigator.share) {
            var canShareFile = false;
            try {
              canShareFile = !!(navigator.canShare && navigator.canShare({ files: [file] }));
            } catch (ignore) { canShareFile = false; }

            if (canShareFile) {
              payload.files = [file];
              return navigator.share(payload).then(function () {
                toast('Affiche partagée. Choisissez la destination dans votre application.');
              }).catch(function (error) {
                if (error && error.name === 'AbortError') { return; }
                downloadBlob(blob, name);
                toast('Partage impossible : affiche téléchargée pour publication manuelle.');
              });
            }

            return navigator.share(payload).then(function () {
              toast('Lien et message partagés. Vous pourrez joindre l’affiche depuis votre application.');
            }).catch(function (error) {
              if (error && error.name === 'AbortError') { return; }
              downloadBlob(blob, name);
              toast('Partage natif indisponible : affiche téléchargée à la place.');
            });
          }

          downloadBlob(blob, name);
          toast('Partage natif indisponible sur ce navigateur : affiche téléchargée.');
        })
        .catch(function () { toast('Le partage a échoué. Utilisez le téléchargement PNG.'); });
    });
  }

  function shareWhatsapp() {
    if (!requireValid()) { return; }
    var text = shareText() + ' ' + publicUrl();
    var url = 'https://wa.me/?text=' + encodeURIComponent(text);
    var opened = window.open(url, '_blank', 'noopener,noreferrer');
    if (!opened) {
      toast('Ouverture bloquée : autorisez les fenêtres surgissantes pour WhatsApp.');
    } else {
      toast('WhatsApp s’ouvre avec le message prérempli. Joignez l’affiche téléchargée.');
    }
  }

  function shareFacebook() {
    if (!requireValid()) { return; }
    var url = 'https://www.facebook.com/sharer/sharer.php?u=' +
      encodeURIComponent(publicUrl()) + '&quote=' + encodeURIComponent(shareText());
    var opened = window.open(url, '_blank', 'noopener,noreferrer');
    if (!opened) {
      toast('Ouverture bloquée : autorisez les fenêtres surgissantes pour Facebook.');
    } else {
      toast('Facebook s’ouvre avec le lien du site. Publiez ensuite avec votre affiche.');
    }
  }

  function copyLink() {
    var text = shareText() + ' ' + publicUrl();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        toast('Message et lien copiés dans le presse-papiers.');
      }).catch(function () { legacyCopy(text); });
    } else {
      legacyCopy(text);
    }
  }

  function legacyCopy(text) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand('copy');
      toast('Message et lien copiés dans le presse-papiers.');
    } catch (ignore) {
      toast('Copie indisponible : sélectionnez le lien affiché ci-dessus.');
    }
    document.body.removeChild(area);
  }

  function zoomPreview() {
    if (!requireValid()) { return; }
    if (!el.zoomImage) { return; }
    el.zoomImage.src = el.posterCanvas.toDataURL('image/png');
    el.zoomImage.alt = 'Aperçu agrandi de votre affiche NOUVELLE VISION';
    openModal(el.zoomModal, el.zoomClose);
  }

  function restart() {
    clearTimeout(state.renderTimer);
    state.role = null;
    state.photos = { bureau: null, soutien: null };
    state.renderToken++;
    if (el.memberForm) { el.memberForm.reset(); }
    if (el.supportForm) { el.supportForm.reset(); }
    if (el.roleForm) { el.roleForm.reset(); }
    if (el.roleSelect) { el.roleSelect.value = ''; }
    clearErrors();
    syncPhoto('bureau');
    syncPhoto('soutien');
    showStep('role');
    scrollToWizard();
    toast('Prêt pour une nouvelle affiche.');
    if (el.roleSelect) { el.roleSelect.focus(); }
  }

  function bindFile(which) {
    var input = which === 'bureau' ? el.memberPhoto : el.supportPhoto;
    var drop = which === 'bureau' ? el.memberPhotoDrop : el.supportPhotoDrop;
    var modify = which === 'bureau' ? el.memberPhotoModify : el.supportPhotoModify;
    var remove = which === 'bureau' ? el.memberPhotoRemove : el.supportPhotoRemove;

    if (drop) { drop.addEventListener('click', function () { if (input) { input.click(); } }); }
    if (modify) { modify.addEventListener('click', function () { if (input) { input.click(); } }); }
    if (remove) { remove.addEventListener('click', function () { removePhoto(which); }); }
    if (input) {
      input.addEventListener('change', function (event) {
        var file = event.target.files && event.target.files[0];
        if (file) { openCrop(file, which); }
      });
    }
  }

  function init() {
    el = {
      toast: $('toast'),
      wizard: $('wizard'),
      roleForm: $('roleForm'),
      roleSelect: $('roleSelect'),
      stepRole: $('stepRole'),
      stepForm: $('stepForm'),
      stepPreview: $('stepPreview'),
      formTitle: $('formTitle'),
      formIntro: $('formIntro'),
      memberForm: $('memberForm'),
      supportForm: $('supportForm'),
      memberName: $('memberName'),
      memberFirstname: $('memberFirstname'),
      memberPosition: $('memberPosition'),
      supportName: $('supportName'),
      supportFirstname: $('supportFirstname'),
      supportProfession: $('supportProfession'),
      memberPhoto: $('memberPhoto'),
      supportPhoto: $('supportPhoto'),
      memberPhotoDrop: $('memberPhotoDrop'),
      supportPhotoDrop: $('supportPhotoDrop'),
      memberPhotoModify: $('memberPhotoModify'),
      supportPhotoModify: $('supportPhotoModify'),
      memberPhotoRemove: $('memberPhotoRemove'),
      supportPhotoRemove: $('supportPhotoRemove'),
      memberPhotoThumb: $('memberPhotoThumb'),
      supportPhotoThumb: $('supportPhotoThumb'),
      memberPhotoHint: $('memberPhotoHint'),
      supportPhotoHint: $('supportPhotoHint'),
      posterCanvas: $('posterCanvas'),
      previewStatus: $('previewStatus'),
      cropModal: $('cropModal'),
      cropCanvas: $('cropCanvas'),
      cropZoom: $('cropZoom'),
      cropZoomValue: $('cropZoomValue'),
      cropHint: $('cropHint'),
      cropCancel: $('cropCancel'),
      cropApply: $('cropApply'),
      zoomModal: $('zoomModal'),
      zoomImage: $('zoomImage'),
      zoomClose: $('zoomClose'),
      shareUrlText: $('shareUrlText')
    };

    if (!el.posterCanvas || !POSTER) { return; }

    populate(el.memberPosition, CONFIG.positions, 'Choisissez un poste');
    fillDatalist($('professionList'), CONFIG.professions);
    if (el.shareUrlText) { el.shareUrlText.textContent = publicUrl(); }
    syncPhoto('bureau');
    syncPhoto('soutien');
    showStep('role');

    el.roleForm.addEventListener('submit', function (event) { event.preventDefault(); chooseRole(); });
    el.roleSelect.addEventListener('change', function () { setFieldError(el.roleSelect, ''); });

    var backButtons = document.querySelectorAll('[data-back-role]');
    for (var i = 0; i < backButtons.length; i++) {
      backButtons[i].addEventListener('click', backToRole);
    }

    var generateButtons = document.querySelectorAll('[data-generate]');
    for (var j = 0; j < generateButtons.length; j++) {
      generateButtons[j].addEventListener('click', generate);
    }

    var tracked = [
      el.memberName, el.memberFirstname, el.memberPosition,
      el.supportName, el.supportFirstname, el.supportProfession
    ];
    tracked.forEach(function (input) {
      if (!input) { return; }
      var handler = function () { setFieldError(input, ''); schedulePreview(); };
      input.addEventListener('input', handler);
      input.addEventListener('change', handler);
    });

    bindFile('bureau');
    bindFile('soutien');

    if (el.cropCanvas) {
      el.cropCanvas.width = 640;
      el.cropCanvas.height = 800;
      el.cropCanvas.addEventListener('pointerdown', function (event) {
        if (!state.crop) { return; }
        state.crop.pointer = { x: event.clientX, y: event.clientY };
        try { el.cropCanvas.setPointerCapture(event.pointerId); } catch (ignore) {}
      });
      el.cropCanvas.addEventListener('pointermove', function (event) {
        if (!state.crop || !state.crop.pointer) { return; }
        var rect = el.cropCanvas.getBoundingClientRect();
        var dx = (event.clientX - state.crop.pointer.x) * 640 / rect.width;
        var dy = (event.clientY - state.crop.pointer.y) * 800 / rect.height;
        state.crop.pointer = { x: event.clientX, y: event.clientY };
        state.crop.offsetX += dx;
        state.crop.offsetY += dy;
        drawCrop();
      });
      var release = function () { if (state.crop) { state.crop.pointer = null; } };
      el.cropCanvas.addEventListener('pointerup', release);
      el.cropCanvas.addEventListener('pointercancel', release);
      el.cropCanvas.addEventListener('lostpointercapture', release);
    }

    if (el.cropZoom) {
      el.cropZoom.addEventListener('input', function () {
        if (!state.crop) { return; }
        state.crop.zoom = Number(el.cropZoom.value) / 100;
        if (el.cropZoomValue) { el.cropZoomValue.textContent = el.cropZoom.value + ' %'; }
        drawCrop();
      });
    }
    if (el.cropCancel) { el.cropCancel.addEventListener('click', function () { closeCrop(false); }); }
    if (el.cropApply) { el.cropApply.addEventListener('click', function () { closeCrop(true); }); }

    var zoomOpen = $('btnZoom');
    var zoomCloseButtons = document.querySelectorAll('[data-close-zoom]');
    if (zoomOpen) { zoomOpen.addEventListener('click', zoomPreview); }
    for (var k = 0; k < zoomCloseButtons.length; k++) {
      zoomCloseButtons[k].addEventListener('click', function () { closeModal(el.zoomModal); });
    }

    var buttons = [
      ['btnDownload', download],
      ['btnShare', nativeShare],
      ['btnWhatsapp', shareWhatsapp],
      ['btnFacebook', shareFacebook],
      ['btnCopy', copyLink],
      ['btnRestart', restart]
    ];
    buttons.forEach(function (pair) {
      var button = $(pair[0]);
      if (button) { button.addEventListener('click', pair[1]); }
    });

    document.querySelectorAll('.modal').forEach(function (modal) {
      modal.addEventListener('click', function (event) {
        if (event.target === modal) {
          if (modal === el.cropModal) { closeCrop(false); }
          else { closeModal(modal); }
        }
      });
    });

    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape') { return; }
      if (el.cropModal && !el.cropModal.hidden) { closeCrop(false); }
      else if (el.zoomModal && !el.zoomModal.hidden) { closeModal(el.zoomModal); }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
