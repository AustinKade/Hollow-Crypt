/* Hollow Crypt presentation renderer: authored Sword clips and directional poses.
 * The caller owns animation state, phase, facing, simulation, and damage timing.
 * Missing optional art falls back per weapon; this module never invents frames.
 */
(function (root, factory) {
  'use strict';
  var animationData = root.HollowCryptArtAnimationManifest || null;
  if (typeof module === 'object' && module.exports) {
    try { animationData = require('./art-animation-manifest.js'); } catch (error) { /* Pose fallback. */ }
    module.exports = factory(root, animationData);
  } else root.HollowCryptArt = factory(root, animationData);
}(typeof globalThis !== 'undefined' ? globalThis : this, function (root, animationData) {
  'use strict';

  function freeze(value) {
    if (value && typeof value === 'object' && !Object.isFrozen(value)) {
      Object.keys(value).forEach(function (key) { freeze(value[key]); });
      Object.freeze(value);
    }
    return value;
  }

  var manifest = {
    version: 2,
    kind: 'directional-clips-and-poses',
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
        "id": "warrior-axe",
        "src": "assets/art-foundation/warrior-axe.webp",
        "width": 448,
        "height": 232,
        "frames": [
          {
            "direction": "S",
            "sx": 6,
            "sy": 3,
            "sw": 84,
            "sh": 107,
            "footX": 50,
            "footY": 106,
            "bodyHeight": 102
          },
          {
            "direction": "SW",
            "sx": 119,
            "sy": 6,
            "sw": 94,
            "sh": 104,
            "footX": 49,
            "footY": 103,
            "bodyHeight": 102
          },
          {
            "direction": "W",
            "sx": 238,
            "sy": 5,
            "sw": 82,
            "sh": 106,
            "footX": 42,
            "footY": 104,
            "bodyHeight": 102
          },
          {
            "direction": "NW",
            "sx": 353,
            "sy": 3,
            "sw": 74,
            "sh": 106,
            "footX": 39,
            "footY": 106,
            "bodyHeight": 102
          },
          {
            "direction": "N",
            "sx": 24,
            "sy": 120,
            "sw": 74,
            "sh": 106,
            "footX": 32,
            "footY": 105,
            "bodyHeight": 102
          },
          {
            "direction": "NE",
            "sx": 132,
            "sy": 118,
            "sw": 84,
            "sh": 107,
            "footX": 36,
            "footY": 107,
            "bodyHeight": 102
          },
          {
            "direction": "E",
            "sx": 241,
            "sy": 122,
            "sw": 82,
            "sh": 104,
            "footX": 39,
            "footY": 103,
            "bodyHeight": 102
          },
          {
            "direction": "SE",
            "sx": 352,
            "sy": 120,
            "sw": 65,
            "sh": 106,
            "footX": 40,
            "footY": 105,
            "bodyHeight": 102
          }
        ],
        "columns": 4,
        "rows": 2
      },
      Mace: {
        "id": "warrior-mace",
        "src": "assets/art-foundation/warrior-mace.webp",
        "width": 512,
        "height": 256,
        "columns": 4,
        "rows": 2,
        "frames": [
          {
            "direction": "S",
            "sx": 20,
            "sy": 14,
            "sw": 88,
            "sh": 99,
            "footX": 41.05,
            "footY": 98.43,
            "bodyHeight": 102
          },
          {
            "direction": "SW",
            "sx": 146,
            "sy": 14,
            "sw": 91,
            "sh": 101,
            "footX": 58.4,
            "footY": 100.47,
            "bodyHeight": 102
          },
          {
            "direction": "W",
            "sx": 281,
            "sy": 14,
            "sw": 78,
            "sh": 101,
            "footX": 34.68,
            "footY": 100.72,
            "bodyHeight": 102
          },
          {
            "direction": "NW",
            "sx": 410,
            "sy": 14,
            "sw": 77,
            "sh": 100,
            "footX": 24.73,
            "footY": 100,
            "bodyHeight": 102
          },
          {
            "direction": "N",
            "sx": 20,
            "sy": 141,
            "sw": 89,
            "sh": 102,
            "footX": 27.54,
            "footY": 101.49,
            "bodyHeight": 102
          },
          {
            "direction": "NE",
            "sx": 148,
            "sy": 140,
            "sw": 89,
            "sh": 103,
            "footX": 47.94,
            "footY": 102.26,
            "bodyHeight": 102
          },
          {
            "direction": "E",
            "sx": 282,
            "sy": 140,
            "sw": 76,
            "sh": 103,
            "footX": 33.15,
            "footY": 103,
            "bodyHeight": 102
          },
          {
            "direction": "SE",
            "sx": 412,
            "sy": 140,
            "sw": 72,
            "sh": 103,
            "footX": 31.11,
            "footY": 103,
            "bodyHeight": 102
          }
        ]
      },
      Dagger: {
        "id": "rogue-dagger",
        "src": "assets/art-foundation/rogue-dagger.webp",
        "width": 512,
        "height": 256,
        "columns": 4,
        "rows": 2,
        "frames": [
          {
            "direction": "S",
            "sx": 29,
            "sy": 12,
            "sw": 70,
            "sh": 106,
            "footX": 35,
            "footY": 105,
            "bodyHeight": 102
          },
          {
            "direction": "SW",
            "sx": 158,
            "sy": 12,
            "sw": 67,
            "sh": 106,
            "footX": 35.5,
            "footY": 105,
            "bodyHeight": 102
          },
          {
            "direction": "W",
            "sx": 284,
            "sy": 14,
            "sw": 72,
            "sh": 104,
            "footX": 40.5,
            "footY": 103,
            "bodyHeight": 102
          },
          {
            "direction": "NW",
            "sx": 417,
            "sy": 17,
            "sw": 61,
            "sh": 101,
            "footX": 30.5,
            "footY": 100,
            "bodyHeight": 102
          },
          {
            "direction": "N",
            "sx": 25,
            "sy": 145,
            "sw": 77,
            "sh": 101,
            "footX": 36.5,
            "footY": 100,
            "bodyHeight": 102
          },
          {
            "direction": "NE",
            "sx": 158,
            "sy": 142,
            "sw": 67,
            "sh": 104,
            "footX": 32,
            "footY": 103,
            "bodyHeight": 102
          },
          {
            "direction": "E",
            "sx": 290,
            "sy": 140,
            "sw": 59,
            "sh": 106,
            "footX": 27.5,
            "footY": 105,
            "bodyHeight": 102
          },
          {
            "direction": "SE",
            "sx": 416,
            "sy": 140,
            "sw": 64,
            "sh": 106,
            "footX": 31,
            "footY": 105,
            "bodyHeight": 102
          }
        ]
      }
    }
  };

  var clipNames = ['walk', 'attack', 'guard', 'hit'];
  var weapons = ['Sword', 'Axe', 'Mace', 'Dagger'];
  var weaponClasses = Object.freeze({Sword:'Warrior',Axe:'Warrior',Mace:'Warrior',Dagger:'Rogue'});
  var clipSuffix = {walk:'Walk', attack:'Attack', guard:'Reactions', hit:'Reactions'};
  var assetNames = weapons.slice();
  manifest.clips = {Sword: {}, Axe: {}, Mace: {}, Dagger: {}};

  function object(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  function validFrame(frame, asset) {
    return object(frame) && manifest.directions.indexOf(frame.direction) >= 0
      && ['sx', 'sy', 'sw', 'sh'].every(function (key) { return Number.isInteger(frame[key]); })
      && frame.sx >= 0 && frame.sy >= 0 && frame.sw > 0 && frame.sh > 0
      && frame.sx + frame.sw <= asset.width && frame.sy + frame.sh <= asset.height
      && Number.isFinite(frame.footX) && frame.footX >= 0 && frame.footX <= frame.sw
      && Number.isFinite(frame.footY) && frame.footY >= 0 && frame.footY <= frame.sh;
  }

  // Only explicit, weapon-local asset names are accepted. An optional sheet
  // must not override a base pose, borrow another weapon's clip, or redirect
  // an image request outside the asset directory.
  if (object(animationData) && animationData.version === 1 && object(animationData.assets)
      && object(animationData.clips)) {
    weapons.forEach(function (weapon) {
      if (!Object.hasOwn(animationData.clips, weapon) || !object(animationData.clips[weapon])) return;
      var candidates = Object.create(null);
      ['Walk','Attack','Reactions'].forEach(function (suffix) {
        var name = weapon + suffix;
        if (!Object.hasOwn(animationData.assets, name)) return;
        var value = animationData.assets[name];
        var slug = weaponClasses[weapon].toLowerCase() + '-' + weapon.toLowerCase() + '-' + suffix.toLowerCase();
        var prefix = 'assets/art-foundation/' + slug;
        if (!object(value) || value.id !== slug
          || (value.src !== prefix + '.png' && value.src !== prefix + '.webp')
          || !Number.isInteger(value.width) || value.width <= 0 || value.width > 4096
          || !Number.isInteger(value.height) || value.height <= 0 || value.height > 4096
          || !Array.isArray(value.frames) || !value.frames.length || value.frames.length > 128
          || !value.frames.every(function (frame) { return validFrame(frame, value); })) return;
        candidates[name] = {
          id:value.id, src:value.src, width:value.width, height:value.height,
          frames:value.frames.map(function (frame) {
            return {direction:frame.direction,sx:frame.sx,sy:frame.sy,sw:frame.sw,sh:frame.sh,
              footX:frame.footX,footY:frame.footY};
          })
        };
      });
      clipNames.forEach(function (name) {
        var value = animationData.clips[weapon][name], expected = weapon + clipSuffix[name];
        if (!object(value) || value.asset !== expected || !Object.hasOwn(candidates, expected)
          || !Number.isFinite(value.referenceHeight) || value.referenceHeight <= 0
          || !Array.isArray(value.frames) || value.frames.length !== 8) return;
        var asset = candidates[expected];
        if (value.referenceHeight > asset.height) return;
        var animated = name === 'walk' || name === 'attack';
        var count = Array.isArray(value.frames[0]) ? value.frames[0].length : 0;
        if (count < (animated ? 2 : 1) || count > (animated ? 8 : 4)) return;
        // Temporary, explicit coverage exception for this one Dagger attack candidate.
        // All other clips (including Warrior) still require every direction.
        var partial = weapon === 'Dagger' && name === 'attack' && count === 4
          && Array.isArray(value.partialDirections) && value.partialDirections.join(',') === 'NE,SE';
        if (!value.frames.every(function (sequence, direction) {
          if (partial && (direction === 5 || direction === 7)) return Array.isArray(sequence) && sequence.length === 0;
          return Array.isArray(sequence) && sequence.length === count
            && new Set(sequence).size === count && sequence.every(function (index) {
              return Number.isInteger(index) && index >= 0 && index < asset.frames.length
                && asset.frames[index].direction === manifest.directions[direction];
            });
        })) return;
        manifest.clips[weapon][name] = {
          asset:expected,frames:value.frames.map(function (sequence) { return sequence.slice(); }),
          loop:name === 'walk',referenceHeight:value.referenceHeight
        };
        if (!Object.hasOwn(manifest.assets, expected)) assetNames.push(expected);
        manifest.assets[expected] = asset;
      });
    });
  }
  weapons.forEach(function (weapon) {
    manifest.clips[weapon].idle = {
      asset:weapon, frames:manifest.directions.map(function (_, index) { return [index]; }), loop:false
    };
  });
  freeze(manifest);

  // Only the selected weapon group is held by the gameplay renderer.
  // load() remains an explicit all-asset diagnostic, never used by the game.
  var records = Object.create(null), images = Object.create(null);
  assetNames.forEach(function (name) { records[name] = {state: 'idle', image: null, cancel: null}; });
  var groupKey = null, requested = [], selectionPromise = null, defaultBase = '';
  if (root.document && root.document.currentScript && root.document.currentScript.src) {
    defaultBase = root.document.currentScript.src.replace(/[^/]*$/, '');
  }

  function weaponAssets(weapon) {
    if (weapons.indexOf(weapon) < 0) return [];
    var group = [weapon];
    var clips = manifest.clips[weapon] || {};
    Object.keys(clips).forEach(function (name) {
      var asset = clips[name].asset;
      if (assetNames.indexOf(asset) >= 0 && group.indexOf(asset) < 0) group.push(asset);
    });
    return group;
  }

  function status() {
    var states = {}, loaded = 0, pending = 0, errors = [], residentBytes = 0, requestedBytes = 0;
    assetNames.forEach(function (name) {
      var value = records[name].state;
      states[name] = value;
      if (requested.indexOf(name) < 0) return;
      var bytes = manifest.assets[name].width * manifest.assets[name].height * 4;
      requestedBytes += bytes;
      if (value === 'ready') { loaded++; residentBytes += bytes; }
      else if (value === 'loading') pending++;
      else if (value === 'error') errors.push(manifest.assets[name].id);
    });
    var animations = {}, animationsByWeapon = {}, unavailable = false;
    weapons.forEach(function (weapon) {
      var statesForWeapon = {};
      clipNames.forEach(function (name) {
        var clip = manifest.clips[weapon][name];
        statesForWeapon[name] = clip ? records[clip.asset].state : 'unavailable';
        if (clip && statesForWeapon[name] === 'ready' && clip.frames.some(function (row) { return row.length === 0; })) statesForWeapon[name] = 'partial';
        // Missing or partial authored clips retain a safe fallback.
        if ((!clip || clip.frames.some(function (row) { return row.length === 0; })) && requested.indexOf(weapon) >= 0) unavailable = true;
      });
      animationsByWeapon[weapon] = statesForWeapon;
    });
    animations = animationsByWeapon[weapons.indexOf(groupKey) >= 0 ? groupKey : 'Sword'];
    return {
      state: loaded > 0 ? 'ready' : pending > 0 ? 'loading' : requested.length ? 'error' : 'idle',
      ready: loaded > 0,
      loaded: loaded,
      total: assetNames.length,
      requested: requested.length,
      selected: groupKey,
      pending: pending,
      // Estimates of decoded RGBA storage, not browser heap measurements.
      residentBytes: residentBytes,
      requestedBytes: requestedBytes,
      degraded: errors.length > 0 || unavailable,
      errors: errors,
      assets: states,
      animations: animations,
      animationsByWeapon: animationsByWeapon
    };
  }

  function resolveSource(base, relative) {
    return base ? base.replace(/\/?$/, '/') + relative : relative;
  }

  function releaseAsset(name) {
    var record = records[name], image = record.image;
    if (record.cancel) record.cancel();
    delete images[name];
    record.state = 'idle';
    record.image = null;
    record.promise = null;
    record.cancel = null;
    // Detach the source when available; the browser may retain HTTP/cache data.
    // The renderer retains no reference to the discarded decoded image.
    if (image && typeof image.removeAttribute === 'function') {
      try { image.removeAttribute('src'); } catch (error) { /* Reference already released. */ }
    }
  }

  function loadAsset(name, options) {
    var record = records[name];
    if (record.state === 'ready' || record.state === 'error') return Promise.resolve(record.state === 'ready');
    if (record.state === 'loading' && record.promise) return record.promise;
    var asset = manifest.assets[name];
    var factory = typeof options.imageFactory === 'function' ? options.imageFactory
      : typeof root.Image === 'function' ? function () { return new root.Image(); } : null;
    var baseUrl = typeof options.baseUrl === 'string' ? options.baseUrl : defaultBase;
    var timeout = Number.isFinite(options.timeoutMs)
      ? Math.max(1, Math.min(60000, options.timeoutMs)) : 15000;
    record.state = 'loading';
    record.promise = new Promise(function (resolve) {
      var image = null, timer = null, finished = false;
      function complete(next) {
        if (finished) return;
        finished = true;
        try {
          if (timer !== null && typeof root.clearTimeout === 'function') root.clearTimeout(timer);
          if (image) { image.onload = null; image.onerror = null; }
        } catch (error) {
          if (next !== 'idle') next = 'error';
        }
        record.cancel = null;
        record.state = next;
        record.image = next === 'ready' ? image : null;
        if (next === 'ready') images[name] = image;
        else delete images[name];
        if (next === 'error' && image && typeof image.removeAttribute === 'function') {
          try { image.removeAttribute('src'); } catch (error) { /* Ignore cleanup failure. */ }
        }
        resolve(next === 'ready');
      }
      record.cancel = function () { complete('idle'); };
      if (!factory) { complete('error'); return; }
      try {
        image = factory();
        if (!image || typeof image !== 'object') { complete('error'); return; }
        record.image = image;
        image.onload = function () {
          try {
            var width = Number(image.naturalWidth || image.width);
            var height = Number(image.naturalHeight || image.height);
            complete(width === asset.width && height === asset.height ? 'ready' : 'error');
          } catch (error) { complete('error'); }
        };
        image.onerror = function () { complete('error'); };
        if (typeof root.setTimeout === 'function') {
          timer = root.setTimeout(function () { complete('error'); }, timeout);
        }
        image.src = resolveSource(baseUrl, asset.src);
      } catch (error) { complete('error'); }
    });
    return record.promise;
  }

  function requestGroup(key, names, options) {
    if (selectionPromise && groupKey === key) return selectionPromise;
    options = object(options) ? options : {};
    groupKey = key;
    requested = names.slice();
    assetNames.forEach(function (name) {
      if (requested.indexOf(name) < 0) releaseAsset(name);
    });
    selectionPromise = Promise.all(requested.map(function (name) {
      return loadAsset(name, options);
    })).then(function () { return status(); });
    return selectionPromise;
  }

  function selectWeapon(weapon, options) {
    var names = weaponAssets(weapon);
    return requestGroup(names.length ? weapon : null, names, options);
  }

  function load(options) {
    return requestGroup('all', assetNames, options);
  }

  function directionForFacing(facing) {
    if (!Number.isFinite(facing)) return 0;
    var circle = Math.PI * 2, sector = Math.PI / 4;
    var angle = ((facing - Math.PI / 2) % circle + circle) % circle;
    return Math.floor((angle + sector / 2) / sector) % 8;
  }

  function selectPresentation(actor) {
    var animation = object(actor.animation) ? actor.animation : null;
    var facing = animation && Number.isFinite(animation.facing) ? animation.facing : actor.facing;
    var direction = directionForFacing(facing);
    if (animation && clipNames.indexOf(animation.state) >= 0) {
      var clip = manifest.clips[actor.weapon][animation.state];
      if (clip && records[clip.asset].state === 'ready' && clip.frames[direction].length) {
        var sequence = clip.frames[direction];
        var phase = Number.isFinite(animation.phase) ? animation.phase : 0;
        phase = clip.loop ? ((phase % 1) + 1) % 1 : Math.max(0, Math.min(1, phase));
        var index = Math.min(sequence.length - 1, Math.floor(phase * sequence.length));
        return {
          asset: clip.asset,
          frame: manifest.assets[clip.asset].frames[sequence[index]],
          scale: manifest.logicalHeight / clip.referenceHeight,
          authored: true,
          procedural: false,
          facing: facing
        };
      }
    }
    if (records[actor.weapon].state !== 'ready') return null;
    var frame = manifest.assets[actor.weapon].frames[direction];
    return {
      asset: actor.weapon,
      frame: frame,
      scale: manifest.logicalHeight / frame.bodyHeight,
      authored: false,
      // The Axe's pose-only presentation is intentionally procedural.
      // Sword's missing authored clips remain quiet rather than fake frames.
      procedural: actor.weapon === 'Axe' || actor.weapon === 'Mace' || actor.weapon === 'Dagger' || !animation,
      facing: facing
    };
  }

  function drawHero(ctx, actor) {
    if (!actor || weapons.indexOf(actor.weapon) < 0
      || actor.cls !== weaponClasses[actor.weapon]
      || !Number.isFinite(actor.x) || !Number.isFinite(actor.y)
      || !ctx || typeof ctx.save !== 'function' || typeof ctx.restore !== 'function'
      || typeof ctx.translate !== 'function' || typeof ctx.drawImage !== 'function'
      || typeof ctx.beginPath !== 'function' || typeof ctx.ellipse !== 'function'
      || typeof ctx.fill !== 'function') return false;
    var selected = selectPresentation(actor);
    if (!selected) return false;
    var frame = selected.frame, scale = selected.scale;
    var time = Number.isFinite(actor.time) ? actor.time : 0;
    var facing = Number.isFinite(selected.facing) ? selected.facing : Math.PI / 2;
    var attack = actor.attack === true ? 0.5
      : Number.isFinite(actor.attack) ? Math.max(0, Math.min(1, actor.attack)) : 0;
    var bob = selected.procedural && actor.moving ? -Math.abs(Math.sin(time * 9)) * 0.8 : 0;
    var lean = selected.procedural
      ? Math.cos(facing) * (Math.sin(attack * Math.PI) * 0.075 - (actor.guard ? 0.025 : 0)) : 0;
    // Phase-controlled, grounded heavy-weapon fallback. This is an animated transform
    // of the existing pose, not a newly authored limb/weapon frame.
    if (selected.procedural && (actor.weapon === 'Axe' || actor.weapon === 'Mace') && object(actor.animation)) {
      var state = actor.animation.state;
      var rawPhase = Number.isFinite(actor.animation.phase) ? actor.animation.phase : 0;
      var phase = state === 'walk' ? ((rawPhase % 1) + 1) % 1 : Math.max(0, Math.min(1, rawPhase));
      var side = Math.cos(facing);
      bob = 0;
      lean = 0;
      if (state === 'walk') {
        // Subtle alternating weight shift anchored to actual distance.
        bob = -0.65 * Math.abs(Math.sin(phase * Math.PI * 2));
        lean = side * 0.025 * Math.sin(phase * Math.PI * 2);
      } else if (state === 'attack') {
        // Contact is immediate in the simulation. Weight the follow-through
        // early in the clip, then settle more slowly back to ready.
        var weight = phase < 0.22 ? 0.55 + 0.45 * phase / 0.22
          : Math.pow((1 - phase) / 0.78, 1.5);
        lean = side * 0.17 * weight;
      } else if (state === 'guard') lean = -side * 0.045;
      else if (state === 'hit') lean = -side * 0.10 * (1 - phase);
    }
    // Temporary Dagger motion uses a single ready pose; no fabricated frame cycle.
    if (selected.procedural && actor.weapon === 'Dagger' && object(actor.animation)) {
      var state = actor.animation.state;
      var phase = Number.isFinite(actor.animation.phase) ? actor.animation.phase : 0;
      phase = state === 'walk' ? ((phase % 1) + 1) % 1 : Math.max(0, Math.min(1, phase));
      bob = state === 'walk' ? -0.55 * Math.abs(Math.sin(phase * Math.PI * 2)) : 0;
      lean = Math.cos(facing) * (state === 'attack' ? 0.09 * (1-phase) : state === 'hit' ? -0.075 * (1-phase) : state === 'walk' ? 0.02*Math.sin(phase*Math.PI*2) : 0);
    }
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
        images[selected.asset],
        frame.sx, frame.sy, frame.sw, frame.sh,
        -frame.footX * scale, -frame.footY * scale,
        frame.sw * scale, frame.sh * scale
      );
      painted = true;
    } catch (error) {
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
    selectWeapon: selectWeapon,
    status: status,
    directionForFacing: directionForFacing,
    drawHero: drawHero
  };
  Object.defineProperty(api, 'ready', {enumerable: true, get: function () { return status().ready; }});
  Object.defineProperty(api, 'preload', {enumerable: true, get: function () { return load(); }});
  return Object.freeze(api);
}));
