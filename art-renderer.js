/* Hollow Crypt art foundation: two eight-direction pose atlases.
 * Presentation only. No simulation, storage, random numbers, or runtime alpha scans.
 * See assets/art-foundation/README.md for provenance and limitations.
 */
(function (root, factory) {
  'use strict';
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.HollowCryptArt = api;
}(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
  'use strict';

  function freeze(value) {
    if (value && typeof value === 'object' && !Object.isFrozen(value)) {
      Object.keys(value).forEach(function (key) { freeze(value[key]); });
      Object.freeze(value);
    }
    return value;
  }

  var manifest = freeze({
    version: 1,
    kind: 'directional-pose-atlas',
    logicalHeight: 46,
    directions: ['S', 'SW', 'W', 'NW', 'N', 'NE', 'E', 'SE'],
    shadow: {radiusX: 9.5, radiusY: 3, opacity: 0.26},
    assets: {
      Sword: {
        id: 'warrior-sword',
        src: 'assets/art-foundation/warrior-sword.webp',
        width: 1774, height: 887, columns: 4, rows: 2,
        frames: [
          {direction:'S',sx:129,sy:67,sw:192,sh:324,footX:116.5,footY:322,bodyHeight:320},
          {direction:'SW',sx:553,sy:67,sw:219,sh:324,footX:118.5,footY:322,bodyHeight:320},
          {direction:'W',sx:992,sy:67,sw:193,sh:324,footX:113.5,footY:322,bodyHeight:320},
          {direction:'NW',sx:1465,sy:67,sw:174,sh:324,footX:70.5,footY:322,bodyHeight:320},
          {direction:'N',sx:151,sy:509,sw:200,sh:326,footX:87,footY:324,bodyHeight:322},
          {direction:'NE',sx:569,sy:509,sw:223,sh:326,footX:107.5,footY:324,bodyHeight:322},
          {direction:'E',sx:1022,sy:509,sw:168,sh:326,footX:86,footY:324,bodyHeight:322},
          {direction:'SE',sx:1449,sy:509,sw:162,sh:326,footX:98,footY:324,bodyHeight:322}
        ]
      },
      Axe: {
        id: 'warrior-axe',
        src: 'assets/art-foundation/warrior-axe.webp',
        width: 1774, height: 887, columns: 4, rows: 2,
        frames: [
          {direction:'S',sx:142,sy:46,sw:220,sh:356,footX:138.5,footY:354,bodyHeight:352},
          {direction:'SW',sx:546,sy:49,sw:244,sh:358,footX:135,footY:356,bodyHeight:354},
          {direction:'W',sx:987,sy:49,sw:213,sh:357,footX:124.5,footY:355,bodyHeight:353},
          {direction:'NW',sx:1421,sy:49,sw:231,sh:357,footX:98,footY:355,bodyHeight:353},
          {direction:'N',sx:145,sy:494,sw:225,sh:352,footX:88,footY:350,bodyHeight:348},
          {direction:'NE',sx:572,sy:494,sw:224,sh:355,footX:100,footY:353,bodyHeight:351},
          {direction:'E',sx:1014,sy:495,sw:193,sh:354,footX:86,footY:352,bodyHeight:350},
          {direction:'SE',sx:1430,sy:495,sw:188,sh:357,footX:111.5,footY:355,bodyHeight:353}
        ]
      }
    }
  });

  var state = 'idle', loaded = 0, errors = [], images = Object.create(null);
  var preloadPromise = null;
  var defaultBase = '';
  // Capture the module's own directory once. No canvas or page inspection is needed.
  if (root.document && root.document.currentScript && root.document.currentScript.src) {
    defaultBase = root.document.currentScript.src.replace(/[^/]*$/, '');
  }

  function status() {
    return {
      state: state,
      ready: state === 'ready',
      loaded: loaded,
      total: 2,
      errors: errors.slice()
    };
  }

  function resolveSource(base, relative) {
    if (!base) return relative;
    return base.replace(/\/?$/, '/') + relative;
  }

  function load(options) {
    if (preloadPromise) return preloadPromise;
    options = options && typeof options === 'object' ? options : {};
    var factory = typeof options.imageFactory === 'function'
      ? options.imageFactory
      : typeof root.Image === 'function' ? function () { return new root.Image(); } : null;
    var base = typeof options.baseUrl === 'string' ? options.baseUrl : defaultBase;
    var timeout = Number.isFinite(options.timeoutMs)
      ? Math.max(1, Math.min(60000, options.timeoutMs)) : 15000;
    state = 'loading';
    loaded = 0;
    errors = [];

    function loadAsset(name) {
      var asset = manifest.assets[name];
      return new Promise(function (resolve) {
        var image = null, timer = null, finished = false;
        function complete(success) {
          if (finished) return;
          finished = true;
          if (timer !== null && typeof root.clearTimeout === 'function') root.clearTimeout(timer);
          if (image) {
            image.onload = null;
            image.onerror = null;
          }
          if (success) {
            images[name] = image;
            loaded++;
          } else errors.push(asset.id);
          resolve(success);
        }
        if (!factory) { complete(false); return; }
        try {
          image = factory();
          if (!image || typeof image !== 'object') { complete(false); return; }
          image.onload = function () {
            var width = Number(image.naturalWidth || image.width);
            var height = Number(image.naturalHeight || image.height);
            complete(width === asset.width && height === asset.height);
          };
          image.onerror = function () { complete(false); };
          if (typeof root.setTimeout === 'function') {
            timer = root.setTimeout(function () { complete(false); }, timeout);
          }
          image.src = resolveSource(base, asset.src);
        } catch (error) {
          complete(false);
        }
      });
    }

    // All-or-nothing readiness keeps selection and classic fallback predictable.
    // Each asset promise resolves on error, so there is no unhandled rejection.
    preloadPromise = Promise.all(['Sword', 'Axe'].map(loadAsset)).then(function (results) {
      state = results.every(Boolean) ? 'ready' : 'error';
      // Failure reporting follows the manifest order, not network completion order.
      errors.sort(function (a, b) {
        return ['warrior-sword', 'warrior-axe'].indexOf(a) - ['warrior-sword', 'warrior-axe'].indexOf(b);
      });
      return status();
    });
    return preloadPromise;
  }

  function directionForFacing(facing) {
    if (!Number.isFinite(facing)) return 0;
    var circle = Math.PI * 2, sector = Math.PI / 4;
    var angle = ((facing - Math.PI / 2) % circle + circle) % circle;
    return Math.floor((angle + sector / 2) / sector) % 8;
  }

  function drawHero(ctx, actor) {
    if (state !== 'ready' || !actor || actor.cls !== 'Warrior'
      || (actor.weapon !== 'Sword' && actor.weapon !== 'Axe')
      || !Number.isFinite(actor.x) || !Number.isFinite(actor.y)
      || !ctx || typeof ctx.save !== 'function' || typeof ctx.restore !== 'function'
      || typeof ctx.translate !== 'function' || typeof ctx.drawImage !== 'function'
      || typeof ctx.beginPath !== 'function' || typeof ctx.ellipse !== 'function'
      || typeof ctx.fill !== 'function') return false;

    var asset = manifest.assets[actor.weapon];
    var frame = asset.frames[directionForFacing(actor.facing)];
    var scale = manifest.logicalHeight / frame.bodyHeight;
    var time = Number.isFinite(actor.time) ? actor.time : 0;
    var facing = Number.isFinite(actor.facing) ? actor.facing : Math.PI / 2;
    var attack = actor.attack === true ? 0.5
      : Number.isFinite(actor.attack) ? Math.max(0, Math.min(1, actor.attack)) : 0;
    var pulse = Math.sin(attack * Math.PI);
    var bob = actor.moving ? -Math.abs(Math.sin(time * 9)) * 0.8 : 0;
    var lean = Math.cos(facing) * (pulse * 0.075 - (actor.guard ? 0.025 : 0));
    var fade = actor.invulnerable && Math.floor(time * 12) % 2 !== 0 ? 0.45 : 1;
    var saved = false, painted = false;
    try {
      ctx.save();
      saved = true;
      ctx.translate(actor.x, actor.y);
      var alpha = Number.isFinite(ctx.globalAlpha) ? ctx.globalAlpha : 1;
      ctx.globalAlpha = alpha * fade * manifest.shadow.opacity;
      ctx.fillStyle = '#070b11';
      ctx.beginPath();
      ctx.ellipse(0, 0, manifest.shadow.radiusX, manifest.shadow.radiusY, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = alpha * fade;
      if (bob) ctx.translate(0, bob);
      if (lean && typeof ctx.rotate === 'function') ctx.rotate(lean);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(
        images[actor.weapon],
        frame.sx, frame.sy, frame.sw, frame.sh,
        -frame.footX * scale, -frame.footY * scale,
        frame.sw * scale, frame.sh * scale
      );
      painted = true;
    } catch (error) {
      // The caller renders its classic sprite if drawing unexpectedly fails.
      painted = false;
    } finally {
      if (saved) {
        try { ctx.restore(); } catch (error) { painted = false; }
      }
    }
    return painted;
  }

  var api = {
    manifest: manifest,
    load: load,
    status: status,
    directionForFacing: directionForFacing,
    drawHero: drawHero
  };
  Object.defineProperty(api, 'ready', {enumerable: true, get: function () { return state === 'ready'; }});
  Object.defineProperty(api, 'preload', {enumerable: true, get: function () { return load(); }});
  return Object.freeze(api);
}));
