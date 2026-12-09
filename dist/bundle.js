"use strict";
(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __commonJS = (cb, mod) => function __require() {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

  // ../../../AppData/Local/Temp/pralaya-build-7FbWVo/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../../../AppData/Local/Temp/pralaya-build-7FbWVo/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser4 = __toESM(require_phaser_global_shim());

  // src/audio.ts
  var MUSIC_SOURCES = {
    morning: "assets/audio/vetravati_morning.mp3",
    deluge: "assets/audio/pralaya_deluge.mp3",
    ocean: "assets/audio/ocean_voyage.mp3",
    sanctuary: "assets/audio/sanctuary_leaf.mp3"
  };
  var AudioManager = class {
    constructor(settings) {
      __publicField(this, "ctx", null);
      __publicField(this, "sfxBuffers", /* @__PURE__ */ new Map());
      __publicField(this, "tracks", /* @__PURE__ */ new Map());
      __publicField(this, "activeTrack", "none");
      __publicField(this, "unlocked", false);
      __publicField(this, "sfxLoadingStarted", false);
      __publicField(this, "settings");
      __publicField(this, "fadeRaf", null);
      __publicField(this, "submerged", false);
      __publicField(this, "droneGain", null);
      __publicField(this, "droneOscs", []);
      this.settings = { ...settings };
    }
    unlock() {
      if (this.unlocked) return;
      this.unlocked = true;
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
          if (this.ctx.state === "suspended") {
            this.ctx.resume().catch(() => {
            });
          }
        }
      } catch {
        this.ctx = null;
      }
      if (!this.sfxLoadingStarted) {
        this.sfxLoadingStarted = true;
        this.preloadSfx();
      }
      if (this.activeTrack !== "none") {
        this.playMusic(this.activeTrack);
      }
    }
    getOrCreateTrack(key) {
      let el = this.tracks.get(key);
      if (!el) {
        el = new Audio(MUSIC_SOURCES[key]);
        el.loop = true;
        el.preload = "metadata";
        this.tracks.set(key, el);
      }
      return el;
    }
    preloadSfx() {
      if (!this.ctx) return;
      const keys = [
        "step",
        "jump",
        "land",
        "splash",
        "bubble",
        "rope",
        "gate",
        "chime",
        "rumble",
        "resonance",
        "spear",
        "flare",
        "hurt"
      ];
      for (const key of keys) {
        fetch(`assets/audio/sfx_${key}.wav`).then((res) => res.ok ? res.arrayBuffer() : null).then((buf) => buf && this.ctx ? this.ctx.decodeAudioData(buf) : null).then((decoded) => {
          if (decoded) this.sfxBuffers.set(key, decoded);
        }).catch(() => {
        });
      }
    }
    updateSettings(settings) {
      this.settings = { ...settings };
      this.applyVolumes();
    }
    setSubmerged(isSubmerged) {
      if (this.submerged === isSubmerged) return;
      this.submerged = isSubmerged;
      this.applyVolumes();
    }
    applyVolumes() {
      const subScale = this.submerged ? 0.55 : 1;
      const mVol = this.settings.muted ? 0 : this.settings.musicVolume * 0.55 * subScale;
      for (const [key, el] of this.tracks.entries()) {
        el.volume = key === this.activeTrack ? mVol : 0;
      }
      if (this.droneGain && this.ctx) {
        const targetDrone = this.settings.muted ? 0 : this.settings.musicVolume * 0.035 * subScale;
        this.droneGain.gain.setTargetAtTime(targetDrone, this.ctx.currentTime, 0.25);
      }
    }
    /**
     * Subtle Sa-Pa tanpura acoustic harmonic bed active on peaceful & contemplative tracks.
     */
    syncTanpuraDrone(track) {
      if (!this.ctx) return;
      const shouldPlay = track === "morning" || track === "sanctuary";
      if (!shouldPlay) {
        if (this.droneGain) {
          this.droneGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.35);
        }
        return;
      }
      if (this.droneOscs.length === 0) {
        const gain = this.ctx.createGain();
        gain.gain.value = 0;
        const filter = this.ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 520;
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        for (const freq of [146.83, 220, 293.66]) {
          const osc = this.ctx.createOscillator();
          osc.type = "triangle";
          osc.frequency.value = freq;
          osc.connect(filter);
          osc.start();
          this.droneOscs.push(osc);
        }
        this.droneGain = gain;
      }
      this.applyVolumes();
    }
    playMusic(track) {
      if (this.fadeRaf !== null) {
        cancelAnimationFrame(this.fadeRaf);
        this.fadeRaf = null;
      }
      this.activeTrack = track;
      if (!this.unlocked) return;
      this.syncTanpuraDrone(track);
      const subScale = this.submerged ? 0.55 : 1;
      const mVol = this.settings.muted ? 0 : this.settings.musicVolume * 0.55 * subScale;
      for (const [key, el] of this.tracks.entries()) {
        if (key !== track && !el.paused) {
          el.pause();
        }
      }
      if (track === "none") return;
      const target = this.getOrCreateTrack(track);
      target.volume = mVol;
      if (target.paused) {
        target.play().catch(() => {
        });
      }
    }
    fadeMusicOut(durationMs = 2200) {
      if (this.droneGain && this.ctx) {
        this.droneGain.gain.setTargetAtTime(0, this.ctx.currentTime, durationMs / 2500);
      }
      if (this.activeTrack === "none") return;
      const active = this.tracks.get(this.activeTrack);
      if (!active) {
        this.activeTrack = "none";
        return;
      }
      const startVol = active.volume;
      const start = performance.now();
      const step = () => {
        const t = Math.min(1, (performance.now() - start) / durationMs);
        active.volume = Math.max(0, startVol * (1 - t));
        if (t < 1) {
          this.fadeRaf = requestAnimationFrame(step);
        } else {
          active.pause();
          this.activeTrack = "none";
          this.fadeRaf = null;
        }
      };
      this.fadeRaf = requestAnimationFrame(step);
    }
    /**
     * Acoustic Resonance harmonic chord differentiating State A (Present), State B (Remembered), and State C (Previous Creation).
     */
    playResonanceChord(state) {
      this.playSfx("resonance", 0.03, 0.85);
      if (!this.unlocked || this.settings.muted || !this.ctx) return;
      const freqs = state === "A" ? [293.66, 440] : state === "B" ? [293.66, 392, 587.33] : [261.63, 392, 523.25];
      const now = this.ctx.currentTime;
      const vol = Math.max(0, Math.min(0.12, this.settings.sfxVolume * 0.08));
      for (const f of freqs) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(f, now);
        g.gain.setValueAtTime(1e-3, now);
        g.gain.exponentialRampToValueAtTime(vol, now + 0.08);
        g.gain.exponentialRampToValueAtTime(8e-4, now + 1.15);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 1.2);
      }
    }
    playSfx(key, rateJitter = 0.08, volumeScale = 1) {
      if (!this.unlocked || this.settings.muted || !this.ctx) return;
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {
        });
      }
      const buffer = this.sfxBuffers.get(key);
      if (!buffer) return;
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      src.playbackRate.value = 1 + (Math.random() * 2 - 1) * rateJitter;
      const gain = this.ctx.createGain();
      const subAtten = this.submerged && key !== "bubble" && key !== "splash" ? 0.6 : 1;
      gain.gain.value = Math.max(0, Math.min(1, this.settings.sfxVolume * volumeScale * 0.75 * subAtten));
      src.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(0);
    }
  };

  // src/gameRules.ts
  var DEFAULT_KEYBINDINGS = {
    left: "KeyA",
    right: "KeyD",
    up: "KeyW",
    down: "KeyS",
    jump: "Space",
    crouch: "KeyC",
    interact: "KeyE",
    resonance: "KeyQ",
    preview: "KeyV",
    spearLight: "KeyJ",
    spearHeavy: "KeyK",
    dodge: "KeyL",
    flare: "KeyF",
    chart: "KeyM",
    journal: "KeyN",
    craft: "KeyI",
    reset: "KeyR"
  };
  var ACTION_LABELS = {
    left: "Move Left",
    right: "Move Right",
    up: "Climb Up / Swim Up",
    down: "Climb Down / Dive",
    jump: "Jump / Mantle",
    crouch: "Crouch",
    interact: "Interact / Board",
    resonance: "Resonance Shift",
    preview: "Resonance Preview",
    spearLight: "Spear Thrust",
    spearHeavy: "Heavy Spear Strike",
    dodge: "Dodge / Guard",
    flare: "Lantern Flare",
    chart: "World Chart",
    journal: "Survey Journal",
    craft: "Gear & Crafting",
    reset: "Safe Puzzle Reset"
  };
  var DEFAULT_SETTINGS = {
    musicVolume: 0.7,
    sfxVolume: 0.8,
    muted: false,
    reducedShake: false,
    reducedFlash: false,
    extendedBreath: false,
    highContrastPrompts: false,
    navigationAssist: false,
    simplifiedTiming: false,
    holdToSprint: true,
    subtitleSize: "normal",
    difficulty: "adventure",
    keybindings: { ...DEFAULT_KEYBINDINGS }
  };
  function createDefaultSave(slotId = 1) {
    return {
      schemaVersion: 3,
      slotId,
      savedAt: "",
      playTimeSeconds: 0,
      phase: "morning",
      currentRegion: "vetravati_opening",
      checkpointX: 110,
      checkpointY: 276,
      ropeRepaired: false,
      gateOpened: false,
      dialInspected: false,
      chapter1Completed: false,
      unlockedRegions: ["refuge", "drowned_capital"],
      completedRegions: [],
      rescuedSurvivors: ["Ketu"],
      equipment: ["rope_spool", "short_spear", "lantern"],
      materials: { timber: 3, fibre: 3, metal: 1, resin: 1 },
      boatLevel: 1,
      lanternLevel: 1,
      journalIds: ["fact_vetravati_deluge", "q_disappearing_stars"],
      sideQuests: {
        potter_instrument: "not_started",
        ketu_nav_marks: "active",
        ketu_family: "active"
      },
      navMarksFound: [],
      potterInstrumentFound: false,
      saltArchiveStabilized: false,
      saltFerryFreed: false,
      sanctuaryRestored: false,
      hintLevelUnlocked: {},
      endingReached: null,
      settings: {
        ...DEFAULT_SETTINGS,
        keybindings: { ...DEFAULT_KEYBINDINGS }
      }
    };
  }
  var TIDE_CYCLE_SECONDS = 80;
  function getTideState(timeSeconds, amplitude = 16) {
    const norm = (timeSeconds % TIDE_CYCLE_SECONDS + TIDE_CYCLE_SECONDS) % TIDE_CYCLE_SECONDS / TIDE_CYCLE_SECONDS;
    const wave = Math.sin(norm * Math.PI * 2 - Math.PI / 2);
    const waterOffsetY = Math.round(-wave * amplitude);
    if (norm < 0.25) {
      return { phase: "low", label: "TIDE: LOW", symbol: "\u25BC", waterOffsetY, progress: norm / 0.25 };
    }
    if (norm < 0.5) {
      return { phase: "rising", label: "TIDE: RISING", symbol: "\u25B2", waterOffsetY, progress: (norm - 0.25) / 0.25 };
    }
    if (norm < 0.75) {
      return { phase: "high", label: "TIDE: HIGH", symbol: "\u25A0", waterOffsetY, progress: (norm - 0.5) / 0.25 };
    }
    return { phase: "ebbing", label: "TIDE: EBBING", symbol: "\u25BD", waterOffsetY, progress: (norm - 0.75) / 0.25 };
  }
  function getNextRealityState(current, allowStateC) {
    if (allowStateC) {
      return current === "A" ? "B" : current === "B" ? "C" : "A";
    }
    return current === "A" ? "B" : "A";
  }
  var RESONANCE_SHIFT_COST = 20;
  function validateResonanceShift(px, py, nextState, platforms, charge, cost = RESONANCE_SHIFT_COST, halfW = 7, bodyH = 34) {
    if (charge < cost) {
      return { allowed: false, reason: "no_charge", adjustedY: py };
    }
    let adjustedY = py;
    for (const p of platforms) {
      if (p.oneWay) continue;
      const activeInNext = !p.states || p.states.includes(nextState);
      if (!activeInNext) continue;
      const overlaps = px + halfW > p.x && px - halfW < p.x + p.w && adjustedY - 2 > p.y && adjustedY - bodyH < p.y + p.h;
      if (overlaps) {
        if (adjustedY - p.y <= 36) {
          adjustedY = p.y;
        } else {
          return { allowed: false, reason: "blocked", adjustedY: py };
        }
      }
    }
    return { allowed: true, adjustedY };
  }
  function getDifficultyModifiers(difficulty, simplifiedTiming) {
    const baseMaxHp = difficulty === "story" ? 160 : difficulty === "challenge" ? 75 : 100;
    const damageMultiplier = difficulty === "story" ? 0.5 : difficulty === "challenge" ? 1.45 : 1;
    const telegraphBonusSeconds = (difficulty === "story" ? 0.35 : 0) + (simplifiedTiming ? 0.35 : 0);
    const coyoteSeconds = simplifiedTiming ? 0.2 : 0.12;
    return { maxHp: baseMaxHp, damageMultiplier, telegraphBonusSeconds, coyoteSeconds };
  }
  function canAffordCost(materials, cost) {
    return materials.timber >= (cost.timber ?? 0) && materials.fibre >= (cost.fibre ?? 0) && materials.metal >= (cost.metal ?? 0) && materials.resin >= (cost.resin ?? 0);
  }
  function isEndingBEligible(save) {
    return Boolean(save.sanctuaryRestored);
  }
  function formatPlayTime(seconds) {
    const s = Math.max(0, Math.floor(seconds));
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor(s % 3600 / 60);
    const secs = s % 60;
    if (hrs > 0) return `${hrs}h ${String(mins).padStart(2, "0")}m`;
    return `${mins}m ${String(secs).padStart(2, "0")}s`;
  }
  function formatKeyCode(code) {
    if (!code) return "?";
    if (code.startsWith("Key")) return code.slice(3);
    if (code.startsWith("Digit")) return code.slice(5);
    if (code === "Space") return "SPACE";
    if (code.startsWith("Arrow")) return code.slice(5).toUpperCase();
    return code.toUpperCase();
  }
  function hasProgressInSave(save) {
    return Boolean(
      save.savedAt || save.ropeRepaired || save.gateOpened || save.dialInspected || save.chapter1Completed || save.completedRegions.length > 0 || save.playTimeSeconds > 5
    );
  }
  function hydrateSaveData(raw, slotId = 1) {
    const base = createDefaultSave(slotId);
    if (!raw || typeof raw !== "object") return base;
    const r = raw;
    const s = r.settings && typeof r.settings === "object" ? r.settings : {};
    const m = r.materials && typeof r.materials === "object" ? r.materials : {};
    const kb = s.keybindings && typeof s.keybindings === "object" ? s.keybindings : {};
    const mergedKeys = { ...DEFAULT_KEYBINDINGS };
    for (const k of Object.keys(DEFAULT_KEYBINDINGS)) {
      if (typeof kb[k] === "string" && kb[k].length > 0) {
        mergedKeys[k] = kb[k];
      }
    }
    return {
      ...base,
      ...r,
      schemaVersion: 3,
      slotId: r.slotId === 2 || r.slotId === 3 ? r.slotId : slotId,
      savedAt: typeof r.savedAt === "string" ? r.savedAt : "",
      playTimeSeconds: Number.isFinite(r.playTimeSeconds) ? Math.max(0, r.playTimeSeconds) : 0,
      currentRegion: r.currentRegion || base.currentRegion,
      checkpointX: Number.isFinite(r.checkpointX) ? r.checkpointX : base.checkpointX,
      checkpointY: Number.isFinite(r.checkpointY) ? r.checkpointY : base.checkpointY,
      unlockedRegions: Array.isArray(r.unlockedRegions) && r.unlockedRegions.length > 0 ? r.unlockedRegions : [...base.unlockedRegions],
      completedRegions: Array.isArray(r.completedRegions) ? r.completedRegions : [],
      rescuedSurvivors: Array.isArray(r.rescuedSurvivors) && r.rescuedSurvivors.length > 0 ? r.rescuedSurvivors : [...base.rescuedSurvivors],
      equipment: Array.isArray(r.equipment) && r.equipment.length > 0 ? r.equipment : [...base.equipment],
      journalIds: Array.isArray(r.journalIds) && r.journalIds.length > 0 ? r.journalIds : [...base.journalIds],
      navMarksFound: Array.isArray(r.navMarksFound) ? r.navMarksFound : [],
      sideQuests: r.sideQuests && typeof r.sideQuests === "object" ? { ...base.sideQuests, ...r.sideQuests } : { ...base.sideQuests },
      hintLevelUnlocked: r.hintLevelUnlocked && typeof r.hintLevelUnlocked === "object" ? { ...r.hintLevelUnlocked } : {},
      boatLevel: Number.isFinite(r.boatLevel) ? Math.max(1, r.boatLevel) : 1,
      lanternLevel: Number.isFinite(r.lanternLevel) ? Math.max(1, r.lanternLevel) : 1,
      endingReached: r.endingReached === "carry_the_stories" || r.endingReached === "hold_the_shore" ? r.endingReached : null,
      materials: {
        timber: Number.isFinite(m.timber) ? Math.max(0, m.timber) : base.materials.timber,
        fibre: Number.isFinite(m.fibre) ? Math.max(0, m.fibre) : base.materials.fibre,
        metal: Number.isFinite(m.metal) ? Math.max(0, m.metal) : base.materials.metal,
        resin: Number.isFinite(m.resin) ? Math.max(0, m.resin) : base.materials.resin
      },
      settings: {
        ...DEFAULT_SETTINGS,
        ...s,
        musicVolume: Number.isFinite(s.musicVolume) ? Math.max(0, Math.min(1, s.musicVolume)) : DEFAULT_SETTINGS.musicVolume,
        sfxVolume: Number.isFinite(s.sfxVolume) ? Math.max(0, Math.min(1, s.sfxVolume)) : DEFAULT_SETTINGS.sfxVolume,
        difficulty: s.difficulty === "story" || s.difficulty === "challenge" ? s.difficulty : "adventure",
        subtitleSize: s.subtitleSize === "small" || s.subtitleSize === "large" ? s.subtitleSize : "normal",
        keybindings: mergedKeys
      }
    };
  }
  function serializeWithChecksum(save) {
    const payload = JSON.stringify(save);
    let hash = 2166136261;
    for (let i = 0; i < payload.length; i++) {
      hash ^= payload.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return JSON.stringify({ v: 3, crc: (hash >>> 0).toString(16), data: save });
  }
  function parseAndVerifyEnvelope(rawStr, slotId) {
    try {
      const parsed = JSON.parse(rawStr);
      if (parsed && typeof parsed === "object" && "data" in parsed && "crc" in parsed) {
        const payload = JSON.stringify(parsed.data);
        let hash = 2166136261;
        for (let i = 0; i < payload.length; i++) {
          hash ^= payload.charCodeAt(i);
          hash = Math.imul(hash, 16777619);
        }
        if ((hash >>> 0).toString(16) !== parsed.crc) {
          return null;
        }
        return hydrateSaveData(parsed.data, slotId);
      }
      if (parsed && typeof parsed === "object") {
        return hydrateSaveData(parsed, slotId);
      }
      return null;
    } catch {
      return null;
    }
  }

  // src/regionsData.ts
  var EQUIPMENT_INFO = {
    survey_instrument: {
      name: "Survey Instrument",
      desc: "Press [Q] near Resonance Anchors to shift reality states; hold [V] to preview incoming geometry. Costs 20 Resonance Charge (recharges at anchors or the boat)."
    },
    rope_spool: {
      name: "Hemp Rope Spool",
      desc: "Allows climbing vertical ropes, swinging across gaps, and securing shared lines across reality states."
    },
    reinforced_rope: {
      name: "Reinforced Banyan Rope",
      desc: "Strong braided cordage for rapid climbing, wider swings, and cross-state anchors."
    },
    lantern: {
      name: "Copper Survey Lantern",
      desc: "Press [F] for a Lantern Flare that illuminates abyssal depths and deters Reef Stalkers & Echo Eaters."
    },
    short_spear: {
      name: "Surveyor Short Spear",
      desc: "Press [J] for Light Thrust, [K] for Heavy Strike, [L] to Dodge/Guard with brief invulnerability."
    },
    current_vane: {
      name: "Bronze Current Vane",
      desc: "Reveals underwater flow currents with golden directional streaks and harmonizes Observatory water gates."
    },
    air_vessel: {
      name: "Sealed Air Vessel",
      desc: "Doubles underwater breath capacity for exploring the Abyssal Archive."
    },
    relay_buoy: {
      name: "Archive Relay Buoy",
      desc: "Stabilizes deep-sea anchor seals and grants passage to The Last Shore."
    }
  };
  var CRAFT_RECIPES = [
    {
      id: "craft_boat_hull",
      name: "Reinforced Teak Hull",
      desc: "Increases ferry sailing speed and wave stability across ocean currents.",
      cost: { timber: 3, fibre: 2 },
      apply: "boat"
    },
    {
      id: "craft_bright_lantern",
      name: "Resin-Wick Copper Lantern",
      desc: "Expands Lantern Flare radius and underwater visibility in the Abyssal Archive.",
      cost: { metal: 2, resin: 2 },
      apply: "lantern"
    },
    {
      id: "craft_air_vessel",
      name: "Bronze Diving Air Vessel",
      desc: "Craft or reinforce the Air Vessel for extended deep-ocean diving.",
      cost: { metal: 2, fibre: 2, resin: 1 },
      apply: "air"
    }
  ];
  var SIDE_QUESTS = [
    {
      id: "potter_instrument",
      title: "Kashi\u2019s Family Tanpura",
      giver: "Vetravati Artisans",
      desc: "Recover Kashi\u2019s carved tanpura from the submerged lower alcove beneath Vetravati\u2019s canal bridge in Region I."
    },
    {
      id: "ketu_nav_marks",
      title: "Ketu\u2019s Three Navigation Marks",
      giver: "Ketu the Ferryman",
      desc: "Locate 3 brass sea-marks hidden in The Canopy Sea, Sunken Observatory, and Abyssal Archive."
    },
    {
      id: "ketu_family",
      title: "Ketu\u2019s Missing Family",
      giver: "Ketu the Ferryman",
      desc: "Search the Salt Kingdom for truthful word of Ketu\u2019s sister Nila and the northern ferry families."
    }
  ];
  var HINT_LADDER = {
    vetravati_opening: {
      title: "Chapter I \u2014 Vetravati",
      observation: "The eastern canal workshops have a snapped mooring bollard, and Devaki awaits by the stepped reservoir.",
      directional: "Move east, repair the mooring bollard [E] at the Canal Workshops, then turn the Water Gate and inspect the Celestial Dial.",
      solution: "1) Repair the bollard at x=1630 to string a rope across the canal. 2) Turn the copper Water Gate on the central reservoir island. 3) Inspect the Celestial Dial to the east, then sprint east onto the ferry boat."
    },
    refuge: {
      title: "The Floating Refuge",
      observation: "Survivors gather on connected teak rafts. Your moored ferry sits at the eastern pier.",
      directional: "Speak to Ketu, Vana, and Devaki as they arrive, check Gear [I] to upgrade your boat or lantern, and open the World Chart [M] to sail.",
      solution: "Press [M] anywhere (or board the ferry at the eastern pier) to choose your next charted destination on the World Chart."
    },
    drowned_capital: {
      title: "Region I \u2014 The Drowned Capital",
      observation: "A broken terrace holds a glint of brass near the harbor, while a collapsed staircase blocks the eastern roofs.",
      directional: "Swim/climb onto the first ruined pier to claim the Survey Instrument, then shift to State B [Q] near the Resonance Anchor.",
      solution: "1) Pick up the Survey Instrument on the pier (x=420). 2) Press [Q] to materialize the Remembered sandstone stairs (State B). 3) Cross the shared rope and Remembered bridge to rescue the Artisans and claim the Impossible Archive. Optional: dive beneath the bridge for Kashi\u2019s Tanpura."
    },
    canopy_sea: {
      title: "Region II \u2014 The Canopy Sea",
      observation: "A strong westward underwater current flows beneath the boughs, while hanging vines bridge the upper canopy.",
      directional: "Climb and swing across the banyan vines [A/D + Space], and shift to State B [Q] at the Banyan Heart Anchor to cross the dry grove.",
      solution: "1) Climb the western banyan vine up to the high boughs. 2) Shift to State B [Q] to materialize the Remembered grove walkway. 3) Continue east across the Orchard Sanctuary to rescue Vana and claim the Reinforced Rope. Optional: check the lower root hollow for Navigation Mark I."
    },
    sunken_observatory: {
      title: "Region III \u2014 The Sunken Observatory",
      observation: "The Meridian Sentinel patrols the main hall while two alignment seals sit high on opposing ledges.",
      directional: "Use the Water Gate to adjust basin depth, climb the shared ropes, and shift between States A and B to reach both Meridian Seals.",
      solution: "1) Shift to State B [Q] to cross the observatory ring platforms, and pull the Sluice Gate [E] at x=810 to lower the basin. 2) In the Sentinel hall, use the shared ropes to reach the Western Seal (in State B) and Eastern Seal (in any state) to peacefully stand down the Meridian Sentinel."
    },
    salt_kingdom: {
      title: "Region IV \u2014 The Salt Kingdom",
      observation: "Pale terraces span across three reality layers (A, B, and C), and a stagnant anchor lock traps a ferry downstream.",
      directional: "Cycle through State A, B, and C [Q] to climb the tri-state steps, speak with The Keeper, then free the trapped Salt Ferry.",
      solution: "1) Cycle A \u2192 B \u2192 C [Q] to traverse the tri-state bridge into the Salt Palace. 2) Stabilize the small Archive (Ch. IV), then immediately release the Current Lock (Ch. V) to rescue the Salt Ferry Families. 3) Optional for Ending B: shift to State C at the Sanctuary Anchor to reveal the exit and restore the Bounded Sanctuary. 4) Continue east to reunite with Devaki."
    },
    abyssal_archive: {
      title: "Region V \u2014 The Abyssal Archive",
      observation: "Dark waters drain breath quickly. Glowing air pockets hover under stone arches, and an Archive Core rests in the western vault.",
      directional: "Use Lantern Flare [F] to deter Reef Stalkers, refill breath in Air Pockets, and carry the Archive Core to its Relay Pedestal (or traverse State C).",
      solution: "1) Dive using the guide ropes and pause at Air Pockets to refill breath. 2) Pick up the Archive Core [E] in Vault I and place it on the Relay Pedestal at x=1040 (or shift to State B/C for the memory bridge). 3) Disable both Containment Seals [E] inside the Warden\u2019s vault to stand down The Archive Warden peacefully."
    },
    last_shore: {
      title: "Region VI \u2014 The Last Shore",
      observation: "Fragments of brick, banyan roots, and salt stone float across three realities as the Keeper\u2019s network pulses.",
      directional: "Speak with Sage Markandeya, jump or dodge through the Keeper\u2019s rhythmic pulse rings, and release all 3 Preservation Seals across States A, B, and C.",
      solution: "1) Speak with Markandeya, then cross the shifting region fragments using A/B/C Resonance. 2) Release Seal I (x=990), climb the shared rope in State C for Seal II (x=1410), and release Seal III (x=1625). 3) Walk calmly east onto the quiet horizon to witness the Banyan Leaf (Chapter IX)."
    }
  };
  var JOURNAL_ENTRIES = [
    {
      id: "fact_vetravati_deluge",
      category: "fact",
      title: "The Submersion of Vetravati",
      body: "Water surged upward from every well and stepped reservoir simultaneously, submerging Vetravati beneath an ocean without a visible shoreline."
    },
    {
      id: "q_disappearing_stars",
      category: "question",
      title: "Why Did the Stars Vanish?",
      body: "At midday the bronze armillary rings froze, and constellations extinguished one by one before the flood began."
    },
    {
      id: "fact_impossible_age",
      category: "fact",
      title: "An Archive Older Than Memory",
      body: "In the Drowned Capital, a Resonance record describes Vetravati built atop an older city whose river flowed north\u2014contradicting every known map."
    },
    {
      id: "q_incompatible_memories",
      category: "question",
      title: "Incompatible Canopy Groves",
      body: "The orchard-keepers rescued in the Canopy Sea remember three different capitals\u2014yet all call it home."
    },
    {
      id: "interp_previous_creations",
      category: "interpretation",
      title: "Star Maps of Other Creations",
      body: "The Sunken Observatory does not record different centuries. Its bronze rings chart the skies of entirely different cosmic creations."
    },
    {
      id: "fact_salt_kingdom",
      category: "fact",
      title: "The Cost of Stasis",
      body: "The Keeper\u2019s anchors held the Salt Kingdom motionless\u2014yet freeing the trapped ferry proved that frozen perfection starves living currents."
    },
    {
      id: "interp_devaki_counsel",
      category: "interpretation",
      title: "Devaki\u2019s Counsel",
      body: "Devaki believes forcing a vanished world to remain frozen endangers the living. Memory should be carried in stories, or at most a gentle, bounded sanctuary."
    },
    {
      id: "fact_abyssal_truth",
      category: "fact",
      title: "The Abyssal Archive Seal",
      body: "The Keeper did not cause the dissolution\u2014Pralaya is a natural cosmic turning\u2014but his refusal to release the anchors is tearing the ocean apart."
    },
    {
      id: "interp_markandeya_leaf",
      category: "interpretation",
      title: "The Banyan Leaf on the Shoreless Sea",
      body: "Sage Markandeya spoke of witnessing an endless ocean where creation itself rests calmly upon a single leaf\u2014reminding us that every ending remembers a beginning."
    }
  ];
  var REGIONS = {
    refuge: {
      id: "refuge",
      name: "The Floating Refuge",
      shortName: "Floating Refuge",
      chapterTitle: "The Connected Rafts",
      subtitle: "A quiet harbor of lashed rafts, workshops, and lanterns upon the open sea.",
      chartBearing: "Home anchorage where rescued communities gather and craft vessel upgrades.",
      chartX: 12,
      chartY: 54,
      bgKey: "bg_sky",
      music: "ocean",
      worldWidth: 1320,
      worldHeight: 420,
      waterY: 312,
      tidalAmplitude: 4,
      waterColor: 1464944,
      crestColor: 9167596,
      ambientDarkness: 0.1,
      paletteTint: 15124648,
      allowStateC: false,
      weather: "clear",
      spawnX: 250,
      spawnY: 288,
      boatDockX: 1060,
      platforms: [
        { id: "raft_main", x: 120, y: 288, w: 320, h: 24, kind: "wood" },
        { id: "raft_workshop", x: 465, y: 286, w: 220, h: 24, kind: "wood" },
        { id: "raft_garden", x: 710, y: 288, w: 220, h: 24, kind: "wood" },
        { id: "raft_pier", x: 930, y: 300, w: 60, h: 12, kind: "wood" },
        { id: "raft_canopy", x: 210, y: 216, w: 150, h: 12, kind: "wood", oneWay: true },
        { id: "ocean_bed", x: 0, y: 400, w: 1320, h: 20, kind: "stone" }
      ],
      climbables: [{ id: "refuge_lad", x: 230, topY: 216, bottomY: 288, kind: "ladder" }],
      anchors: [],
      waterGates: [],
      currents: [],
      airPockets: [],
      carryObjects: [],
      creatures: [
        {
          id: "refuge_migration",
          kind: "lantern_migration",
          x: 620,
          y: 356,
          patrolMinX: 180,
          patrolMaxX: 1180,
          hp: 99
        }
      ],
      npcs: [
        {
          id: "ketu_refuge",
          name: "Ketu the Ferryman",
          spriteKey: "ketu",
          x: 340,
          y: 288,
          flipX: true,
          dialogue: [
            { speaker: "Ketu", text: "Welcome aboard the finest collection of floating teak left in Ananta Desha, Ila! Not much for stone foundations, mind you, but it floats." },
            { speaker: "Ketu", text: "If you spot any of my three brass Navigation Marks out in the deep channels, bring word back. Whenever you\u2019re ready to sail, cast off from the eastern pier!" }
          ]
        },
        {
          id: "artisan_refuge",
          name: "Kashi the Potter",
          spriteKey: "villager",
          x: 500,
          y: 286,
          flipX: false,
          requiresSurvivor: "Vetravati Artisans",
          dialogue: [
            { speaker: "Kashi", text: "Our kilns are dry, yet our hands remember every curve of Vetravati clay. If you ever find my grandfather\u2019s cedar tanpura beneath the drowned arches, we can play again." }
          ]
        },
        {
          id: "orchard_refuge",
          name: "Vana the Orchard-Keeper",
          spriteKey: "villager",
          x: 785,
          y: 288,
          flipX: true,
          requiresSurvivor: "Orchard Keepers",
          dialogue: [
            { speaker: "Vana", text: "We planted banyan saplings in clay tubs on the eastern raft. Even if the old groves are gone, their roots remember how to grow." }
          ]
        },
        {
          id: "scholar_refuge",
          name: "Nayan the Star-Reader",
          spriteKey: "villager",
          x: 625,
          y: 286,
          flipX: true,
          requiresSurvivor: "Observatory Scholars",
          dialogue: [
            { speaker: "Nayan", text: "We strung bronze astrolabe chimes above the workshop raft. Even without fixed stars, we can still chart the living currents." }
          ]
        },
        {
          id: "salt_refuge",
          name: "Nila & Salt Ferry Kin",
          spriteKey: "villager",
          x: 865,
          y: 288,
          flipX: true,
          requiresSurvivor: "Salt Ferry Families",
          dialogue: [
            { speaker: "Nila", text: "Ketu\u2019s brother! Tell him the Salt Ferry finally broke free of the Keeper\u2019s tide-lock\u2014and we brought our own lantern rigging to share!" }
          ]
        },
        {
          id: "devaki_refuge",
          name: "Devaki",
          spriteKey: "devaki",
          x: 560,
          y: 286,
          flipX: true,
          requiresSurvivor: "Devaki",
          dialogue: [
            { speaker: "Devaki", text: "I am proud of what you have built here, Ila. A refuge does not freeze the past\u2014it carries people forward." },
            { speaker: "Devaki", text: "Whatever waits at The Last Shore, remember: what we preserve must never imprison the living." }
          ]
        }
      ],
      nodes: []
    },
    drowned_capital: {
      id: "drowned_capital",
      name: "Vetravati \u2014 The Drowned Capital",
      shortName: "Drowned Capital",
      chapterTitle: "Echoes Beneath the Tide",
      subtitle: "Terracotta rooftops rising above turquoise water.",
      chartBearing: "Distant bell-towers and flooded canal terraces of the drowned capital.",
      chartX: 28,
      chartY: 36,
      bgKey: "bg_mid",
      music: "ocean",
      worldWidth: 1980,
      worldHeight: 460,
      waterY: 312,
      tidalAmplitude: 12,
      waterColor: 1465965,
      crestColor: 8378591,
      ambientDarkness: 0.22,
      paletteTint: 10405068,
      allowStateC: false,
      weather: "mist",
      spawnX: 185,
      spawnY: 266,
      boatDockX: 60,
      unlocksRegion: "canopy_sea",
      unlocksEquipment: "survey_instrument",
      rescuesSurvivor: "Vetravati Artisans",
      completionJournalId: "fact_impossible_age",
      platforms: [
        { id: "dc_step_harbor", x: 105, y: 292, w: 30, h: 168, kind: "stone" },
        { id: "dc_quay", x: 135, y: 266, w: 185, h: 194, kind: "stone" },
        { id: "dc_step_1", x: 320, y: 298, w: 35, h: 162, kind: "stone" },
        { id: "dc_broken_1", x: 375, y: 280, w: 115, h: 180, kind: "stone" },
        // Broken staircase in State A -> intact sandstone stairs in State B (Remembered World)!
        { id: "dc_mem_stair_1", x: 505, y: 242, w: 105, h: 16, kind: "memory", states: ["B"] },
        { id: "dc_mem_stair_2", x: 620, y: 204, w: 110, h: 16, kind: "memory", states: ["B"] },
        { id: "dc_roof_high", x: 745, y: 196, w: 265, h: 264, kind: "stone" },
        // Secret submerged alcove floor below canal bridge
        { id: "dc_secret_alcove", x: 1030, y: 372, w: 190, h: 16, kind: "stone", oneWay: true },
        { id: "dc_canal_bridge_mem", x: 1030, y: 218, w: 220, h: 16, kind: "memory", states: ["B"] },
        { id: "dc_archive_terrace", x: 1270, y: 228, w: 480, h: 232, kind: "stone" },
        { id: "dc_bed", x: 0, y: 428, w: 1980, h: 32, kind: "stone" }
      ],
      climbables: [
        { id: "dc_harbor_lad", x: 120, topY: 266, bottomY: 360, kind: "ladder" },
        { id: "dc_shared_rope", x: 710, topY: 196, bottomY: 380, kind: "rope", shared: true, swingable: true },
        { id: "dc_terrace_rope", x: 1255, topY: 228, bottomY: 390, kind: "rope", shared: true }
      ],
      anchors: [
        { id: "dc_anchor_1", x: 455, y: 280, label: "Vetravati Resonance Anchor" },
        { id: "dc_anchor_2", x: 960, y: 196, label: "Upper Arch Anchor" }
      ],
      waterGates: [],
      currents: [],
      airPockets: [{ id: "dc_air_1", x: 1130, y: 344, radius: 26 }],
      carryObjects: [],
      creatures: [
        {
          id: "dc_wanderer",
          kind: "wanderer",
          x: 680,
          y: 388,
          patrolMinX: 480,
          patrolMaxX: 1250,
          hp: 99
        },
        {
          id: "dc_echo",
          kind: "echo_eater",
          x: 1140,
          y: 264,
          patrolMinX: 1010,
          patrolMaxX: 1265,
          hp: 3
        }
      ],
      npcs: [
        {
          id: "dc_artisan",
          name: "Stranded Artisan",
          spriteKey: "villager",
          x: 1410,
          y: 228,
          flipX: true,
          dialogue: [
            { speaker: "Stranded Artisan", text: "Ila! You materialized the old archway with that copper instrument\u2014we thought it collapsed forever!" },
            { speaker: "Ila", text: "Come to the ferry. Ketu is building a floating refuge in calmer waters." }
          ]
        }
      ],
      nodes: [
        {
          id: "dc_instrument_node",
          x: 412,
          y: 280,
          kind: "equipment",
          label: "Pick Up Brass Survey Instrument",
          rewardMaterials: { metal: 1 },
          dialogue: [
            { speaker: "Ila", text: "This Survey Instrument hums in tune with the stone anchor beside me... as if the city\u2019s brickwork remembers standing whole." }
          ]
        },
        {
          id: "dc_tanpura_node",
          x: 1125,
          y: 372,
          kind: "instrument",
          label: "Recover Kashi\u2019s Family Tanpura",
          rewardMaterials: { timber: 2, resin: 1 },
          dialogue: [
            { speaker: "Ila", text: "Kashi\u2019s grandfather\u2019s cedar tanpura, sealed in an oiled wax cloth! Kashi will be overjoyed at the Floating Refuge." }
          ]
        },
        {
          id: "dc_survey_node",
          x: 1580,
          y: 228,
          kind: "archive",
          label: "Recover Impossible Vetravati Archive & Rescue Artisans",
          rewardMaterials: { timber: 2, metal: 2 },
          unlockJournal: "fact_impossible_age",
          dialogue: [
            { speaker: "Ila", text: "This stone tablet describes Vetravati standing beneath green banyan canopies where our river flowed north\u2014dated before our city was ever founded." },
            { speaker: "Ila", text: "Let us chart a course east to The Canopy Sea!" }
          ]
        }
      ]
    },
    canopy_sea: {
      id: "canopy_sea",
      name: "The Canopy Sea",
      shortName: "Canopy Sea",
      chapterTitle: "Roots Beneath Water",
      subtitle: "Submerged banyan boughs, hanging vines, and drifted lantern signals.",
      chartBearing: "Follow faint green distress lanterns drifting toward the submerged banyan forest.",
      chartX: 43,
      chartY: 68,
      bgKey: "bg_canopy",
      music: "ocean",
      worldWidth: 2080,
      worldHeight: 460,
      waterY: 320,
      tidalAmplitude: 10,
      waterColor: 1333580,
      crestColor: 8118440,
      ambientDarkness: 0.18,
      paletteTint: 10475686,
      allowStateC: false,
      weather: "mist",
      spawnX: 185,
      spawnY: 274,
      boatDockX: 58,
      unlocksRegion: "sunken_observatory",
      unlocksEquipment: "reinforced_rope",
      rescuesSurvivor: "Orchard Keepers",
      completionJournalId: "q_incompatible_memories",
      platforms: [
        { id: "cs_step_harbor", x: 105, y: 298, w: 25, h: 162, kind: "root" },
        { id: "cs_root_1", x: 130, y: 274, w: 170, h: 186, kind: "root" },
        { id: "cs_bough_1", x: 330, y: 238, w: 175, h: 18, kind: "root", oneWay: true },
        { id: "cs_bough_2", x: 540, y: 186, w: 210, h: 18, kind: "root", oneWay: true },
        // Remembered dry grove walkway + submerged root dam in State B
        { id: "cs_mem_grove", x: 785, y: 192, w: 230, h: 16, kind: "memory", states: ["B"] },
        { id: "cs_mem_root_dam", x: 500, y: 322, w: 28, h: 110, kind: "memory", oneWay: true, states: ["B"] },
        { id: "cs_canopy_village", x: 1045, y: 196, w: 340, h: 264, kind: "root" },
        { id: "cs_lower_hollow", x: 640, y: 318, w: 290, h: 142, kind: "root" },
        { id: "cs_east_grove", x: 1435, y: 226, w: 450, h: 234, kind: "root" },
        { id: "cs_bed", x: 0, y: 432, w: 2080, h: 28, kind: "stone" }
      ],
      climbables: [
        { id: "cs_harbor_lad", x: 118, topY: 274, bottomY: 360, kind: "ladder" },
        { id: "cs_vine_1", x: 385, topY: 238, bottomY: 356, kind: "rope", shared: true, swingable: true },
        { id: "cs_vine_2", x: 580, topY: 186, bottomY: 318, kind: "rope", shared: true, swingable: true },
        { id: "cs_vine_3", x: 1410, topY: 196, bottomY: 356, kind: "rope", shared: true, swingable: true }
      ],
      anchors: [
        { id: "cs_anchor_1", x: 645, y: 186, label: "Banyan Heart Anchor" },
        { id: "cs_anchor_2", x: 1320, y: 196, label: "Orchard Sanctuary Anchor" }
      ],
      waterGates: [],
      currents: [
        { id: "cs_current_1", x: 520, y: 324, w: 460, h: 98, vx: -42, vy: 0, states: ["A"] }
      ],
      airPockets: [{ id: "cs_air_1", x: 785, y: 300, radius: 24 }],
      carryObjects: [],
      creatures: [
        {
          id: "cs_swarm",
          kind: "drift_swarm",
          x: 840,
          y: 360,
          patrolMinX: 520,
          patrolMaxX: 1020,
          hp: 99
        },
        {
          id: "cs_shell",
          kind: "shell_sentinel",
          x: 1180,
          y: 196,
          patrolMinX: 1065,
          patrolMaxX: 1350,
          hp: 4
        }
      ],
      npcs: [
        {
          id: "cs_vana",
          name: "Vana the Orchard-Keeper",
          spriteKey: "villager",
          x: 1530,
          y: 226,
          flipX: true,
          dialogue: [
            { speaker: "Vana", text: "When you shifted that root-anchor, we saw a pine orchard where our banyans stood! Yet my grandmother swore the capital was built of white salt, not red brick." },
            { speaker: "Ila", text: "Two incompatible memories in the same forest... Come aboard our refuge. Take this Reinforced Banyan Rope\u2014and let us investigate the Sunken Observatory." }
          ]
        }
      ],
      nodes: [
        {
          id: "cs_nav_mark_1",
          x: 785,
          y: 318,
          kind: "nav_mark",
          navMarkId: "mark_canopy",
          label: "Recover Ketu\u2019s Navigation Mark I",
          rewardMaterials: { fibre: 2, resin: 1 },
          dialogue: [
            { speaker: "Ila", text: "One of Ketu\u2019s copper channel marks\u2014still gleaming amid the submerged banyan roots!" }
          ]
        },
        {
          id: "cs_rescue_node",
          x: 1670,
          y: 226,
          kind: "survivor",
          label: "Rescue Orchard-Keepers & Claim Reinforced Rope",
          rewardMaterials: { timber: 3, fibre: 3, resin: 1 },
          unlockJournal: "q_incompatible_memories"
        }
      ]
    },
    sunken_observatory: {
      id: "sunken_observatory",
      name: "The Sunken Observatory",
      shortName: "Observatory",
      chapterTitle: "The Sky Below",
      subtitle: "Monumental sandstone astronomy rings and tidal sluice chambers.",
      chartBearing: "Submerged bronze astrolabes emerging above the northern swell.",
      chartX: 58,
      chartY: 30,
      bgKey: "bg_observatory",
      music: "ocean",
      worldWidth: 2180,
      worldHeight: 460,
      waterY: 326,
      tidalAmplitude: 8,
      waterColor: 1456476,
      crestColor: 7911648,
      ambientDarkness: 0.32,
      paletteTint: 9349832,
      allowStateC: false,
      weather: "twilight",
      spawnX: 185,
      spawnY: 268,
      boatDockX: 58,
      unlocksRegion: "salt_kingdom",
      unlocksEquipment: "current_vane",
      rescuesSurvivor: "Observatory Scholars",
      completionJournalId: "interp_previous_creations",
      bossEncounter: {
        name: "The Meridian Sentinel",
        subtitle: "Release the 2 Meridian Alignment Seals across remembered eras (or strike when exposed)",
        sealsRequired: 2,
        creatureId: "obs_boss_meridian"
      },
      platforms: [
        { id: "obs_step_harbor", x: 105, y: 294, w: 25, h: 166, kind: "stone" },
        { id: "obs_entry", x: 130, y: 268, w: 190, h: 192, kind: "stone" },
        { id: "obs_rot_a", x: 350, y: 254, w: 170, h: 18, kind: "stone", states: ["A"] },
        { id: "obs_rot_b", x: 480, y: 212, w: 200, h: 18, kind: "memory", states: ["B"] },
        { id: "obs_gate_deck", x: 705, y: 238, w: 260, h: 222, kind: "stone" },
        { id: "obs_arena", x: 1030, y: 256, w: 740, h: 204, kind: "stone" },
        { id: "obs_arena_hi_l", x: 1090, y: 182, w: 160, h: 14, kind: "memory", states: ["B"], oneWay: true },
        { id: "obs_arena_hi_r", x: 1490, y: 182, w: 160, h: 14, kind: "stone", oneWay: true },
        { id: "obs_bed", x: 0, y: 432, w: 2180, h: 28, kind: "stone" }
      ],
      climbables: [
        { id: "obs_harbor_lad", x: 118, topY: 268, bottomY: 360, kind: "ladder" },
        { id: "obs_west_rope", x: 695, topY: 238, bottomY: 370, kind: "rope", shared: true },
        { id: "obs_gate_rope", x: 995, topY: 238, bottomY: 370, kind: "rope", shared: true },
        { id: "obs_rope_1", x: 1130, topY: 182, bottomY: 256, kind: "rope", shared: true },
        { id: "obs_rope_2", x: 1570, topY: 182, bottomY: 256, kind: "rope", shared: true }
      ],
      anchors: [
        { id: "obs_anchor_1", x: 270, y: 268, label: "Celestial Ring Anchor" },
        { id: "obs_anchor_2", x: 1370, y: 256, label: "Meridian Chamber Anchor" }
      ],
      waterGates: [
        { id: "obs_gate_1", x: 825, y: 238, newWaterY: 278, label: "Raise Linked Observatory Tide Basin" }
      ],
      currents: [
        { id: "obs_current_1", x: 340, y: 310, w: 350, h: 110, vx: 44, vy: -12 }
      ],
      airPockets: [{ id: "obs_air_1", x: 520, y: 312, radius: 22 }],
      carryObjects: [],
      creatures: [
        {
          id: "obs_boss_meridian",
          kind: "forgotten_guardian",
          x: 1390,
          y: 256,
          patrolMinX: 1070,
          patrolMaxX: 1680,
          hp: 10,
          isBoss: true,
          bossName: "The Meridian Sentinel"
        }
      ],
      npcs: [],
      nodes: [
        {
          id: "obs_nav_mark_2",
          x: 890,
          y: 238,
          kind: "nav_mark",
          navMarkId: "mark_observatory",
          states: ["B"],
          label: "Recover Ketu\u2019s Navigation Mark II",
          rewardMaterials: { metal: 2 }
        },
        {
          id: "obs_seal_1",
          x: 1170,
          y: 182,
          kind: "seal",
          states: ["B"],
          label: "Release Western Meridian Seal"
        },
        {
          id: "obs_seal_2",
          x: 1590,
          y: 182,
          kind: "seal",
          label: "Release Eastern Meridian Seal & Claim Current Vane",
          rewardMaterials: { metal: 3, resin: 2 },
          unlockJournal: "interp_previous_creations",
          dialogue: [
            { speaker: "Ila", text: "The Meridian Sentinel\u2019s bronze rings have quieted! Look at the star charts beneath its pedestal\u2014these constellations never existed in our sky." },
            { speaker: "Ila", text: "They belong to previous creations. And the Bronze Current Vane points directly toward a pale shore to the southeast: The Salt Kingdom." }
          ]
        }
      ]
    },
    salt_kingdom: {
      id: "salt_kingdom",
      name: "The Salt Kingdom",
      shortName: "Salt Kingdom",
      chapterTitle: "The Cost of Preservation",
      subtitle: "Pale mineral terraces mirrored in unnaturally still water.",
      chartBearing: "Unmoving white stone spires glimpsed past the southeastern current.",
      chartX: 72,
      chartY: 66,
      bgKey: "bg_salt",
      music: "ocean",
      worldWidth: 2420,
      worldHeight: 460,
      waterY: 326,
      tidalAmplitude: 0,
      // Tides are frozen by the Keeper's network!
      waterColor: 3880278,
      crestColor: 14208232,
      ambientDarkness: 0.2,
      paletteTint: 14604008,
      allowStateC: true,
      weather: "twilight",
      spawnX: 185,
      spawnY: 274,
      boatDockX: 58,
      unlocksRegion: "abyssal_archive",
      unlocksEquipment: "air_vessel",
      rescuesSurvivor: "Devaki",
      completionJournalId: "fact_salt_kingdom",
      platforms: [
        { id: "sk_step_harbor", x: 105, y: 298, w: 25, h: 162, kind: "salt" },
        { id: "sk_shore", x: 130, y: 274, w: 210, h: 186, kind: "salt" },
        // Three-State Resonance Bridge!
        { id: "sk_step_a", x: 380, y: 266, w: 130, h: 18, kind: "salt", states: ["A"] },
        { id: "sk_step_b", x: 530, y: 226, w: 140, h: 18, kind: "memory", states: ["B"] },
        { id: "sk_step_c", x: 700, y: 188, w: 160, h: 18, kind: "coral", states: ["C"] },
        { id: "sk_palace", x: 890, y: 204, w: 460, h: 256, kind: "salt" },
        { id: "sk_sanctuary_ledge", x: 1400, y: 226, w: 340, h: 234, kind: "salt" },
        { id: "sk_sanctuary_exit_c", x: 1755, y: 226, w: 175, h: 18, kind: "coral", states: ["C"] },
        { id: "sk_devaki_court", x: 1945, y: 236, w: 300, h: 224, kind: "salt" },
        { id: "sk_bed", x: 0, y: 432, w: 2420, h: 28, kind: "stone" }
      ],
      climbables: [
        { id: "sk_harbor_lad", x: 118, topY: 274, bottomY: 360, kind: "ladder" },
        { id: "sk_rope_1", x: 905, topY: 204, bottomY: 356, kind: "rope", shared: true },
        { id: "sk_sanctuary_rope", x: 1390, topY: 226, bottomY: 360, kind: "rope", shared: true },
        { id: "sk_rope_2", x: 1955, topY: 236, bottomY: 360, kind: "rope", shared: true }
      ],
      anchors: [
        { id: "sk_anchor_1", x: 280, y: 274, supportsStateC: true, label: "Deep Salt Anchor" },
        { id: "sk_anchor_2", x: 1480, y: 226, supportsStateC: true, label: "Sanctuary Anchor" }
      ],
      waterGates: [],
      currents: [],
      airPockets: [],
      carryObjects: [],
      creatures: [
        {
          id: "sk_echo",
          kind: "echo_eater",
          x: 620,
          y: 280,
          patrolMinX: 390,
          patrolMaxX: 870,
          hp: 4
        },
        {
          id: "sk_guard",
          kind: "forgotten_guardian",
          x: 1100,
          y: 204,
          patrolMinX: 940,
          patrolMaxX: 1270,
          hp: 6,
          states: ["A", "B"]
          // Vanishes in State C!
        }
      ],
      npcs: [
        {
          id: "sk_citizen",
          name: "Salt Archivist (Memory Echo)",
          spriteKey: "villager",
          x: 985,
          y: 204,
          flipX: false,
          dialogue: [
            { speaker: "Salt Archivist", text: "Look\u2014the brine lamps never gutter, and the morning bell never strikes noon. Wait... how many days has it been morning?" }
          ]
        },
        {
          id: "sk_keeper",
          name: "The Keeper",
          spriteKey: "keeper",
          x: 1190,
          y: 204,
          flipX: true,
          dialogue: [
            { speaker: "The Keeper", text: "You carry a Survey Instrument tuned to my anchors. Look around you\u2014not a single column of my home has crumbled to the deep." },
            { speaker: "Ila", text: "It is breathtaking... yet the water outside is stagnant, and living currents are tearing apart the neighbouring seas." },
            { speaker: "The Keeper", text: "Every world vanishes if no one holds it fast. Help stabilize the northern archive ahead, and see what preservation can save." }
          ]
        },
        {
          id: "sk_devaki",
          name: "Devaki",
          spriteKey: "devaki",
          x: 2055,
          y: 236,
          flipX: true,
          dialogue: [
            { speaker: "Devaki", text: "Ila! You freed the Salt Ferry and crossed the tri-state bridge! The current swept my raft into these pale terraces days ago." },
            { speaker: "Ila", text: "Devaki! You\u2019re alive! I searched everywhere for you!" },
            { speaker: "Devaki", text: "Listen carefully\u2014saving people and freezing a world in stone are not the same goal. Take this Sealed Air Vessel and dive into the Abyssal Archive." }
          ]
        }
      ],
      nodes: [
        {
          id: "sk_stabilize_archive",
          x: 1290,
          y: 204,
          kind: "stabilize",
          label: "Stabilize Salt Terrace Archive",
          rewardMaterials: { resin: 2 },
          dialogue: [
            { speaker: "Ila", text: "The stone pillars stand crisp and unbroken\u2014yet wait... the outer canal behind the palace just went dead still, trapping a ferry below!" }
          ]
        },
        {
          id: "sk_ferry_rescue",
          x: 1435,
          y: 226,
          kind: "ferry_rescue",
          label: "Release Anchor Lock & Free Trapped Ferry",
          rewardMaterials: { timber: 2, fibre: 2 },
          dialogue: [
            { speaker: "Nila (Salt Ferry)", text: "The stagnant wall dropped\u2014our oars catch the current again! Thank you, surveyor! Tell Ketu his sister Nila is alive and sailing for his refuge!" },
            { speaker: "Ila", text: "We lost the frozen reconstruction, yet every person aboard the ferry is safe. Devaki is waiting on the eastern court ahead." }
          ]
        },
        {
          id: "sk_sanctuary_archive",
          x: 1640,
          y: 226,
          kind: "sanctuary",
          states: ["C"],
          label: "Open Bounded Sanctuary Exit & Archive",
          rewardMaterials: { metal: 2, resin: 3 },
          unlockJournal: "interp_devaki_counsel",
          dialogue: [
            { speaker: "Ila", text: "With this older channel open to the tide, a single bounded sanctuary can endure peacefully without choking the outer ocean." }
          ]
        },
        {
          id: "sk_reunion_node",
          x: 2135,
          y: 236,
          kind: "survivor",
          label: "Reunite with Devaki & Claim Sealed Air Vessel",
          rewardMaterials: { timber: 2, metal: 2 },
          unlockJournal: "fact_salt_kingdom"
        }
      ]
    },
    abyssal_archive: {
      id: "abyssal_archive",
      name: "The Abyssal Archive",
      shortName: "Abyssal Archive",
      chapterTitle: "Into the Dark",
      subtitle: "Deep ocean trenches lit only by bioluminescence and ancient archive vaults.",
      chartBearing: "Deep-sea resonance signals descending beneath the abyssal trench.",
      chartX: 83,
      chartY: 34,
      bgKey: "bg_abyss",
      music: "deluge",
      worldWidth: 2180,
      worldHeight: 460,
      waterY: 165,
      tidalAmplitude: 0,
      waterColor: 464683,
      crestColor: 4572359,
      ambientDarkness: 0.72,
      paletteTint: 6455452,
      allowStateC: true,
      weather: "abyss",
      spawnX: 180,
      spawnY: 152,
      boatDockX: 58,
      unlocksRegion: "last_shore",
      unlocksEquipment: "relay_buoy",
      rescuesSurvivor: "Archive Survivors",
      completionJournalId: "fact_abyssal_truth",
      bossEncounter: {
        name: "The Archive Warden",
        subtitle: "Use Lantern Flare & Air Pockets to disable 2 Containment Seals (or defeat the Warden)",
        sealsRequired: 2,
        creatureId: "ab_boss_warden"
      },
      platforms: [
        { id: "ab_dock", x: 115, y: 152, w: 145, h: 30, kind: "stone" },
        { id: "ab_air_pocket_1", x: 540, y: 142, w: 140, h: 16, kind: "stone", oneWay: true },
        { id: "ab_vault_floor_1", x: 320, y: 348, w: 480, h: 112, kind: "stone" },
        { id: "ab_mem_bridge", x: 830, y: 292, w: 220, h: 16, kind: "memory", states: ["B", "C"] },
        { id: "ab_air_pocket_2", x: 1120, y: 142, w: 160, h: 16, kind: "stone", oneWay: true },
        { id: "ab_warden_vault", x: 1090, y: 342, w: 800, h: 118, kind: "stone" },
        { id: "ab_bed", x: 0, y: 440, w: 2180, h: 20, kind: "stone" }
      ],
      climbables: [
        { id: "ab_dock_lad", x: 250, topY: 152, bottomY: 224, kind: "ladder" },
        { id: "ab_guide_rope_1", x: 600, topY: 142, bottomY: 348, kind: "rope", shared: true },
        { id: "ab_guide_rope_2", x: 1190, topY: 142, bottomY: 342, kind: "rope", shared: true }
      ],
      anchors: [
        { id: "ab_anchor_1", x: 690, y: 348, supportsStateC: true, label: "Abyssal Vault Anchor" },
        { id: "ab_anchor_2", x: 1380, y: 342, supportsStateC: true, label: "Warden Chamber Anchor" }
      ],
      waterGates: [],
      currents: [
        { id: "ab_current_1", x: 780, y: 210, w: 300, h: 90, vx: 42, vy: 0 }
      ],
      airPockets: [
        { id: "ab_air_1", x: 600, y: 184, radius: 30 },
        { id: "ab_air_2", x: 930, y: 256, radius: 26 },
        { id: "ab_air_3", x: 1190, y: 184, radius: 30 }
      ],
      carryObjects: [
        {
          id: "ab_relay_core",
          x: 470,
          y: 348,
          targetX: 1140,
          targetY: 342,
          label: "Pick Up Abyssal Relay Core",
          targetLabel: "Place Relay Core in Warden Conduit"
        }
      ],
      creatures: [
        {
          id: "ab_stalker_1",
          kind: "reef_stalker",
          x: 520,
          y: 264,
          patrolMinX: 300,
          patrolMaxX: 780,
          hp: 4
        },
        {
          id: "ab_lantern_mig",
          kind: "lantern_migration",
          x: 920,
          y: 230,
          patrolMinX: 760,
          patrolMaxX: 1150,
          hp: 99
        },
        {
          id: "ab_boss_warden",
          kind: "forgotten_guardian",
          x: 1520,
          y: 342,
          patrolMinX: 1220,
          patrolMaxX: 1780,
          hp: 12,
          isBoss: true,
          bossName: "The Archive Warden"
        }
      ],
      npcs: [],
      nodes: [
        {
          id: "ab_nav_mark_3",
          x: 375,
          y: 348,
          kind: "nav_mark",
          navMarkId: "mark_abyss",
          label: "Recover Ketu\u2019s Navigation Mark III",
          rewardMaterials: { resin: 2 }
        },
        {
          id: "ab_seal_1",
          x: 1320,
          y: 342,
          kind: "seal",
          label: "Release Abyssal Containment Seal I"
        },
        {
          id: "ab_seal_2",
          x: 1740,
          y: 342,
          kind: "seal",
          label: "Release Final Archive Seal & Claim Relay Buoy",
          rewardMaterials: { metal: 3, resin: 3 },
          unlockJournal: "fact_abyssal_truth",
          dialogue: [
            { speaker: "Ila", text: "The Archive Warden stands down... and the deep carvings tell the whole truth. The Keeper did not drown the world\u2014Pralaya is the turning of an age." },
            { speaker: "Ila", text: "Yet his refusal to let go is tearing apart the survivors\u2019 ocean. With the Relay Buoy, we can reach The Last Shore." }
          ]
        }
      ]
    },
    last_shore: {
      id: "last_shore",
      name: "The Last Shore",
      shortName: "The Last Shore",
      chapterTitle: "The Last Anchor",
      subtitle: "Where water, sky, and memory converge upon the horizon.",
      chartBearing: "Beyond the Relay Buoy lies the calm edge where every current meets.",
      chartX: 92,
      chartY: 54,
      bgKey: "bg_last_shore",
      music: "sanctuary",
      worldWidth: 2560,
      worldHeight: 460,
      waterY: 320,
      tidalAmplitude: 0,
      waterColor: 726320,
      crestColor: 15124618,
      ambientDarkness: 0.22,
      paletteTint: 12761304,
      allowStateC: true,
      weather: "cosmic",
      spawnX: 185,
      spawnY: 274,
      boatDockX: 58,
      completionJournalId: "interp_markandeya_leaf",
      bossEncounter: {
        name: "The Last Anchor",
        subtitle: "Release all 3 Preservation Seals across shifting realities while evading Anchor Pulses",
        sealsRequired: 3,
        keeperPulseHazard: true
      },
      platforms: [
        { id: "ls_step_harbor", x: 105, y: 298, w: 25, h: 162, kind: "stone" },
        { id: "ls_entry", x: 130, y: 274, w: 250, h: 186, kind: "stone" },
        // Impossible fragments of earlier regions (Terracotta, Banyan Root, Salt Palace)
        { id: "ls_frag_1", x: 430, y: 252, w: 180, h: 18, kind: "stone", states: ["A", "B"] },
        { id: "ls_frag_2", x: 660, y: 214, w: 180, h: 18, kind: "root", states: ["B", "C"] },
        { id: "ls_frag_3", x: 890, y: 238, w: 220, h: 222, kind: "salt" },
        { id: "ls_anchor_hall", x: 1160, y: 248, w: 540, h: 212, kind: "salt" },
        { id: "ls_upper_seal", x: 1310, y: 174, w: 200, h: 14, kind: "coral", states: ["C"], oneWay: true },
        { id: "ls_leaf_horizon", x: 1780, y: 268, w: 720, h: 192, kind: "stone" },
        { id: "ls_bed", x: 0, y: 432, w: 2560, h: 28, kind: "stone" }
      ],
      climbables: [
        { id: "ls_harbor_lad", x: 118, topY: 274, bottomY: 360, kind: "ladder" },
        { id: "ls_frag3_rope", x: 880, topY: 238, bottomY: 360, kind: "rope", shared: true },
        { id: "ls_rope_1", x: 1340, topY: 174, bottomY: 248, kind: "rope", shared: true, swingable: true },
        { id: "ls_horizon_rope", x: 1770, topY: 268, bottomY: 360, kind: "rope", shared: true }
      ],
      anchors: [
        { id: "ls_anchor_1", x: 320, y: 274, supportsStateC: true, label: "Shoreline Anchor" },
        { id: "ls_anchor_2", x: 1220, y: 248, supportsStateC: true, label: "The Last Anchor Core" }
      ],
      waterGates: [
        { id: "ls_gate_1", x: 960, y: 238, newWaterY: 292, label: "Harmonize Tidal Spillway" }
      ],
      currents: [],
      airPockets: [],
      carryObjects: [],
      creatures: [
        {
          id: "ls_wanderer",
          kind: "wanderer",
          x: 780,
          y: 372,
          patrolMinX: 380,
          patrolMaxX: 1450,
          hp: 99
        },
        {
          id: "ls_echo",
          kind: "echo_eater",
          x: 1460,
          y: 208,
          patrolMinX: 1190,
          patrolMaxX: 1640,
          hp: 5
        }
      ],
      npcs: [
        {
          id: "ls_markandeya",
          name: "Sage Markandeya",
          spriteKey: "markandeya",
          x: 255,
          y: 274,
          flipX: true,
          dialogue: [
            { speaker: "Sage Markandeya", text: "You have travelled far across dissolved waters, young surveyor. Tell me\u2014when the shore vanishes, what remains?" },
            { speaker: "Ila", text: "The people we carried... and the memory of what we built together." },
            { speaker: "Sage Markandeya", text: "Preservation clings to the wave; acceptance trusts the ocean. Release the Last Anchor, and walk gently toward the quiet dawn ahead." }
          ]
        },
        {
          id: "ls_keeper_final",
          name: "The Keeper",
          spriteKey: "keeper",
          x: 1590,
          y: 248,
          flipX: true,
          dialogue: [
            { speaker: "The Keeper", text: "If you release these three seals, the last physical stones of my creation will dissolve into the tide... Have you no fear of forgetting?" },
            { speaker: "Ila", text: "We will not forget. We carry the stories, the craft, and the living people who still need a tomorrow." },
            { speaker: "The Keeper", text: "...Perhaps a memory held in stone is heavier than one carried in the heart. Do what you must, surveyor." }
          ]
        }
      ],
      nodes: [
        {
          id: "ls_seal_1",
          x: 1020,
          y: 238,
          kind: "seal",
          label: "Release Preservation Seal I"
        },
        {
          id: "ls_seal_2",
          x: 1410,
          y: 174,
          kind: "seal",
          states: ["C"],
          label: "Release Preservation Seal II"
        },
        {
          id: "ls_seal_3",
          x: 1650,
          y: 248,
          kind: "seal",
          label: "Release The Last Anchor Seal III"
        },
        {
          id: "ls_banyan_leaf",
          x: 2150,
          y: 268,
          kind: "leaf",
          label: "Approach the Quiet Horizon",
          unlockJournal: "interp_markandeya_leaf"
        }
      ]
    }
  };
  var WORLD_CHART_ORDER = [
    "refuge",
    "drowned_capital",
    "canopy_sea",
    "sunken_observatory",
    "salt_kingdom",
    "abyssal_archive",
    "last_shore"
  ];

  // src/ui.ts
  var UIController = class {
    constructor(initialSettings, handlers) {
      this.handlers = handlers;
      __publicField(this, "titleScreen", document.getElementById("title-screen"));
      __publicField(this, "uiLayer", document.getElementById("ui-layer"));
      __publicField(this, "hudLeft", document.getElementById("hud-left"));
      __publicField(this, "hudLocation", document.getElementById("hud-location"));
      __publicField(this, "hudObjective", document.getElementById("hud-objective"));
      __publicField(this, "realityPill", document.getElementById("reality-pill"));
      __publicField(this, "tidePill", document.getElementById("tide-pill"));
      __publicField(this, "journeyPips", document.getElementById("journey-pips"));
      __publicField(this, "navAssistPill", document.getElementById("nav-assist-pill"));
      __publicField(this, "actionStrip", document.getElementById("action-strip"));
      __publicField(this, "nextHorizonCard", document.getElementById("next-horizon-card"));
      __publicField(this, "nhTitle", document.getElementById("nh-title"));
      __publicField(this, "nhDesc", document.getElementById("nh-desc"));
      __publicField(this, "btnNhSail", document.getElementById("btn-nh-sail"));
      __publicField(this, "btnNhStay", document.getElementById("btn-nh-stay"));
      __publicField(this, "nextHorizonTarget", null);
      __publicField(this, "hpMeter", document.getElementById("hp-meter"));
      __publicField(this, "hpFill", document.getElementById("hp-fill"));
      __publicField(this, "resMeter", document.getElementById("res-meter"));
      __publicField(this, "resFill", document.getElementById("res-fill"));
      __publicField(this, "breathMeter", document.getElementById("breath-meter"));
      __publicField(this, "breathFill", document.getElementById("breath-fill"));
      __publicField(this, "staminaMeter", document.getElementById("stamina-meter"));
      __publicField(this, "staminaFill", document.getElementById("stamina-fill"));
      __publicField(this, "interactPrompt", document.getElementById("interact-prompt"));
      __publicField(this, "dialogueBox", document.getElementById("dialogue-box"));
      __publicField(this, "dialogueSpeaker", document.getElementById("dialogue-speaker"));
      __publicField(this, "dialogueText", document.getElementById("dialogue-text"));
      __publicField(this, "pauseModal", document.getElementById("pause-modal"));
      __publicField(this, "modalHeading", document.getElementById("modal-heading"));
      __publicField(this, "savesModal", document.getElementById("saves-modal"));
      __publicField(this, "savesList", document.getElementById("saves-list"));
      __publicField(this, "chartModal", document.getElementById("chart-modal"));
      __publicField(this, "seaChartMap", document.getElementById("sea-chart-map"));
      __publicField(this, "seaChartInspector", document.getElementById("sea-chart-inspector"));
      __publicField(this, "journalModal", document.getElementById("journal-modal"));
      __publicField(this, "journalBody", document.getElementById("journal-body"));
      __publicField(this, "craftModal", document.getElementById("craft-modal"));
      __publicField(this, "craftBody", document.getElementById("craft-body"));
      __publicField(this, "creditsModal", document.getElementById("credits-modal"));
      __publicField(this, "endingModal", document.getElementById("ending-modal"));
      __publicField(this, "endingPanel", document.getElementById("ending-panel"));
      __publicField(this, "titleReveal", document.getElementById("title-reveal"));
      __publicField(this, "toastBanner", document.getElementById("toast-banner"));
      __publicField(this, "titleControlsHint", document.getElementById("title-controls-hint"));
      __publicField(this, "btnStart", document.getElementById("btn-start"));
      __publicField(this, "btnContinue", document.getElementById("btn-continue"));
      __publicField(this, "btnSaves", document.getElementById("btn-saves"));
      __publicField(this, "btnTitleSettings", document.getElementById("btn-title-settings"));
      __publicField(this, "btnCredits", document.getElementById("btn-credits"));
      __publicField(this, "btnChart", document.getElementById("btn-chart"));
      __publicField(this, "btnJournal", document.getElementById("btn-journal"));
      __publicField(this, "btnCraft", document.getElementById("btn-craft"));
      __publicField(this, "btnMute", document.getElementById("btn-mute"));
      __publicField(this, "btnPause", document.getElementById("btn-pause"));
      __publicField(this, "btnResume", document.getElementById("btn-resume"));
      __publicField(this, "btnRestart", document.getElementById("btn-restart"));
      __publicField(this, "btnToTitle", document.getElementById("btn-to-title"));
      __publicField(this, "btnSavesClose", document.getElementById("btn-saves-close"));
      __publicField(this, "btnChartClose", document.getElementById("btn-chart-close"));
      __publicField(this, "btnJournalClose", document.getElementById("btn-journal-close"));
      __publicField(this, "btnCraftClose", document.getElementById("btn-craft-close"));
      __publicField(this, "btnCreditsClose", document.getElementById("btn-credits-close"));
      __publicField(this, "btnRevealSail", document.getElementById("btn-reveal-sail"));
      __publicField(this, "btnRevealReplay", document.getElementById("btn-reveal-replay"));
      __publicField(this, "btnRevealMenu", document.getElementById("btn-reveal-menu"));
      __publicField(this, "btnResetKeys", document.getElementById("btn-reset-keys"));
      __publicField(this, "keybindGrid", document.getElementById("keybind-grid"));
      __publicField(this, "optDifficulty", document.getElementById("opt-difficulty"));
      __publicField(this, "optSubtitle", document.getElementById("opt-subtitle"));
      __publicField(this, "optMusic", document.getElementById("opt-music"));
      __publicField(this, "optSfx", document.getElementById("opt-sfx"));
      __publicField(this, "optShake", document.getElementById("opt-shake"));
      __publicField(this, "optFlash", document.getElementById("opt-flash"));
      __publicField(this, "optBreath", document.getElementById("opt-breath"));
      __publicField(this, "optContrast", document.getElementById("opt-contrast"));
      __publicField(this, "optNavAssist", document.getElementById("opt-nav-assist"));
      __publicField(this, "optTiming", document.getElementById("opt-timing"));
      __publicField(this, "optSprintHold", document.getElementById("opt-sprint-hold"));
      __publicField(this, "settings");
      __publicField(this, "toastTimer", 0);
      __publicField(this, "hudActivityTimer", 5);
      __publicField(this, "settingsOpenedFromTitle", false);
      __publicField(this, "listeningAction", null);
      __publicField(this, "menuFocusIdx", 0);
      __publicField(this, "padCooldown", 0);
      __publicField(this, "prevPadButtons", []);
      this.settings = { ...initialSettings, keybindings: { ...initialSettings.keybindings } };
      this.syncSettingsInputs();
      this.bindEvents();
      this.startMenuGamepadLoop();
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => this.handlers.onStartNew());
      this.btnContinue.addEventListener("click", () => this.handlers.onContinue());
      this.btnSaves.addEventListener("click", () => this.openSaveSlots());
      this.btnTitleSettings.addEventListener("click", () => {
        this.settingsOpenedFromTitle = true;
        this.showPauseModal(true, "Settings & Accessibility");
      });
      this.btnCredits.addEventListener("click", () => this.openCredits());
      this.btnChart.addEventListener("click", () => this.openWorldChart());
      this.btnJournal.addEventListener("click", () => this.openJournal());
      this.btnCraft.addEventListener("click", () => this.openCraftAndRefuge());
      this.btnSavesClose.addEventListener("click", () => this.savesModal.classList.add("hidden"));
      this.btnChartClose.addEventListener("click", () => this.chartModal.classList.add("hidden"));
      this.btnJournalClose.addEventListener("click", () => this.journalModal.classList.add("hidden"));
      this.btnCraftClose.addEventListener("click", () => this.craftModal.classList.add("hidden"));
      this.btnCreditsClose.addEventListener("click", () => this.creditsModal.classList.add("hidden"));
      this.btnPause.addEventListener("click", () => this.handlers.onTogglePause());
      this.btnMute.addEventListener("click", () => this.handlers.onToggleMute());
      this.btnResume.addEventListener("click", () => {
        if (this.settingsOpenedFromTitle) {
          this.settingsOpenedFromTitle = false;
          this.showPauseModal(false);
        } else {
          this.handlers.onResume();
        }
      });
      this.btnRestart.addEventListener("click", () => {
        this.settingsOpenedFromTitle = false;
        this.showPauseModal(false);
        this.handlers.onRestart();
      });
      this.btnToTitle.addEventListener("click", () => {
        this.settingsOpenedFromTitle = false;
        this.closeAllSubModals();
        this.showPauseModal(false);
        this.handlers.onToTitle();
      });
      this.dialogueBox.addEventListener("click", () => this.handlers.onDialogueAdvance());
      this.btnRevealSail.addEventListener("click", () => {
        this.hideTitleReveal(true);
        this.handlers.onRevealSail();
      });
      this.btnRevealReplay.addEventListener("click", () => {
        this.hideTitleReveal(true);
        this.handlers.onRestart();
      });
      this.btnRevealMenu.addEventListener("click", () => {
        this.hideTitleReveal(false);
        this.handlers.onToTitle();
      });
      this.btnNhSail.addEventListener("click", () => {
        const dest = this.nextHorizonTarget;
        this.showNextHorizonPrompt(null);
        if (dest) this.handlers.onTravelRegion(dest);
      });
      this.btnNhStay.addEventListener("click", () => this.showNextHorizonPrompt(null));
      this.btnResetKeys.addEventListener("click", () => {
        this.settings.keybindings = { ...DEFAULT_KEYBINDINGS };
        this.listeningAction = null;
        this.renderKeybindGrid();
        this.updateTitleControlHint();
        this.handlers.onSettingsChange({ ...this.settings, keybindings: { ...this.settings.keybindings } });
      });
      const emitSettings = () => {
        this.settings = {
          ...this.settings,
          difficulty: this.optDifficulty.value,
          subtitleSize: this.optSubtitle.value,
          musicVolume: Number(this.optMusic.value) / 100,
          sfxVolume: Number(this.optSfx.value) / 100,
          reducedShake: this.optShake.checked,
          reducedFlash: this.optFlash.checked,
          extendedBreath: this.optBreath.checked,
          highContrastPrompts: this.optContrast.checked,
          navigationAssist: this.optNavAssist.checked,
          simplifiedTiming: this.optTiming.checked,
          holdToSprint: this.optSprintHold.checked
        };
        this.applyVisualSettings();
        this.handlers.onSettingsChange({ ...this.settings, keybindings: { ...this.settings.keybindings } });
      };
      this.optDifficulty.addEventListener("change", emitSettings);
      this.optSubtitle.addEventListener("change", emitSettings);
      this.optMusic.addEventListener("input", emitSettings);
      this.optSfx.addEventListener("input", emitSettings);
      this.optShake.addEventListener("change", emitSettings);
      this.optFlash.addEventListener("change", emitSettings);
      this.optBreath.addEventListener("change", emitSettings);
      this.optContrast.addEventListener("change", emitSettings);
      this.optNavAssist.addEventListener("change", emitSettings);
      this.optTiming.addEventListener("change", emitSettings);
      this.optSprintHold.addEventListener("change", emitSettings);
      window.addEventListener("keydown", (ev) => {
        if (this.listeningAction) {
          ev.preventDefault();
          ev.stopPropagation();
          if (ev.code !== "Escape") {
            this.settings.keybindings[this.listeningAction] = ev.code;
            this.handlers.onSettingsChange({ ...this.settings, keybindings: { ...this.settings.keybindings } });
          }
          this.listeningAction = null;
          this.renderKeybindGrid();
          this.updateTitleControlHint();
          return;
        }
        if (ev.code === "Escape") {
          if (!this.savesModal.classList.contains("hidden") || !this.chartModal.classList.contains("hidden") || !this.journalModal.classList.contains("hidden") || !this.craftModal.classList.contains("hidden") || !this.creditsModal.classList.contains("hidden")) {
            this.closeAllSubModals();
            ev.stopPropagation();
            return;
          }
          if (this.settingsOpenedFromTitle && !this.pauseModal.classList.contains("hidden")) {
            this.settingsOpenedFromTitle = false;
            this.showPauseModal(false);
            ev.stopPropagation();
          }
        }
        if (ev.code === "Enter" && this.nextHorizonTarget && !this.isSubModalOpen() && this.dialogueBox.classList.contains("hidden") && this.pauseModal.classList.contains("hidden")) {
          ev.preventDefault();
          const dest = this.nextHorizonTarget;
          this.showNextHorizonPrompt(null);
          this.handlers.onTravelRegion(dest);
        }
      }, true);
    }
    renderKeybindGrid() {
      this.keybindGrid.innerHTML = "";
      for (const action of Object.keys(ACTION_LABELS)) {
        const row = document.createElement("div");
        row.className = "keybind-row";
        const isListening = this.listeningAction === action;
        const code = this.settings.keybindings[action] || DEFAULT_KEYBINDINGS[action];
        row.innerHTML = `
        <span>${ACTION_LABELS[action]}</span>
        <button class="keybind-btn${isListening ? " listening" : ""}" type="button">
          ${isListening ? "PRESS KEY..." : formatKeyCode(code)}
        </button>
      `;
        row.querySelector("button").addEventListener("click", () => {
          this.listeningAction = this.listeningAction === action ? null : action;
          this.renderKeybindGrid();
        });
        this.keybindGrid.appendChild(row);
      }
    }
    updateTitleControlHint() {
      const k = this.settings.keybindings;
      this.titleControlsHint.textContent = `${formatKeyCode(k.left)}/${formatKeyCode(k.right)} Move \u2022 ${formatKeyCode(k.jump)} Jump \u2022 ${formatKeyCode(k.interact)} Use \u2022 L-Click/${formatKeyCode(k.spearLight)} Spear \u2022 R-Click/${formatKeyCode(k.dodge)} Dodge \u2022 ${formatKeyCode(k.flare)} Flare \u2022 ${formatKeyCode(k.resonance)} Resonance \u2022 ${formatKeyCode(k.chart)} Chart`;
    }
    isSubModalOpen() {
      return !this.savesModal.classList.contains("hidden") || !this.chartModal.classList.contains("hidden") || !this.journalModal.classList.contains("hidden") || !this.craftModal.classList.contains("hidden") || !this.creditsModal.classList.contains("hidden") || !this.endingModal.classList.contains("hidden");
    }
    closeAllSubModals() {
      this.savesModal.classList.add("hidden");
      this.chartModal.classList.add("hidden");
      this.journalModal.classList.add("hidden");
      this.craftModal.classList.add("hidden");
      this.creditsModal.classList.add("hidden");
      this.endingModal.classList.add("hidden");
    }
    syncSettingsInputs(newSettings) {
      if (newSettings) {
        this.settings = {
          ...newSettings,
          keybindings: { ...DEFAULT_KEYBINDINGS, ...newSettings.keybindings }
        };
      }
      this.optDifficulty.value = this.settings.difficulty;
      this.optSubtitle.value = this.settings.subtitleSize;
      this.optMusic.value = String(Math.round(this.settings.musicVolume * 100));
      this.optSfx.value = String(Math.round(this.settings.sfxVolume * 100));
      this.optShake.checked = this.settings.reducedShake;
      this.optFlash.checked = this.settings.reducedFlash;
      this.optBreath.checked = this.settings.extendedBreath;
      this.optContrast.checked = this.settings.highContrastPrompts;
      this.optNavAssist.checked = this.settings.navigationAssist;
      this.optTiming.checked = this.settings.simplifiedTiming;
      this.optSprintHold.checked = this.settings.holdToSprint;
      this.btnMute.textContent = this.settings.muted ? "AUDIO: OFF" : "AUDIO: ON";
      this.renderKeybindGrid();
      this.updateTitleControlHint();
      this.applyVisualSettings();
    }
    applyVisualSettings() {
      this.interactPrompt.classList.toggle("high-contrast", this.settings.highContrastPrompts);
      this.dialogueBox.classList.remove("subtitle-small", "subtitle-large");
      if (this.settings.subtitleSize === "small") this.dialogueBox.classList.add("subtitle-small");
      else if (this.settings.subtitleSize === "large") this.dialogueBox.classList.add("subtitle-large");
      if (!this.settings.navigationAssist) {
        this.navAssistPill.classList.add("hidden-ui");
      }
    }
    setContinueAvailable(available) {
      this.btnContinue.classList.toggle("hidden-ui", !available);
    }
    setQuietFinaleMode(active) {
      this.uiLayer.classList.toggle("hidden-ui", active);
    }
    setRegionMode(isRegion, realityState = "A", _allowStateC = false, isHub = false) {
      this.btnChart.classList.toggle("hidden-ui", !isRegion);
      this.btnJournal.classList.toggle("hidden-ui", !isRegion);
      this.btnCraft.classList.toggle("hidden-ui", !isRegion);
      this.realityPill.classList.toggle("hidden-ui", !isRegion || isHub);
      this.journeyPips.classList.toggle("hidden-ui", !isRegion);
      this.hpMeter.classList.toggle("hidden", !isRegion || isHub);
      this.actionStrip.classList.toggle("hidden", !isRegion || isHub);
      if (!isRegion) {
        this.tidePill.classList.add("hidden-ui");
        this.resMeter.classList.add("hidden");
        this.navAssistPill.classList.add("hidden-ui");
        this.showNextHorizonPrompt(null);
        return;
      }
      const qKey = formatKeyCode(this.settings.keybindings.resonance);
      const label = realityState === "A" ? `\u25C9 PRESENT TIDE [${qKey}]` : realityState === "B" ? `\u25C8 REMEMBERED ERA [${qKey}]` : `\u2756 OLDER CREATION [${qKey}]`;
      this.realityPill.textContent = label;
      this.realityPill.className = realityState === "B" ? "state-b" : realityState === "C" ? "state-c" : "";
      const save = this.handlers.getSave();
      const regionOrder = WORLD_CHART_ORDER.filter((id) => id !== "refuge");
      this.journeyPips.innerHTML = regionOrder.map((id) => {
        const done = save.completedRegions.includes(id);
        const unlocked = save.unlockedRegions.includes(id);
        return `<span class="j-pip${done ? " done" : unlocked ? " unlocked" : ""}"></span>`;
      }).join("");
      this.pingHudActivity();
    }
    updateTideAndNav(tide, navDirectionText) {
      if (tide) {
        this.tidePill.textContent = `${tide.symbol} ${tide.label}`;
        this.tidePill.classList.remove("hidden-ui");
      } else {
        this.tidePill.classList.add("hidden-ui");
      }
      if (this.settings.navigationAssist && navDirectionText) {
        this.navAssistPill.textContent = navDirectionText;
        this.navAssistPill.classList.remove("hidden-ui");
      } else {
        this.navAssistPill.classList.add("hidden-ui");
      }
    }
    showTitleScreen(show) {
      this.titleScreen.classList.toggle("hidden", !show);
      this.uiLayer.classList.toggle("hidden-ui", show);
      if (show) {
        this.closeAllSubModals();
        this.hideDialogue();
        this.hideTitleReveal(false);
        this.showInteractPrompt(null);
        this.showNextHorizonPrompt(null);
        this.menuFocusIdx = 0;
      }
    }
    showNextHorizonPrompt(regionId) {
      this.nextHorizonTarget = regionId;
      if (!regionId) {
        this.nextHorizonCard.classList.add("hidden");
        return;
      }
      const def = REGIONS[regionId];
      this.nhTitle.textContent = `Horizon Charted \u2014 ${def.name}`;
      this.nhDesc.textContent = def.chartBearing;
      this.btnNhSail.textContent = `Set Sail for ${def.shortName} \u2192 [Enter]`;
      this.nextHorizonCard.classList.remove("hidden");
    }
    showPauseModal(show, heading = "Paused") {
      this.modalHeading.textContent = heading;
      this.btnRestart.classList.toggle("hidden-ui", this.settingsOpenedFromTitle);
      this.btnToTitle.classList.toggle("hidden-ui", this.settingsOpenedFromTitle);
      this.btnResume.textContent = this.settingsOpenedFromTitle ? "Close" : "Resume";
      this.pauseModal.classList.toggle("hidden", !show);
      if (show) this.renderKeybindGrid();
    }
    setLocationAndObjective(location, objective) {
      if (this.hudLocation.textContent !== location || this.hudObjective.textContent !== objective) {
        this.hudLocation.textContent = location;
        this.hudObjective.textContent = objective;
        this.pingHudActivity();
      }
    }
    pingHudActivity() {
      this.hudActivityTimer = 6;
      this.hudLeft.classList.remove("faded");
    }
    updateHudMeters(dt, breathRatio, showBreath, staminaRatio, showStamina, hpRatio, resonanceRatio) {
      if (typeof hpRatio === "number") {
        this.hpFill.style.width = `${Math.max(0, Math.min(100, hpRatio * 100))}%`;
      }
      if (typeof resonanceRatio === "number") {
        this.resMeter.classList.remove("hidden");
        this.resFill.style.width = `${Math.max(0, Math.min(100, resonanceRatio * 100))}%`;
      } else {
        this.resMeter.classList.add("hidden");
      }
      this.breathMeter.classList.toggle("hidden", !showBreath);
      if (showBreath) {
        this.breathFill.style.width = `${Math.max(0, Math.min(100, breathRatio * 100))}%`;
        this.breathFill.style.background = breathRatio < 0.3 ? "linear-gradient(90deg, #c9473a, #ff8f75)" : "linear-gradient(90deg, #3f9eb0, #8de4ee)";
        this.pingHudActivity();
      }
      this.staminaMeter.classList.toggle("hidden", !showStamina);
      if (showStamina) {
        this.staminaFill.style.width = `${Math.max(0, Math.min(100, staminaRatio * 100))}%`;
        this.pingHudActivity();
      }
      if (this.hudActivityTimer > 0) {
        this.hudActivityTimer -= dt;
        if (this.hudActivityTimer <= 0 && !showBreath && !showStamina) {
          this.hudLeft.classList.add("faded");
        }
      }
      if (this.toastTimer > 0) {
        this.toastTimer -= dt;
        if (this.toastTimer <= 0) {
          this.toastBanner.classList.remove("visible");
        }
      }
    }
    showInteractPrompt(text) {
      if (!text) {
        this.interactPrompt.classList.add("hidden");
      } else {
        this.interactPrompt.textContent = text;
        this.interactPrompt.classList.remove("hidden");
      }
    }
    showDialogue(line) {
      this.dialogueSpeaker.textContent = line.speaker;
      this.dialogueText.textContent = line.text;
      this.dialogueBox.classList.remove("hidden");
      this.showInteractPrompt(null);
    }
    hideDialogue() {
      this.dialogueBox.classList.add("hidden");
    }
    showToast(message, duration = 3.2) {
      this.toastBanner.textContent = message;
      this.toastBanner.classList.add("visible");
      this.toastTimer = duration;
    }
    showTitleReveal() {
      this.uiLayer.classList.add("hidden-ui");
      this.titleReveal.classList.remove("hidden");
      requestAnimationFrame(() => this.titleReveal.classList.add("visible"));
    }
    hideTitleReveal(restoreUiLayer = true) {
      this.titleReveal.classList.remove("visible");
      this.titleReveal.classList.add("hidden");
      if (restoreUiLayer) {
        this.uiLayer.classList.remove("hidden-ui");
      }
    }
    async openSaveSlots() {
      this.closeAllSubModals();
      const slots = await this.handlers.onListSaveSlots();
      const activeSlot = this.handlers.getSave().slotId;
      this.savesList.innerHTML = "";
      for (const s of slots) {
        const regionName = s.save.currentRegion === "vetravati_opening" ? "Chapter I \u2014 Vetravati" : REGIONS[s.save.currentRegion]?.name ?? s.save.currentRegion;
        const card = document.createElement("div");
        card.className = "journal-entry";
        card.innerHTML = `
        <div class="journal-entry-title">
          Slot ${s.slotId} ${s.slotId === activeSlot ? "\u2022 (ACTIVE)" : ""}
        </div>
        <div class="journal-entry-body">
          ${s.hasExisting ? `${regionName}<br/>Communities: ${s.save.rescuedSurvivors.length} \u2022 Completed Regions: ${s.save.completedRegions.length}/6 \u2022 Time: ${formatPlayTime(s.save.playTimeSeconds)}` : "Empty Slot \u2014 Begin a new journey in Vetravati"}
        </div>
        <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;">
          <button class="btn-primary" data-act="load" style="padding:5px 12px;font-size:12px;" type="button">
            ${s.hasExisting ? "Load Slot" : "Start Here"}
          </button>
          ${s.hasExisting ? '<button class="btn-secondary" data-act="fresh" style="padding:5px 10px;font-size:12px;" type="button">New Game</button><button class="btn-secondary" data-act="del" style="padding:5px 10px;font-size:12px;" type="button">Clear</button>' : ""}
        </div>
      `;
        card.querySelector('[data-act="load"]').addEventListener("click", async () => {
          this.savesModal.classList.add("hidden");
          await this.handlers.onSelectSaveSlot(s.slotId, !s.hasExisting);
        });
        card.querySelector('[data-act="fresh"]')?.addEventListener("click", async () => {
          this.savesModal.classList.add("hidden");
          await this.handlers.onSelectSaveSlot(s.slotId, true);
        });
        card.querySelector('[data-act="del"]')?.addEventListener("click", async () => {
          await this.handlers.onDeleteSaveSlot(s.slotId);
          await this.openSaveSlots();
        });
        this.savesList.appendChild(card);
      }
      this.savesModal.classList.remove("hidden");
    }
    openCredits() {
      this.closeAllSubModals();
      this.creditsModal.classList.remove("hidden");
    }
    openWorldChart() {
      this.closeAllSubModals();
      const save = this.handlers.getSave();
      const lines = WORLD_CHART_ORDER.slice(0, -1).map((id, i) => {
        const a = REGIONS[id];
        const b = REGIONS[WORLD_CHART_ORDER[i + 1]];
        const bUnlocked = save.unlockedRegions.includes(b.id);
        return `<line x1="${a.chartX}%" y1="${a.chartY}%" x2="${b.chartX}%" y2="${b.chartY}%" stroke="${bUnlocked ? "#d89b5c" : "#3a4654"}" stroke-width="1.5" stroke-dasharray="4 4" opacity="${bUnlocked ? 0.78 : 0.4}" />`;
      }).join("");
      this.seaChartMap.innerHTML = `
      <svg class="sea-chart-svg" viewBox="0 0 600 220" preserveAspectRatio="none">
        <g opacity="0.16" stroke="#7fb2c8" stroke-width="0.6">
          <line x1="0" y1="55" x2="600" y2="55" />
          <line x1="0" y1="110" x2="600" y2="110" />
          <line x1="0" y1="165" x2="600" y2="165" />
          <line x1="150" y1="0" x2="150" y2="220" />
          <line x1="300" y1="0" x2="300" y2="220" />
          <line x1="450" y1="0" x2="450" y2="220" />
        </g>
        <g transform="translate(44,182)" opacity="0.55" stroke="#d89b5c" fill="none">
          <circle cx="0" cy="0" r="16" stroke-width="1" />
          <line x1="0" y1="-21" x2="0" y2="21" stroke-width="1" />
          <line x1="-21" y1="0" x2="21" y2="0" stroke-width="1" />
          <polygon points="0,-16 3,-3 -3,-3" fill="#d89b5c" />
        </g>
      </svg>
      <svg class="sea-chart-svg">${lines}</svg>
    `;
      let selectedId = save.currentRegion === "vetravati_opening" ? "refuge" : save.currentRegion;
      const renderInspector = () => {
        const reg = REGIONS[selectedId];
        const unlocked = selectedId === "refuge" || save.unlockedRegions.includes(selectedId);
        const done = save.completedRegions.includes(selectedId);
        const isHere = save.currentRegion === selectedId;
        this.seaChartInspector.innerHTML = `
        <div>
          <div class="chart-card-title">${unlocked ? reg.name : "Uncharted Horizon"}</div>
          <div class="chart-card-sub">${unlocked ? reg.chartBearing : "Explore charted waters to uncover this bearing."}</div>
          <div class="chart-badge${done ? " done" : ""}" style="margin-top:4px;">
            ${isHere ? "CURRENTLY DOCKED" : done ? "HARMONIZED" : unlocked ? "CHARTED BEARING" : "UNCHARTED"}
          </div>
        </div>
        <button class="btn-primary" id="btn-chart-sail" type="button" style="padding:7px 14px;font-size:12px;white-space:nowrap;" ${!unlocked || isHere ? "disabled" : ""}>${isHere ? "Docked" : "Set Sail"}</button>
      `;
        this.seaChartInspector.querySelector("#btn-chart-sail")?.addEventListener("click", () => {
          if (unlocked && !isHere) {
            this.chartModal.classList.add("hidden");
            this.handlers.onTravelRegion(selectedId);
          }
        });
      };
      for (const id of WORLD_CHART_ORDER) {
        const reg = REGIONS[id];
        const unlocked = id === "refuge" || save.unlockedRegions.includes(id);
        const done = save.completedRegions.includes(id);
        const isHere = save.currentRegion === id;
        const pin = document.createElement("button");
        pin.type = "button";
        pin.className = `sea-pin${isHere ? " current" : ""}${done ? " done" : ""}${!unlocked ? " locked" : ""}${selectedId === id ? " selected" : ""}`;
        pin.style.left = `${reg.chartX}%`;
        pin.style.top = `${reg.chartY}%`;
        pin.innerHTML = `<span class="sea-pin-dot"></span><span>${unlocked ? reg.shortName : "???"}</span>`;
        pin.addEventListener("click", () => {
          selectedId = id;
          this.seaChartMap.querySelectorAll(".sea-pin").forEach((el) => el.classList.remove("selected"));
          pin.classList.add("selected");
          renderInspector();
        });
        this.seaChartMap.appendChild(pin);
      }
      renderInspector();
      this.chartModal.classList.remove("hidden");
    }
    openJournal() {
      this.closeAllSubModals();
      const save = this.handlers.getSave();
      const unlocked = JOURNAL_ENTRIES.filter((e) => save.journalIds.includes(e.id));
      const renderCat = (cat, title) => {
        const items = unlocked.filter((e) => e.category === cat);
        if (items.length === 0) return "";
        return `
        <div class="section-hdr">${title}</div>
        ${items.map(
          (e) => `
          <div class="journal-entry">
            <div class="journal-entry-title">${e.title}</div>
            <div class="journal-entry-body">${e.body}</div>
          </div>`
        ).join("")}
      `;
      };
      const regionKey = save.currentRegion;
      const hintSet = HINT_LADDER[regionKey];
      const hintLvl = save.hintLevelUnlocked?.[regionKey] ?? 0;
      const questHtml = SIDE_QUESTS.map((q) => {
        let statusText = "Active";
        if (q.id === "potter_instrument") {
          statusText = save.sideQuests.potter_instrument === "completed" ? "Returned to Kashi (Complete)" : save.potterInstrumentFound ? "Tanpura Found \u2014 Return to Refuge" : "Search Drowned Capital lower alcove";
        } else if (q.id === "ketu_nav_marks") {
          statusText = `${save.navMarksFound.length} / 3 Marks Found`;
        } else if (q.id === "ketu_family") {
          statusText = save.saltFerryFreed || save.rescuedSurvivors.includes("Salt Ferry Families") ? "Nila & Salt Ferry Safe (Complete)" : "Search Salt Kingdom";
        }
        return `
        <div class="journal-entry">
          <div class="journal-entry-title">${q.title} \u2014 <span style="color:#d89b5c">${statusText}</span></div>
          <div class="journal-entry-body">${q.desc}</div>
        </div>`;
      }).join("");
      this.journalBody.innerHTML = `<div class="section-hdr">3-Step Hint Ladder (${hintSet.title})</div>
       <div class="journal-entry" id="hint-ladder-box">
         ${hintLvl >= 1 ? `<div class="journal-entry-body"><strong>1. Observation:</strong> ${hintSet.observation}</div>` : ""}
         ${hintLvl >= 2 ? `<div class="journal-entry-body" style="margin-top:4px;"><strong>2. Direction:</strong> ${hintSet.directional}</div>` : ""}
         ${hintLvl >= 3 ? `<div class="journal-entry-body" style="margin-top:4px;"><strong>3. Solution:</strong> ${hintSet.solution}</div>` : ""}
         ${hintLvl < 3 ? `<button class="btn-secondary" id="btn-reveal-hint" type="button" style="margin-top:6px;padding:5px 10px;font-size:12px;">
                  Reveal Hint Level ${hintLvl + 1} / 3
                </button>` : ""}
       </div>
       <div class="section-hdr">Community Side Quests</div>
       ${questHtml}` + renderCat("fact", "Observed Facts") + renderCat("question", "Unresolved Questions") + renderCat("interpretation", "Ila\u2019s Interpretations");
      this.journalBody.querySelector("#btn-reveal-hint")?.addEventListener("click", () => {
        this.handlers.onUnlockHint(regionKey, hintLvl + 1);
        this.openJournal();
      });
      this.journalModal.classList.remove("hidden");
    }
    openCraftAndRefuge() {
      this.closeAllSubModals();
      const save = this.handlers.getSave();
      const m = save.materials;
      this.craftBody.innerHTML = `
      <div class="section-hdr">Floating Refuge Community (${save.rescuedSurvivors.length})</div>
      <div class="journal-entry">
        <div class="journal-entry-body">${save.rescuedSurvivors.join(" \u2022 ")}</div>
      </div>

      <div class="section-hdr">Salvaged Materials</div>
      <div class="mat-bar">
        <span class="mat-pill">TIMBER: ${m.timber}</span>
        <span class="mat-pill">FIBRE: ${m.fibre}</span>
        <span class="mat-pill">METAL: ${m.metal}</span>
        <span class="mat-pill">RESIN: ${m.resin}</span>
      </div>

      <div class="section-hdr">Equipment Unlocked</div>
      ${save.equipment.map(
        (eq) => `
        <div class="journal-entry">
          <div class="journal-entry-title">${EQUIPMENT_INFO[eq].name}</div>
          <div class="journal-entry-body">${EQUIPMENT_INFO[eq].desc}</div>
        </div>`
      ).join("")}

      <div class="section-hdr">Refuge Workshop Upgrades (Boat Lv.${save.boatLevel} \u2022 Lantern Lv.${save.lanternLevel})</div>
      <div id="recipe-list"></div>
    `;
      const recipeList = this.craftBody.querySelector("#recipe-list");
      for (const r of CRAFT_RECIPES) {
        const canAfford = m.timber >= (r.cost.timber ?? 0) && m.fibre >= (r.cost.fibre ?? 0) && m.metal >= (r.cost.metal ?? 0) && m.resin >= (r.cost.resin ?? 0);
        const costText = Object.entries(r.cost).map(([k, v]) => `${v} ${k}`).join(", ");
        const row = document.createElement("div");
        row.className = "journal-entry";
        row.style.display = "flex";
        row.style.justifyContent = "space-between";
        row.style.alignItems = "center";
        row.style.gap = "10px";
        row.innerHTML = `
        <div>
          <div class="journal-entry-title">${r.name}</div>
          <div class="journal-entry-body">${r.desc} <span style="color:#d89b5c">(${costText})</span></div>
        </div>
        <button class="btn-secondary" style="padding:6px 12px;font-size:12px;" type="button" ${canAfford ? "" : "disabled"}>Craft</button>
      `;
        row.querySelector("button").addEventListener("click", () => {
          this.handlers.onCraftRecipe(r);
          this.openCraftAndRefuge();
        });
        recipeList.appendChild(row);
      }
      this.craftModal.classList.remove("hidden");
    }
    showEndingChoice(sanctuaryRestored) {
      this.closeAllSubModals();
      const eligibleB = isEndingBEligible({ sanctuaryRestored });
      this.endingPanel.innerHTML = `
      <img src="assets/sprites/banyan_leaf.png" alt="Banyan Leaf" class="leaf-emblem" />
      <div class="modal-title">The Banyan Leaf</div>
      <div class="modal-scroll">
        <p class="dialogue-text" style="text-align:center;margin-bottom:14px;">
          The Last Anchor falls silent. Across the calm, shoreless sea, a single luminous banyan leaf drifts in quiet radiance.
          From a respectful distance, creation rests in peaceful stillness\u2014reminding Ila that every ending remembers a beginning.
          What will you choose to preserve?
        </p>
        <div class="menu-stack">
          <button class="btn-primary" id="btn-end-a" type="button">Carry the Stories</button>
          <p class="chart-card-sub" style="text-align:center;margin-bottom:6px;">
            Release every preservation anchor completely. Carry Vetravati forward through living survivors, craft, and testimony.
          </p>
          <button class="btn-secondary" id="btn-end-b" type="button" ${eligibleB ? "" : "disabled"}>
            Hold the Shore ${eligibleB ? "" : "(Restore Salt Sanctuary First)"}
          </button>
          <p class="chart-card-sub" style="text-align:center;">
            Release the dangerous network while keeping one bounded, peaceful memory sanctuary open to the tide.
          </p>
        </div>
      </div>
    `;
      this.endingPanel.querySelector("#btn-end-a").addEventListener("click", () => {
        this.handlers.onChooseEnding("carry_the_stories");
      });
      if (eligibleB) {
        this.endingPanel.querySelector("#btn-end-b").addEventListener("click", () => {
          this.handlers.onChooseEnding("hold_the_shore");
        });
      }
      this.endingModal.classList.remove("hidden");
    }
    showEpilogue(ending, save) {
      const title = ending === "carry_the_stories" ? "Ending A \u2014 Carry the Stories" : "Ending B \u2014 Hold the Shore";
      const tanpuraNote = save.sideQuests.potter_instrument === "completed" || save.potterInstrumentFound ? " Kashi\u2019s cedar tanpura sounds softly across the evening tide." : "";
      const marksNote = save.navMarksFound.length >= 3 ? " Ketu charts the new currents with all three recovered brass sea-marks." : "";
      const body = ending === "carry_the_stories" ? `Ila lowers the Survey Instrument and lets the final anchor dissolve into the tide. No frozen palace remains\u2014yet aboard the Floating Refuge, Devaki teaches young surveyors to read living currents, Ketu jokes over warm lanterns, and Vana\u2019s banyan saplings take root.${tanpuraNote}${marksNote} As the leaf drifts toward dawn, Vetravati endures in every story spoken aloud.` : `Ila releases the Keeper\u2019s vast network, freeing the ocean\u2019s currents, while keeping one small, safely bounded sanctuary archive open to the sky. The Keeper watches in quiet gratitude as survivors visit not to hide from tomorrow, but to honor what came before.${tanpuraNote}${marksNote} Responsibility, remembrance, and acceptance travel together into the dawn.`;
      this.endingPanel.innerHTML = `
      <img src="assets/sprites/banyan_leaf.png" alt="Banyan Leaf" class="leaf-emblem" />
      <div class="modal-title">${title}</div>
      <div class="modal-scroll">
        <p class="dialogue-text" style="line-height:1.55;margin-bottom:12px;">${body}</p>
        <div class="journal-entry" style="margin-bottom:14px;">
          <div class="journal-entry-title">Journey Summary</div>
          <div class="journal-entry-body">
            Communities Aboard Refuge: ${save.rescuedSurvivors.join(", ")}<br/>
            Regions Charted: ${save.completedRegions.length} / 6 \u2022 Journal Records: ${save.journalIds.length} \u2022 Nav Marks: ${save.navMarksFound.length} / 3
          </div>
        </div>
        <p class="chart-card-sub" style="text-align:center;font-style:italic;margin-bottom:10px;">
          PRALAYA \u2014 The World That Ended is an original fictional work inspired by the contemplative vision of Sage Markandeya in the Bhagavata Purana (Canto 12, Chapter 9).
        </p>
      </div>
      <div class="modal-footer">
        <div class="menu-stack">
          <button class="btn-primary" id="btn-epilogue-refuge" type="button">Return to Floating Refuge</button>
          <button class="btn-secondary" id="btn-epilogue-title" type="button">Main Menu</button>
        </div>
      </div>
    `;
      this.endingPanel.querySelector("#btn-epilogue-refuge").addEventListener("click", () => {
        this.endingModal.classList.add("hidden");
        this.handlers.onTravelRegion("refuge");
      });
      this.endingPanel.querySelector("#btn-epilogue-title").addEventListener("click", () => {
        this.endingModal.classList.add("hidden");
        this.handlers.onToTitle();
      });
      this.endingModal.classList.remove("hidden");
    }
    /** Enables D-Pad / Stick / A / B controller navigation in Title Screen and Modals */
    startMenuGamepadLoop() {
      let lastTs = performance.now();
      const tick = (now) => {
        const dt = Math.min(0.1, (now - lastTs) / 1e3);
        lastTs = now;
        this.padCooldown = Math.max(0, this.padCooldown - dt);
        const activeContainer = this.getActiveMenuContainer();
        if (activeContainer) {
          try {
            const pad = navigator.getGamepads?.()[0];
            if (pad) {
              const buttons = Array.from(activeContainer.querySelectorAll("button:not([disabled])")).filter(
                (b) => !b.classList.contains("hidden-ui") && b.offsetParent !== null
              );
              if (buttons.length > 0) {
                const up = pad.axes[1] < -0.5 || Boolean(pad.buttons[12]?.pressed);
                const down = pad.axes[1] > 0.5 || Boolean(pad.buttons[13]?.pressed);
                if (this.padCooldown <= 0 && (up || down)) {
                  this.menuFocusIdx = (this.menuFocusIdx + (down ? 1 : -1) + buttons.length) % buttons.length;
                  this.padCooldown = 0.22;
                }
                buttons.forEach((b, idx) => b.classList.toggle("btn-focused", idx === this.menuFocusIdx % buttons.length));
                const aNow = Boolean(pad.buttons[0]?.pressed);
                const bNow = Boolean(pad.buttons[1]?.pressed);
                if (aNow && !this.prevPadButtons[0]) {
                  buttons[this.menuFocusIdx % buttons.length]?.click();
                }
                if (bNow && !this.prevPadButtons[1]) {
                  if (this.isSubModalOpen() && this.endingModal.classList.contains("hidden")) {
                    this.closeAllSubModals();
                  } else if (!this.pauseModal.classList.contains("hidden")) {
                    this.btnResume.click();
                  }
                }
                this.prevPadButtons[0] = aNow;
                this.prevPadButtons[1] = bNow;
              }
            }
          } catch {
          }
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
    getActiveMenuContainer() {
      const modals = [
        this.endingModal,
        this.savesModal,
        this.chartModal,
        this.journalModal,
        this.craftModal,
        this.creditsModal,
        this.pauseModal
      ];
      for (const m of modals) {
        if (!m.classList.contains("hidden")) return m;
      }
      if (!this.titleReveal.classList.contains("hidden")) return this.titleReveal;
      if (!this.titleScreen.classList.contains("hidden")) return this.titleScreen;
      return null;
    }
  };

  // src/platform.ts
  var DEFAULT_SAVE = createDefaultSave(1);
  var LEGACY_SAVE_KEY = "pralaya_save_v1";
  var ACTIVE_SLOT_KEY = "pralaya_active_slot";
  var memoryFallback = /* @__PURE__ */ new Map();
  function slotKey(slotId) {
    return `pralaya_save_slot_${slotId}`;
  }
  function slotBackupKey(slotId) {
    return `pralaya_save_slot_${slotId}_bak`;
  }
  function getLocalStorageSafe() {
    try {
      const ls = window.localStorage;
      const testKey = "__pf_test__";
      ls.setItem(testKey, "1");
      ls.removeItem(testKey);
      return ls;
    } catch {
      return null;
    }
  }
  async function rawGet(key) {
    try {
      const pfStorage = window.pillowfort?.storage;
      if (pfStorage) {
        const val = await Promise.race([
          pfStorage.get(key, void 0),
          new Promise((resolve) => setTimeout(() => resolve(null), 600))
        ]);
        if (val == null) return null;
        return typeof val === "string" ? val : JSON.stringify(val);
      }
      const ls = getLocalStorageSafe();
      const str = ls ? ls.getItem(key) : memoryFallback.get(key);
      return typeof str === "string" ? str : null;
    } catch {
      return null;
    }
  }
  async function rawSet(key, serialized) {
    try {
      const pfStorage = window.pillowfort?.storage;
      if (pfStorage) {
        await pfStorage.set(key, serialized);
      } else {
        const ls = getLocalStorageSafe();
        if (ls) {
          ls.setItem(key, serialized);
        } else {
          memoryFallback.set(key, serialized);
        }
      }
    } catch {
    }
  }
  async function rawDelete(key) {
    try {
      const pfStorage = window.pillowfort?.storage;
      if (pfStorage) {
        await pfStorage.delete(key);
      } else {
        const ls = getLocalStorageSafe();
        if (ls) ls.removeItem(key);
        else memoryFallback.delete(key);
      }
    } catch {
    }
  }
  async function getActiveSlotId() {
    const str = await rawGet(ACTIVE_SLOT_KEY);
    if (str === "2") return 2;
    if (str === "3") return 3;
    return 1;
  }
  async function setActiveSlotId(slotId) {
    await rawSet(ACTIVE_SLOT_KEY, String(slotId));
  }
  async function loadSaveSlot(slotId) {
    const primaryRaw = await rawGet(slotKey(slotId));
    if (primaryRaw) {
      const verified = parseAndVerifyEnvelope(primaryRaw, slotId);
      if (verified) {
        return { save: verified, hasExisting: hasProgressInSave(verified), recoveredFromBackup: false };
      }
      const backupRaw = await rawGet(slotBackupKey(slotId));
      if (backupRaw) {
        const recovered = parseAndVerifyEnvelope(backupRaw, slotId);
        if (recovered) {
          await rawSet(slotKey(slotId), serializeWithChecksum(recovered));
          return { save: recovered, hasExisting: hasProgressInSave(recovered), recoveredFromBackup: true };
        }
      }
    }
    if (slotId === 1) {
      const legacyRaw = await rawGet(LEGACY_SAVE_KEY);
      if (legacyRaw) {
        const migrated = parseAndVerifyEnvelope(legacyRaw, 1);
        if (migrated) {
          return { save: migrated, hasExisting: hasProgressInSave(migrated), recoveredFromBackup: false };
        }
      }
    }
    return { save: createDefaultSave(slotId), hasExisting: false, recoveredFromBackup: false };
  }
  async function loadSaveData() {
    const activeSlot = await getActiveSlotId();
    return loadSaveSlot(activeSlot);
  }
  async function listSaveSlots() {
    const slots = [1, 2, 3];
    const results = [];
    for (const id of slots) {
      const res = await loadSaveSlot(id);
      results.push({ slotId: id, hasExisting: res.hasExisting, save: res.save });
    }
    return results;
  }
  async function persistSaveData(save) {
    const slotId = save.slotId === 2 || save.slotId === 3 ? save.slotId : 1;
    const toSave = hydrateSaveData(
      {
        ...save,
        slotId,
        savedAt: (/* @__PURE__ */ new Date()).toISOString()
      },
      slotId
    );
    const existingPrimary = await rawGet(slotKey(slotId));
    if (existingPrimary && parseAndVerifyEnvelope(existingPrimary, slotId)) {
      await rawSet(slotBackupKey(slotId), existingPrimary);
    }
    await rawSet(slotKey(slotId), serializeWithChecksum(toSave));
    await setActiveSlotId(slotId);
  }
  async function deleteSaveSlot(slotId) {
    await rawDelete(slotKey(slotId));
    await rawDelete(slotBackupKey(slotId));
    if (slotId === 1) await rawDelete(LEGACY_SAVE_KEY);
  }
  function registerAutoSave(getter) {
    const pfStorage = window.pillowfort?.storage;
    if (pfStorage?.onAutoSave) {
      return pfStorage.onAutoSave(
        () => {
          const s = getter();
          return { [slotKey(s.slotId)]: serializeWithChecksum(s) };
        },
        { intervalMs: 12e3 }
      );
    }
    return () => {
    };
  }
  function setTouchGamepadMode(mode) {
    if (mode === "menu") {
      window.pillowfort?.gamepad?.setControls(null);
    } else if (mode === "boat") {
      window.pillowfort?.gamepad?.setControls({
        dpad: "arrows",
        a: { label: "Dock", key: "E" },
        b: { label: "Chart", key: "M" }
      });
    } else {
      window.pillowfort?.gamepad?.setControls({
        dpad: "arrows",
        a: { label: "Jump", key: "Space" },
        b: { label: "Spear", key: "J" },
        x: { label: "Use", key: "E" },
        y: { label: "Shift", key: "Q" }
      });
    }
  }

  // src/scenes/VetravatiScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/levelData.ts
  var WORLD_WIDTH = 4800;
  var WORLD_HEIGHT = 540;
  var NORMAL_WATER_Y = 336;
  var DELUGE_WATER_Y = 264;
  var PLATFORMS = [
    // === ZONE 1: Ila's Terrace & Morning Market (x: 0 - 1150) ===
    { id: "home_terrace", x: 0, y: 276, w: 310, h: 264, kind: "stone" },
    { id: "home_roof", x: 30, y: 204, w: 150, h: 16, kind: "roof", oneWay: true },
    { id: "canal_step_1a", x: 310, y: 310, w: 40, h: 230, kind: "stone" },
    // Canal 1 water gap: x = 350..470
    { id: "canal_step_1b", x: 470, y: 310, w: 40, h: 230, kind: "stone" },
    { id: "market_plaza", x: 510, y: 288, w: 420, h: 252, kind: "stone" },
    { id: "market_canopy_1", x: 560, y: 222, w: 145, h: 14, kind: "wood", oneWay: true },
    { id: "market_roof_2", x: 735, y: 186, w: 165, h: 16, kind: "roof", oneWay: true },
    { id: "market_ledge", x: 930, y: 268, w: 150, h: 272, kind: "stone" },
    { id: "canal_step_2a", x: 1080, y: 308, w: 36, h: 232, kind: "stone" },
    // === ZONE 2: Broken Rope Bridge & Canal Workshops (x: 1116 - 2050) ===
    // Canal 2 gap: x = 1116..1310 (can jump via broken pier or swim/climb once rope is repaired)
    { id: "broken_pier", x: 1185, y: 296, w: 68, h: 244, kind: "stone" },
    { id: "workshop_bank", x: 1310, y: 284, w: 360, h: 256, kind: "stone" },
    { id: "workshop_upper", x: 1380, y: 204, w: 220, h: 16, kind: "roof", oneWay: true },
    // Rope bridge gap: x = 1670..1860 (high route via rope repair, low route via canal)
    { id: "canal_step_3a", x: 1670, y: 314, w: 36, h: 226, kind: "stone" },
    { id: "canal_step_3b", x: 1824, y: 314, w: 36, h: 226, kind: "stone" },
    { id: "reservoir_approach", x: 1860, y: 278, w: 240, h: 262, kind: "stone" },
    { id: "approach_roof", x: 1890, y: 204, w: 160, h: 16, kind: "roof", oneWay: true },
    // === ZONE 3: Stepped Reservoir (Vapi), Water Gate & Celestial Dial (x: 2100 - 3140) ===
    { id: "vapi_step_l1", x: 2100, y: 308, w: 54, h: 232, kind: "stone" },
    { id: "vapi_step_l2", x: 2154, y: 340, w: 54, h: 200, kind: "stone" },
    { id: "vapi_floor", x: 2208, y: 452, w: 460, h: 88, kind: "stone" },
    // Suspended stone walkway across reservoir
    { id: "vapi_bridge", x: 2180, y: 266, w: 220, h: 16, kind: "collapsible", collapseAtX: 2480 },
    { id: "gate_island", x: 2420, y: 276, w: 190, h: 108, kind: "stone" },
    // underwater passage runs below y=384..452!
    { id: "vapi_step_r2", x: 2668, y: 340, w: 54, h: 200, kind: "stone" },
    { id: "vapi_step_r1", x: 2722, y: 308, w: 54, h: 232, kind: "stone" },
    { id: "observatory_plaza", x: 2776, y: 274, w: 364, h: 266, kind: "stone" },
    { id: "observatory_canopy", x: 2820, y: 196, w: 180, h: 16, kind: "roof", oneWay: true },
    // === ZONE 4: Escape Viaduct & Eastern Ferry Terminal (x: 3140 - 3680) ===
    { id: "escape_arch_1", x: 3140, y: 246, w: 118, h: 18, kind: "collapsible", collapseAtX: 3175 },
    { id: "escape_pillar_1", x: 3278, y: 232, w: 92, h: 308, kind: "stone" },
    { id: "escape_arch_2", x: 3370, y: 242, w: 110, h: 18, kind: "collapsible", collapseAtX: 3405 },
    { id: "harbor_quay", x: 3480, y: 254, w: 195, h: 286, kind: "stone" },
    { id: "harbor_step", x: 3675, y: 286, w: 44, h: 254, kind: "stone" },
    // Underwater harbor bed extending to the open sea
    { id: "ocean_floor", x: 3719, y: 486, w: 1081, h: 54, kind: "stone" }
  ];
  var CLIMBABLES = [
    { id: "lad_home", x: 160, topY: 204, bottomY: 276, kind: "ladder" },
    { id: "lad_market", x: 588, topY: 222, bottomY: 288, kind: "ladder" },
    { id: "lad_market_high", x: 756, topY: 186, bottomY: 226, kind: "ladder" },
    { id: "rope_workshop", x: 1412, topY: 204, bottomY: 284, kind: "rope" },
    // Repairable mooring rope linking workshop roof across canal 3
    { id: "rope_repaired_link", x: 1748, topY: 186, bottomY: 310, kind: "rope", requiresRopeRepair: true },
    { id: "lad_approach", x: 1916, topY: 204, bottomY: 278, kind: "ladder" },
    { id: "rope_gate_shaft", x: 2636, topY: 268, bottomY: 448, kind: "rope" },
    { id: "lad_obs", x: 2848, topY: 196, bottomY: 274, kind: "ladder" }
  ];
  var WATER_ZONES = [
    { id: "canal_1", x: 310, w: 200, bottomY: 500, baseSurfaceY: NORMAL_WATER_Y },
    { id: "canal_2", x: 1080, w: 230, bottomY: 500, baseSurfaceY: NORMAL_WATER_Y },
    { id: "canal_3", x: 1670, w: 190, bottomY: 500, baseSurfaceY: NORMAL_WATER_Y },
    { id: "reservoir", x: 2100, w: 676, bottomY: 452, baseSurfaceY: 356, linkedToGate: true, gateSurfaceY: 326 },
    { id: "harbor_sea", x: 3140, w: 1660, bottomY: 486, baseSurfaceY: NORMAL_WATER_Y }
  ];
  var NPCS = [
    {
      id: "artisan_market",
      name: "Kashi the Potter",
      spriteKey: "villager",
      x: 675,
      y: 288,
      flipX: true,
      dialogueMorning: [
        { speaker: "Kashi the Potter", text: "Good morning, Ila! The festival lanterns are nearly strung. Did you see the canal fish jumping in the dry stone gutter?" },
        { speaker: "Ila", text: "In a dry gutter? That makes no sense... Devaki is inspecting the stepped reservoir. I should hurry east." }
      ],
      dialogueDeluge: [
        { speaker: "Kashi the Potter", text: "The wells are overflowing! Head for the high arches and the eastern ferry!" }
      ]
    },
    {
      id: "boatwright_workshop",
      name: "Maran the Ropemaker",
      spriteKey: "villager",
      x: 1510,
      y: 284,
      flipX: false,
      dialogueMorning: [
        { speaker: "Maran the Ropemaker", text: "The mooring line by the east bollard snapped in the night. With your surveyor knots, you can lash it back in no time." }
      ],
      dialogueDeluge: [
        { speaker: "Maran the Ropemaker", text: "Ila! The eastern ferry is still afloat\u2014go!" }
      ]
    },
    {
      id: "devaki",
      name: "Devaki",
      spriteKey: "devaki",
      x: 2290,
      y: 266,
      flipX: true,
      dialogueMorning: [
        { speaker: "Devaki", text: "There you are, Ila. Listen closely\u2014the stepped reservoir is drawing water backwards, against the river current." },
        { speaker: "Devaki", text: "Climb to the copper sluice wheel on the center island and open the Water Gate. Then inspect the Celestial Dial on the eastern terrace." },
        { speaker: "Ila", text: "Understood, Devaki. I will check the gate and the dial right away." }
      ],
      dialogueDeluge: [
        { speaker: "Devaki", text: "Ila! The whole basin is rising from beneath the earth\u2014this is no ordinary flood!" },
        { speaker: "Devaki", text: "Take the canal ferry at the eastern quay and guide the survivors to open water. I am going back for the families on the lower steps!" },
        { speaker: "Ila", text: "Devaki, wait\u2014come with me! You cannot stay down there!" },
        { speaker: "Devaki", text: "Read the currents, Ila. Hold your course. Every ending remembers a beginning... Now go!" }
      ]
    }
  ];
  var CLOTH_BANNERS = [
    { x1: 60, y1: 196, x2: 260, y2: 208, color: 14248760 },
    { x1: 540, y1: 212, x2: 745, y2: 184, color: 14916418 },
    { x1: 760, y1: 180, x2: 960, y2: 202, color: 13126449 },
    { x1: 1380, y1: 196, x2: 1610, y2: 204, color: 14916418 },
    { x1: 1900, y1: 196, x2: 2140, y2: 210, color: 14248760 },
    { x1: 2810, y1: 190, x2: 3040, y2: 204, color: 13126449 }
  ];
  var INTERACTABLES = {
    ropeBollard: { x: 1630, y: 284 },
    waterGate: { x: 2515, y: 276 },
    celestialDial: { x: 2995, y: 274 },
    ferryDock: { x: 3760, y: NORMAL_WATER_Y }
  };

  // src/input.ts
  var InputTracker = class {
    constructor() {
      __publicField(this, "downCodes", /* @__PURE__ */ new Set());
      __publicField(this, "queuedPresses", /* @__PURE__ */ new Set());
      __publicField(this, "queuedLeftClick", null);
      __publicField(this, "queuedRightClick", false);
      __publicField(this, "prevPadButtons", []);
      __publicField(this, "sprintToggled", false);
      __publicField(this, "prevShiftDown", false);
      window.addEventListener("keydown", (e) => {
        if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
        if (!this.downCodes.has(e.code)) {
          this.queuedPresses.add(e.code);
        }
        this.downCodes.add(e.code);
      });
      window.addEventListener("keyup", (e) => {
        this.downCodes.delete(e.code);
      });
      window.addEventListener("blur", () => {
        this.downCodes.clear();
        this.queuedPresses.clear();
        this.queuedLeftClick = null;
        this.queuedRightClick = false;
      });
      window.addEventListener("mousedown", (e) => {
        const target = e.target;
        if (!target || target.tagName !== "CANVAS") return;
        const rect = target.getBoundingClientRect();
        const normX = rect.width > 0 ? (e.clientX - rect.left) / rect.width * 640 : 320;
        if (e.button === 0) {
          this.queuedLeftClick = { x: normX, shift: e.shiftKey };
        } else if (e.button === 2) {
          this.queuedRightClick = true;
        }
      });
      window.addEventListener("contextmenu", (e) => {
        const target = e.target;
        if (target && target.tagName === "CANVAS") {
          e.preventDefault();
        }
      });
    }
    clearTransient() {
      this.queuedPresses.clear();
      this.queuedLeftClick = null;
      this.queuedRightClick = false;
    }
    isActionDown(settings, action, ...extraCodes) {
      const bound = settings.keybindings?.[action] || DEFAULT_KEYBINDINGS[action];
      if (this.downCodes.has(bound)) return true;
      for (const c of extraCodes) {
        if (this.downCodes.has(c)) return true;
      }
      return false;
    }
    isActionJust(settings, action, ...extraCodes) {
      const bound = settings.keybindings?.[action] || DEFAULT_KEYBINDINGS[action];
      if (this.queuedPresses.has(bound)) return true;
      for (const c of extraCodes) {
        if (this.queuedPresses.has(c)) return true;
      }
      return false;
    }
    poll(settings) {
      let moveX = 0;
      let moveY = 0;
      if (this.isActionDown(settings, "left", "ArrowLeft")) moveX -= 1;
      if (this.isActionDown(settings, "right", "ArrowRight")) moveX += 1;
      if (this.isActionDown(settings, "up", "ArrowUp")) moveY -= 1;
      if (this.isActionDown(settings, "down", "ArrowDown")) moveY += 1;
      const shiftDown = this.downCodes.has("ShiftLeft") || this.downCodes.has("ShiftRight");
      if (!settings.holdToSprint) {
        if (shiftDown && !this.prevShiftDown) {
          this.sprintToggled = !this.sprintToggled;
        }
      } else {
        this.sprintToggled = false;
      }
      this.prevShiftDown = shiftDown;
      let sprint = settings.holdToSprint ? shiftDown : this.sprintToggled;
      let jumpHeld = this.isActionDown(settings, "jump", "ArrowUp");
      let jumpJust = this.isActionJust(settings, "jump");
      if (this.isActionJust(settings, "up", "ArrowUp")) {
        jumpJust = true;
      }
      let crouchHeld = this.isActionDown(settings, "crouch", "ArrowDown", "KeyS");
      let interactJust = this.isActionJust(settings, "interact");
      let resonanceJust = this.isActionJust(settings, "resonance");
      let previewHeld = this.isActionDown(settings, "preview", "Tab");
      let lightJust = this.isActionJust(settings, "spearLight");
      let heavyJust = this.isActionJust(settings, "spearHeavy");
      let dodgeJust = this.isActionJust(settings, "dodge");
      let flareJust = this.isActionJust(settings, "flare");
      const chartJust = this.isActionJust(settings, "chart");
      const journalJust = this.isActionJust(settings, "journal");
      const craftJust = this.isActionJust(settings, "craft");
      const resetJust = this.isActionJust(settings, "reset");
      let pauseJust = this.queuedPresses.has("Escape") || this.queuedPresses.has("KeyP");
      let anchorJust = this.isActionJust(settings, "down", "ArrowDown");
      let clickAimX = null;
      if (this.queuedLeftClick) {
        clickAimX = this.queuedLeftClick.x;
        if (this.queuedLeftClick.shift) heavyJust = true;
        else lightJust = true;
      }
      if (this.queuedRightClick) {
        dodgeJust = true;
      }
      try {
        const pad = navigator.getGamepads?.()[0];
        if (pad) {
          if (Math.abs(pad.axes[0]) > 0.25) moveX = Math.sign(pad.axes[0]);
          if (Math.abs(pad.axes[1]) > 0.25) moveY = Math.sign(pad.axes[1]);
          if (pad.buttons[14]?.pressed) moveX = -1;
          if (pad.buttons[15]?.pressed) moveX = 1;
          if (pad.buttons[12]?.pressed) moveY = -1;
          if (pad.buttons[13]?.pressed) moveY = 1;
          const btnJust = (idx) => Boolean(pad.buttons[idx]?.pressed) && !this.prevPadButtons[idx];
          if (pad.buttons[0]?.pressed) jumpHeld = true;
          if (btnJust(0)) jumpJust = true;
          if (pad.buttons[13]?.pressed || pad.axes[1] > 0.6) crouchHeld = true;
          if (btnJust(1)) dodgeJust = true;
          if (btnJust(2)) lightJust = true;
          if (btnJust(3)) interactJust = true;
          if (btnJust(4)) resonanceJust = true;
          if (pad.buttons[6]?.pressed) previewHeld = true;
          if (btnJust(5)) flareJust = true;
          if (btnJust(7)) heavyJust = true;
          if (pad.buttons[10]?.pressed) sprint = true;
          if (btnJust(9)) pauseJust = true;
          if (btnJust(13)) anchorJust = true;
          for (let i = 0; i < pad.buttons.length; i++) {
            this.prevPadButtons[i] = Boolean(pad.buttons[i]?.pressed);
          }
        }
      } catch {
      }
      this.queuedPresses.clear();
      this.queuedLeftClick = null;
      this.queuedRightClick = false;
      return {
        moveX,
        moveY,
        sprint,
        jumpHeld,
        jumpJust,
        crouchHeld,
        interactJust,
        resonanceJust,
        previewHeld,
        lightJust,
        heavyJust,
        dodgeJust,
        flareJust,
        chartJust,
        journalJust,
        craftJust,
        resetJust,
        pauseJust,
        anchorJust,
        clickAimX
      };
    }
  };

  // src/artRenderer.ts
  function makeCanvasTexture(scene, key, w, h, draw) {
    if (scene.textures.exists(key)) return;
    const tex = scene.textures.createCanvas(key, w, h);
    if (!tex) return;
    const ctx = tex.getContext();
    ctx.imageSmoothingEnabled = false;
    draw(ctx);
    tex.refresh();
  }
  function ensurePixelArtTextures(scene) {
    makeCanvasTexture(scene, "px_wanderer", 160, 48, (ctx) => {
      ctx.fillStyle = "#0f2b3d";
      ctx.beginPath();
      ctx.ellipse(84, 24, 58, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#184259";
      ctx.fillRect(58, 9, 44, 6);
      ctx.fillRect(72, 6, 18, 4);
      ctx.fillStyle = "#0c2230";
      ctx.fillRect(14, 18, 20, 10);
      ctx.fillRect(4, 10, 14, 8);
      ctx.fillRect(4, 28, 14, 8);
      ctx.fillStyle = "#29657a";
      ctx.fillRect(48, 30, 74, 7);
      ctx.fillStyle = "#12364a";
      ctx.fillRect(92, 32, 18, 10);
      ctx.fillRect(86, 38, 14, 6);
      ctx.fillStyle = "#7ef0f5";
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(52 + i * 13, 21 + i % 2, 4, 2);
      }
      ctx.fillStyle = "#b8fcff";
      ctx.fillRect(128, 21, 3, 3);
    });
    makeCanvasTexture(scene, "px_lantern_jelly", 20, 24, (ctx) => {
      ctx.fillStyle = "#4ad6e6";
      ctx.fillRect(4, 3, 12, 7);
      ctx.fillRect(6, 1, 8, 2);
      ctx.fillStyle = "#bffbff";
      ctx.fillRect(6, 4, 8, 4);
      ctx.fillStyle = "#7ef2ff";
      ctx.fillRect(5, 10, 2, 10);
      ctx.fillRect(9, 10, 2, 12);
      ctx.fillRect(13, 10, 2, 9);
    });
    makeCanvasTexture(scene, "px_drift_fish", 16, 10, (ctx) => {
      ctx.fillStyle = "#4ea876";
      ctx.fillRect(4, 3, 8, 4);
      ctx.fillStyle = "#a8f2be";
      ctx.fillRect(6, 4, 5, 2);
      ctx.fillStyle = "#387d56";
      ctx.fillRect(1, 2, 3, 2);
      ctx.fillRect(1, 6, 3, 2);
      ctx.fillStyle = "#e8fff0";
      ctx.fillRect(10, 4, 1, 1);
    });
    makeCanvasTexture(scene, "px_seal_pedestal", 24, 28, (ctx) => {
      ctx.fillStyle = "#5c4b42";
      ctx.fillRect(4, 22, 16, 6);
      ctx.fillStyle = "#876d5e";
      ctx.fillRect(6, 14, 12, 8);
      ctx.fillStyle = "#d89b5c";
      ctx.fillRect(4, 4, 16, 10);
      ctx.fillStyle = "#ffe29c";
      ctx.fillRect(7, 6, 10, 6);
      ctx.fillStyle = "#4fa8a8";
      ctx.fillRect(10, 7, 4, 4);
    });
    makeCanvasTexture(scene, "px_tanpura", 24, 32, (ctx) => {
      ctx.fillStyle = "#8a4826";
      ctx.fillRect(10, 3, 4, 16);
      ctx.fillStyle = "#e0b278";
      ctx.fillRect(11, 4, 2, 15);
      ctx.fillStyle = "#a85a2e";
      ctx.fillRect(5, 18, 14, 11);
      ctx.fillStyle = "#d89258";
      ctx.fillRect(7, 20, 10, 7);
      ctx.fillStyle = "#f2d29b";
      ctx.fillRect(8, 5, 2, 2);
      ctx.fillRect(14, 7, 2, 2);
    });
    makeCanvasTexture(scene, "px_nav_mark", 20, 28, (ctx) => {
      ctx.fillStyle = "#9c6234";
      ctx.fillRect(8, 4, 4, 20);
      ctx.fillStyle = "#e2aa6b";
      ctx.fillRect(5, 14, 10, 8);
      ctx.fillStyle = "#d95b32";
      ctx.fillRect(12, 4, 7, 5);
      ctx.fillStyle = "#ffe399";
      ctx.fillRect(9, 2, 2, 2);
    });
    makeCanvasTexture(scene, "px_relay_core", 20, 20, (ctx) => {
      ctx.fillStyle = "#8c5f35";
      ctx.fillRect(4, 4, 12, 12);
      ctx.fillStyle = "#d8a664";
      ctx.fillRect(6, 2, 8, 16);
      ctx.fillRect(2, 6, 16, 8);
      ctx.fillStyle = "#5ee8f0";
      ctx.fillRect(6, 6, 8, 8);
      ctx.fillStyle = "#e0ffff";
      ctx.fillRect(8, 8, 4, 4);
    });
    makeCanvasTexture(scene, "px_salvage_crate", 22, 18, (ctx) => {
      ctx.fillStyle = "#6b4228";
      ctx.fillRect(2, 4, 18, 12);
      ctx.fillStyle = "#9c663e";
      ctx.fillRect(4, 6, 14, 8);
      ctx.fillStyle = "#d8b67b";
      ctx.fillRect(6, 4, 2, 12);
      ctx.fillRect(14, 4, 2, 12);
    });
    makeCanvasTexture(scene, "px_spear", 36, 8, (ctx) => {
      ctx.fillStyle = "#6e4226";
      ctx.fillRect(0, 3, 24, 2);
      ctx.fillStyle = "#c88d52";
      ctx.fillRect(18, 2, 4, 4);
      ctx.fillStyle = "#e8b878";
      ctx.fillRect(22, 2, 10, 4);
      ctx.fillStyle = "#fff0c8";
      ctx.fillRect(32, 3, 4, 2);
    });
    makeCanvasTexture(scene, "px_diya", 12, 12, (ctx) => {
      ctx.fillStyle = "#a84f32";
      ctx.fillRect(2, 7, 8, 4);
      ctx.fillStyle = "#ff9838";
      ctx.fillRect(5, 3, 2, 4);
      ctx.fillStyle = "#fff0a8";
      ctx.fillRect(5, 2, 2, 2);
    });
    makeCanvasTexture(scene, "px_pot", 14, 14, (ctx) => {
      ctx.fillStyle = "#9c482e";
      ctx.fillRect(3, 5, 8, 7);
      ctx.fillStyle = "#c86844";
      ctx.fillRect(4, 6, 5, 4);
      ctx.fillStyle = "#6b2e1d";
      ctx.fillRect(5, 3, 4, 2);
    });
    makeCanvasTexture(scene, "px_leaf_radiance", 48, 48, (ctx) => {
      ctx.fillStyle = "rgba(255, 240, 190, 0.16)";
      ctx.beginPath();
      ctx.arc(24, 24, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255, 224, 148, 0.28)";
      ctx.beginPath();
      ctx.arc(24, 24, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff7e0";
      ctx.fillRect(21, 20, 6, 4);
      ctx.fillRect(19, 24, 10, 3);
    });
  }
  function drawPlatformArchitecture(g, p, waterY) {
    if (p.kind === "stone" || p.kind === "collapsible") {
      if (p.h >= 60 && p.w >= 80) {
        const archCount = Math.max(1, Math.floor((p.w - 24) / 68));
        const spacing = p.w / archCount;
        for (let i = 0; i < archCount; i++) {
          const ax = p.x + spacing * (i + 0.5);
          const ay = p.y + 22;
          g.fillStyle(1774870, 0.34);
          g.fillRect(ax - 12, ay + 8, 24, Math.min(48, p.h - 32));
          g.fillCircle(ax, ay + 8, 12);
          g.lineStyle(1, 13082226, 0.45);
          g.strokeCircle(ax, ay + 8, 12);
        }
      }
      if (p.y < waterY && p.y + p.h > waterY) {
        g.fillStyle(1325115, 0.38);
        g.fillRect(p.x, waterY - 4, p.w, Math.min(26, p.y + p.h - waterY + 4));
      }
    } else if (p.kind === "salt") {
      if (p.h >= 60 && p.w >= 70) {
        for (let rx = p.x + 18; rx < p.x + p.w - 14; rx += 46) {
          g.fillStyle(13024984, 0.32);
          g.fillRect(rx, p.y + 8, 8, p.h - 14);
          g.fillStyle(16184063, 0.45);
          g.fillRect(rx - 2, p.y + 6, 12, 4);
        }
      }
    } else if (p.kind === "root") {
      for (let rx = p.x + 14; rx < p.x + p.w - 10; rx += 32) {
        const rootLen = 14 + rx * 13 % 28;
        g.lineStyle(2, 3886379, 0.8);
        g.beginPath();
        g.moveTo(rx, p.y + p.h);
        g.lineTo(rx + (rx % 5 - 2), p.y + p.h + rootLen);
        g.strokePath();
        g.fillStyle(5212744, 0.72);
        g.fillRect(rx - 4, p.y - 2, 8, 3);
      }
    } else if (p.kind === "wood") {
      if (p.h <= 32 && p.w >= 50) {
        g.fillStyle(4663833, 0.88);
        g.fillRect(p.x + 10, p.y + p.h, 5, 86);
        g.fillRect(p.x + p.w - 15, p.y + p.h, 5, 86);
        if (p.w > 180) {
          g.fillRect(p.x + p.w * 0.5 - 2, p.y + p.h, 5, 86);
        }
      }
    } else if (p.kind === "memory" || p.kind === "coral") {
      const col = p.kind === "coral" ? 13079295 : 16042100;
      g.lineStyle(1, col, 0.55);
      for (let rx = p.x + 12; rx < p.x + p.w - 12; rx += 28) {
        g.beginPath();
        g.moveTo(rx, p.y + p.h);
        g.lineTo(rx + 14, p.y + p.h + 10);
        g.lineTo(rx + 28, p.y + p.h);
        g.strokePath();
      }
    }
  }
  function drawEnhancedWater(g, x1, x2, surfaceY, bottomY, bodyColor, crestColor, wavePhase, waveAmp = 2.5, reflectionColor = 16770232) {
    const step = 16;
    g.fillStyle(bodyColor, 0.48);
    g.beginPath();
    g.moveTo(x1, bottomY);
    for (let x = x1; x <= x2; x += step) {
      const wy = surfaceY + Math.sin(wavePhase + x * 0.025) * waveAmp;
      g.lineTo(x, wy);
    }
    g.lineTo(x2, bottomY);
    g.closePath();
    g.fillPath();
    if (bottomY - surfaceY > 36) {
      g.fillStyle(331287, 0.25);
      g.fillRect(x1, surfaceY + 28, x2 - x1, bottomY - (surfaceY + 28));
    }
    g.fillStyle(reflectionColor, 0.14);
    for (let x = Math.floor(x1 / 48) * 48; x < x2; x += 48) {
      const shimmer = Math.sin(wavePhase * 1.4 + x * 0.07) * 5;
      g.fillRect(x + shimmer, surfaceY + 6, 18, 2);
      g.fillRect(x - shimmer + 6, surfaceY + 13, 12, 1.5);
    }
    if (bottomY - surfaceY > 40) {
      g.fillStyle(crestColor, 0.06);
      for (let x = Math.floor(x1 / 96) * 96; x < x2; x += 96) {
        const sway = Math.sin(wavePhase * 0.8 + x * 0.03) * 8;
        g.beginPath();
        g.moveTo(x + sway, surfaceY + 4);
        g.lineTo(x + 18 + sway, surfaceY + 4);
        g.lineTo(x + 34, bottomY);
        g.lineTo(x + 8, bottomY);
        g.closePath();
        g.fillPath();
      }
    }
    g.lineStyle(2, crestColor, 0.88);
    g.beginPath();
    for (let x = x1; x <= x2; x += step) {
      const wy = surfaceY + Math.sin(wavePhase + x * 0.025) * waveAmp;
      if (x === x1) g.moveTo(x, wy);
      else g.lineTo(x, wy);
    }
    g.strokePath();
  }

  // src/scenes/VetravatiScene.ts
  var ILA_SCALE = 0.155;
  var NPC_SCALE = 0.16;
  var GRAVITY = 720;
  var WALK_SPEED = 102;
  var RUN_SPEED = 154;
  var JUMP_VEL = -278;
  var SWIM_SPEED = 92;
  var CLIMB_SPEED = 78;
  var VetravatiScene = class extends import_phaser.default.Scene {
    constructor() {
      super({ key: "VetravatiScene" });
      __publicField(this, "deps");
      // World visual layers
      __publicField(this, "skyBg");
      __publicField(this, "midBg");
      __publicField(this, "atmosGraphics");
      __publicField(this, "waterGraphics");
      __publicField(this, "fxGraphics");
      __publicField(this, "lightGraphics");
      // Entities
      __publicField(this, "platforms", []);
      __publicField(this, "climbGraphics");
      __publicField(this, "npcs", /* @__PURE__ */ new Map());
      __publicField(this, "waterGateSprite");
      __publicField(this, "dialSprite");
      __publicField(this, "boatSprite");
      __publicField(this, "repairedRopeVisual");
      // Player state
      __publicField(this, "player");
      __publicField(this, "px", 110);
      __publicField(this, "py", 276);
      // feet Y
      __publicField(this, "vx", 0);
      __publicField(this, "vy", 0);
      __publicField(this, "facing", 1);
      // 1 right, -1 left
      __publicField(this, "mode", "ground");
      __publicField(this, "coyoteTimer", 0);
      __publicField(this, "jumpBufferTimer", 0);
      __publicField(this, "ledgeTargetX", 0);
      __publicField(this, "ledgeTargetY", 0);
      __publicField(this, "activeClimbId", null);
      __publicField(this, "breath", 1);
      // 0..1
      __publicField(this, "stamina", 1);
      // 0..1
      __publicField(this, "stepTimer", 0);
      __publicField(this, "bubbleTimer", 0);
      __publicField(this, "wasInWater", false);
      // Boat state
      __publicField(this, "boatX", INTERACTABLES.ferryDock.x);
      __publicField(this, "boatY", NORMAL_WATER_Y);
      __publicField(this, "boatVx", 0);
      __publicField(this, "boatBobPhase", 0);
      // Chapter & atmosphere progression
      __publicField(this, "isPlaying", false);
      __publicField(this, "isPaused", false);
      __publicField(this, "phase", "morning");
      __publicField(this, "ropeRepaired", false);
      __publicField(this, "gateOpened", false);
      __publicField(this, "dialInspected", false);
      __publicField(this, "devakiSpokenMorning", false);
      __publicField(this, "devakiSpokenDeluge", false);
      __publicField(this, "revealTriggered", false);
      __publicField(this, "freeSailMode", false);
      __publicField(this, "globalWaterY", NORMAL_WATER_Y);
      __publicField(this, "targetWaterY", NORMAL_WATER_Y);
      __publicField(this, "skyDarkness", 0);
      // 0 = golden morning, 1 = starless deluge
      __publicField(this, "targetSkyDarkness", 0);
      __publicField(this, "rainIntensity", 0);
      __publicField(this, "timeAcc", 0);
      __publicField(this, "wavePhase", 0);
      // Ambient particles & fauna
      __publicField(this, "birds", []);
      __publicField(this, "stars", []);
      __publicField(this, "droplets", []);
      __publicField(this, "rainDrops", []);
      __publicField(this, "dustMotes", []);
      __publicField(this, "fishAnomalies", []);
      __publicField(this, "diyas", []);
      __publicField(this, "bgCanalBoat");
      __publicField(this, "townfolk", []);
      __publicField(this, "squashX", 1);
      __publicField(this, "squashY", 1);
      // Dialogue queue
      __publicField(this, "dialogueQueue", []);
      __publicField(this, "dialogueActive", false);
      __publicField(this, "onDialogueDone", null);
      // Input tracker
      __publicField(this, "inputTracker", new InputTracker());
      __publicField(this, "dodgeTimer", 0);
      __publicField(this, "lastSafeX", 110);
      __publicField(this, "lastSafeY", 276);
      __publicField(this, "swingAngle", 0);
      __publicField(this, "swingVel", 0);
      // Settings cache
      __publicField(this, "settings");
    }
    configure(deps) {
      this.deps = deps;
      this.settings = { ...deps.save.settings };
    }
    preload() {
      const imgs = [
        ["bg_sky", "assets/backgrounds/vetravati_sky.png"],
        ["bg_mid", "assets/backgrounds/vetravati_mid.png"],
        ["sandstone_tile", "assets/backgrounds/sandstone_tile.png"],
        ["ila_idle", "assets/sprites/ila.png"],
        ["devaki", "assets/sprites/devaki.png"],
        ["villager", "assets/sprites/villager.png"],
        ["ferry_boat", "assets/sprites/ferry_boat.png"],
        ["water_gate", "assets/sprites/water_gate.png"],
        ["observatory_dial", "assets/sprites/observatory_dial.png"],
        ["bg_canopy", "assets/backgrounds/canopy_sea.png"],
        ["bg_observatory", "assets/backgrounds/sunken_observatory.png"],
        ["bg_salt", "assets/backgrounds/salt_kingdom.png"],
        ["bg_abyss", "assets/backgrounds/abyssal_archive.png"],
        ["bg_last_shore", "assets/backgrounds/last_shore.png"],
        ["ketu", "assets/sprites/ketu.png"],
        ["keeper", "assets/sprites/keeper.png"],
        ["markandeya", "assets/sprites/markandeya.png"],
        ["guardian", "assets/sprites/guardian.png"],
        ["reef_stalker", "assets/sprites/reef_stalker.png"],
        ["banyan_leaf", "assets/sprites/banyan_leaf.png"]
      ];
      for (const [k, p] of imgs) {
        if (!this.textures.exists(k)) this.load.image(k, p);
      }
      if (!this.textures.exists("ila_run")) {
        this.load.spritesheet("ila_run", "assets/sprites/ila_run_8x4.png", { frameWidth: 256, frameHeight: 256 });
      }
      if (!this.textures.exists("ila_swim")) {
        this.load.spritesheet("ila_swim", "assets/sprites/ila_swim_8x4.png", { frameWidth: 512, frameHeight: 512 });
      }
      if (!this.textures.exists("ila_climb")) {
        this.load.spritesheet("ila_climb", "assets/sprites/ila_climb_8x4.png", { frameWidth: 512, frameHeight: 512 });
      }
    }
    create() {
      this.platforms = [];
      this.npcs.clear();
      this.droplets = [];
      this.dialogueQueue = [];
      this.dialogueActive = false;
      this.onDialogueDone = null;
      this.facing = 1;
      this.mode = "ground";
      this.diyas = [];
      this.townfolk = [];
      this.squashX = 1;
      this.squashY = 1;
      ensurePixelArtTextures(this);
      this.createAnimations();
      this.buildBackgrounds();
      this.buildWorldGeometry();
      this.buildPropsAndNpcs();
      this.buildFestivalLife();
      this.buildPlayer();
      this.buildAtmospherePools();
      this.setupInputs();
      this.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
      this.cameras.main.setBackgroundColor("#241814");
      this.cameras.main.roundPixels = true;
      this.isPlaying = false;
      this.isPaused = false;
      this.cameras.main.scrollX = 240;
      this.cameras.main.scrollY = 48;
      this.updateWindowHandle();
      this.deps?.onSceneReady?.();
    }
    createAnimations() {
      if (!this.anims.exists("ila_run_anim")) {
        this.anims.create({
          key: "ila_run_anim",
          frames: this.anims.generateFrameNumbers("ila_run", { start: 2, end: 13 }),
          frameRate: 12,
          repeat: -1
        });
      }
      if (!this.anims.exists("ila_swim_anim")) {
        this.anims.create({
          key: "ila_swim_anim",
          frames: this.anims.generateFrameNumbers("ila_swim", { start: 2, end: 13 }),
          frameRate: 10,
          repeat: -1
        });
      }
      if (!this.anims.exists("ila_climb_anim")) {
        this.anims.create({
          key: "ila_climb_anim",
          frames: this.anims.generateFrameNumbers("ila_climb", { start: 2, end: 13 }),
          frameRate: 10,
          repeat: -1
        });
      }
    }
    buildBackgrounds() {
      this.skyBg = this.add.tileSprite(0, 0, 640, 360, "bg_sky").setOrigin(0, 0).setScrollFactor(0).setDepth(0);
      this.skyBg.setTileScale(0.36, 0.36);
      this.atmosGraphics = this.add.graphics().setScrollFactor(0).setDepth(1);
      this.midBg = this.add.tileSprite(0, 46, 640, 314, "bg_mid").setOrigin(0, 0).setScrollFactor(0).setDepth(2);
      this.midBg.setTileScale(0.31, 0.31);
      this.midBg.setAlpha(0.82);
      this.add.rectangle(0, 0, 640, 360, 15910285, 0.16).setOrigin(0, 0).setScrollFactor(0).setDepth(3);
    }
    buildWorldGeometry() {
      this.climbGraphics = this.add.graphics().setDepth(6);
      this.repairedRopeVisual = this.add.graphics().setDepth(7);
      const supportGraphics = this.add.graphics().setDepth(4);
      for (const def of PLATFORMS) {
        let rect;
        if (def.kind === "stone" || def.kind === "collapsible") {
          rect = this.add.tileSprite(def.x, def.y, def.w, def.h, "sandstone_tile").setOrigin(0, 0).setDepth(5);
          rect.setTileScale(0.11, 0.11);
          rect.setTint(def.kind === "collapsible" ? 14264450 : 13082496);
        } else if (def.kind === "roof") {
          rect = this.add.tileSprite(def.x, def.y, def.w, def.h, "sandstone_tile").setOrigin(0, 0).setDepth(5);
          rect.setTileScale(0.08, 0.08);
          rect.setTint(11029810);
          supportGraphics.fillStyle(5386529, 0.85);
          supportGraphics.fillRect(def.x + 8, def.y + def.h, 5, 76);
          supportGraphics.fillRect(def.x + def.w - 13, def.y + def.h, 5, 76);
        } else {
          rect = this.add.tileSprite(def.x, def.y, def.w, def.h, "sandstone_tile").setOrigin(0, 0).setDepth(5);
          rect.setTileScale(0.08, 0.08);
          rect.setTint(8146994);
          supportGraphics.fillStyle(4860956, 0.85);
          supportGraphics.fillRect(def.x + 10, def.y + def.h, 4, 68);
          supportGraphics.fillRect(def.x + def.w - 14, def.y + def.h, 4, 68);
        }
        const trimColor = def.kind === "roof" ? 14912338 : def.kind === "wood" ? 12880726 : def.kind === "collapsible" ? 15250556 : 14924426;
        const trim = this.add.rectangle(def.x, def.y, def.w, 3, trimColor).setOrigin(0, 0).setDepth(6);
        this.add.rectangle(def.x, def.y + 3, def.w, 2, 2496017, 0.65).setOrigin(0, 0).setDepth(6);
        this.platforms.push({
          def,
          rect,
          trim,
          collapsed: false,
          shaking: false,
          shakeTimer: 0
        });
        drawPlatformArchitecture(supportGraphics, def, NORMAL_WATER_Y);
      }
      this.drawClimbables();
    }
    drawClimbables() {
      this.climbGraphics.clear();
      for (const c of CLIMBABLES) {
        if (c.requiresRopeRepair && !this.ropeRepaired) continue;
        if (c.kind === "ladder") {
          this.climbGraphics.lineStyle(2, 7225896, 1);
          this.climbGraphics.beginPath();
          this.climbGraphics.moveTo(c.x - 6, c.topY);
          this.climbGraphics.lineTo(c.x - 6, c.bottomY);
          this.climbGraphics.moveTo(c.x + 6, c.topY);
          this.climbGraphics.lineTo(c.x + 6, c.bottomY);
          this.climbGraphics.strokePath();
          this.climbGraphics.lineStyle(2, 12093010, 1);
          for (let y = c.topY + 8; y < c.bottomY - 4; y += 11) {
            this.climbGraphics.beginPath();
            this.climbGraphics.moveTo(c.x - 6, y);
            this.climbGraphics.lineTo(c.x + 6, y);
            this.climbGraphics.strokePath();
          }
        } else {
          this.climbGraphics.fillStyle(14195548, 1);
          this.climbGraphics.fillCircle(c.x, c.topY, 3);
          this.climbGraphics.lineStyle(2, 13214570, 1);
          this.climbGraphics.beginPath();
          this.climbGraphics.moveTo(c.x, c.topY);
          this.climbGraphics.lineTo(c.x, c.bottomY);
          this.climbGraphics.strokePath();
        }
      }
      this.repairedRopeVisual.clear();
      const bx = INTERACTABLES.ropeBollard.x;
      const by = INTERACTABLES.ropeBollard.y;
      this.repairedRopeVisual.fillStyle(12089931, 1);
      this.repairedRopeVisual.fillRect(bx - 5, by - 14, 10, 14);
      this.repairedRopeVisual.fillStyle(15250808, 1);
      this.repairedRopeVisual.fillRect(bx - 7, by - 16, 14, 3);
      if (this.ropeRepaired) {
        this.repairedRopeVisual.lineStyle(2, 14201462, 1);
        this.repairedRopeVisual.beginPath();
        this.repairedRopeVisual.moveTo(bx, by - 14);
        this.repairedRopeVisual.lineTo(1748, 186);
        this.repairedRopeVisual.lineTo(1896, 204);
        this.repairedRopeVisual.strokePath();
      }
    }
    buildPropsAndNpcs() {
      this.waterGateSprite = this.add.sprite(INTERACTABLES.waterGate.x, INTERACTABLES.waterGate.y, "water_gate").setOrigin(0.5, 1).setScale(0.28).setDepth(7);
      this.dialSprite = this.add.sprite(INTERACTABLES.celestialDial.x, INTERACTABLES.celestialDial.y, "observatory_dial").setOrigin(0.5, 1).setScale(0.26).setDepth(7);
      this.boatSprite = this.add.sprite(this.boatX, this.boatY, "ferry_boat").setOrigin(0.5, 0.78).setScale(0.26).setDepth(11);
      for (const def of NPCS) {
        const sp = this.add.sprite(def.x, def.y, def.spriteKey).setOrigin(0.5, 1).setScale(NPC_SCALE).setFlipX(Boolean(def.flipX)).setDepth(8);
        this.npcs.set(def.id, { sprite: sp, x: def.x, y: def.y });
      }
    }
    buildFestivalLife() {
      this.bgCanalBoat = this.add.sprite(420, 294, "ferry_boat").setOrigin(0.5, 0.8).setScale(0.14).setAlpha(0.72).setDepth(3);
      const marketDecor = this.add.graphics().setDepth(6);
      marketDecor.fillStyle(8139808, 0.9);
      marketDecor.fillRect(540, 240, 68, 8);
      marketDecor.fillRect(760, 240, 74, 8);
      marketDecor.fillStyle(5386270, 1);
      marketDecor.fillRect(544, 248, 3, 40);
      marketDecor.fillRect(602, 248, 3, 40);
      marketDecor.fillRect(764, 248, 3, 40);
      marketDecor.fillRect(828, 248, 3, 40);
      for (const px of [558, 574, 712, 782, 796]) {
        this.add.sprite(px, 288, "px_pot").setOrigin(0.5, 1).setScale(1).setDepth(7);
      }
      const diyaCoords = [
        [85, 276],
        [245, 276],
        [535, 288],
        [635, 288],
        [875, 288],
        [1355, 284],
        [1585, 284],
        [1940, 278],
        [2840, 274],
        [3040, 274]
      ];
      for (const [dx, dy] of diyaCoords) {
        const sp = this.add.sprite(dx, dy, "px_diya").setOrigin(0.5, 1).setDepth(7);
        this.diyas.push(sp);
      }
      const folkDefs = [
        { x: 195, y: 276, minX: 130, maxX: 280, scale: 0.115, tint: 16042138 },
        { x: 780, y: 288, minX: 720, maxX: 890, scale: 0.145, tint: 14464152 },
        { x: 1440, y: 284, minX: 1340, maxX: 1580, scale: 0.145, tint: 13162692 }
      ];
      for (const f of folkDefs) {
        const sp = this.add.sprite(f.x, f.y, "villager").setOrigin(0.5, 1).setScale(f.scale).setTint(f.tint).setDepth(7);
        this.townfolk.push({ sprite: sp, homeX: f.x, minX: f.minX, maxX: f.maxX, speed: 24, dir: 1 });
      }
    }
    buildPlayer() {
      this.player = this.add.sprite(this.px, this.py, "ila_idle").setOrigin(0.5, 1).setScale(ILA_SCALE).setDepth(10);
      this.waterGraphics = this.add.graphics().setDepth(14);
      this.fxGraphics = this.add.graphics().setDepth(15);
      this.lightGraphics = this.add.graphics().setDepth(16);
    }
    buildAtmospherePools() {
      this.birds = [];
      for (let i = 0; i < 10; i++) {
        this.birds.push({
          x: 180 + i * 340,
          y: 80 + i % 4 * 32,
          vx: 16 + i % 3 * 9,
          vy: 0,
          wingPhase: Math.random() * Math.PI * 2,
          perched: false
        });
      }
      this.stars = [];
      for (let i = 0; i < 42; i++) {
        this.stars.push({
          x: i * 97 % 640,
          y: 12 + i * 53 % 135,
          size: i % 5 === 0 ? 2 : 1,
          extinguishAt: 0.35 + i / 42 * 0.58,
          twinklePhase: Math.random() * Math.PI * 2
        });
      }
      this.rainDrops = [];
      for (let i = 0; i < 95; i++) {
        this.rainDrops.push({
          x: Math.random() * 640,
          y: Math.random() * 360,
          speed: 240 + Math.random() * 140,
          len: 7 + Math.random() * 7
        });
      }
      this.dustMotes = [];
      for (let i = 0; i < 30; i++) {
        this.dustMotes.push({
          x: Math.random() * 640,
          y: 60 + Math.random() * 240,
          phase: Math.random() * Math.PI * 2,
          speed: 8 + Math.random() * 10
        });
      }
      this.fishAnomalies = [
        { x: 1365, y: 281, phase: 0 },
        { x: 1445, y: 281, phase: 2.1 }
      ];
    }
    setupInputs() {
      this.inputTracker.clearTransient();
    }
    // === Public Controls from UI / Main ===
    startNewGame() {
      this.resetWorldState(false);
      this.isPlaying = true;
      this.isPaused = false;
      this.deps.ui.showTitleScreen(false);
      this.deps.onScreenChange("playing");
      setTouchGamepadMode("play");
      this.deps.audio.unlock();
      this.deps.audio.playMusic("morning");
      this.deps.ui.showToast("Chapter I \u2014 The Day Without Stars", 3.5);
      this.updateObjectiveText();
    }
    continueSavedGame(save) {
      this.resetWorldState(true, save);
      this.isPlaying = true;
      this.isPaused = false;
      this.deps.ui.showTitleScreen(false);
      this.deps.onScreenChange("playing");
      setTouchGamepadMode(this.mode === "boat" ? "boat" : "play");
      this.deps.audio.unlock();
      this.deps.audio.playMusic(this.phase === "deluge" || this.phase === "escaping" ? "deluge" : "morning");
      this.updateObjectiveText();
    }
    returnToTitle() {
      this.isPlaying = false;
      this.isPaused = false;
      this.dialogueActive = false;
      this.deps.ui.showTitleScreen(true);
      this.deps.ui.showPauseModal(false);
      this.deps.onScreenChange("title");
      setTouchGamepadMode("menu");
      this.deps.audio.playMusic("morning");
    }
    setPaused(paused) {
      if (!this.isPlaying) return;
      this.isPaused = paused;
      this.deps.ui.showPauseModal(paused, "Paused");
      this.deps.onScreenChange(paused ? "paused" : "playing");
      setTouchGamepadMode(paused ? "menu" : this.mode === "boat" ? "boat" : "play");
    }
    enableOpenOceanSail() {
      this.freeSailMode = true;
      this.isPlaying = true;
      this.isPaused = false;
      this.deps.onScreenChange("playing");
      setTouchGamepadMode("boat");
      this.deps.ui.setLocationAndObjective(
        "The Endless Ocean \u2014 Open Water",
        "Steer east across the drowned horizon"
      );
    }
    updateSettings(settings) {
      this.settings = { ...settings };
    }
    advanceDialogue() {
      if (!this.dialogueActive) return;
      this.deps.audio.playSfx("chime", 0.05, 0.35);
      if (this.dialogueQueue.length > 0) {
        const next = this.dialogueQueue.shift();
        this.deps.ui.showDialogue(next);
      } else {
        this.dialogueActive = false;
        this.deps.ui.hideDialogue();
        const cb = this.onDialogueDone;
        this.onDialogueDone = null;
        if (cb) cb();
      }
    }
    startDialogue(lines, onDone) {
      if (lines.length === 0) return;
      this.dialogueQueue = [...lines];
      this.dialogueActive = true;
      this.onDialogueDone = onDone ?? null;
      this.vx = 0;
      const first = this.dialogueQueue.shift();
      this.deps.ui.showDialogue(first);
      this.deps.audio.playSfx("chime", 0.04, 0.4);
    }
    resetWorldState(fromSave, save) {
      this.phase = fromSave && save ? save.phase : "morning";
      this.ropeRepaired = fromSave && save ? save.ropeRepaired : false;
      this.gateOpened = fromSave && save ? save.gateOpened : false;
      this.dialInspected = fromSave && save ? save.dialInspected : false;
      this.devakiSpokenMorning = this.gateOpened || this.dialInspected;
      this.devakiSpokenDeluge = this.phase === "escaping" || this.phase === "open_ocean";
      this.revealTriggered = false;
      this.freeSailMode = false;
      this.px = fromSave && save ? save.checkpointX : 110;
      this.py = fromSave && save ? save.checkpointY : 276;
      this.vx = 0;
      this.vy = 0;
      this.facing = 1;
      this.mode = "ground";
      this.breath = 1;
      this.stamina = 1;
      this.activeClimbId = null;
      this.boatX = INTERACTABLES.ferryDock.x;
      this.boatY = NORMAL_WATER_Y;
      this.boatVx = 0;
      const isDeluge = this.phase === "deluge" || this.phase === "escaping" || this.phase === "open_ocean";
      this.globalWaterY = isDeluge ? DELUGE_WATER_Y + 20 : NORMAL_WATER_Y;
      this.targetWaterY = isDeluge ? DELUGE_WATER_Y : NORMAL_WATER_Y;
      this.skyDarkness = isDeluge ? 0.92 : this.phase === "anomaly" ? 0.42 : 0;
      this.targetSkyDarkness = this.skyDarkness;
      this.rainIntensity = isDeluge ? 1 : 0;
      for (const p of this.platforms) {
        p.collapsed = false;
        p.shaking = false;
        p.shakeTimer = 0;
        p.rect.setPosition(p.def.x, p.def.y).setAlpha(1).setVisible(true);
        p.trim.setPosition(p.def.x, p.def.y).setAlpha(1).setVisible(true);
      }
      const dev = this.npcs.get("devaki");
      if (dev) {
        dev.x = isDeluge ? 3095 : 2290;
        dev.y = isDeluge ? 274 : 266;
        dev.sprite.setPosition(dev.x, dev.y);
      }
      this.drawClimbables();
      this.player.setPosition(this.px, this.py);
      this.cameras.main.centerOn(this.px + 60, this.py - 30);
    }
    getSaveSnapshot() {
      return {
        ...this.deps.save,
        schemaVersion: 2,
        currentRegion: "vetravati_opening",
        phase: this.phase,
        checkpointX: Math.round(this.px),
        checkpointY: Math.round(this.py),
        ropeRepaired: this.ropeRepaired,
        gateOpened: this.gateOpened,
        dialInspected: this.dialInspected,
        chapter1Completed: this.revealTriggered || this.deps.save.chapter1Completed,
        settings: { ...this.settings }
      };
    }
    simStep(dt) {
      this.stepSimulation(dt);
    }
    update(_time, delta) {
      const dt = Math.min(0.05, delta / 1e3);
      this.stepSimulation(dt);
    }
    readInputs() {
      return this.inputTracker.poll(this.settings);
    }
    stepSimulation(dt) {
      this.timeAcc += dt;
      this.wavePhase += dt * (this.phase === "deluge" || this.phase === "escaping" ? 3.8 : 2.1);
      if (!this.isPlaying) {
        const panX = 240 + Math.sin(this.timeAcc * 0.14) * 220 + 220;
        this.cameras.main.scrollX = panX;
        this.cameras.main.scrollY = 40;
        this.updateAmbientEntities(dt);
        this.renderLayers();
        this.updateWindowHandle();
        return;
      }
      const input = this.readInputs();
      if (input.pauseJust && !this.revealTriggered) {
        this.setPaused(!this.isPaused);
        return;
      }
      if (this.isPaused) {
        return;
      }
      if (this.dialogueActive) {
        if (input.interactJust || input.jumpJust) {
          this.advanceDialogue();
        }
        this.updateAtmosphereState(dt);
        this.updateAmbientEntities(dt);
        this.renderLayers();
        this.updateWindowHandle();
        return;
      }
      this.updateAtmosphereState(dt);
      this.updateCollapsiblePlatforms(dt);
      this.updatePlayer(dt, input);
      this.updateBoatPhysics(dt, input);
      this.updateInteractables(input.interactJust);
      this.updateCamera(dt);
      this.updateAmbientEntities(dt);
      this.renderLayers();
      const showBreath = this.mode === "swim" && (this.isPlayerSubmerged() || this.breath < 0.99);
      const showStamina = this.stamina < 0.98;
      this.deps.ui.updateHudMeters(dt, this.breath, showBreath, this.stamina, showStamina);
      this.updateWindowHandle();
      this.deps?.onSceneReady?.();
    }
    updateAtmosphereState(dt) {
      this.skyDarkness = import_phaser.default.Math.Linear(this.skyDarkness, this.targetSkyDarkness, dt * 0.45);
      const waterRate = this.phase === "deluge" || this.phase === "escaping" ? 6.5 : 18;
      if (Math.abs(this.globalWaterY - this.targetWaterY) > 0.5) {
        this.globalWaterY += Math.sign(this.targetWaterY - this.globalWaterY) * Math.min(Math.abs(this.targetWaterY - this.globalWaterY), waterRate * dt);
      }
      const targetRain = this.phase === "deluge" || this.phase === "escaping" ? 1 : this.phase === "open_ocean" ? 0.22 : 0;
      this.rainIntensity = import_phaser.default.Math.Linear(this.rainIntensity, targetRain, dt * 0.7);
      if (this.mode === "boat" && !this.revealTriggered && this.boatX >= 4220) {
        this.revealTriggered = true;
        this.phase = "open_ocean";
        this.deps.audio.fadeMusicOut(2600);
        this.deps.audio.playSfx("chime", 0, 0.55);
        this.deps.onSaveProgress(this.getSaveSnapshot());
        this.deps.onScreenChange("reveal");
        setTouchGamepadMode("menu");
        this.deps.ui.showTitleReveal();
      }
    }
    updateCollapsiblePlatforms(dt) {
      if (this.phase !== "deluge" && this.phase !== "escaping") return;
      for (const p of this.platforms) {
        if (p.def.kind !== "collapsible" || p.collapsed) continue;
        if (!p.shaking && p.def.collapseAtX && this.px >= p.def.collapseAtX - 30) {
          p.shaking = true;
          p.shakeTimer = 1.05;
          this.deps.audio.playSfx("rumble", 0.1, 0.7);
          if (!this.settings.reducedShake) {
            this.cameras.main.shake(260, 4e-3);
          }
        }
        if (p.shaking) {
          p.shakeTimer -= dt;
          const jx = (Math.random() - 0.5) * 3;
          p.rect.setPosition(p.def.x + jx, p.def.y);
          p.trim.setPosition(p.def.x + jx, p.def.y);
          if (p.shakeTimer <= 0) {
            p.collapsed = true;
            p.shaking = false;
            p.rect.setVisible(false);
            p.trim.setVisible(false);
            this.spawnDebris(p.def.x + p.def.w * 0.5, p.def.y + 6, 14);
          }
        }
      }
    }
    getWaterSurfaceAt(x) {
      if (this.phase === "deluge" || this.phase === "escaping" || this.phase === "open_ocean") {
        return this.globalWaterY + Math.sin(this.wavePhase + x * 0.025) * 3.5;
      }
      for (const z of WATER_ZONES) {
        if (x >= z.x && x <= z.x + z.w) {
          const base = z.linkedToGate && this.gateOpened && z.gateSurfaceY ? z.gateSurfaceY : z.baseSurfaceY;
          return base + Math.sin(this.wavePhase + x * 0.03) * 1.8;
        }
      }
      return null;
    }
    isPlayerSubmerged() {
      const surface = this.getWaterSurfaceAt(this.px);
      return surface !== null && this.py - 28 > surface;
    }
    updatePlayer(dt, input) {
      if (this.mode === "boat") {
        this.px = this.boatX - 4;
        this.py = this.boatY - 8;
        this.vx = this.boatVx;
        this.vy = 0;
        this.player.setPosition(Math.round(this.px), Math.round(this.py));
        this.player.setFlipX(this.facing < 0);
        this.player.setAngle(this.boatSprite.angle);
        this.player.setScale(ILA_SCALE, ILA_SCALE * 0.86);
        this.player.setDepth(10.5);
        this.player.stop();
        this.player.setTexture("ila_idle");
        return;
      }
      this.player.setDepth(10);
      this.squashX = import_phaser.default.Math.Linear(this.squashX, 1, Math.min(1, dt * 14));
      this.squashY = import_phaser.default.Math.Linear(this.squashY, 1, Math.min(1, dt * 14));
      if (this.dodgeTimer > 0) this.dodgeTimer -= dt;
      if (input.moveX !== 0 && this.mode !== "swing") {
        this.facing = input.moveX;
      }
      const isSprinting = input.sprint && Math.abs(input.moveX) > 0 && (this.mode === "ground" || this.mode === "swim") && this.stamina > 0.05;
      if (isSprinting) {
        this.stamina = Math.max(0, this.stamina - dt * 0.25);
      } else {
        this.stamina = Math.min(1, this.stamina + dt * 0.45);
      }
      if (input.dodgeJust && this.dodgeTimer <= 0 && this.stamina >= 0.2 && this.mode !== "climb" && this.mode !== "swing") {
        this.stamina -= 0.2;
        this.dodgeTimer = 0.36;
        this.vx = this.facing * 195;
        this.deps.audio.playSfx("jump", 0.14, 0.55);
      }
      const waterY = this.getWaterSurfaceAt(this.px);
      const inWater = waterY !== null && this.py > waterY + 12;
      if (inWater && !this.wasInWater) {
        this.spawnSplash(this.px, waterY, 10);
        this.deps.audio.playSfx("splash", 0.1, 0.8);
        if (this.mode !== "climb" && this.mode !== "swing") {
          this.mode = "swim";
          this.vy *= 0.35;
        }
      } else if (!inWater && this.wasInWater && this.mode === "swim") {
        this.mode = "air";
      }
      this.wasInWater = inWater;
      if (this.mode === "swim" && this.isPlayerSubmerged()) {
        const drainRate = this.settings.extendedBreath ? 0.04 : 0.085;
        this.breath = Math.max(0, this.breath - dt * drainRate);
        this.bubbleTimer -= dt;
        if (this.bubbleTimer <= 0) {
          this.bubbleTimer = 0.45 + Math.random() * 0.35;
          this.droplets.push({
            x: this.px + this.facing * 5,
            y: this.py - 28,
            vx: (Math.random() - 0.5) * 8,
            vy: -28 - Math.random() * 14,
            life: 1,
            color: 12514815,
            size: 2
          });
          this.deps.audio.playSfx("bubble", 0.15, 0.35);
        }
        if (this.breath <= 0) {
          this.vy = -140;
          this.breath = 0.25;
          this.deps.ui.showToast("Surfacing for air!", 1.8);
        }
      } else {
        this.breath = Math.min(1, this.breath + dt * 0.6);
      }
      if (this.mode !== "climb" && this.mode !== "swing" && this.mode !== "ledge" && input.moveY !== 0) {
        const climb = this.findClimbableAt(this.px, this.py);
        if (climb && (input.moveY < 0 || input.moveY > 0 && this.py < climb.bottomY - 6)) {
          this.mode = "climb";
          this.activeClimbId = climb.id;
          this.px = import_phaser.default.Math.Linear(this.px, climb.x, 0.6);
          this.vx = 0;
          this.vy = 0;
          this.swingAngle = 0;
          this.swingVel = 0;
        }
      }
      if (this.mode === "ledge") {
        this.vx = 0;
        this.vy = 0;
        if (input.jumpJust || input.moveY < 0) {
          this.px = this.ledgeTargetX;
          this.py = this.ledgeTargetY;
          this.mode = "ground";
          this.deps.audio.playSfx("step", 0.1, 0.7);
        } else if (input.moveY > 0) {
          this.mode = "air";
          this.vy = 40;
        }
      } else if (this.mode === "climb") {
        const climb = CLIMBABLES.find((c) => c.id === this.activeClimbId);
        if (!climb) {
          this.mode = "air";
        } else {
          this.px = import_phaser.default.Math.Linear(this.px, climb.x, dt * 14);
          this.vy = input.moveY * CLIMB_SPEED;
          this.py += this.vy * dt;
          if (climb.kind === "rope" && Math.abs(input.moveX) > 0 && this.py > climb.topY + 28) {
            this.mode = "swing";
            this.swingAngle = input.moveX * 0.25;
            this.swingVel = input.moveX * 2.2;
          } else if (input.jumpJust) {
            this.mode = "air";
            this.activeClimbId = null;
            this.vy = JUMP_VEL * 0.88;
            this.vx = input.moveX * WALK_SPEED;
            this.deps.audio.playSfx("jump", 0.1, 0.75);
          } else if (this.py <= climb.topY) {
            this.py = climb.topY;
            this.mode = "ground";
            this.activeClimbId = null;
          } else if (this.py >= climb.bottomY) {
            this.py = climb.bottomY;
            this.mode = inWater ? "swim" : "ground";
            this.activeClimbId = null;
          }
        }
      } else if (this.mode === "swing") {
        const climb = CLIMBABLES.find((c) => c.id === this.activeClimbId);
        if (!climb) {
          this.mode = "air";
        } else {
          const ropeLen = Math.max(36, Math.min(84, this.py - climb.topY));
          this.swingVel += (-Math.sin(this.swingAngle) * 14 + input.moveX * 4.5) * dt;
          this.swingVel *= 0.985;
          this.swingAngle = import_phaser.default.Math.Clamp(this.swingAngle + this.swingVel * dt, -0.85, 0.85);
          this.px = climb.x + Math.sin(this.swingAngle) * ropeLen;
          this.py = climb.topY + Math.cos(this.swingAngle) * ropeLen;
          if (input.moveY < 0) {
            this.mode = "climb";
            this.px = climb.x;
          } else if (input.jumpJust) {
            this.mode = "air";
            this.activeClimbId = null;
            this.vx = this.swingVel * ropeLen * 0.95 + input.moveX * 65;
            this.vy = JUMP_VEL * 0.86;
            this.deps.audio.playSfx("jump", 0.08, 0.8);
          }
        }
      } else if (this.mode === "swim") {
        const swimSpd = isSprinting ? SWIM_SPEED * 1.4 : SWIM_SPEED;
        const targetVx = input.moveX * swimSpd;
        const targetVy = input.moveY * swimSpd;
        this.vx = import_phaser.default.Math.Linear(this.vx, targetVx, dt * 6);
        this.vy = import_phaser.default.Math.Linear(this.vy, targetVy, dt * 6);
        if (waterY !== null && input.moveY === 0) {
          const surfaceFeetY = waterY + 14;
          this.vy += (surfaceFeetY - this.py) * 3.8 * dt;
        }
        if (input.jumpJust && waterY !== null && this.py < waterY + 38) {
          this.vy = JUMP_VEL * 0.92;
          this.mode = "air";
          this.spawnSplash(this.px, waterY, 8);
          this.deps.audio.playSfx("splash", 0.12, 0.7);
        }
        this.moveAndCollide(dt);
      } else {
        const mods = getDifficultyModifiers(this.settings.difficulty, this.settings.simplifiedTiming);
        const isCrouching = this.mode === "ground" && input.crouchHeld;
        const maxSpeed = isCrouching ? WALK_SPEED * 0.55 : isSprinting ? RUN_SPEED : WALK_SPEED;
        if (this.dodgeTimer <= 0) {
          const accel = this.mode === "ground" || this.mode === "crouch" ? 14 : 8;
          this.vx = import_phaser.default.Math.Linear(this.vx, input.moveX * maxSpeed, Math.min(1, dt * accel));
          if (Math.abs(this.vx) < 2 && input.moveX === 0) this.vx = 0;
        }
        if (this.mode === "ground" || this.mode === "crouch") {
          this.coyoteTimer = mods.coyoteSeconds;
          this.lastSafeX = this.px;
          this.lastSafeY = this.py;
        } else {
          this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
        }
        if (input.jumpJust) {
          this.jumpBufferTimer = 0.14;
        } else {
          this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
        }
        if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
          this.vy = JUMP_VEL;
          this.mode = "air";
          this.coyoteTimer = 0;
          this.jumpBufferTimer = 0;
          this.squashX = 0.84;
          this.squashY = 1.18;
          this.spawnDust(this.px, this.py, 5);
          this.deps.audio.playSfx("jump", 0.08, 0.8);
        }
        if (!input.jumpHeld && this.vy < -95) {
          this.vy *= 0.86;
        }
        this.vy = Math.min(460, this.vy + GRAVITY * dt);
        const prevMode = this.mode;
        this.moveAndCollide(dt);
        if (this.mode === "ground" && input.crouchHeld) {
          this.mode = "crouch";
        } else if (this.mode === "crouch" && !input.crouchHeld) {
          this.mode = "ground";
        }
        if (prevMode === "air" && (this.mode === "ground" || this.mode === "crouch")) {
          this.squashX = 1.16;
          this.squashY = 0.84;
          this.spawnDust(this.px, this.py, 6);
          this.deps.audio.playSfx("land", 0.1, 0.65);
        }
        if (this.mode === "ground" && Math.abs(this.vx) > 20) {
          this.stepTimer -= dt * (isSprinting ? 1.45 : 1);
          if (this.stepTimer <= 0) {
            this.stepTimer = 0.34;
            this.deps.audio.playSfx("step", 0.14, 0.45);
          }
        }
        if (this.mode === "air" && input.moveX !== 0) {
          this.tryLedgeGrab(input.moveX);
        }
      }
      this.px = import_phaser.default.Math.Clamp(this.px, 16, WORLD_WIDTH - 24);
      this.py = import_phaser.default.Math.Clamp(this.py, 40, WORLD_HEIGHT - 12);
      this.updatePlayerAnimation();
    }
    moveAndCollide(dt) {
      const halfW = 7;
      const bodyH = this.mode === "crouch" ? 20 : 34;
      const nextX = this.px + this.vx * dt;
      let blockedX = false;
      for (const p of this.platforms) {
        if (p.collapsed || p.def.oneWay) continue;
        if (nextX + halfW > p.def.x && nextX - halfW < p.def.x + p.def.w && this.py - 4 > p.def.y && this.py - bodyH < p.def.y + p.def.h) {
          blockedX = true;
          if (this.vx > 0) this.px = p.def.x - halfW;
          else if (this.vx < 0) this.px = p.def.x + p.def.w + halfW;
          this.vx = 0;
          break;
        }
      }
      if (!blockedX) this.px = nextX;
      const prevY = this.py;
      const nextY = this.py + this.vy * dt;
      let landed = false;
      for (const p of this.platforms) {
        if (p.collapsed) continue;
        if (this.px + halfW <= p.def.x || this.px - halfW >= p.def.x + p.def.w) continue;
        if (this.vy >= 0 && prevY <= p.def.y + 6 && nextY >= p.def.y) {
          this.py = p.def.y;
          this.vy = 0;
          landed = true;
          break;
        } else if (!p.def.oneWay && this.vy < 0 && prevY - bodyH >= p.def.y + p.def.h - 6 && nextY - bodyH <= p.def.y + p.def.h) {
          this.py = p.def.y + p.def.h + bodyH;
          this.vy = 0;
          break;
        }
      }
      if (!landed) {
        this.py = nextY;
        if (this.mode === "ground" || this.mode === "crouch") this.mode = "air";
      } else if (this.mode !== "swim") {
        if (this.mode !== "crouch") this.mode = "ground";
      }
    }
    tryLedgeGrab(dir) {
      const reachX = this.px + dir * 11;
      const handY = this.py - 30;
      for (const p of this.platforms) {
        if (p.collapsed) continue;
        const edgeX = dir > 0 ? p.def.x : p.def.x + p.def.w;
        if (Math.abs(reachX - edgeX) < 8 && Math.abs(handY - p.def.y) < 10) {
          this.mode = "ledge";
          this.vx = 0;
          this.vy = 0;
          this.px = edgeX - dir * 8;
          this.py = p.def.y + 30;
          this.ledgeTargetX = edgeX + dir * 12;
          this.ledgeTargetY = p.def.y;
          this.deps.audio.playSfx("rope", 0.1, 0.45);
          return;
        }
      }
    }
    findClimbableAt(x, y) {
      for (const c of CLIMBABLES) {
        if (c.requiresRopeRepair && !this.ropeRepaired) continue;
        if (Math.abs(x - c.x) <= 15 && y >= c.topY - 4 && y <= c.bottomY + 12) {
          return c;
        }
      }
      return null;
    }
    updatePlayerAnimation() {
      this.player.setPosition(Math.round(this.px), Math.round(this.py));
      this.player.setFlipX(this.facing < 0);
      const baseSy = this.mode === "crouch" ? ILA_SCALE * 0.68 : ILA_SCALE;
      this.player.setScale(ILA_SCALE * this.squashX, baseSy * this.squashY);
      this.player.setAngle(this.mode === "swing" ? -this.swingAngle * 28 : 0);
      if (this.mode === "swim") {
        this.player.setOrigin(0.5, 0.65);
        if (this.player.anims.currentAnim?.key !== "ila_swim_anim") {
          this.player.play("ila_swim_anim");
        }
        const spd = Math.hypot(this.vx, this.vy);
        this.player.anims.timeScale = import_phaser.default.Math.Clamp(0.6 + spd / 110, 0.6, 1.5);
      } else if (this.mode === "climb" || this.mode === "ledge" || this.mode === "swing") {
        this.player.setOrigin(0.5, 1);
        if (this.player.anims.currentAnim?.key !== "ila_climb_anim") {
          this.player.play("ila_climb_anim");
        }
        this.player.anims.timeScale = this.mode === "swing" || Math.abs(this.vy) > 5 ? 1.1 : 0.01;
      } else if (this.mode === "air") {
        this.player.setOrigin(0.5, 1);
        this.player.stop();
        this.player.setTexture("ila_run", this.vy < 0 ? 4 : 9);
      } else if ((this.mode === "ground" || this.mode === "crouch") && Math.abs(this.vx) > 14) {
        this.player.setOrigin(0.5, 1);
        if (this.player.anims.currentAnim?.key !== "ila_run_anim") {
          this.player.play("ila_run_anim");
        }
        this.player.anims.timeScale = import_phaser.default.Math.Clamp(Math.abs(this.vx) / WALK_SPEED, 0.75, 1.55);
      } else {
        this.player.setOrigin(0.5, 1);
        this.player.stop();
        this.player.setTexture("ila_idle");
      }
    }
    updateBoatPhysics(dt, input) {
      this.boatBobPhase += dt * (this.phase === "deluge" || this.phase === "escaping" ? 3.2 : 1.9);
      const surfaceY = this.getWaterSurfaceAt(this.boatX) ?? this.globalWaterY;
      this.boatY = surfaceY + Math.sin(this.boatBobPhase) * 2.5;
      if (this.mode === "boat") {
        const thrust = input.moveX * 98;
        this.boatVx = import_phaser.default.Math.Linear(this.boatVx, thrust, dt * 2.2);
        if (Math.abs(this.boatVx) > 6) {
          this.facing = Math.sign(this.boatVx);
          if (Math.random() < 0.35) {
            this.droplets.push({
              x: this.boatX - this.facing * 36,
              y: this.boatY + 2,
              vx: -this.boatVx * 0.25,
              vy: -10 - Math.random() * 14,
              life: 0.7,
              color: 14677754,
              size: 2
            });
          }
        }
        const minBoatX = 3735;
        const maxBoatX = this.freeSailMode ? WORLD_WIDTH - 60 : 4580;
        this.boatX = import_phaser.default.Math.Clamp(this.boatX + this.boatVx * dt, minBoatX, maxBoatX);
      } else {
        this.boatVx *= 0.92;
      }
      this.boatSprite.setPosition(Math.round(this.boatX), Math.round(this.boatY));
      this.boatSprite.setAngle(Math.sin(this.boatBobPhase * 0.8) * 2.2 + this.boatVx * 0.025);
    }
    updateInteractables(interactPressed) {
      let prompt = null;
      let action = null;
      if (this.mode === "boat") {
        if (this.boatX < 3830 && !this.revealTriggered) {
          prompt = "[E] Step onto Harbor Quay";
          action = () => {
            this.mode = "ground";
            this.px = 3685;
            this.py = 286;
            setTouchGamepadMode("play");
            this.deps.audio.playSfx("step", 0.1, 0.7);
          };
        }
      } else if (import_phaser.default.Math.Distance.Between(this.px, this.py, this.boatX, this.boatY) < 76) {
        prompt = "[E] Board Ferry Boat";
        action = () => {
          this.mode = "boat";
          this.facing = 1;
          setTouchGamepadMode("boat");
          this.deps.audio.playSfx("rope", 0.08, 0.8);
          if (this.phase === "deluge" || this.phase === "escaping") {
            this.phase = "escaping";
            this.deps.ui.showToast("Steer east into open water!", 3);
          } else {
            this.deps.ui.showToast("Use A / D to steer the ferry", 2.6);
          }
          this.updateObjectiveText();
        };
      }
      if (!action && !this.ropeRepaired && import_phaser.default.Math.Distance.Between(this.px, this.py, INTERACTABLES.ropeBollard.x, INTERACTABLES.ropeBollard.y) < 42) {
        prompt = "[E] Repair Mooring Rope";
        action = () => {
          this.ropeRepaired = true;
          if (this.phase === "morning") this.phase = "rope_repaired";
          this.drawClimbables();
          this.deps.audio.playSfx("rope", 0.05, 0.95);
          this.deps.audio.playSfx("chime", 0, 0.5);
          this.deps.ui.showToast("Mooring rope secured \u2014 climbable route opened!", 3);
          this.updateObjectiveText();
          this.deps.onSaveProgress(this.getSaveSnapshot());
        };
      }
      if (!action && !this.gateOpened && import_phaser.default.Math.Distance.Between(this.px, this.py, INTERACTABLES.waterGate.x, INTERACTABLES.waterGate.y) < 52) {
        prompt = "[E] Turn Copper Water Gate";
        action = () => {
          this.gateOpened = true;
          this.phase = "gate_opened";
          this.deps.audio.playSfx("gate", 0.04, 0.95);
          if (!this.settings.reducedShake) {
            this.cameras.main.shake(420, 4e-3);
          }
          this.tweens.add({
            targets: this.waterGateSprite,
            y: INTERACTABLES.waterGate.y + 3,
            duration: 300,
            yoyo: true
          });
          this.deps.ui.showToast("Reservoir water gate opened! Proceed east to the Celestial Dial.", 3.4);
          this.updateObjectiveText();
          this.deps.onSaveProgress(this.getSaveSnapshot());
        };
      }
      if (!action && !this.dialInspected && import_phaser.default.Math.Distance.Between(this.px, this.py, INTERACTABLES.celestialDial.x, INTERACTABLES.celestialDial.y) < 50) {
        prompt = "[E] Inspect Celestial Dial";
        action = () => {
          this.dialInspected = true;
          this.phase = "anomaly";
          this.targetSkyDarkness = 0.48;
          this.deps.audio.playSfx("chime", 0, 0.7);
          this.startDialogue(
            [
              { speaker: "Ila", text: "The bronze ecliptic rings have frozen solid... and look at the sky. It is barely midday, yet the stars are already fading out." },
              { speaker: "Ila", text: "The reservoir water is surging upward through the stone wells! Something is wrong\u2014Devaki!" }
            ],
            () => this.triggerCatastrophe()
          );
        };
      }
      if (!action && this.mode !== "boat") {
        for (const def of NPCS) {
          const runtime = this.npcs.get(def.id);
          if (!runtime) continue;
          if (import_phaser.default.Math.Distance.Between(this.px, this.py, runtime.x, runtime.y) < 48) {
            prompt = `[E] Speak to ${def.name}`;
            action = () => {
              const isDeluge = this.phase === "deluge" || this.phase === "escaping";
              const lines = isDeluge && def.dialogueDeluge ? def.dialogueDeluge : def.dialogueMorning;
              this.startDialogue(lines, () => {
                if (def.id === "devaki" && !isDeluge) {
                  this.devakiSpokenMorning = true;
                  this.updateObjectiveText();
                } else if (def.id === "devaki" && isDeluge) {
                  this.devakiSpokenDeluge = true;
                  this.updateObjectiveText();
                }
              });
            };
            break;
          }
        }
      }
      this.deps.ui.showInteractPrompt(prompt);
      if (interactPressed && action) {
        action();
      }
    }
    triggerCatastrophe() {
      this.phase = "deluge";
      this.targetSkyDarkness = 0.96;
      this.targetWaterY = DELUGE_WATER_Y;
      this.deps.audio.playMusic("deluge");
      this.deps.audio.playSfx("rumble", 0.05, 1);
      if (!this.settings.reducedShake) {
        this.cameras.main.shake(900, 8e-3);
      }
      const dev = this.npcs.get("devaki");
      if (dev) {
        dev.x = 3095;
        dev.y = 274;
        dev.sprite.setPosition(dev.x, dev.y).setFlipX(true);
      }
      this.deps.ui.showToast("The waters are rising! Escape east to the Ferry Terminal!", 4.2);
      this.updateObjectiveText();
      this.deps.onSaveProgress(this.getSaveSnapshot());
    }
    updateObjectiveText() {
      let loc = "Vetravati \u2014 Morning Terrace";
      let obj = "Explore Vetravati and cross the eastern canal toward Devaki";
      if (this.phase === "morning") {
        if (this.px > 1250) loc = "Vetravati \u2014 Canal Workshops";
        else if (this.px > 500) loc = "Vetravati \u2014 Festival Market";
        obj = "Repair the broken mooring rope at the Canal Workshops (East)";
      } else if (this.phase === "rope_repaired") {
        loc = "Vetravati \u2014 Stepped Reservoir";
        obj = this.devakiSpokenMorning ? "Open the Copper Water Gate on the reservoir island" : "Speak with Devaki at the Stepped Reservoir";
      } else if (this.phase === "gate_opened") {
        loc = "Vetravati \u2014 Observatory Terrace";
        obj = "Inspect the Celestial Armillary Dial east of the reservoir";
      } else if (this.phase === "anomaly") {
        loc = "Vetravati \u2014 The Sky Darkens";
        obj = "Brace for the rising tide";
      } else if (this.phase === "deluge") {
        loc = "Vetravati \u2014 The Deluge";
        obj = "Sprint across the collapsing viaduct and board the eastern Ferry!";
      } else if (this.phase === "escaping") {
        loc = "Vetravati Harbor \u2014 Open Water";
        obj = "Steer the ferry east into the ocean as Vetravati submerges";
      } else if (this.phase === "open_ocean") {
        loc = "The Endless Ocean";
        obj = "Every ending remembers a beginning.";
      }
      this.deps.ui.setLocationAndObjective(loc, obj);
    }
    updateCamera(dt) {
      const cam = this.cameras.main;
      const leadX = this.mode === "boat" ? 115 : this.facing * 42;
      const targetX = (this.mode === "boat" ? this.boatX : this.px) + leadX - 320;
      const targetY = this.mode === "boat" ? this.boatY - 195 : this.py - 205;
      cam.scrollX = import_phaser.default.Math.Clamp(import_phaser.default.Math.Linear(cam.scrollX, targetX, dt * 4.5), 0, WORLD_WIDTH - 640);
      cam.scrollY = import_phaser.default.Math.Clamp(import_phaser.default.Math.Linear(cam.scrollY, targetY, dt * 4.5), 0, WORLD_HEIGHT - 360);
      this.skyBg.tilePositionX = cam.scrollX * 0.18;
      this.midBg.tilePositionX = cam.scrollX * 0.44;
      this.midBg.y = 46 - cam.scrollY * 0.12;
    }
    updateAmbientEntities(dt) {
      for (const b of this.birds) {
        const panic2 = this.phase === "deluge" || this.phase === "escaping";
        b.wingPhase += dt * (panic2 ? 16 : 9);
        b.x += b.vx * (panic2 ? 2.4 : 1) * dt;
        b.y += Math.sin(b.wingPhase * 0.35) * (panic2 ? 28 : 10) * dt;
        if (b.x > WORLD_WIDTH) b.x = 20;
      }
      if (this.rainIntensity > 0.02) {
        for (const r of this.rainDrops) {
          r.y += r.speed * dt;
          r.x -= r.speed * 0.28 * dt;
          if (r.y > 360) {
            r.y = -12;
            r.x = Math.random() * 720;
          }
        }
      }
      for (const m of this.dustMotes) {
        m.phase += dt * 1.4;
        m.x += Math.cos(m.phase) * m.speed * dt;
        m.y -= 3 * dt;
        if (m.y < 30) m.y = 290;
      }
      const panic = this.phase === "deluge" || this.phase === "escaping";
      if (this.bgCanalBoat) {
        this.bgCanalBoat.x += (panic ? 28 : 14) * dt;
        this.bgCanalBoat.y = 294 + Math.sin(this.timeAcc * 1.6) * 1.5;
        if (this.bgCanalBoat.x > 3300) this.bgCanalBoat.x = 240;
        this.bgCanalBoat.setAlpha(panic ? 0.35 : 0.72);
      }
      for (const tf of this.townfolk) {
        const spd = panic ? tf.speed * 2.1 : tf.speed;
        tf.sprite.x += tf.dir * spd * dt;
        if (tf.sprite.x < tf.minX) tf.dir = 1;
        if (tf.sprite.x > tf.maxX) tf.dir = -1;
        tf.sprite.setFlipX(tf.dir < 0);
        if (panic) tf.sprite.setAlpha(0.55);
      }
      for (const diya of this.diyas) {
        const submerged = diya.y > this.globalWaterY && (this.phase === "deluge" || this.phase === "escaping");
        diya.setVisible(!submerged);
        diya.setScale(0.95 + Math.sin(this.timeAcc * 9 + diya.x) * 0.08);
      }
      for (let i = this.droplets.length - 1; i >= 0; i--) {
        const d = this.droplets[i];
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        if (d.color !== 12514815) d.vy += 380 * dt;
        d.life -= dt * 1.4;
        if (d.life <= 0) this.droplets.splice(i, 1);
      }
    }
    renderLayers() {
      const cam = this.cameras.main;
      this.atmosGraphics.clear();
      if (this.skyDarkness > 0.01) {
        this.atmosGraphics.fillStyle(725028, this.skyDarkness * 0.84);
        this.atmosGraphics.fillRect(0, 0, 640, 360);
        for (const s of this.stars) {
          if (this.skyDarkness > 0.25 && this.skyDarkness < s.extinguishAt) {
            const alpha = (0.55 + 0.45 * Math.sin(this.timeAcc * 3 + s.twinklePhase)) * Math.min(1, (this.skyDarkness - 0.25) * 4);
            this.atmosGraphics.fillStyle(16312776, alpha);
            this.atmosGraphics.fillRect(s.x, s.y, s.size, s.size);
          }
        }
      }
      const tintR = Math.round(import_phaser.default.Math.Linear(255, 110, this.skyDarkness));
      const tintG = Math.round(import_phaser.default.Math.Linear(255, 130, this.skyDarkness));
      const tintB = Math.round(import_phaser.default.Math.Linear(255, 175, this.skyDarkness));
      const worldTint = import_phaser.default.Display.Color.GetColor(tintR, tintG, tintB);
      this.midBg.setTint(worldTint);
      this.waterGraphics.clear();
      const isDeluge = this.phase === "deluge" || this.phase === "escaping" || this.phase === "open_ocean";
      const waterColor = isDeluge ? 1128012 : 1930626;
      const crestColor = isDeluge ? 7253700 : 9167074;
      if (isDeluge) {
        this.drawWaterSegment(cam.scrollX - 16, cam.scrollX + 656, this.globalWaterY, WORLD_HEIGHT, waterColor, crestColor);
      } else {
        for (const z of WATER_ZONES) {
          if (z.x + z.w < cam.scrollX - 40 || z.x > cam.scrollX + 680) continue;
          const surfY = z.linkedToGate && this.gateOpened && z.gateSurfaceY ? z.gateSurfaceY : z.baseSurfaceY;
          this.drawWaterSegment(z.x, z.x + z.w, surfY, z.bottomY, waterColor, crestColor);
        }
      }
      this.fxGraphics.clear();
      for (const b of CLOTH_BANNERS) {
        const windAmp = isDeluge ? 8 : 2.5;
        const steps = 8;
        this.fxGraphics.lineStyle(2, b.color, 0.92);
        this.fxGraphics.beginPath();
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const bx = import_phaser.default.Math.Linear(b.x1, b.x2, t);
          const sag = Math.sin(t * Math.PI) * 14;
          const flutter = Math.sin(this.timeAcc * (isDeluge ? 9 : 3.5) + t * 5 + b.x1 * 0.02) * windAmp * Math.sin(t * Math.PI);
          const by = import_phaser.default.Math.Linear(b.y1, b.y2, t) + sag + flutter;
          if (i === 0) this.fxGraphics.moveTo(bx, by);
          else this.fxGraphics.lineTo(bx, by);
        }
        this.fxGraphics.strokePath();
      }
      this.fxGraphics.lineStyle(1.5, isDeluge ? 1580075 : 3875869, 0.9);
      for (const b of this.birds) {
        if (b.x < cam.scrollX - 20 || b.x > cam.scrollX + 660) continue;
        const flap = Math.sin(b.wingPhase) * 3.5;
        this.fxGraphics.beginPath();
        this.fxGraphics.moveTo(b.x - 5, b.y + flap);
        this.fxGraphics.lineTo(b.x, b.y);
        this.fxGraphics.lineTo(b.x + 5, b.y + flap);
        this.fxGraphics.strokePath();
      }
      if (!isDeluge) {
        for (const f of this.fishAnomalies) {
          const hop = Math.abs(Math.sin(this.timeAcc * 4 + f.phase)) * 5;
          this.fxGraphics.fillStyle(5424327, 0.9);
          this.fxGraphics.fillEllipse(f.x, f.y - hop, 7, 3);
        }
      }
      if (this.mode === "swing") {
        const climb = CLIMBABLES.find((c) => c.id === this.activeClimbId);
        if (climb) {
          this.fxGraphics.lineStyle(2, 14201462, 1);
          this.fxGraphics.beginPath();
          this.fxGraphics.moveTo(climb.x, climb.topY);
          this.fxGraphics.lineTo(this.px, this.py - 22);
          this.fxGraphics.strokePath();
        }
      }
      for (const d of this.droplets) {
        this.fxGraphics.fillStyle(d.color, Math.max(0, d.life));
        this.fxGraphics.fillRect(d.x, d.y, d.size, d.size);
      }
      this.lightGraphics.clear();
      this.lightGraphics.setScrollFactor(0);
      if (this.skyDarkness < 0.7) {
        const sunAlpha = (1 - this.skyDarkness / 0.7) * 0.075;
        this.lightGraphics.fillStyle(16768926, sunAlpha);
        for (let i = 0; i < 4; i++) {
          const rx = 80 + i * 165 - cam.scrollX * 0.12 % 165;
          this.lightGraphics.beginPath();
          this.lightGraphics.moveTo(rx, 0);
          this.lightGraphics.lineTo(rx + 68, 0);
          this.lightGraphics.lineTo(rx - 45, 360);
          this.lightGraphics.lineTo(rx - 105, 360);
          this.lightGraphics.closePath();
          this.lightGraphics.fillPath();
        }
        this.lightGraphics.fillStyle(16771512, sunAlpha * 4.5);
        for (const m of this.dustMotes) {
          this.lightGraphics.fillRect(m.x, m.y, 1.5, 1.5);
        }
      }
      const lanternScreenX = this.boatX + 34 - cam.scrollX;
      const lanternScreenY = this.boatY - 12 - cam.scrollY;
      if (lanternScreenX > -60 && lanternScreenX < 700) {
        const glowAlpha = 0.16 + this.skyDarkness * 0.24 + Math.sin(this.timeAcc * 7) * 0.03;
        this.lightGraphics.fillStyle(16758106, glowAlpha * 0.5);
        this.lightGraphics.fillCircle(lanternScreenX, lanternScreenY, 34);
        this.lightGraphics.fillStyle(16769704, glowAlpha);
        this.lightGraphics.fillCircle(lanternScreenX, lanternScreenY, 12);
      }
      if (this.rainIntensity > 0.05) {
        this.lightGraphics.lineStyle(1, 11062752, 0.35 * this.rainIntensity);
        this.lightGraphics.beginPath();
        for (const r of this.rainDrops) {
          this.lightGraphics.moveTo(r.x, r.y);
          this.lightGraphics.lineTo(r.x - r.len * 0.28, r.y + r.len);
        }
        this.lightGraphics.strokePath();
      }
    }
    drawWaterSegment(x1, x2, surfaceY, bottomY, bodyColor, crestColor) {
      drawEnhancedWater(this.waterGraphics, x1, x2, surfaceY, bottomY, bodyColor, crestColor, this.wavePhase, 2.5, 16770232);
    }
    spawnDust(x, y, count) {
      for (let i = 0; i < count; i++) {
        this.droplets.push({
          x: x + (Math.random() - 0.5) * 12,
          y: y - 2,
          vx: (Math.random() - 0.5) * 44,
          vy: -14 - Math.random() * 24,
          life: 0.45,
          color: 15125936,
          size: 2
        });
      }
    }
    spawnSplash(x, y, count) {
      for (let i = 0; i < count; i++) {
        this.droplets.push({
          x: x + (Math.random() - 0.5) * 14,
          y,
          vx: (Math.random() - 0.5) * 90,
          vy: -55 - Math.random() * 85,
          life: 0.75,
          color: 11070962,
          size: 2
        });
      }
    }
    spawnDebris(x, y, count) {
      for (let i = 0; i < count; i++) {
        this.droplets.push({
          x: x + (Math.random() - 0.5) * 50,
          y: y + (Math.random() - 0.5) * 8,
          vx: (Math.random() - 0.5) * 80,
          vy: -30 - Math.random() * 60,
          life: 1.1,
          color: i % 2 === 0 ? 11893586 : 8211508,
          size: 3
        });
      }
    }
    updateWindowHandle() {
      const tasksCompleted = (this.ropeRepaired ? 1 : 0) + (this.gateOpened ? 1 : 0) + (this.dialInspected ? 1 : 0) + (this.revealTriggered ? 1 : 0);
      if (window.game) {
        window.game.state = {
          screen: !this.isPlaying ? "title" : this.revealTriggered && !this.freeSailMode ? "reveal" : this.isPaused ? "paused" : "playing",
          score: tasksCompleted * 100,
          lives: 3,
          hp: 100,
          maxHp: 100,
          region: "vetravati_opening",
          realityState: "A",
          tidePhase: "low",
          resonanceCharge: 100,
          phase: this.phase,
          playerMode: this.mode,
          player: {
            x: Math.round(this.px),
            y: Math.round(this.py),
            vx: Math.round(this.vx),
            vy: Math.round(this.vy),
            breath: Math.round(this.breath * 100) / 100
          },
          waterLevel: Math.round(this.globalWaterY),
          tasksCompleted
        };
      }
    }
  };

  // src/scenes/RegionScene.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());
  var ILA_SCALE2 = 0.155;
  var NPC_SCALE2 = 0.16;
  var GRAVITY2 = 720;
  var WALK_SPEED2 = 104;
  var RUN_SPEED2 = 156;
  var JUMP_VEL2 = -280;
  var SWIM_SPEED2 = 96;
  var CLIMB_SPEED2 = 84;
  var RegionScene = class extends import_phaser2.default.Scene {
    constructor() {
      super({ key: "RegionScene" });
      __publicField(this, "deps");
      __publicField(this, "borderSailLock", false);
      __publicField(this, "regionId", "refuge");
      __publicField(this, "region");
      // Visual layers
      __publicField(this, "bgSkyTile", null);
      __publicField(this, "bgTile");
      __publicField(this, "previewGraphics");
      __publicField(this, "waterGraphics");
      __publicField(this, "fxGraphics");
      __publicField(this, "lightGraphics");
      __publicField(this, "climbGraphics");
      __publicField(this, "nodeGraphics");
      __publicField(this, "platforms", []);
      __publicField(this, "creatures", []);
      __publicField(this, "carryObjects", []);
      __publicField(this, "npcSprites", []);
      __publicField(this, "nodeSprites", /* @__PURE__ */ new Map());
      __publicField(this, "carrySprites", /* @__PURE__ */ new Map());
      __publicField(this, "leafSprite", null);
      __publicField(this, "leafRadianceSprite", null);
      __publicField(this, "boatSprite");
      __publicField(this, "spearSprite");
      __publicField(this, "squashX", 1);
      __publicField(this, "squashY", 1);
      __publicField(this, "hitStopTimer", 0);
      // Player state
      __publicField(this, "player");
      __publicField(this, "px", 160);
      __publicField(this, "py", 270);
      __publicField(this, "vx", 0);
      __publicField(this, "vy", 0);
      __publicField(this, "facing", 1);
      __publicField(this, "mode", "ground");
      __publicField(this, "coyoteTimer", 0);
      __publicField(this, "jumpBufferTimer", 0);
      __publicField(this, "activeClimbId", null);
      __publicField(this, "swingAngle", 0);
      __publicField(this, "swingVel", 0);
      __publicField(this, "hp", 100);
      __publicField(this, "maxHp", 100);
      __publicField(this, "invulnTimer", 0);
      __publicField(this, "attackTimer", 0);
      __publicField(this, "attackHeavy", false);
      __publicField(this, "dodgeTimer", 0);
      __publicField(this, "flareTimer", 0);
      __publicField(this, "breath", 1);
      __publicField(this, "breathWarned15", false);
      __publicField(this, "breathWarned5", false);
      __publicField(this, "stamina", 1);
      __publicField(this, "resonanceCharge", 100);
      __publicField(this, "wasInWater", false);
      __publicField(this, "stepTimer", 0);
      __publicField(this, "lastSafeX", 160);
      __publicField(this, "lastSafeY", 270);
      // Boat state
      __publicField(this, "boatX", 60);
      __publicField(this, "boatY", 312);
      __publicField(this, "boatVx", 0);
      __publicField(this, "anchored", false);
      // Resonance & puzzle state
      __publicField(this, "realityState", "A");
      __publicField(this, "previewActive", false);
      __publicField(this, "resonanceWaveRadius", 0);
      __publicField(this, "resonanceWaveX", 0);
      __publicField(this, "resonanceWaveY", 0);
      __publicField(this, "gateWaterOverride", null);
      __publicField(this, "currentWaterY", 312);
      __publicField(this, "activatedGates", /* @__PURE__ */ new Set());
      __publicField(this, "completedNodes", /* @__PURE__ */ new Set());
      __publicField(this, "sealsReleased", 0);
      __publicField(this, "regionCompleted", false);
      __publicField(this, "pendingNextHorizon", false);
      // Chapter VIII Keeper pulse & Chapter IX quiet finale
      __publicField(this, "keeperPulseTimer", 4);
      __publicField(this, "keeperPulseRadius", 0);
      __publicField(this, "quietFinaleActive", false);
      __publicField(this, "quietFinalePauseTimer", 0);
      __publicField(this, "endingTriggered", false);
      // Dialogue & simulation
      __publicField(this, "isPaused", false);
      __publicField(this, "dialogueQueue", []);
      __publicField(this, "dialogueActive", false);
      __publicField(this, "onDialogueDone", null);
      __publicField(this, "timeAcc", 0);
      __publicField(this, "saveTimeAccum", 0);
      __publicField(this, "particles", []);
      __publicField(this, "weatherParticles", []);
      // Input tracker
      __publicField(this, "inputTracker", new InputTracker());
    }
    configure(deps) {
      this.deps = deps;
    }
    setTargetRegion(regionId) {
      this.regionId = regionId;
      this.region = REGIONS[regionId];
    }
    init(data) {
      if (data?.regionId && REGIONS[data.regionId]) {
        this.regionId = data.regionId;
      }
      this.region = REGIONS[this.regionId];
      this.isPaused = false;
      this.dialogueActive = false;
      this.dialogueQueue = [];
      this.onDialogueDone = null;
      this.realityState = "A";
      this.previewActive = false;
      this.resonanceWaveRadius = 0;
      this.resonanceCharge = 100;
      this.gateWaterOverride = null;
      this.activatedGates.clear();
      this.completedNodes.clear();
      this.sealsReleased = 0;
      this.regionCompleted = this.deps?.getSave().completedRegions.includes(this.regionId) ?? false;
      this.pendingNextHorizon = false;
      this.facing = 1;
      this.mode = "ground";
      this.quietFinaleActive = false;
      this.quietFinalePauseTimer = 0;
      this.endingTriggered = false;
      this.keeperPulseTimer = 3.8;
      this.keeperPulseRadius = 0;
      this.breathWarned15 = false;
      this.breathWarned5 = false;
    }
    preload() {
      const bgMap = {
        bg_sky: "assets/backgrounds/vetravati_sky.png",
        bg_mid: "assets/backgrounds/vetravati_mid.png",
        bg_canopy: "assets/backgrounds/canopy_sea.png",
        bg_observatory: "assets/backgrounds/sunken_observatory.png",
        bg_salt: "assets/backgrounds/salt_kingdom.png",
        bg_abyss: "assets/backgrounds/abyssal_archive.png",
        bg_last_shore: "assets/backgrounds/last_shore.png"
      };
      const activeBgPath = bgMap[this.region.bgKey];
      if (activeBgPath && !this.textures.exists(this.region.bgKey)) {
        this.load.image(this.region.bgKey, activeBgPath);
      }
      const imgs = [
        ["sandstone_tile", "assets/backgrounds/sandstone_tile.png"],
        ["ila_idle", "assets/sprites/ila.png"],
        ["devaki", "assets/sprites/devaki.png"],
        ["villager", "assets/sprites/villager.png"],
        ["ketu", "assets/sprites/ketu.png"],
        ["keeper", "assets/sprites/keeper.png"],
        ["markandeya", "assets/sprites/markandeya.png"],
        ["guardian", "assets/sprites/guardian.png"],
        ["reef_stalker", "assets/sprites/reef_stalker.png"],
        ["ferry_boat", "assets/sprites/ferry_boat.png"],
        ["water_gate", "assets/sprites/water_gate.png"],
        ["observatory_dial", "assets/sprites/observatory_dial.png"],
        ["banyan_leaf", "assets/sprites/banyan_leaf.png"]
      ];
      for (const [k, p] of imgs) {
        if (!this.textures.exists(k)) this.load.image(k, p);
      }
      if (!this.textures.exists("ila_run")) {
        this.load.spritesheet("ila_run", "assets/sprites/ila_run_8x4.png", { frameWidth: 256, frameHeight: 256 });
      }
      if (!this.textures.exists("ila_swim")) {
        this.load.spritesheet("ila_swim", "assets/sprites/ila_swim_8x4.png", { frameWidth: 512, frameHeight: 512 });
      }
      if (!this.textures.exists("ila_climb")) {
        this.load.spritesheet("ila_climb", "assets/sprites/ila_climb_8x4.png", { frameWidth: 512, frameHeight: 512 });
      }
    }
    create() {
      const save = this.deps.getSave();
      this.region = REGIONS[this.regionId];
      this.currentWaterY = this.region.waterY;
      const mods = getDifficultyModifiers(save.settings.difficulty, save.settings.simplifiedTiming);
      this.maxHp = mods.maxHp;
      this.hp = this.maxHp;
      this.breath = 1;
      this.stamina = 1;
      this.resonanceCharge = 100;
      this.px = this.region.spawnX;
      this.py = this.region.spawnY;
      this.lastSafeX = this.px;
      this.lastSafeY = this.py;
      this.vx = 0;
      this.vy = 0;
      this.boatX = this.region.boatDockX;
      this.boatY = this.currentWaterY;
      this.boatVx = 0;
      this.anchored = false;
      this.borderSailLock = false;
      if (save.potterInstrumentFound) this.completedNodes.add("dc_tanpura_node");
      if (save.equipment.includes("survey_instrument")) this.completedNodes.add("dc_instrument_node");
      for (const mark of save.navMarksFound) {
        if (mark === "mark_canopy") this.completedNodes.add("cs_nav_mark_1");
        if (mark === "mark_observatory") this.completedNodes.add("obs_nav_mark_2");
        if (mark === "mark_abyss") this.completedNodes.add("ab_nav_mark_3");
      }
      if (save.saltArchiveStabilized) this.completedNodes.add("sk_stabilize_archive");
      if (save.saltFerryFreed) this.completedNodes.add("sk_ferry_rescue");
      if (save.sanctuaryRestored) this.completedNodes.add("sk_sanctuary_archive");
      if (this.regionId === "refuge" && save.potterInstrumentFound && save.sideQuests.potter_instrument !== "completed") {
        save.sideQuests.potter_instrument = "completed";
        save.materials.timber += 2;
        save.materials.resin += 2;
        this.deps.ui.showToast("Returned Kashi\u2019s Family Tanpura! (+2 Timber, +2 Resin)", 3.8);
      }
      this.squashX = 1;
      this.squashY = 1;
      this.hitStopTimer = 0;
      ensurePixelArtTextures(this);
      this.ensureAnimations();
      this.buildVisualWorld(save);
      this.inputTracker.clearTransient();
      this.cameras.main.setBounds(0, 0, this.region.worldWidth, this.region.worldHeight);
      this.cameras.main.setBackgroundColor("#0c101a");
      this.cameras.main.roundPixels = true;
      this.cameras.main.centerOn(this.px + 60, this.py - 30);
      this.deps.audio.unlock();
      this.deps.audio.playMusic(this.region.music);
      this.deps.ui.showTitleScreen(false);
      this.deps.ui.showInteractPrompt(null);
      this.deps.ui.showNextHorizonPrompt(null);
      this.deps.ui.setQuietFinaleMode(false);
      this.deps.ui.setRegionMode(true, this.realityState, this.region.allowStateC, this.regionId === "refuge");
      this.deps.ui.setLocationAndObjective(this.region.name, this.getRegionObjective());
      this.deps.ui.showToast(this.region.chapterTitle, 3.4);
      this.deps.onScreenChange("playing");
      setTouchGamepadMode("play");
      if (this.regionCompleted && this.region.unlocksRegion && this.region.unlocksRegion !== "vetravati_opening" && this.regionId !== "last_shore") {
        this.revealNextHorizon();
      }
      save.currentRegion = this.regionId;
      this.deps.onSaveProgress(save);
      this.updateWindowHandle();
    }
    ensureAnimations() {
      if (!this.anims.exists("ila_run_anim")) {
        this.anims.create({
          key: "ila_run_anim",
          frames: this.anims.generateFrameNumbers("ila_run", { start: 2, end: 13 }),
          frameRate: 12,
          repeat: -1
        });
      }
      if (!this.anims.exists("ila_swim_anim")) {
        this.anims.create({
          key: "ila_swim_anim",
          frames: this.anims.generateFrameNumbers("ila_swim", { start: 2, end: 13 }),
          frameRate: 10,
          repeat: -1
        });
      }
      if (!this.anims.exists("ila_climb_anim")) {
        this.anims.create({
          key: "ila_climb_anim",
          frames: this.anims.generateFrameNumbers("ila_climb", { start: 2, end: 13 }),
          frameRate: 10,
          repeat: -1
        });
      }
    }
    buildVisualWorld(save) {
      this.platforms = [];
      this.creatures = [];
      this.carryObjects = [];
      this.npcSprites = [];
      this.nodeSprites.clear();
      this.carrySprites.clear();
      this.particles = [];
      this.weatherParticles = [];
      this.leafSprite = null;
      this.leafRadianceSprite = null;
      this.bgSkyTile = null;
      if (this.region.bgKey === "bg_mid") {
        this.bgSkyTile = this.add.tileSprite(0, 0, 640, 360, "bg_sky").setOrigin(0, 0).setScrollFactor(0).setDepth(-1);
        this.bgSkyTile.setTileScale(0.36, 0.36);
        this.bgSkyTile.setTint(5404037);
        this.bgTile = this.add.tileSprite(0, 44, 640, 316, this.region.bgKey).setOrigin(0, 0).setScrollFactor(0).setDepth(0);
        this.bgTile.setTileScale(0.32, 0.32);
      } else {
        this.bgTile = this.add.tileSprite(0, 0, 640, 360, this.region.bgKey).setOrigin(0, 0).setScrollFactor(0).setDepth(0);
        this.bgTile.setTileScale(0.35, 0.35);
      }
      this.add.rectangle(0, 0, 640, 360, 922400, this.region.ambientDarkness * 0.4).setOrigin(0, 0).setScrollFactor(0).setDepth(1);
      this.previewGraphics = this.add.graphics().setDepth(4);
      this.climbGraphics = this.add.graphics().setDepth(6);
      this.nodeGraphics = this.add.graphics().setDepth(7);
      for (const def of this.region.platforms) {
        const rect = this.add.tileSprite(def.x, def.y, def.w, def.h, "sandstone_tile").setOrigin(0, 0).setDepth(5);
        rect.setTileScale(0.11, 0.11);
        const tintMap = {
          stone: this.region.paletteTint,
          wood: 9263930,
          root: 6061128,
          salt: 15130864,
          coral: 10187471,
          memory: 15055214
        };
        rect.setTint(tintMap[def.kind]);
        const trim = this.add.rectangle(def.x, def.y, def.w, 3, def.kind === "coral" ? 13674751 : def.kind === "memory" ? 16769692 : 14464134).setOrigin(0, 0).setDepth(6);
        const archDecor = this.add.graphics().setDepth(5.5);
        drawPlatformArchitecture(archDecor, def, this.region.waterY);
        this.platforms.push({ def, rect, trim, archDecor });
      }
      for (const g of this.region.waterGates) {
        this.add.sprite(g.x, g.y, "water_gate").setOrigin(0.5, 1).setScale(0.24).setDepth(7);
      }
      for (const a of this.region.anchors) {
        this.add.sprite(a.x, a.y, "observatory_dial").setOrigin(0.5, 1).setScale(0.22).setDepth(7);
      }
      for (const co of this.region.carryObjects) {
        this.carryObjects.push({
          id: co.id,
          x: co.x,
          y: co.y,
          targetX: co.targetX,
          targetY: co.targetY,
          label: co.label,
          targetLabel: co.targetLabel,
          states: co.states,
          carried: false,
          placed: false
        });
        const cSp = this.add.sprite(co.x, co.y - 8, "px_relay_core").setOrigin(0.5, 0.5).setDepth(8.5);
        this.carrySprites.set(co.id, cSp);
      }
      for (const n of this.region.nodes) {
        if (n.kind === "leaf") continue;
        const tex = n.kind === "instrument" ? "px_tanpura" : n.kind === "nav_mark" ? "px_nav_mark" : n.kind === "equipment" || n.kind === "archive" ? "observatory_dial" : n.kind === "survivor" ? "villager" : "px_seal_pedestal";
        const scale = tex === "observatory_dial" ? 0.16 : tex === "villager" ? 0.14 : 1;
        const nSp = this.add.sprite(n.x, n.y, tex).setOrigin(0.5, 1).setScale(scale).setDepth(8);
        if (this.completedNodes.has(n.id)) nSp.setVisible(false);
        this.nodeSprites.set(n.id, nSp);
      }
      const leafNode = this.region.nodes.find((n) => n.kind === "leaf");
      if (leafNode) {
        this.leafSprite = this.add.sprite(leafNode.x, leafNode.y - 36, "banyan_leaf").setOrigin(0.5, 0.5).setScale(0.32).setDepth(9);
        this.leafRadianceSprite = this.add.sprite(leafNode.x, leafNode.y - 42, "px_leaf_radiance").setOrigin(0.5, 0.5).setScale(1.1).setAlpha(0).setDepth(9.5);
      }
      if (this.regionId === "refuge") {
        this.buildRefugeProps(save);
      }
      for (const n of this.region.npcs) {
        if (n.requiresSurvivor && !save.rescuedSurvivors.includes(n.requiresSurvivor)) continue;
        let dialogue = n.dialogue;
        if (n.id === "ketu_refuge") {
          const extra = [...n.dialogue];
          if (save.navMarksFound.length >= 3) {
            extra.push({ speaker: "Ketu", text: "All three of my brass Navigation Marks! With these bearings, Ananta Desha\u2019s sea lanes are charted anew." });
          }
          if (save.saltFerryFreed || save.rescuedSurvivors.includes("Salt Ferry Families")) {
            extra.push({ speaker: "Ketu", text: "Nila made it aboard safely! I owe you more than words can say, Ila." });
          }
          dialogue = extra;
        }
        const sp = this.add.sprite(n.x, n.y, n.spriteKey).setOrigin(0.5, 1).setScale(NPC_SCALE2).setFlipX(Boolean(n.flipX)).setDepth(8);
        this.npcSprites.push({
          id: n.id,
          name: n.name,
          x: n.x,
          y: n.y,
          homeX: n.x,
          patrolSpan: this.regionId === "refuge" ? 28 : 0,
          dir: n.flipX ? -1 : 1,
          dialogue,
          sprite: sp
        });
      }
      for (const c of this.region.creatures) {
        let sp = null;
        if (c.kind === "forgotten_guardian" || c.kind === "shell_sentinel") {
          sp = this.add.sprite(c.x, c.y, "guardian").setOrigin(0.5, 1).setScale(c.isBoss ? 0.28 : 0.19).setDepth(9);
          if (c.kind === "shell_sentinel") sp.setTint(8964250);
        } else if (c.kind === "reef_stalker" || c.kind === "echo_eater") {
          sp = this.add.sprite(c.x, c.y, "reef_stalker").setOrigin(0.5, 0.5).setScale(0.24).setDepth(9);
          if (c.kind === "echo_eater") sp.setTint(13146367);
        } else if (c.kind === "wanderer") {
          sp = this.add.sprite(c.x, c.y, "px_wanderer").setOrigin(0.5, 0.5).setScale(1.15).setAlpha(0.84).setDepth(8);
        } else if (c.kind === "lantern_migration") {
          sp = this.add.sprite(c.x, c.y, "px_lantern_jelly").setOrigin(0.5, 0.5).setScale(1).setAlpha(0.88).setDepth(8);
        } else if (c.kind === "drift_swarm") {
          sp = this.add.sprite(c.x, c.y, "px_drift_fish").setOrigin(0.5, 0.5).setScale(1.1).setAlpha(0.9).setDepth(8);
        }
        this.creatures.push({
          def: c,
          sprite: sp,
          x: c.x,
          y: c.y,
          vx: 38,
          vy: 0,
          hp: c.hp,
          maxHp: c.hp,
          alive: true,
          stunTimer: 0,
          attackTimer: 1.8,
          telegraphTimer: 0,
          phase: Math.random() * Math.PI * 2
        });
      }
      this.boatSprite = this.add.sprite(this.boatX, this.boatY, "ferry_boat").setOrigin(0.5, 0.78).setScale(0.26).setDepth(11);
      if (save.boatLevel > 1) {
        this.boatSprite.setTint(16772562);
      }
      this.spearSprite = this.add.sprite(this.px, this.py - 18, "px_spear").setOrigin(0.1, 0.5).setVisible(false).setDepth(10.5);
      this.player = this.add.sprite(this.px, this.py, "ila_idle").setOrigin(0.5, 1).setScale(ILA_SCALE2).setDepth(10);
      this.waterGraphics = this.add.graphics().setDepth(14);
      this.fxGraphics = this.add.graphics().setDepth(15);
      this.lightGraphics = this.add.graphics().setScrollFactor(0).setDepth(16);
      for (let i = 0; i < 40; i++) {
        this.weatherParticles.push({
          x: Math.random() * 640,
          y: Math.random() * 360,
          speed: 12 + Math.random() * 24,
          phase: Math.random() * Math.PI * 2
        });
      }
      this.syncPlatformVisibility();
    }
    buildRefugeProps(save) {
      const count = save.rescuedSurvivors.length;
      const g = this.add.graphics().setDepth(6);
      for (let i = 0; i < Math.min(7, count + 1); i++) {
        const lx = 165 + i * 120;
        g.fillStyle(5387296, 1);
        g.fillRect(lx - 2, 238, 4, 50);
        g.fillStyle(16763768, 0.95);
        g.fillCircle(lx, 240, 4);
      }
      if (save.rescuedSurvivors.includes("Vetravati Artisans")) {
        g.fillStyle(13129010, 0.9);
        g.fillRect(480, 234, 90, 8);
        g.fillStyle(6371365, 1);
        g.fillRect(484, 242, 4, 44);
        g.fillRect(562, 242, 4, 44);
        g.fillStyle(15239749, 0.9);
        g.fillCircle(518, 280, 7);
        if (save.sideQuests.potter_instrument === "completed") {
          this.add.sprite(520, 286, "px_tanpura").setOrigin(0.5, 1).setDepth(7.5);
        }
      }
      if (save.rescuedSurvivors.includes("Orchard Keepers")) {
        g.fillStyle(9065526, 1);
        g.fillRect(732, 278, 42, 10);
        g.fillStyle(4886348, 1);
        g.fillCircle(745, 268, 12);
        g.fillCircle(765, 271, 10);
      }
      if (save.rescuedSurvivors.includes("Observatory Scholars")) {
        g.lineStyle(2, 14198364, 0.9);
        g.strokeCircle(625, 250, 14);
        g.strokeCircle(625, 250, 8);
      }
      if (save.rescuedSurvivors.includes("Salt Ferry Families")) {
        g.fillStyle(14735086, 0.9);
        g.fillRect(855, 248, 6, 40);
        g.fillStyle(9103602, 0.95);
        g.fillCircle(858, 244, 5);
      }
      if (save.rescuedSurvivors.includes("Devaki")) {
        g.fillStyle(7358510, 1);
        g.fillRect(534, 272, 24, 14);
        g.fillStyle(16768648, 1);
        g.fillCircle(546, 269, 3);
      }
    }
    setPaused(paused) {
      this.isPaused = paused;
      this.deps.ui.showPauseModal(paused, "Paused");
      this.deps.onScreenChange(paused ? "paused" : "playing");
      setTouchGamepadMode(paused ? "menu" : this.mode === "boat" ? "boat" : "play");
    }
    updateSettings(settings) {
      const mods = getDifficultyModifiers(settings.difficulty, settings.simplifiedTiming);
      this.maxHp = mods.maxHp;
      this.hp = Math.min(this.hp, this.maxHp);
    }
    advanceDialogue() {
      if (!this.dialogueActive) return;
      this.deps.audio.playSfx("chime", 0.05, 0.35);
      if (this.dialogueQueue.length > 0) {
        this.deps.ui.showDialogue(this.dialogueQueue.shift());
      } else {
        this.dialogueActive = false;
        this.deps.ui.hideDialogue();
        const cb = this.onDialogueDone;
        this.onDialogueDone = null;
        if (cb) cb();
        if (this.pendingNextHorizon) {
          this.revealNextHorizon();
        }
      }
    }
    startDialogue(lines, onDone) {
      if (lines.length === 0) return;
      this.dialogueQueue = [...lines];
      this.dialogueActive = true;
      this.onDialogueDone = onDone ?? null;
      this.vx = 0;
      this.deps.ui.showDialogue(this.dialogueQueue.shift());
      this.deps.audio.playSfx("chime", 0.04, 0.4);
    }
    simStep(dt) {
      this.stepSimulation(dt);
    }
    update(_time, delta) {
      this.stepSimulation(Math.min(0.05, delta / 1e3));
    }
    stepSimulation(dt) {
      this.timeAcc += dt;
      if (this.isPaused || this.borderSailLock || !this.scene.isActive()) return;
      if (this.hitStopTimer > 0) {
        this.hitStopTimer -= dt;
        return;
      }
      const save = this.deps.getSave();
      save.playTimeSeconds += dt;
      this.saveTimeAccum += dt;
      if (this.saveTimeAccum >= 10) {
        this.saveTimeAccum = 0;
        this.deps.onSaveProgress(save);
      }
      const input = this.inputTracker.poll(save.settings);
      this.previewActive = input.previewHeld;
      if (input.pauseJust && !this.quietFinaleActive) {
        if (this.deps.ui.isSubModalOpen()) {
          this.deps.ui.closeAllSubModals();
          return;
        }
        this.setPaused(true);
        return;
      }
      if (this.dialogueActive) {
        if (input.interactJust || input.jumpJust) this.advanceDialogue();
        this.renderOverlays();
        this.updateWindowHandle();
        return;
      }
      if (!this.quietFinaleActive) {
        if (input.chartJust) {
          this.deps.onOpenChart();
          return;
        }
        if (input.journalJust) {
          this.deps.onOpenJournal();
          return;
        }
        if (input.craftJust) {
          this.deps.onOpenCraft();
          return;
        }
        if (input.resetJust) {
          this.safePuzzleReset();
        }
        if (input.resonanceJust) {
          this.tryShiftReality();
        }
      }
      const tide = getTideState(this.timeAcc, this.region.tidalAmplitude);
      const baseWater = this.gateWaterOverride !== null ? this.gateWaterOverride : this.region.waterY;
      this.currentWaterY = baseWater + (this.gateWaterOverride !== null ? 0 : tide.waterOffsetY);
      const nearAnchor = this.region.anchors.some(
        (a) => import_phaser2.default.Math.Distance.Between(this.px, this.py, a.x, a.y) < 110
      );
      if (nearAnchor || this.mode === "boat") {
        this.resonanceCharge = Math.min(100, this.resonanceCharge + dt * 50);
      } else if (this.region.anchors.length > 0) {
        this.resonanceCharge = Math.min(100, this.resonanceCharge + dt * 4);
      }
      if (this.invulnTimer > 0) this.invulnTimer -= dt;
      if (this.attackTimer > 0) this.attackTimer -= dt;
      if (this.dodgeTimer > 0) this.dodgeTimer -= dt;
      if (this.flareTimer > 0) this.flareTimer -= dt;
      if (!this.quietFinaleActive && this.mode !== "boat") {
        if ((input.lightJust || input.heavyJust) && input.clickAimX !== null) {
          const worldAimX = this.cameras.main.scrollX + input.clickAimX;
          this.facing = worldAimX >= this.px ? 1 : -1;
        }
        if (input.lightJust && this.attackTimer <= 0) {
          this.performSpearAttack(false);
        } else if (input.heavyJust && this.attackTimer <= 0 && this.stamina >= 0.25) {
          this.stamina -= 0.25;
          this.performSpearAttack(true);
        } else if (input.dodgeJust && this.dodgeTimer <= 0 && this.stamina >= 0.2) {
          this.stamina -= 0.2;
          this.dodgeTimer = 0.4;
          this.invulnTimer = Math.max(this.invulnTimer, save.settings.simplifiedTiming ? 0.35 : 0.22);
          this.vx = this.facing * 195;
          this.deps.audio.playSfx("jump", 0.12, 0.6);
        } else if (input.flareJust && this.flareTimer <= 0) {
          this.triggerLanternFlare();
        }
      }
      this.updatePlayer(dt, input);
      this.updateBoat(dt, input.moveX, input.anchorJust);
      if (this.borderSailLock || !this.scene.isActive()) return;
      this.updateCarryObjects();
      this.updateRefugeNpcs(dt);
      this.updateCreatures(dt);
      this.updateKeeperPulse(dt);
      this.updateChapter9Finale(dt);
      this.deps.audio.setSubmerged(this.mode === "swim" && this.isSubmerged());
      if (!this.quietFinaleActive) {
        this.updateInteractables(input.interactJust);
      }
      this.updateCamera(dt);
      this.updateParticles(dt);
      this.renderOverlays();
      if (!this.quietFinaleActive) {
        const showBreath = this.mode === "swim" && (this.isSubmerged() || this.breath < 0.99);
        const showStamina = this.stamina < 0.98;
        const showRes = save.equipment.includes("survey_instrument") && this.region.anchors.length > 0;
        this.deps.ui.updateHudMeters(
          dt,
          this.breath,
          showBreath,
          this.stamina,
          showStamina,
          this.hp / this.maxHp,
          showRes ? this.resonanceCharge / 100 : void 0
        );
        this.deps.ui.updateTideAndNav(
          this.region.tidalAmplitude > 0 ? tide : null,
          this.getNavigationAssistText()
        );
      }
      this.updateWindowHandle();
    }
    getNavigationAssistText() {
      const nextNode = this.region.nodes.find(
        (n) => !this.completedNodes.has(n.id) && n.kind !== "sanctuary"
      );
      if (!nextNode) {
        if (this.regionCompleted && this.regionId !== "refuge") {
          const dx2 = this.boatX - this.px;
          return Math.abs(dx2) < 80 ? "\u2191 BOARD FERRY [E] & SAIL EAST" : dx2 < 0 ? "\u2190 FERRY [E] TO SAIL ONWARD" : "\u2192 FERRY [E] TO SAIL ONWARD";
        }
        return null;
      }
      const dx = nextNode.x - this.px;
      const dy = nextNode.y - this.py;
      const dir = Math.abs(dx) > 40 ? dx > 0 ? "\u2192" : "\u2190" : dy < -30 ? "\u2191" : "\u2193";
      return `${dir} ${nextNode.label.slice(0, 28).toUpperCase()}`;
    }
    /**
     * Transactional Resonance shift: validates charge & incoming geometry so Ila or carried objects cannot be trapped.
     */
    tryShiftReality() {
      const save = this.deps.getSave();
      if (this.region.anchors.length === 0) {
        this.deps.ui.showToast("No Resonance Anchor in this region.", 1.8);
        return;
      }
      if (!save.equipment.includes("survey_instrument")) {
        this.deps.ui.showToast("Pick up the Brass Survey Instrument on the ruined pier first!", 2.4);
        return;
      }
      const nextState = getNextRealityState(this.realityState, this.region.allowStateC);
      const bodyH = this.mode === "crouch" ? 20 : 34;
      const validation = validateResonanceShift(
        this.px,
        this.py,
        nextState,
        this.platforms.map((p) => p.def),
        this.resonanceCharge,
        RESONANCE_SHIFT_COST,
        7,
        bodyH
      );
      if (!validation.allowed) {
        this.deps.audio.playSfx("hurt", 0.1, 0.35);
        if (validation.reason === "no_charge") {
          this.deps.ui.showToast("Low Resonance Charge \u2014 step near an Anchor or Boat to recharge!", 2.2);
        } else {
          this.deps.ui.showToast("Shift blocked \u2014 solid geometry occupies your position!", 2);
        }
        return;
      }
      this.resonanceCharge = Math.max(0, this.resonanceCharge - RESONANCE_SHIFT_COST);
      this.py = validation.adjustedY;
      this.realityState = nextState;
      this.resonanceWaveRadius = 8;
      this.resonanceWaveX = this.px;
      this.resonanceWaveY = this.py - 18;
      this.syncPlatformVisibility();
      this.deps.audio.playResonanceChord(nextState);
      const stateLabel = nextState === "A" ? "Present Tide" : nextState === "B" ? "Remembered Era" : "Older Creation";
      this.deps.ui.setRegionMode(true, this.realityState, this.region.allowStateC, this.regionId === "refuge");
      this.deps.ui.showToast(`Resonance: ${stateLabel}`, 2.1);
    }
    safePuzzleReset() {
      this.realityState = "A";
      this.px = this.region.spawnX;
      this.py = this.region.spawnY;
      this.vx = 0;
      this.vy = 0;
      this.mode = "ground";
      this.resonanceCharge = 100;
      this.syncPlatformVisibility();
      this.deps.ui.setRegionMode(true, this.realityState, this.region.allowStateC, this.regionId === "refuge");
      this.deps.ui.showToast("Safe Reset: Returned to region entrance (Present Tide)", 2.2);
    }
    syncPlatformVisibility() {
      for (const p of this.platforms) {
        const active = !p.def.states || p.def.states.includes(this.realityState);
        p.rect.setVisible(active);
        p.trim.setVisible(active);
        p.archDecor.setVisible(active);
      }
      for (const node of this.region.nodes) {
        const sp = this.nodeSprites.get(node.id);
        if (!sp) continue;
        const done = this.completedNodes.has(node.id) && node.kind !== "leaf";
        const active = !node.states || node.states.includes(this.realityState);
        sp.setVisible(!done && active);
      }
      this.climbGraphics.clear();
      for (const c of this.region.climbables) {
        const active = c.shared || !c.states || c.states.includes(this.realityState);
        if (!active) continue;
        if (c.kind === "ladder") {
          this.climbGraphics.lineStyle(2, 7225896, 1);
          this.climbGraphics.beginPath();
          this.climbGraphics.moveTo(c.x - 6, c.topY);
          this.climbGraphics.lineTo(c.x - 6, c.bottomY);
          this.climbGraphics.moveTo(c.x + 6, c.topY);
          this.climbGraphics.lineTo(c.x + 6, c.bottomY);
          this.climbGraphics.strokePath();
          this.climbGraphics.lineStyle(2, 13146724, 1);
          for (let y = c.topY + 8; y < c.bottomY - 4; y += 11) {
            this.climbGraphics.beginPath();
            this.climbGraphics.moveTo(c.x - 6, y);
            this.climbGraphics.lineTo(c.x + 6, y);
            this.climbGraphics.strokePath();
          }
        } else {
          this.climbGraphics.fillStyle(c.shared ? 16769162 : 14195548, 1);
          this.climbGraphics.fillCircle(c.x, c.topY, 3);
          this.climbGraphics.lineStyle(2, c.shared ? 15255419 : 13214570, 1);
          this.climbGraphics.beginPath();
          this.climbGraphics.moveTo(c.x, c.topY);
          this.climbGraphics.lineTo(c.x, c.bottomY);
          this.climbGraphics.strokePath();
        }
      }
    }
    performSpearAttack(heavy) {
      this.attackTimer = heavy ? 0.38 : 0.24;
      this.attackHeavy = heavy;
      this.deps.audio.playSfx("spear", heavy ? 0.05 : 0.14, heavy ? 0.95 : 0.75);
      const reach = heavy ? 56 : 40;
      const dmg = heavy ? 3 : 1;
      const hitX = this.px + this.facing * (reach * 0.65);
      const hitY = this.py - 18;
      for (const c of this.creatures) {
        if (!c.alive || !c.sprite) continue;
        if (c.def.states && !c.def.states.includes(this.realityState)) continue;
        if (import_phaser2.default.Math.Distance.Between(hitX, hitY, c.x, c.y - 16) < reach) {
          if (c.def.id === "obs_boss_meridian" && this.realityState === "A" && !heavy) {
            this.deps.audio.playSfx("gate", 0.2, 0.4);
            this.spawnSpark(c.x, c.y - 18, 10269896, 5);
            this.deps.ui.showToast("Meridian Sentinel is armoured in State A! Shift to State B or release Seals.", 2);
            continue;
          }
          c.hp -= dmg;
          c.stunTimer = heavy ? 1 : 0.45;
          c.vx = this.facing * 90;
          if (heavy) this.hitStopTimer = 0.045;
          this.deps.audio.playSfx("hurt", 0.08, 0.7);
          this.spawnSpark(c.x, c.y - 18, 16765832, 8);
          if (c.hp <= 0) {
            c.alive = false;
            c.sprite.setVisible(false);
            this.deps.ui.showToast(c.def.isBoss ? `${c.def.bossName} deactivated!` : "Creature dispersed.", 2.6);
            if (c.def.isBoss) this.checkRegionCompletion();
          }
        }
      }
    }
    triggerLanternFlare() {
      const save = this.deps.getSave();
      this.flareTimer = 1.6;
      this.deps.audio.playSfx("flare", 0.05, 0.85);
      const radius = 120 + (save.lanternLevel - 1) * 45;
      for (const c of this.creatures) {
        if (!c.alive) continue;
        if (import_phaser2.default.Math.Distance.Between(this.px, this.py - 18, c.x, c.y - 16) <= radius) {
          if (c.def.kind === "reef_stalker" || c.def.kind === "echo_eater" || c.def.kind === "forgotten_guardian") {
            c.stunTimer = 2.8;
            c.vx = Math.sign(c.x - this.px || 1) * 90;
            this.spawnSpark(c.x, c.y - 16, 10286335, 10);
          }
        }
      }
    }
    isSubmerged() {
      return this.py - 28 > this.currentWaterY;
    }
    updatePlayer(dt, input) {
      if (this.mode === "boat") {
        this.px = this.boatX - 4;
        this.py = this.boatY - 8;
        this.vx = this.boatVx;
        this.vy = 0;
        this.hp = Math.min(this.maxHp, this.hp + dt * 14);
        this.player.setPosition(Math.round(this.px), Math.round(this.py)).setFlipX(this.facing < 0);
        this.player.setAngle(this.boatSprite.angle);
        this.player.setScale(ILA_SCALE2, ILA_SCALE2 * 0.86);
        this.player.setDepth(10.5);
        this.player.stop();
        this.player.setTexture("ila_idle");
        return;
      }
      this.player.setDepth(10);
      this.squashX = import_phaser2.default.Math.Linear(this.squashX, 1, Math.min(1, dt * 14));
      this.squashY = import_phaser2.default.Math.Linear(this.squashY, 1, Math.min(1, dt * 14));
      if (input.moveX !== 0 && this.mode !== "swing") this.facing = input.moveX;
      const save = this.deps.getSave();
      const mods = getDifficultyModifiers(save.settings.difficulty, save.settings.simplifiedTiming);
      const isSprinting = !this.quietFinaleActive && input.sprint && moveAbs(input.moveX) > 0 && (this.mode === "ground" || this.mode === "swim") && this.stamina > 0.05;
      this.stamina = isSprinting ? Math.max(0, this.stamina - dt * 0.24) : Math.min(1, this.stamina + dt * 0.45);
      const inWater = this.py > this.currentWaterY + 12;
      if (inWater && !this.wasInWater) {
        this.deps.audio.playSfx("splash", 0.1, 0.75);
        if (this.mode !== "climb" && this.mode !== "swing") {
          this.mode = "swim";
          this.vy *= 0.35;
        }
      } else if (!inWater && this.wasInWater && this.mode === "swim") {
        this.mode = "air";
      }
      this.wasInWater = inWater;
      const inAirPocket = this.region.airPockets.some(
        (ap) => import_phaser2.default.Math.Distance.Between(this.px, this.py - 18, ap.x, ap.y) <= ap.radius
      );
      if (this.mode === "swim" && this.isSubmerged() && !inAirPocket) {
        const hasAirVessel = save.equipment.includes("air_vessel");
        const baseDrain = save.settings.extendedBreath ? 0.032 : 0.068;
        const drain = hasAirVessel ? baseDrain * 0.5 : baseDrain;
        this.breath = Math.max(0, this.breath - dt * drain);
        if (this.breath < 0.33 && !this.breathWarned15) {
          this.breathWarned15 = true;
          this.deps.ui.showToast("Breath low \u2014 find an Air Pocket or surface!", 2);
        }
        if (this.breath < 0.12 && !this.breathWarned5) {
          this.breathWarned5 = true;
          this.deps.audio.playSfx("bubble", 0.1, 0.6);
        }
        if (this.breath <= 0) {
          this.breath = 1;
          this.breathWarned15 = false;
          this.breathWarned5 = false;
          this.px = this.lastSafeX;
          this.py = this.lastSafeY;
          this.vx = 0;
          this.vy = 0;
          this.mode = "ground";
          this.deps.ui.showToast("Out of breath \u2014 recovered at last safe footing.", 2.4);
        }
      } else {
        this.breath = Math.min(1, this.breath + dt * (inAirPocket ? 1.5 : 0.7));
        if (this.breath > 0.5) {
          this.breathWarned15 = false;
          this.breathWarned5 = false;
        }
      }
      if (this.mode !== "climb" && this.mode !== "swing" && this.mode !== "ledge" && input.moveY !== 0) {
        for (const c of this.region.climbables) {
          const active = c.shared || !c.states || c.states.includes(this.realityState);
          if (!active) continue;
          if (Math.abs(this.px - c.x) <= 15 && this.py >= c.topY - 4 && this.py <= c.bottomY + 12) {
            this.mode = "climb";
            this.activeClimbId = c.id;
            this.vx = 0;
            this.vy = 0;
            this.swingAngle = 0;
            this.swingVel = 0;
            break;
          }
        }
      }
      if (this.mode === "ledge") {
        this.vx = 0;
        this.vy = 0;
        if (input.jumpJust || input.moveY < 0) {
          this.py -= 28;
          this.px += this.facing * 14;
          this.mode = "ground";
          this.deps.audio.playSfx("step", 0.1, 0.65);
        } else if (input.moveY > 0) {
          this.mode = "air";
          this.vy = 40;
        }
      } else if (this.mode === "climb") {
        const c = this.region.climbables.find((cl) => cl.id === this.activeClimbId);
        if (!c) {
          this.mode = "air";
        } else {
          this.px = import_phaser2.default.Math.Linear(this.px, c.x, dt * 14);
          const speedBoost = save.equipment.includes("reinforced_rope") ? 1.25 : 1;
          this.vy = input.moveY * CLIMB_SPEED2 * speedBoost;
          this.py += this.vy * dt;
          if (c.kind === "rope" && c.swingable && Math.abs(input.moveX) > 0 && this.py > c.topY + 26) {
            this.mode = "swing";
            this.swingAngle = input.moveX * 0.25;
            this.swingVel = input.moveX * 2.4;
          } else if (input.jumpJust) {
            this.mode = "air";
            this.activeClimbId = null;
            this.vy = JUMP_VEL2 * 0.88;
            this.vx = input.moveX * WALK_SPEED2;
            this.deps.audio.playSfx("jump", 0.1, 0.7);
          } else if (this.py <= c.topY) {
            this.py = c.topY;
            this.mode = "ground";
            this.activeClimbId = null;
          } else if (this.py >= c.bottomY) {
            this.py = c.bottomY;
            this.mode = inWater ? "swim" : "ground";
            this.activeClimbId = null;
          }
        }
      } else if (this.mode === "swing") {
        const c = this.region.climbables.find((cl) => cl.id === this.activeClimbId);
        if (!c) {
          this.mode = "air";
        } else {
          const ropeLen = Math.max(36, Math.min(82, this.py - c.topY));
          this.swingVel += (-Math.sin(this.swingAngle) * 14 + input.moveX * 4.8) * dt;
          this.swingVel *= 0.985;
          this.swingAngle = import_phaser2.default.Math.Clamp(this.swingAngle + this.swingVel * dt, -0.85, 0.85);
          this.px = c.x + Math.sin(this.swingAngle) * ropeLen;
          this.py = c.topY + Math.cos(this.swingAngle) * ropeLen;
          if (input.moveY < 0) {
            this.mode = "climb";
            this.px = c.x;
          } else if (input.jumpJust) {
            this.mode = "air";
            this.activeClimbId = null;
            this.vx = this.swingVel * ropeLen * 0.95 + input.moveX * 70;
            this.vy = JUMP_VEL2 * 0.86;
            this.deps.audio.playSfx("jump", 0.08, 0.8);
          }
        }
      } else if (this.mode === "swim") {
        const swimSpd = isSprinting ? SWIM_SPEED2 * 1.42 : SWIM_SPEED2;
        let curVx = 0;
        let curVy = 0;
        for (const cur of this.region.currents) {
          if (cur.states && !cur.states.includes(this.realityState)) continue;
          if (this.px >= cur.x && this.px <= cur.x + cur.w && this.py >= cur.y && this.py <= cur.y + cur.h) {
            const vaneMitigation = save.equipment.includes("current_vane") ? 0.55 : 1;
            curVx += cur.vx * vaneMitigation;
            curVy += cur.vy * vaneMitigation;
          }
        }
        this.vx = import_phaser2.default.Math.Linear(this.vx, input.moveX * swimSpd + curVx, dt * 6);
        this.vy = import_phaser2.default.Math.Linear(this.vy, input.moveY * swimSpd + curVy, dt * 6);
        if (input.moveY === 0 && this.py < this.currentWaterY + 24) {
          this.vy += (this.currentWaterY + 14 - this.py) * 3.8 * dt;
        }
        if (input.jumpJust && this.py < this.currentWaterY + 38) {
          this.vy = JUMP_VEL2 * 0.92;
          this.mode = "air";
          this.deps.audio.playSfx("splash", 0.12, 0.7);
        }
        this.moveAndCollide(dt);
      } else {
        const isCrouching = (this.mode === "ground" || this.mode === "crouch") && input.crouchHeld && !this.quietFinaleActive;
        const carrySlow = this.carryObjects.some((co) => co.carried) ? 0.82 : 1;
        const maxSpd = (this.quietFinaleActive ? WALK_SPEED2 * 0.75 : isCrouching ? WALK_SPEED2 * 0.55 : isSprinting ? RUN_SPEED2 : WALK_SPEED2) * carrySlow;
        if (this.dodgeTimer <= 0) {
          this.vx = import_phaser2.default.Math.Linear(
            this.vx,
            input.moveX * maxSpd,
            Math.min(1, dt * (this.mode === "ground" || this.mode === "crouch" ? 14 : 8))
          );
          if (Math.abs(this.vx) < 2 && input.moveX === 0) this.vx = 0;
        }
        if (this.mode === "ground" || this.mode === "crouch") {
          this.coyoteTimer = mods.coyoteSeconds;
          this.lastSafeX = this.px;
          this.lastSafeY = this.py;
        } else {
          this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
        }
        this.jumpBufferTimer = input.jumpJust && !this.quietFinaleActive ? 0.14 : Math.max(0, this.jumpBufferTimer - dt);
        if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
          this.vy = JUMP_VEL2;
          this.mode = "air";
          this.coyoteTimer = 0;
          this.jumpBufferTimer = 0;
          this.squashX = 0.84;
          this.squashY = 1.18;
          this.spawnSpark(this.px, this.py - 2, 15125936, 4);
          this.deps.audio.playSfx("jump", 0.08, 0.8);
        }
        if (!input.jumpHeld && this.vy < -95) this.vy *= 0.86;
        this.vy = Math.min(460, this.vy + GRAVITY2 * dt);
        const prevMode = this.mode;
        this.moveAndCollide(dt);
        if (prevMode === "air" && (this.mode === "ground" || this.mode === "crouch")) {
          this.squashX = 1.16;
          this.squashY = 0.84;
          this.spawnSpark(this.px, this.py - 2, 15125936, 5);
          this.deps.audio.playSfx("land", 0.1, 0.65);
        }
        if (this.mode === "ground" && isCrouching) this.mode = "crouch";
        else if (this.mode === "crouch" && !isCrouching) this.mode = "ground";
        if (this.mode === "ground" && Math.abs(this.vx) > 20) {
          this.stepTimer -= dt;
          if (this.stepTimer <= 0) {
            this.stepTimer = 0.34;
            this.deps.audio.playSfx("step", 0.14, 0.4);
          }
        }
        if (this.mode === "air" && input.moveX !== 0) {
          this.tryLedgeGrab(input.moveX);
        }
      }
      this.px = import_phaser2.default.Math.Clamp(this.px, 16, this.region.worldWidth - 20);
      this.py = import_phaser2.default.Math.Clamp(this.py, 36, this.region.worldHeight - 10);
      this.updatePlayerSprite();
    }
    tryLedgeGrab(dir) {
      const reachX = this.px + dir * 11;
      const handY = this.py - 30;
      for (const p of this.platforms) {
        if (p.def.states && !p.def.states.includes(this.realityState)) continue;
        const edgeX = dir > 0 ? p.def.x : p.def.x + p.def.w;
        if (Math.abs(reachX - edgeX) < 9 && Math.abs(handY - p.def.y) < 11) {
          this.mode = "ledge";
          this.vx = 0;
          this.vy = 0;
          this.px = edgeX - dir * 8;
          this.py = p.def.y + 30;
          this.deps.audio.playSfx("rope", 0.1, 0.4);
          return;
        }
      }
    }
    moveAndCollide(dt) {
      const halfW = 7;
      const bodyH = this.mode === "crouch" ? 20 : 34;
      const nextX = this.px + this.vx * dt;
      let blockedX = false;
      for (const p of this.platforms) {
        if (p.def.oneWay) continue;
        if (p.def.states && !p.def.states.includes(this.realityState)) continue;
        if (nextX + halfW > p.def.x && nextX - halfW < p.def.x + p.def.w && this.py - 4 > p.def.y && this.py - bodyH < p.def.y + p.def.h) {
          blockedX = true;
          if (this.vx > 0) this.px = p.def.x - halfW;
          else if (this.vx < 0) this.px = p.def.x + p.def.w + halfW;
          this.vx = 0;
          break;
        }
      }
      if (!blockedX) this.px = nextX;
      const prevY = this.py;
      const nextY = this.py + this.vy * dt;
      let landed = false;
      for (const p of this.platforms) {
        if (p.def.states && !p.def.states.includes(this.realityState)) continue;
        if (this.px + halfW <= p.def.x || this.px - halfW >= p.def.x + p.def.w) continue;
        if (this.vy >= 0 && prevY <= p.def.y + 6 && nextY >= p.def.y) {
          this.py = p.def.y;
          this.vy = 0;
          landed = true;
          break;
        } else if (!p.def.oneWay && this.vy < 0 && prevY - bodyH >= p.def.y + p.def.h - 6 && nextY - bodyH <= p.def.y + p.def.h) {
          this.py = p.def.y + p.def.h + bodyH;
          this.vy = 0;
          break;
        }
      }
      if (!landed) {
        this.py = nextY;
        if (this.mode === "ground" || this.mode === "crouch") this.mode = "air";
      } else if (this.mode !== "swim") {
        if (this.mode !== "crouch") this.mode = "ground";
      }
    }
    updatePlayerSprite() {
      this.player.setPosition(Math.round(this.px), Math.round(this.py)).setFlipX(this.facing < 0);
      const baseSy = this.mode === "crouch" ? ILA_SCALE2 * 0.68 : ILA_SCALE2;
      this.player.setScale(ILA_SCALE2 * this.squashX, baseSy * this.squashY);
      this.player.setAngle(this.mode === "swing" ? -this.swingAngle * 28 : 0);
      if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 14) % 2 === 0) {
        this.player.setTint(16750984);
      } else {
        this.player.clearTint();
      }
      if (this.attackTimer > 0) {
        this.spearSprite.setVisible(true).setPosition(Math.round(this.px + this.facing * 4), Math.round(this.py - 18)).setFlipX(this.facing < 0).setScale(this.attackHeavy ? 1.28 : 1);
      } else {
        this.spearSprite.setVisible(false);
      }
      if (this.mode === "swim") {
        this.player.setOrigin(0.5, 0.65);
        if (this.player.anims.currentAnim?.key !== "ila_swim_anim") this.player.play("ila_swim_anim");
      } else if (this.mode === "climb" || this.mode === "ledge" || this.mode === "swing") {
        this.player.setOrigin(0.5, 1);
        if (this.player.anims.currentAnim?.key !== "ila_climb_anim") this.player.play("ila_climb_anim");
        this.player.anims.timeScale = this.mode === "swing" || Math.abs(this.vy) > 5 ? 1.1 : 0.01;
      } else if (this.mode === "air") {
        this.player.setOrigin(0.5, 1);
        this.player.stop();
        this.player.setTexture("ila_run", this.vy < 0 ? 4 : 9);
      } else if ((this.mode === "ground" || this.mode === "crouch") && Math.abs(this.vx) > 14) {
        this.player.setOrigin(0.5, 1);
        if (this.player.anims.currentAnim?.key !== "ila_run_anim") this.player.play("ila_run_anim");
      } else {
        this.player.setOrigin(0.5, 1);
        this.player.stop();
        this.player.setTexture("ila_idle");
      }
    }
    updateBoat(dt, moveX, toggleAnchor) {
      const save = this.deps.getSave();
      this.boatY = this.currentWaterY + Math.sin(this.timeAcc * 2.2) * 2.5;
      if (this.mode === "boat") {
        if (toggleAnchor) {
          this.anchored = !this.anchored;
          this.deps.audio.playSfx("rope", 0.1, 0.7);
          this.deps.ui.showToast(this.anchored ? "Anchor dropped" : "Anchor weighed", 1.5);
        }
        const speedBonus = 1 + (save.boatLevel - 1) * 0.25;
        const currentDrift = this.regionId === "refuge" ? 4 : 8;
        const thrust = this.anchored ? 0 : moveX * 106 * speedBonus + currentDrift;
        this.boatVx = import_phaser2.default.Math.Linear(this.boatVx, thrust, dt * (this.anchored ? 5 : 2.4));
        this.boatX = import_phaser2.default.Math.Clamp(this.boatX + this.boatVx * dt, 35, this.region.worldWidth - 65);
        if (Math.abs(this.boatVx) > 8) this.facing = Math.sign(this.boatVx);
        if (!this.borderSailLock && !this.anchored) {
          const eastDest = this.getEastboundRegion(save);
          if (eastDest && this.boatX >= this.region.worldWidth - 95 && moveX > 0) {
            this.borderSailLock = true;
            this.deps.ui.showToast(`Setting sail east toward ${REGIONS[eastDest].shortName}...`, 2);
            this.deps.onSailToRegion(eastDest);
            return;
          }
          if (this.regionId !== "refuge" && this.boatX <= 46 && moveX < 0) {
            this.borderSailLock = true;
            this.deps.ui.showToast("Sailing west toward The Floating Refuge...", 2);
            this.deps.onSailToRegion("refuge");
            return;
          }
        }
      } else {
        this.boatVx *= 0.9;
      }
      this.boatSprite.setPosition(Math.round(this.boatX), Math.round(this.boatY));
      this.boatSprite.setAngle(Math.sin(this.timeAcc * 1.8) * 2 + this.boatVx * 0.02);
    }
    updateCarryObjects() {
      for (const co of this.carryObjects) {
        if (co.carried) {
          co.x = this.px;
          co.y = this.py - 32;
          for (const c of this.creatures) {
            if (c.alive && c.def.kind === "reef_stalker" && import_phaser2.default.Math.Distance.Between(co.x, co.y, c.x, c.y) < 82) {
              c.stunTimer = Math.max(c.stunTimer, 0.6);
            }
          }
        }
        const sp = this.carrySprites.get(co.id);
        if (sp) {
          const visible = !co.states || co.states.includes(this.realityState);
          sp.setVisible(visible).setPosition(Math.round(co.x), Math.round(co.y - 8));
          if (co.placed) sp.setTint(11075520);
        }
      }
    }
    updateRefugeNpcs(dt) {
      if (this.regionId !== "refuge") return;
      for (const npc of this.npcSprites) {
        if (npc.patrolSpan <= 0) continue;
        if (import_phaser2.default.Math.Distance.Between(this.px, this.py, npc.x, npc.y) < 56) continue;
        npc.x += npc.dir * 16 * dt;
        if (npc.x > npc.homeX + npc.patrolSpan) npc.dir = -1;
        if (npc.x < npc.homeX - npc.patrolSpan) npc.dir = 1;
        npc.sprite.setPosition(Math.round(npc.x), Math.round(npc.y)).setFlipX(npc.dir < 0);
      }
    }
    updateCreatures(dt) {
      const save = this.deps.getSave();
      const mods = getDifficultyModifiers(save.settings.difficulty, save.settings.simplifiedTiming);
      for (const c of this.creatures) {
        if (!c.alive) continue;
        c.phase += dt * 2.5;
        const activeInState = !c.def.states || c.def.states.includes(this.realityState);
        if (c.sprite) c.sprite.setVisible(activeInState);
        if (!activeInState) continue;
        if (c.stunTimer > 0) {
          c.stunTimer -= dt;
          c.x = import_phaser2.default.Math.Clamp(c.x + c.vx * dt * 0.4, c.def.patrolMinX, c.def.patrolMaxX);
          c.vx *= 0.9;
          if (c.sprite) c.sprite.setPosition(Math.round(c.x), Math.round(c.y)).setTint(10284799);
          continue;
        } else if (c.sprite && c.def.kind !== "shell_sentinel" && c.def.kind !== "echo_eater") {
          c.sprite.clearTint();
        }
        if (c.def.kind === "wanderer" || c.def.kind === "lantern_migration" || c.def.kind === "drift_swarm") {
          const spd = c.def.kind === "wanderer" ? 16 : 36;
          c.x += Math.sign(c.vx || 1) * spd * dt;
          if (c.x < c.def.patrolMinX) c.vx = Math.abs(c.vx || 1);
          if (c.x > c.def.patrolMaxX) c.vx = -Math.abs(c.vx || 1);
        } else if (c.def.kind === "echo_eater") {
          const attracted = this.realityState !== "A" && import_phaser2.default.Math.Distance.Between(this.px, this.py, c.x, c.y) < 260;
          if (attracted) {
            c.x += Math.sign(this.px - c.x) * 62 * dt;
            c.y += Math.sign(this.py - 20 - c.y) * 42 * dt;
          } else {
            c.x += Math.sign(c.vx || 1) * 34 * dt;
            if (c.x < c.def.patrolMinX || c.x > c.def.patrolMaxX) c.vx = -c.vx;
          }
        } else if (c.def.kind === "reef_stalker") {
          const dist = import_phaser2.default.Math.Distance.Between(this.px, this.py - 18, c.x, c.y);
          if (dist < 170 && this.mode === "swim") {
            c.x += Math.sign(this.px - c.x) * 68 * dt;
            c.y += Math.sign(this.py - 18 - c.y) * 48 * dt;
          } else {
            c.x += Math.sign(c.vx || 1) * 40 * dt;
            if (c.x < c.def.patrolMinX || c.x > c.def.patrolMaxX) c.vx = -c.vx;
          }
        } else {
          const dist = Math.abs(this.px - c.x);
          const speed = c.def.isBoss ? 52 : 42;
          if (c.telegraphTimer > 0) {
            c.telegraphTimer -= dt;
            if (c.sprite) c.sprite.setTint(16755302);
            if (c.telegraphTimer <= 0) {
              c.vx = Math.sign(this.px - c.x || 1) * (speed * 2.1);
              c.attackTimer = 2.6 + mods.telegraphBonusSeconds;
            }
          } else if (dist < 185 && Math.abs(this.py - c.y) < 60) {
            c.attackTimer -= dt;
            if (c.attackTimer <= 0) {
              c.telegraphTimer = 0.55 + mods.telegraphBonusSeconds;
            } else {
              c.x = import_phaser2.default.Math.Clamp(c.x + Math.sign(this.px - c.x) * speed * dt, c.def.patrolMinX, c.def.patrolMaxX);
              c.vx = Math.sign(this.px - c.x) * speed;
            }
          } else {
            c.x += Math.sign(c.vx || 1) * (speed * 0.7) * dt;
            if (c.x < c.def.patrolMinX) c.vx = Math.abs(speed);
            if (c.x > c.def.patrolMaxX) c.vx = -Math.abs(speed);
          }
        }
        if (c.sprite) {
          if (c.def.kind === "wanderer") {
            c.sprite.setPosition(Math.round(c.x), Math.round(c.y + Math.sin(c.phase) * 5)).setFlipX(c.vx < 0);
          } else if (c.def.kind === "lantern_migration" || c.def.kind === "drift_swarm") {
            c.sprite.setPosition(Math.round(c.x), Math.round(c.y + Math.sin(c.phase * 1.4) * 7)).setFlipX(c.vx < 0);
          } else {
            c.sprite.setPosition(Math.round(c.x), Math.round(c.y)).setFlipX(c.vx > 0);
          }
        }
        const isHostile = c.def.kind === "reef_stalker" || c.def.kind === "echo_eater" || c.def.kind === "shell_sentinel" || c.def.kind === "forgotten_guardian";
        if (isHostile && this.mode !== "boat" && this.invulnTimer <= 0 && this.dodgeTimer <= 0) {
          const hitDist = c.def.isBoss ? 32 : 24;
          if (import_phaser2.default.Math.Distance.Between(this.px, this.py - 18, c.x, c.y - 16) < hitDist) {
            this.applyPlayerDamage(Math.round(16 * mods.damageMultiplier), Math.sign(this.px - c.x || 1));
          }
        }
      }
    }
    updateKeeperPulse(dt) {
      if (!this.region.bossEncounter?.keeperPulseHazard) return;
      if (this.sealsReleased >= this.region.bossEncounter.sealsRequired) {
        this.keeperPulseRadius = 0;
        return;
      }
      const anchorX = 1220;
      const anchorY = 232;
      this.keeperPulseTimer -= dt;
      if (this.keeperPulseTimer <= 0 && this.keeperPulseRadius === 0) {
        this.keeperPulseRadius = 10;
        this.keeperPulseTimer = 4.4;
        this.deps.audio.playSfx("resonance", 0.15, 0.5);
      }
      if (this.keeperPulseRadius > 0) {
        this.keeperPulseRadius += dt * 165;
        const dist = import_phaser2.default.Math.Distance.Between(this.px, this.py - 16, anchorX, anchorY);
        if (Math.abs(dist - this.keeperPulseRadius) < 10 && this.mode !== "crouch" && this.dodgeTimer <= 0 && this.invulnTimer <= 0 && this.px > 880 && this.px < 1720) {
          const mods = getDifficultyModifiers(this.deps.getSave().settings.difficulty, this.deps.getSave().settings.simplifiedTiming);
          this.applyPlayerDamage(Math.round(14 * mods.damageMultiplier), Math.sign(this.px - anchorX || 1));
        }
        if (this.keeperPulseRadius > 520) {
          this.keeperPulseRadius = 0;
        }
      }
    }
    updateChapter9Finale(dt) {
      if (this.regionId !== "last_shore") return;
      const sealsNeeded = this.region.bossEncounter?.sealsRequired ?? 3;
      if (this.sealsReleased < sealsNeeded) return;
      if (!this.quietFinaleActive && this.px >= 1800) {
        this.quietFinaleActive = true;
        this.deps.ui.setQuietFinaleMode(true);
        this.deps.ui.showInteractPrompt(null);
        this.deps.audio.playMusic("sanctuary");
      }
      if (this.quietFinaleActive && !this.endingTriggered) {
        if (this.px >= 2090) {
          this.quietFinalePauseTimer += dt;
          if (this.quietFinalePauseTimer >= 1.6) {
            this.endingTriggered = true;
            this.deps.onTriggerEndingChoice();
          }
        }
      }
    }
    applyPlayerDamage(amount, knockDir) {
      const save = this.deps.getSave();
      this.hp = Math.max(0, this.hp - amount);
      this.invulnTimer = 1.15;
      this.vx = knockDir * 135;
      this.vy = -115;
      this.deps.audio.playSfx("hurt", 0.08, 0.85);
      if (!save.settings.reducedShake) this.cameras.main.shake(180, 5e-3);
      if (this.hp <= 0) {
        this.hp = this.maxHp;
        this.safePuzzleReset();
        this.deps.ui.showToast("Recovered at region checkpoint.", 2.4);
      }
    }
    updateInteractables(interactJust) {
      let prompt = null;
      let action = null;
      if (this.mode === "boat") {
        const eastDest = this.getEastboundRegion(this.deps.getSave());
        if (eastDest && this.boatX >= this.region.worldWidth - 175) {
          prompt = `[Hold \u2192 / D] Sail East to ${REGIONS[eastDest].shortName}  \u2022  [E] Dock & Disembark`;
        } else if (this.regionId !== "refuge" && this.boatX <= 125) {
          prompt = "[Hold \u2190 / A] Sail West to The Floating Refuge  \u2022  [E] Dock & Disembark";
        } else {
          prompt = "[A / D] Sail  \u2022  [E] Disembark  \u2022  [S] Anchor  \u2022  [M] Sea Chart";
        }
        action = () => {
          this.mode = "ground";
          this.px = this.region.spawnX;
          this.py = this.region.spawnY;
          setTouchGamepadMode("play");
          this.deps.audio.playSfx("step", 0.1, 0.7);
        };
      } else if (import_phaser2.default.Math.Distance.Between(this.px, this.py, this.boatX, this.boatY) < 76) {
        const nextId = this.regionCompleted ? this.region.unlocksRegion : void 0;
        prompt = nextId && nextId !== "vetravati_opening" ? `[E] Board Ferry to Sail East for ${REGIONS[nextId].shortName}` : "[E] Board Ferry Boat";
        action = () => {
          this.mode = "boat";
          setTouchGamepadMode("boat");
          this.deps.audio.playSfx("rope", 0.1, 0.8);
        };
      }
      if (!action && this.mode !== "boat") {
        for (const co of this.carryObjects) {
          if (co.placed) continue;
          if (co.states && !co.states.includes(this.realityState)) continue;
          if (co.carried) {
            if (import_phaser2.default.Math.Distance.Between(this.px, this.py, co.targetX, co.targetY) < 56) {
              prompt = `[E] ${co.targetLabel}`;
              action = () => {
                co.carried = false;
                co.placed = true;
                co.x = co.targetX;
                co.y = co.targetY - 10;
                this.deps.audio.playSfx("chime", 0.05, 0.85);
                const warden = this.creatures.find((c) => c.def.id === "ab_boss_warden");
                if (warden && warden.alive) {
                  warden.stunTimer = 6;
                  warden.hp = Math.max(2, Math.floor(warden.hp / 2));
                }
                this.deps.ui.showToast("Relay Core energized \u2014 Archive Warden weakened!", 3.2);
              };
            } else {
              prompt = "[E] Set Down Relay Core";
              action = () => {
                co.carried = false;
                co.x = this.px;
                co.y = this.py;
              };
            }
            break;
          } else if (import_phaser2.default.Math.Distance.Between(this.px, this.py, co.x, co.y) < 46) {
            prompt = `[E] ${co.label}`;
            action = () => {
              co.carried = true;
              this.deps.audio.playSfx("rope", 0.08, 0.75);
            };
            break;
          }
        }
      }
      if (!action) {
        for (const g of this.region.waterGates) {
          if (this.activatedGates.has(g.id)) continue;
          if (g.states && !g.states.includes(this.realityState)) continue;
          if (import_phaser2.default.Math.Distance.Between(this.px, this.py, g.x, g.y) < 52) {
            prompt = `[E] ${g.label}`;
            action = () => {
              this.activatedGates.add(g.id);
              this.gateWaterOverride = g.newWaterY;
              this.deps.audio.playSfx("gate", 0.05, 0.9);
              this.deps.ui.showToast("Linked water basin shifted across realities!", 2.8);
            };
            break;
          }
        }
      }
      if (!action) {
        for (const node of this.region.nodes) {
          if (this.completedNodes.has(node.id) && node.kind !== "leaf") continue;
          if (node.states && !node.states.includes(this.realityState)) continue;
          if (import_phaser2.default.Math.Distance.Between(this.px, this.py, node.x, node.y) < 54) {
            if (node.kind === "leaf" && this.region.bossEncounter && this.sealsReleased < this.region.bossEncounter.sealsRequired) {
              prompt = `Release all ${this.region.bossEncounter.sealsRequired} Preservation Seals first (${this.sealsReleased}/${this.region.bossEncounter.sealsRequired})`;
            } else if (node.kind !== "leaf") {
              prompt = `[E] ${node.label}`;
              action = () => this.activateObjectiveNode(node);
            }
            break;
          }
        }
      }
      if (!action) {
        for (const a of this.region.anchors) {
          if (import_phaser2.default.Math.Distance.Between(this.px, this.py, a.x, a.y) < 48) {
            prompt = `[E / Q] Shift Resonance (${a.label})  \u2022  Hold [V] Preview`;
            action = () => this.tryShiftReality();
            break;
          }
        }
      }
      if (!action && this.mode !== "boat") {
        for (const npc of this.npcSprites) {
          if (import_phaser2.default.Math.Distance.Between(this.px, this.py, npc.x, npc.y) < 48) {
            prompt = `[E] Speak to ${npc.name}`;
            action = () => this.startDialogue(npc.dialogue);
            break;
          }
        }
      }
      if (!prompt && this.mode !== "boat") {
        const nearbyHostile = this.creatures.find(
          (c) => c.alive && (!c.def.states || c.def.states.includes(this.realityState)) && (c.def.kind === "reef_stalker" || c.def.kind === "echo_eater" || c.def.kind === "shell_sentinel" || c.def.kind === "forgotten_guardian") && import_phaser2.default.Math.Distance.Between(this.px, this.py - 18, c.x, c.y - 14) < 185
        );
        if (nearbyHostile) {
          prompt = "Threat Nearby \u2014 [Left-Click / J] Spear \u2022 [Shift+Click / K] Heavy \u2022 [Right-Click / L] Dodge \u2022 [F] Flare";
        }
      }
      this.deps.ui.showInteractPrompt(prompt);
      if (interactJust && action) action();
    }
    getEastboundRegion(save) {
      if (this.regionId === "refuge") {
        const nextUnfinished = WORLD_CHART_ORDER.find(
          (id) => id !== "refuge" && save.unlockedRegions.includes(id) && !save.completedRegions.includes(id)
        );
        if (nextUnfinished && nextUnfinished !== "refuge") return nextUnfinished;
        const furthestUnlocked = [...WORLD_CHART_ORDER].reverse().find(
          (id) => id !== "refuge" && save.unlockedRegions.includes(id)
        );
        return furthestUnlocked && furthestUnlocked !== "refuge" ? furthestUnlocked : null;
      }
      if (this.regionCompleted && this.region.unlocksRegion && this.region.unlocksRegion !== "vetravati_opening" && save.unlockedRegions.includes(this.region.unlocksRegion)) {
        return this.region.unlocksRegion;
      }
      return null;
    }
    activateObjectiveNode(node) {
      const save = this.deps.getSave();
      this.completedNodes.add(node.id);
      this.nodeSprites.get(node.id)?.setVisible(false);
      this.deps.audio.playSfx("chime", 0.04, 0.85);
      if (node.rewardMaterials) {
        save.materials.timber += node.rewardMaterials.timber ?? 0;
        save.materials.fibre += node.rewardMaterials.fibre ?? 0;
        save.materials.metal += node.rewardMaterials.metal ?? 0;
        save.materials.resin += node.rewardMaterials.resin ?? 0;
      }
      if (node.unlockJournal && !save.journalIds.includes(node.unlockJournal)) {
        save.journalIds.push(node.unlockJournal);
      }
      if (node.kind === "equipment" && this.regionId === "drowned_capital") {
        if (!save.equipment.includes("survey_instrument")) {
          save.equipment.push("survey_instrument");
        }
        this.deps.ui.showToast("Survey Instrument Acquired! Press [Q] to shift Resonance.", 3.2);
      } else if (node.kind === "instrument") {
        save.potterInstrumentFound = true;
        save.sideQuests.potter_instrument = "active";
        this.deps.ui.showToast("Found Kashi\u2019s Family Tanpura! Return to the Refuge.", 3.2);
      } else if (node.kind === "nav_mark" && node.navMarkId) {
        if (!save.navMarksFound.includes(node.navMarkId)) {
          save.navMarksFound.push(node.navMarkId);
        }
        if (save.navMarksFound.length >= 3) {
          save.sideQuests.ketu_nav_marks = "completed";
        }
        this.deps.ui.showToast(`Navigation Mark Found (${save.navMarksFound.length}/3)!`, 3);
      } else if (node.kind === "stabilize") {
        save.saltArchiveStabilized = true;
        this.deps.ui.showToast("Chapter IV Archive Stabilized \u2014 check downstream!", 3);
      } else if (node.kind === "ferry_rescue") {
        save.saltFerryFreed = true;
        save.sideQuests.ketu_family = "completed";
        if (!save.rescuedSurvivors.includes("Salt Ferry Families")) {
          save.rescuedSurvivors.push("Salt Ferry Families");
        }
        this.deps.ui.showToast("Salt Ferry Freed! Nila & Ferry Families join the Refuge.", 3.6);
      } else if (node.kind === "sanctuary") {
        save.sanctuaryRestored = true;
        this.deps.ui.showToast("Salt Kingdom Sanctuary restored \u2014 it may now endure beyond the release.", 3.6);
      } else if (node.kind === "seal") {
        this.sealsReleased += 1;
        this.deps.audio.playSfx("resonance", 0.04, 0.9);
        this.deps.ui.showToast(
          `Preservation Seal Released (${this.sealsReleased}/${this.region.bossEncounter?.sealsRequired ?? 1})`,
          2.6
        );
        if (this.region.bossEncounter && this.sealsReleased >= this.region.bossEncounter.sealsRequired) {
          const boss = this.creatures.find((c) => c.def.id === this.region.bossEncounter?.creatureId);
          if (boss && boss.alive) {
            boss.alive = false;
            boss.sprite?.setVisible(false);
            this.deps.ui.showToast(`${this.region.bossEncounter.name} stands down peacefully!`, 3.4);
          }
        }
      }
      const hasDialogue = Boolean(node.dialogue && node.dialogue.length > 0);
      this.checkRegionCompletion(hasDialogue);
      this.deps.onSaveProgress(save);
      this.deps.ui.setLocationAndObjective(this.region.name, this.getRegionObjective());
      if (hasDialogue && node.dialogue) {
        this.startDialogue(node.dialogue);
      }
    }
    getEasternMoorX() {
      const maxRightPlatformX = this.region.platforms.filter((p) => p.w < this.region.worldWidth - 20).reduce((mx, p) => Math.max(mx, p.x + p.w), 240);
      return import_phaser2.default.Math.Clamp(maxRightPlatformX + 58, 220, this.region.worldWidth - 110);
    }
    revealNextHorizon() {
      const nextId = this.region.unlocksRegion;
      if (!nextId || nextId === "vetravati_opening") return;
      this.pendingNextHorizon = false;
      const eastX = this.getEasternMoorX();
      if (this.boatX < eastX - 40) {
        this.boatX = eastX;
        this.boatSprite.setPosition(Math.round(this.boatX), Math.round(this.boatY));
        this.spawnSpark(this.boatX, this.boatY - 12, 16769180, 12);
      }
      this.deps.ui.showNextHorizonPrompt(nextId);
    }
    checkRegionCompletion(deferPrompt = false) {
      if (this.regionId === "refuge" || this.regionCompleted) return;
      const requiredNodes = this.region.nodes.filter(
        (n) => n.kind !== "sanctuary" && n.kind !== "leaf" && n.kind !== "nav_mark" && n.kind !== "instrument"
      );
      const allNodesDone = requiredNodes.every((n) => this.completedNodes.has(n.id));
      const bossDefeated = !this.region.bossEncounter || this.sealsReleased >= this.region.bossEncounter.sealsRequired || !this.creatures.find((c) => c.def.id === this.region.bossEncounter?.creatureId)?.alive;
      if (!allNodesDone || !bossDefeated) return;
      this.regionCompleted = true;
      const save = this.deps.getSave();
      if (!save.completedRegions.includes(this.regionId)) save.completedRegions.push(this.regionId);
      if (this.region.unlocksRegion && !save.unlockedRegions.includes(this.region.unlocksRegion)) {
        save.unlockedRegions.push(this.region.unlocksRegion);
      }
      if (this.region.unlocksEquipment && !save.equipment.includes(this.region.unlocksEquipment)) {
        save.equipment.push(this.region.unlocksEquipment);
      }
      if (this.region.rescuesSurvivor && !save.rescuedSurvivors.includes(this.region.rescuesSurvivor)) {
        save.rescuedSurvivors.push(this.region.rescuesSurvivor);
      }
      if (this.region.completionJournalId && !save.journalIds.includes(this.region.completionJournalId)) {
        save.journalIds.push(this.region.completionJournalId);
      }
      this.deps.onSaveProgress(save);
      if (this.regionId === "last_shore") {
        this.deps.ui.showToast("The Last Anchor is silent. Walk calmly east to the quiet horizon.", 4.5);
      } else if (this.region.unlocksRegion && this.region.unlocksRegion !== "vetravati_opening") {
        const nextName = REGIONS[this.region.unlocksRegion].shortName;
        this.deps.ui.showToast(`Horizon Charted! Set sail for ${nextName} [Enter] or board your ferry to the east.`, 4.2);
        if (deferPrompt || this.dialogueActive) {
          this.pendingNextHorizon = true;
        } else {
          this.revealNextHorizon();
        }
      }
    }
    getRegionObjective() {
      if (this.regionId === "refuge") {
        return `Communities aboard: ${this.deps.getSave().rescuedSurvivors.join(", ")} \u2022 Board ferry [E] & sail east, or Chart [M]`;
      }
      if (this.region.bossEncounter && this.sealsReleased < this.region.bossEncounter.sealsRequired) {
        return `${this.region.bossEncounter.name}: ${this.region.bossEncounter.subtitle} (${this.sealsReleased}/${this.region.bossEncounter.sealsRequired})`;
      }
      if (this.regionId === "last_shore") {
        return "Walk calmly east toward the radiant Banyan Leaf at the horizon";
      }
      if (this.regionCompleted && this.region.unlocksRegion && this.region.unlocksRegion !== "vetravati_opening") {
        return `Horizon charted \u2014 Set Sail for ${REGIONS[this.region.unlocksRegion].shortName} [Enter], or board your ferry east`;
      }
      if (this.regionCompleted) {
        return "Horizon charted \u2014 board your ferry [E] and sail east toward the next sea";
      }
      return this.region.subtitle;
    }
    updateCamera(dt) {
      const cam = this.cameras.main;
      const targetX = (this.mode === "boat" ? this.boatX : this.px) + this.facing * 44 - 320;
      const targetY = this.mode === "boat" ? this.boatY - 190 : this.py - 200;
      cam.scrollX = import_phaser2.default.Math.Clamp(import_phaser2.default.Math.Linear(cam.scrollX, targetX, dt * 4.8), 0, Math.max(0, this.region.worldWidth - 640));
      cam.scrollY = import_phaser2.default.Math.Clamp(import_phaser2.default.Math.Linear(cam.scrollY, targetY, dt * 4.8), 0, Math.max(0, this.region.worldHeight - 360));
      if (this.bgSkyTile) {
        this.bgSkyTile.tilePositionX = cam.scrollX * 0.14;
        this.bgTile.tilePositionX = cam.scrollX * 0.36;
      } else {
        this.bgTile.tilePositionX = cam.scrollX * 0.25;
      }
    }
    updateParticles(dt) {
      if (this.resonanceWaveRadius > 0) {
        this.resonanceWaveRadius += dt * 420;
        if (this.resonanceWaveRadius > 420) this.resonanceWaveRadius = 0;
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt * 1.6;
        if (p.life <= 0) this.particles.splice(i, 1);
      }
      for (const wp of this.weatherParticles) {
        wp.phase += dt * 1.6;
        if (this.region.weather === "rain") {
          wp.y += wp.speed * 7 * dt;
          wp.x -= wp.speed * 2 * dt;
          if (wp.y > 360) {
            wp.y = -6;
            wp.x = Math.random() * 680;
          }
        } else {
          wp.x += Math.cos(wp.phase) * wp.speed * 0.4 * dt;
          wp.y -= wp.speed * 0.25 * dt;
          if (wp.y < 10) wp.y = 350;
        }
      }
    }
    spawnSpark(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        this.particles.push({
          x,
          y,
          vx: (Math.random() - 0.5) * 110,
          vy: (Math.random() - 0.5) * 110,
          life: 0.7,
          color,
          size: 2
        });
      }
    }
    renderOverlays() {
      const cam = this.cameras.main;
      const save = this.deps.getSave();
      const hasVane = save.equipment.includes("current_vane");
      this.previewGraphics.clear();
      const nextState = getNextRealityState(this.realityState, this.region.allowStateC);
      for (const p of this.platforms) {
        const activeNow = !p.def.states || p.def.states.includes(this.realityState);
        const activeNext = !p.def.states || p.def.states.includes(nextState);
        if (!activeNow && activeNext && this.previewActive) {
          const color = nextState === "C" ? 13079295 : 16765565;
          this.previewGraphics.lineStyle(1.5, color, 0.85);
          this.previewGraphics.strokeRect(p.def.x, p.def.y, p.def.w, p.def.h);
          this.previewGraphics.fillStyle(color, 0.16);
          this.previewGraphics.fillRect(p.def.x, p.def.y, p.def.w, p.def.h);
        }
      }
      this.nodeGraphics.clear();
      for (const ap of this.region.airPockets) {
        this.nodeGraphics.lineStyle(1.5, 10286335, 0.65);
        this.nodeGraphics.strokeCircle(ap.x, ap.y, ap.radius);
        this.nodeGraphics.fillStyle(10286335, 0.14);
        this.nodeGraphics.fillCircle(ap.x, ap.y, ap.radius - 2);
        const by = ap.y + this.timeAcc * 18 % ap.radius - ap.radius * 0.5;
        this.nodeGraphics.fillStyle(15269119, 0.85);
        this.nodeGraphics.fillCircle(ap.x - 4, by, 2);
        this.nodeGraphics.fillCircle(ap.x + 5, by - 4, 1.5);
      }
      for (const co of this.carryObjects) {
        if (co.states && !co.states.includes(this.realityState)) continue;
        this.nodeGraphics.lineStyle(1.5, co.placed ? 10348712 : 16765565, 0.85);
        this.nodeGraphics.strokeRect(co.targetX - 8, co.targetY - 14, 16, 14);
      }
      if (this.regionId === "salt_kingdom" && !save.saltFerryFreed) {
        this.nodeGraphics.fillStyle(14207220, 0.42);
        this.nodeGraphics.fillRect(1368, 250, 18, 178);
        this.nodeGraphics.lineStyle(1.5, 15919871, 0.85);
        this.nodeGraphics.strokeRect(1368, 250, 18, 178);
      }
      for (const node of this.region.nodes) {
        if (this.completedNodes.has(node.id) && node.kind !== "leaf") continue;
        if (node.states && !node.states.includes(this.realityState)) continue;
        const pulse = 0.65 + 0.35 * Math.sin(this.timeAcc * 4);
        const col = node.kind === "sanctuary" ? 13805823 : node.kind === "leaf" ? 16769674 : node.kind === "nav_mark" || node.kind === "instrument" ? 16762478 : 8319208;
        this.nodeGraphics.fillStyle(col, 0.18 * pulse);
        this.nodeGraphics.fillCircle(node.x, node.y - 14, 15);
      }
      if (this.leafSprite) {
        const leafY = (this.region.nodes.find((n) => n.kind === "leaf")?.y ?? 268) - 42 + Math.sin(this.timeAcc * 1.8) * 4;
        this.leafSprite.y = leafY;
        if (this.leafRadianceSprite) {
          this.leafRadianceSprite.y = leafY - 4;
          this.leafRadianceSprite.setAlpha(this.quietFinaleActive ? 0.95 : 0.25);
        }
      }
      this.waterGraphics.clear();
      const x1 = cam.scrollX - 16;
      const x2 = cam.scrollX + 656;
      drawEnhancedWater(
        this.waterGraphics,
        x1,
        x2,
        this.currentWaterY,
        this.region.worldHeight,
        this.region.waterColor,
        this.region.crestColor,
        this.timeAcc * 2.4,
        2.5,
        this.region.crestColor
      );
      for (const cur of this.region.currents) {
        if (cur.states && !cur.states.includes(this.realityState)) continue;
        this.waterGraphics.lineStyle(1.5, hasVane ? 16765565 : 10285304, hasVane ? 0.8 : 0.4);
        for (let i = 0; i < 6; i++) {
          const frac = (this.timeAcc * (Math.abs(cur.vx) * 0.015) + i / 6) % 1;
          const sx = cur.vx >= 0 ? cur.x + frac * cur.w : cur.x + (1 - frac) * cur.w;
          const sy = cur.y + 18 + i % 3 * (cur.h * 0.28);
          this.waterGraphics.beginPath();
          this.waterGraphics.moveTo(sx, sy);
          this.waterGraphics.lineTo(sx + Math.sign(cur.vx) * 14, sy);
          this.waterGraphics.strokePath();
        }
      }
      this.fxGraphics.clear();
      if (this.mode === "swing") {
        const c = this.region.climbables.find((cl) => cl.id === this.activeClimbId);
        if (c) {
          this.fxGraphics.lineStyle(2, 14201462, 1);
          this.fxGraphics.beginPath();
          this.fxGraphics.moveTo(c.x, c.topY);
          this.fxGraphics.lineTo(this.px, this.py - 22);
          this.fxGraphics.strokePath();
        }
      }
      for (const c of this.creatures) {
        if (!c.alive) continue;
        if (c.def.states && !c.def.states.includes(this.realityState)) continue;
        const isHostile = c.def.kind === "reef_stalker" || c.def.kind === "echo_eater" || c.def.kind === "shell_sentinel" || c.def.kind === "forgotten_guardian";
        if (isHostile && (c.hp < c.maxHp || c.def.isBoss || c.telegraphTimer > 0)) {
          const pipCount = Math.min(8, Math.max(1, c.maxHp));
          const pipW = 4;
          const barW = pipCount * (pipW + 1) - 1;
          const bx = Math.round(c.x - barW / 2);
          const by = Math.round(c.y - 42);
          this.fxGraphics.fillStyle(1052184, 0.85);
          this.fxGraphics.fillRect(bx - 2, by - 2, barW + 4, 6);
          const filled = Math.ceil(c.hp / Math.max(1, c.maxHp) * pipCount);
          for (let i = 0; i < pipCount; i++) {
            this.fxGraphics.fillStyle(i < filled ? 15231064 : 4535612, 1);
            this.fxGraphics.fillRect(bx + i * (pipW + 1), by, pipW, 2);
          }
        }
        if (c.telegraphTimer > 0) {
          this.fxGraphics.lineStyle(2, 16750676, 0.85);
          this.fxGraphics.strokeCircle(c.x, c.y - 18, 26);
          this.fxGraphics.fillStyle(16768890, 0.95);
          this.fxGraphics.fillRect(Math.round(c.x) - 1, Math.round(c.y) - 58, 3, 7);
          this.fxGraphics.fillRect(Math.round(c.x) - 1, Math.round(c.y) - 49, 3, 2);
        }
      }
      if (this.keeperPulseRadius > 0) {
        this.fxGraphics.lineStyle(2.5, 15250687, 0.85);
        this.fxGraphics.strokeCircle(1220, 232, this.keeperPulseRadius);
      }
      if (this.dodgeTimer > 0) {
        this.fxGraphics.lineStyle(2, 9299182, 0.75);
        this.fxGraphics.strokeCircle(this.px, this.py - 18, 18);
      }
      if (this.resonanceWaveRadius > 0 && !save.settings.reducedFlash) {
        const col = this.realityState === "C" ? 13079295 : this.realityState === "B" ? 16765565 : 8378591;
        this.fxGraphics.lineStyle(2.5, col, Math.max(0, 1 - this.resonanceWaveRadius / 420));
        this.fxGraphics.strokeCircle(this.resonanceWaveX, this.resonanceWaveY, this.resonanceWaveRadius);
      }
      for (const p of this.particles) {
        this.fxGraphics.fillStyle(p.color, Math.max(0, p.life));
        this.fxGraphics.fillRect(p.x, p.y, p.size, p.size);
      }
      this.lightGraphics.clear();
      if (this.realityState === "B") {
        this.lightGraphics.fillStyle(14261060, 0.08);
        this.lightGraphics.fillRect(0, 0, 640, 360);
      } else if (this.realityState === "C") {
        this.lightGraphics.fillStyle(8147640, 0.11);
        this.lightGraphics.fillRect(0, 0, 640, 360);
      }
      if (this.quietFinaleActive) {
        this.lightGraphics.fillStyle(16769190, 0.1);
        this.lightGraphics.fillRect(0, 0, 640, 360);
      }
      const moteCol = this.region.weather === "abyss" ? 7533291 : this.region.weather === "cosmic" ? 16770730 : 15135452;
      this.lightGraphics.fillStyle(moteCol, 0.35);
      for (const wp of this.weatherParticles) {
        this.lightGraphics.fillRect(wp.x, wp.y, 1.5, 1.5);
      }
      const pxScr = this.px - cam.scrollX;
      const pyScr = this.py - 18 - cam.scrollY;
      if (this.region.weather === "abyss" || this.flareTimer > 0) {
        const radius = this.flareTimer > 0 ? 115 + (save.lanternLevel - 1) * 35 : 62 + (save.lanternLevel - 1) * 18;
        const glowAlpha = this.flareTimer > 0 ? 0.28 : 0.16;
        this.lightGraphics.fillStyle(16769180, glowAlpha);
        this.lightGraphics.fillCircle(pxScr, pyScr, radius);
      }
    }
    updateWindowHandle() {
      const save = this.deps.getSave();
      const tide = getTideState(this.timeAcc, this.region.tidalAmplitude);
      if (window.game) {
        window.game.state = {
          screen: this.isPaused ? "paused" : this.endingTriggered ? "ending" : "playing",
          score: save.completedRegions.length * 250 + save.rescuedSurvivors.length * 100,
          lives: 3,
          hp: this.hp,
          maxHp: this.maxHp,
          region: this.regionId,
          realityState: this.realityState,
          tidePhase: tide.phase,
          resonanceCharge: Math.round(this.resonanceCharge),
          phase: save.phase,
          playerMode: this.mode,
          player: {
            x: Math.round(this.px),
            y: Math.round(this.py),
            vx: Math.round(this.vx),
            vy: Math.round(this.vy),
            breath: Math.round(this.breath * 100) / 100
          },
          waterLevel: Math.round(this.currentWaterY),
          tasksCompleted: save.completedRegions.length
        };
      }
    }
  };
  function moveAbs(n) {
    return n < 0 ? -n : n;
  }

  // src/scenes/OceanVoyageScene.ts
  var import_phaser3 = __toESM(require_phaser_global_shim());
  var OceanVoyageScene = class extends import_phaser3.default.Scene {
    constructor() {
      super({ key: "OceanVoyageScene" });
      __publicField(this, "deps");
      __publicField(this, "targetRegion", "drowned_capital");
      __publicField(this, "skyTile");
      __publicField(this, "waterGraphics");
      __publicField(this, "fxGraphics");
      __publicField(this, "lightGraphics");
      __publicField(this, "boatSprite");
      __publicField(this, "ilaSprite");
      __publicField(this, "wandererSprite");
      __publicField(this, "jellies", []);
      __publicField(this, "salvageCrates", []);
      __publicField(this, "buoySprite");
      __publicField(this, "spireLandmarkX", 680);
      __publicField(this, "spireSurveyed", false);
      __publicField(this, "boatX", 110);
      __publicField(this, "boatY", 238);
      __publicField(this, "boatVx", 0);
      __publicField(this, "anchored", false);
      __publicField(this, "facing", 1);
      __publicField(this, "timeAcc", 0);
      __publicField(this, "arrived", false);
      __publicField(this, "isPaused", false);
      __publicField(this, "droplets", []);
      __publicField(this, "inputTracker", new InputTracker());
    }
    configure(deps) {
      this.deps = deps;
    }
    setDestination(regionId) {
      this.targetRegion = regionId;
    }
    setPaused(paused) {
      this.isPaused = paused;
      this.deps.ui.showPauseModal(paused, "Paused");
      this.deps.onScreenChange(paused ? "paused" : "playing");
      setTouchGamepadMode(paused ? "menu" : "boat");
    }
    init(data) {
      if (data?.regionId && REGIONS[data.regionId]) {
        this.targetRegion = data.regionId;
      }
      this.boatX = 110;
      this.boatY = 238;
      this.boatVx = 32;
      this.anchored = false;
      this.facing = 1;
      this.timeAcc = 0;
      this.arrived = false;
      this.isPaused = false;
      this.spireSurveyed = false;
      this.droplets = [];
      this.jellies = [];
      this.salvageCrates = [];
    }
    create() {
      const dest = REGIONS[this.targetRegion];
      const save = this.deps.getSave();
      ensurePixelArtTextures(this);
      this.inputTracker.clearTransient();
      this.cameras.main.setBounds(0, 0, 1400, 360);
      this.cameras.main.setBackgroundColor("#0e1c28");
      this.cameras.main.roundPixels = true;
      const skyKey = dest.bgKey === "bg_mid" ? "bg_sky" : dest.bgKey;
      this.skyTile = this.add.tileSprite(0, 0, 640, 360, skyKey).setOrigin(0, 0).setScrollFactor(0).setDepth(0);
      this.skyTile.setTileScale(0.35, 0.35);
      this.skyTile.setTint(dest.paletteTint);
      const landmarkG = this.add.graphics().setDepth(2);
      landmarkG.fillStyle(1977398, 0.55);
      landmarkG.fillRect(this.spireLandmarkX - 18, 138, 36, 130);
      landmarkG.fillTriangle(
        this.spireLandmarkX - 24,
        138,
        this.spireLandmarkX,
        102,
        this.spireLandmarkX + 24,
        138
      );
      this.wandererSprite = this.add.sprite(480, 302, "px_wanderer").setOrigin(0.5, 0.5).setScale(1.1).setAlpha(0.72).setDepth(5);
      for (let i = 0; i < 6; i++) {
        const sp = this.add.sprite(260 + i * 165, 278 + i % 3 * 18, "px_lantern_jelly").setOrigin(0.5, 0.5).setScale(0.85).setAlpha(0.85).setDepth(6);
        this.jellies.push({ sprite: sp, baseY: sp.y, phase: i * 0.9 });
      }
      const crateDefs = [
        { x: 430, reward: "timber" },
        { x: 890, reward: "resin" }
      ];
      for (const cd of crateDefs) {
        const sp = this.add.sprite(cd.x, 240, "px_salvage_crate").setOrigin(0.5, 0.65).setDepth(8);
        this.salvageCrates.push({ x: cd.x, collected: false, sprite: sp, reward: cd.reward });
      }
      this.buoySprite = this.add.sprite(1220, 232, "px_nav_mark").setOrigin(0.5, 0.7).setScale(1.25).setDepth(8);
      this.boatSprite = this.add.sprite(this.boatX, this.boatY, "ferry_boat").setOrigin(0.5, 0.78).setScale(0.28).setDepth(10);
      if (save.boatLevel > 1) this.boatSprite.setTint(16772562);
      this.ilaSprite = this.add.sprite(this.boatX - 4, this.boatY - 8, "ila_idle").setOrigin(0.5, 1).setScale(0.135).setDepth(9.5);
      this.waterGraphics = this.add.graphics().setDepth(11);
      this.fxGraphics = this.add.graphics().setDepth(12);
      this.lightGraphics = this.add.graphics().setScrollFactor(0).setDepth(13);
      this.deps.audio.unlock();
      this.deps.audio.setSubmerged(false);
      this.deps.audio.playMusic("ocean");
      this.deps.ui.showTitleScreen(false);
      this.deps.ui.showInteractPrompt(null);
      this.deps.ui.setRegionMode(false);
      this.deps.ui.setLocationAndObjective(
        `Open Sea \u2014 Sailing to ${dest.name}`,
        "Steer east [D / Right] across the sea \u2022 Collect floating salvage [E] \u2022 Dock at the eastern beacon"
      );
      this.deps.ui.showToast(`Setting Sail for ${dest.name}`, 3);
      this.deps.onScreenChange("playing");
      setTouchGamepadMode("boat");
    }
    update(_time, delta) {
      if (this.isPaused || this.arrived || !this.scene.isActive()) return;
      const dt = Math.min(0.05, delta / 1e3);
      this.timeAcc += dt;
      const save = this.deps.getSave();
      save.playTimeSeconds += dt;
      const input = this.inputTracker.poll(save.settings);
      if (input.pauseJust) {
        this.setPaused(true);
        return;
      }
      if (input.anchorJust) {
        this.anchored = !this.anchored;
        this.deps.audio.playSfx("rope", 0.1, 0.7);
        this.deps.ui.showToast(this.anchored ? "Anchor dropped" : "Anchor weighed", 1.4);
      }
      const speedBonus = 1 + (save.boatLevel - 1) * 0.24;
      const sprintMult = input.sprint ? 1.35 : 1;
      const targetVx = this.anchored ? 0 : (input.moveX * 130 + 18) * speedBonus * sprintMult;
      this.boatVx = import_phaser3.default.Math.Linear(this.boatVx, targetVx, dt * 2.5);
      this.boatX = import_phaser3.default.Math.Clamp(this.boatX + this.boatVx * dt, 45, 1280);
      if (Math.abs(input.moveX) > 0) this.facing = input.moveX;
      const waveY = 238 + Math.sin(this.timeAcc * 2.2 + this.boatX * 0.02) * 3;
      this.boatY = waveY;
      this.boatSprite.setPosition(Math.round(this.boatX), Math.round(this.boatY));
      this.boatSprite.setAngle(Math.sin(this.timeAcc * 2) * 2.4 + this.boatVx * 0.025);
      this.ilaSprite.setPosition(Math.round(this.boatX - 4), Math.round(this.boatY - 8));
      this.ilaSprite.setFlipX(this.facing < 0);
      this.ilaSprite.setAngle(this.boatSprite.angle);
      if (Math.abs(this.boatVx) > 18 && Math.random() < 0.4) {
        this.droplets.push({
          x: this.boatX - Math.sign(this.boatVx) * 38,
          y: this.boatY + 2,
          vx: -this.boatVx * 0.25,
          vy: -12 - Math.random() * 14,
          life: 0.7,
          color: 14677754,
          size: 2
        });
      }
      this.wandererSprite.x += 18 * dt;
      this.wandererSprite.y = 302 + Math.sin(this.timeAcc * 1.1) * 6;
      if (this.wandererSprite.x > 1480) this.wandererSprite.x = -100;
      for (const j of this.jellies) {
        j.phase += dt * 2.2;
        j.sprite.y = j.baseY + Math.sin(j.phase) * 7;
      }
      for (const c of this.salvageCrates) {
        if (!c.collected) {
          c.sprite.y = 238 + Math.sin(this.timeAcc * 2.4 + c.x * 0.03) * 3;
        }
      }
      this.buoySprite.y = 234 + Math.sin(this.timeAcc * 2.1) * 3;
      let prompt = null;
      let action = null;
      if (this.boatX >= 1150) {
        prompt = `[E] Dock at ${REGIONS[this.targetRegion].name}`;
        action = () => this.arrive();
      } else {
        for (const c of this.salvageCrates) {
          if (!c.collected && Math.abs(this.boatX - c.x) < 62) {
            prompt = `[E] Net Floating Salvage (${c.reward.toUpperCase()})`;
            action = () => {
              c.collected = true;
              c.sprite.setVisible(false);
              save.materials[c.reward] += 1;
              this.deps.onSaveProgress(save);
              this.deps.audio.playSfx("chime", 0.08, 0.7);
              this.deps.ui.showToast(`Recovered +1 ${c.reward}!`, 2);
            };
            break;
          }
        }
        if (!action && !this.spireSurveyed && Math.abs(this.boatX - this.spireLandmarkX) < 68) {
          prompt = "[E] Survey Sunken Spire Landmark";
          action = () => {
            this.spireSurveyed = true;
            save.materials.fibre += 1;
            this.deps.onSaveProgress(save);
            this.deps.audio.playSfx("chime", 0.04, 0.65);
            this.deps.ui.showToast("Sunken Spire logged \u2014 carved water-marks match Vetravati (+1 Fibre)", 3.2);
          };
        }
      }
      this.deps.ui.showInteractPrompt(prompt);
      if (input.interactJust && action) action();
      if (this.arrived || !this.scene.isActive()) return;
      if (this.boatX >= 1235) {
        this.arrive();
        return;
      }
      const cam = this.cameras.main;
      const targetCamX = import_phaser3.default.Math.Clamp(this.boatX + 95 - 320, 0, 1400 - 640);
      cam.scrollX = import_phaser3.default.Math.Linear(cam.scrollX, targetCamX, dt * 4.5);
      this.skyTile.tilePositionX = cam.scrollX * 0.22;
      this.waterGraphics.clear();
      const dest = REGIONS[this.targetRegion];
      drawEnhancedWater(
        this.waterGraphics,
        cam.scrollX - 16,
        cam.scrollX + 656,
        238,
        360,
        dest.waterColor,
        dest.crestColor,
        this.timeAcc * 2.5,
        3,
        16770232
      );
      this.fxGraphics.clear();
      for (let i = this.droplets.length - 1; i >= 0; i--) {
        const d = this.droplets[i];
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.life -= dt * 1.5;
        if (d.life <= 0) {
          this.droplets.splice(i, 1);
        } else {
          this.fxGraphics.fillStyle(d.color, Math.max(0, d.life));
          this.fxGraphics.fillRect(d.x, d.y, d.size, d.size);
        }
      }
      this.lightGraphics.clear();
      const lx = this.boatX + 36 - cam.scrollX;
      const ly = this.boatY - 14;
      this.lightGraphics.fillStyle(16760427, 0.2);
      this.lightGraphics.fillCircle(lx, ly, 28 + (save.lanternLevel - 1) * 10);
      this.deps.ui.updateHudMeters(dt, 1, false, 1, false);
    }
    arrive() {
      if (this.arrived) return;
      this.arrived = true;
      this.deps.ui.showInteractPrompt(null);
      this.deps.audio.playSfx("rope", 0.05, 0.75);
      this.deps.onArriveRegion(this.targetRegion);
    }
  };

  // src/main.ts
  async function boot() {
    if (document.fonts?.ready) {
      await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 400))]);
    }
    let currentSave = structuredClone(DEFAULT_SAVE);
    const audio = new AudioManager(currentSave.settings);
    const vetravatiScene = new VetravatiScene();
    const regionScene = new RegionScene();
    const oceanVoyageScene = new OceanVoyageScene();
    let activeSceneKey = "VetravatiScene";
    let game;
    let vetravatiCreated = false;
    let pendingPreviewRegion = null;
    const travelToRegion = (regionId) => {
      audio.unlock();
      currentSave.currentRegion = regionId;
      if (!currentSave.unlockedRegions.includes(regionId)) {
        currentSave.unlockedRegions.push(regionId);
      }
      persistSaveData(currentSave);
      activeSceneKey = "RegionScene";
      ui.showTitleScreen(false);
      ui.showInteractPrompt(null);
      regionScene.setTargetRegion(regionId);
      if (game.scene.isActive("VetravatiScene")) game.scene.stop("VetravatiScene");
      if (game.scene.isActive("OceanVoyageScene")) game.scene.stop("OceanVoyageScene");
      if (game.scene.isActive("RegionScene")) {
        regionScene.scene.restart({ regionId });
      } else {
        game.scene.start("RegionScene", { regionId });
      }
    };
    const sailToRegion = (regionId) => {
      audio.unlock();
      activeSceneKey = "OceanVoyageScene";
      ui.showTitleScreen(false);
      ui.showInteractPrompt(null);
      oceanVoyageScene.setDestination(regionId);
      if (game.scene.isActive("VetravatiScene")) game.scene.stop("VetravatiScene");
      if (game.scene.isActive("RegionScene")) game.scene.stop("RegionScene");
      if (game.scene.isActive("OceanVoyageScene")) {
        oceanVoyageScene.scene.restart({ regionId });
      } else {
        game.scene.start("OceanVoyageScene", { regionId });
      }
    };
    const launchCurrentSave = () => {
      audio.unlock();
      if (currentSave.currentRegion && currentSave.currentRegion !== "vetravati_opening") {
        travelToRegion(currentSave.currentRegion);
      } else {
        activeSceneKey = "VetravatiScene";
        ui.setRegionMode(false);
        if (game.scene.isActive("RegionScene")) game.scene.stop("RegionScene");
        if (!game.scene.isActive("VetravatiScene")) game.scene.start("VetravatiScene");
        vetravatiScene.continueSavedGame(currentSave);
      }
    };
    const ui = new UIController(currentSave.settings, {
      getSave: () => currentSave,
      onStartNew: () => {
        audio.unlock();
        const preservedSettings = { ...currentSave.settings, keybindings: { ...currentSave.settings.keybindings } };
        currentSave = createDefaultSave(currentSave.slotId);
        currentSave.settings = preservedSettings;
        vetravatiScene.configure({
          audio,
          ui,
          save: currentSave,
          onSaveProgress: (updated) => {
            currentSave = { ...currentSave, ...updated };
            ui.setContinueAvailable(hasProgressInSave(currentSave));
            persistSaveData(currentSave);
          },
          onScreenChange: (screen) => {
            if (window.game) window.game.state.screen = screen;
          }
        });
        activeSceneKey = "VetravatiScene";
        ui.setRegionMode(false);
        if (game.scene.isActive("RegionScene")) {
          game.scene.stop("RegionScene");
        }
        if (!game.scene.isActive("VetravatiScene")) {
          game.scene.start("VetravatiScene");
        }
        vetravatiScene.startNewGame();
      },
      onStartVoyage: () => {
        currentSave.chapter1Completed = true;
        travelToRegion("refuge");
      },
      onContinue: () => {
        launchCurrentSave();
      },
      onResume: () => {
        if (activeSceneKey === "RegionScene") regionScene.setPaused(false);
        else if (activeSceneKey === "OceanVoyageScene") oceanVoyageScene.setPaused(false);
        else vetravatiScene.setPaused(false);
      },
      onRestart: () => {
        audio.unlock();
        if (activeSceneKey === "RegionScene" || activeSceneKey === "OceanVoyageScene") {
          const reg = currentSave.currentRegion === "vetravati_opening" ? "refuge" : currentSave.currentRegion;
          travelToRegion(reg);
        } else {
          vetravatiScene.startNewGame();
        }
      },
      onToTitle: () => {
        if (game.scene.isActive("RegionScene")) game.scene.stop("RegionScene");
        if (game.scene.isActive("OceanVoyageScene")) game.scene.stop("OceanVoyageScene");
        if (!game.scene.isActive("VetravatiScene")) game.scene.start("VetravatiScene");
        activeSceneKey = "VetravatiScene";
        ui.setRegionMode(false);
        vetravatiScene.returnToTitle();
      },
      onTogglePause: () => {
        const isPaused = window.game?.state.screen === "paused";
        if (activeSceneKey === "RegionScene") regionScene.setPaused(!isPaused);
        else if (activeSceneKey === "OceanVoyageScene") oceanVoyageScene.setPaused(!isPaused);
        else vetravatiScene.setPaused(!isPaused);
      },
      onToggleMute: () => {
        audio.unlock();
        currentSave.settings.muted = !currentSave.settings.muted;
        audio.updateSettings(currentSave.settings);
        vetravatiScene.updateSettings(currentSave.settings);
        regionScene.updateSettings(currentSave.settings);
        ui.syncSettingsInputs(currentSave.settings);
        persistSaveData(currentSave);
      },
      onSettingsChange: (nextSettings) => {
        currentSave.settings = { ...nextSettings, keybindings: { ...nextSettings.keybindings } };
        audio.updateSettings(currentSave.settings);
        vetravatiScene.updateSettings(currentSave.settings);
        regionScene.updateSettings(currentSave.settings);
        persistSaveData(currentSave);
      },
      onDialogueAdvance: () => {
        if (activeSceneKey === "RegionScene") regionScene.advanceDialogue();
        else vetravatiScene.advanceDialogue();
      },
      onRevealSail: () => {
        currentSave.chapter1Completed = true;
        travelToRegion("refuge");
      },
      onTravelRegion: (regionId) => {
        if (regionId === "refuge" && currentSave.completedRegions.length > 0) {
          travelToRegion(regionId);
        } else {
          sailToRegion(regionId);
        }
      },
      onCraftRecipe: (recipe) => {
        const m = currentSave.materials;
        if (!canAffordCost(m, recipe.cost)) return;
        m.timber -= recipe.cost.timber ?? 0;
        m.fibre -= recipe.cost.fibre ?? 0;
        m.metal -= recipe.cost.metal ?? 0;
        m.resin -= recipe.cost.resin ?? 0;
        if (recipe.apply === "boat") currentSave.boatLevel += 1;
        else if (recipe.apply === "lantern") currentSave.lanternLevel += 1;
        else if (recipe.apply === "air" && !currentSave.equipment.includes("air_vessel")) {
          currentSave.equipment.push("air_vessel");
        }
        audio.playSfx("chime", 0, 0.8);
        ui.showToast(`Crafted ${recipe.name}!`, 2.6);
        persistSaveData(currentSave);
      },
      onUnlockHint: (regionId, level) => {
        currentSave.hintLevelUnlocked[regionId] = Math.max(currentSave.hintLevelUnlocked[regionId] ?? 0, level);
        persistSaveData(currentSave);
      },
      onListSaveSlots: () => listSaveSlots(),
      onSelectSaveSlot: async (slotId, startFresh) => {
        await setActiveSlotId(slotId);
        if (startFresh) {
          const preservedSettings = { ...currentSave.settings, keybindings: { ...currentSave.settings.keybindings } };
          currentSave = createDefaultSave(slotId);
          currentSave.settings = preservedSettings;
          await persistSaveData(currentSave);
          ui.setContinueAvailable(false);
          activeSceneKey = "VetravatiScene";
          ui.setRegionMode(false);
          if (game.scene.isActive("RegionScene")) game.scene.stop("RegionScene");
          if (!game.scene.isActive("VetravatiScene")) game.scene.start("VetravatiScene");
          vetravatiScene.configure({
            audio,
            ui,
            save: currentSave,
            onSaveProgress: (updated) => {
              currentSave = { ...currentSave, ...updated };
              ui.setContinueAvailable(hasProgressInSave(currentSave));
              persistSaveData(currentSave);
            },
            onScreenChange: (screen) => {
              if (window.game) window.game.state.screen = screen;
            }
          });
          vetravatiScene.startNewGame();
        } else {
          const { save, hasExisting, recoveredFromBackup } = await loadSaveSlot(slotId);
          currentSave = save;
          audio.updateSettings(save.settings);
          vetravatiScene.updateSettings(save.settings);
          regionScene.updateSettings(save.settings);
          ui.syncSettingsInputs(save.settings);
          ui.setContinueAvailable(hasExisting);
          if (recoveredFromBackup) {
            ui.showToast(`Slot ${slotId} recovered from backup save.`, 3.2);
          }
          launchCurrentSave();
        }
      },
      onDeleteSaveSlot: async (slotId) => {
        await deleteSaveSlot(slotId);
        if (currentSave.slotId === slotId) {
          currentSave = createDefaultSave(slotId);
          ui.setContinueAvailable(false);
        }
      },
      onChooseEnding: (ending) => {
        currentSave.endingReached = ending;
        if (!currentSave.completedRegions.includes("last_shore")) {
          currentSave.completedRegions.push("last_shore");
        }
        persistSaveData(currentSave);
        audio.playMusic("sanctuary");
        ui.setQuietFinaleMode(false);
        ui.showEpilogue(ending, currentSave);
        if (window.game) window.game.state.screen = "ending";
      }
    });
    vetravatiScene.configure({
      audio,
      ui,
      save: currentSave,
      onSaveProgress: (updated) => {
        currentSave = { ...currentSave, ...updated };
        ui.setContinueAvailable(hasProgressInSave(currentSave));
        persistSaveData(currentSave);
      },
      onScreenChange: (screen) => {
        if (window.game) window.game.state.screen = screen;
      },
      onSceneReady: () => {
        vetravatiCreated = true;
        if (pendingPreviewRegion) {
          const target = pendingPreviewRegion;
          pendingPreviewRegion = null;
          travelToRegion(target);
        }
      }
    });
    regionScene.configure({
      audio,
      ui,
      getSave: () => currentSave,
      onSaveProgress: (updated) => {
        currentSave = updated;
        ui.setContinueAvailable(hasProgressInSave(currentSave));
        persistSaveData(currentSave);
      },
      onOpenChart: () => ui.openWorldChart(),
      onOpenJournal: () => ui.openJournal(),
      onOpenCraft: () => ui.openCraftAndRefuge(),
      onSailToRegion: (regionId) => sailToRegion(regionId),
      onTriggerEndingChoice: () => {
        ui.showEndingChoice(currentSave.sanctuaryRestored);
      },
      onScreenChange: (screen) => {
        if (window.game) window.game.state.screen = screen;
      }
    });
    oceanVoyageScene.configure({
      audio,
      ui,
      getSave: () => currentSave,
      onSaveProgress: (updated) => {
        currentSave = updated;
        persistSaveData(currentSave);
      },
      onArriveRegion: (regionId) => {
        travelToRegion(regionId);
      },
      onScreenChange: (screen) => {
        if (window.game) window.game.state.screen = screen;
      }
    });
    window.game = {
      state: {
        screen: "title",
        score: 0,
        lives: 3,
        hp: 100,
        maxHp: 100,
        region: "vetravati_opening",
        realityState: "A",
        tidePhase: "low",
        resonanceCharge: 100,
        phase: "morning",
        playerMode: "ground",
        player: { x: 110, y: 276, vx: 0, vy: 0, breath: 1 },
        waterLevel: 336,
        tasksCompleted: 0
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          if (activeSceneKey === "RegionScene") regionScene.simStep(dt);
          else vetravatiScene.simStep(dt);
        }
      },
      pause() {
        if (activeSceneKey === "RegionScene") regionScene.setPaused(true);
        else vetravatiScene.setPaused(true);
      },
      resume() {
        if (activeSceneKey === "RegionScene") regionScene.setPaused(false);
        else vetravatiScene.setPaused(false);
      },
      travelTo(region) {
        if (region === "vetravati_opening") {
          activeSceneKey = "VetravatiScene";
          ui.setRegionMode(false);
          if (game.scene.isActive("RegionScene")) game.scene.stop("RegionScene");
          if (!game.scene.isActive("VetravatiScene")) game.scene.start("VetravatiScene");
          vetravatiScene.startNewGame();
        } else {
          travelToRegion(region);
        }
      }
    };
    game = new import_phaser4.default.Game({
      type: import_phaser4.default.AUTO,
      parent: "game-root",
      width: 640,
      height: 360,
      backgroundColor: "#140f12",
      pixelArt: true,
      roundPixels: true,
      antialias: false,
      scale: {
        mode: import_phaser4.default.Scale.FIT,
        autoCenter: import_phaser4.default.Scale.CENTER_BOTH,
        width: 640,
        height: 360
      },
      scene: [vetravatiScene, oceanVoyageScene, regionScene]
    });
    game.events.once("ready", () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
      }
    });
    setTouchGamepadMode("menu");
    loadSaveData().then(({ save, hasExisting, recoveredFromBackup }) => {
      currentSave = save;
      audio.updateSettings(save.settings);
      vetravatiScene.updateSettings(save.settings);
      regionScene.updateSettings(save.settings);
      ui.syncSettingsInputs(save.settings);
      ui.setContinueAvailable(hasExisting);
      if (recoveredFromBackup) {
        ui.showToast(`Save Slot ${save.slotId} recovered from backup.`, 3);
      }
      const params = new URLSearchParams(window.location.search);
      const reqRegion = params.get("region");
      if (reqRegion && reqRegion !== "vetravati_opening") {
        const equipForPreview = {
          refuge: ["rope_spool", "short_spear", "lantern", "survey_instrument"],
          drowned_capital: ["rope_spool", "short_spear", "lantern"],
          canopy_sea: ["rope_spool", "short_spear", "lantern", "survey_instrument"],
          sunken_observatory: ["rope_spool", "short_spear", "lantern", "survey_instrument", "reinforced_rope"],
          salt_kingdom: ["rope_spool", "short_spear", "lantern", "survey_instrument", "reinforced_rope", "current_vane"],
          abyssal_archive: ["rope_spool", "short_spear", "lantern", "survey_instrument", "reinforced_rope", "current_vane", "air_vessel"],
          last_shore: ["rope_spool", "short_spear", "lantern", "survey_instrument", "reinforced_rope", "current_vane", "air_vessel", "relay_buoy"]
        };
        if (equipForPreview[reqRegion]) {
          currentSave.equipment = [...equipForPreview[reqRegion]];
          if (vetravatiCreated) {
            travelToRegion(reqRegion);
          } else {
            pendingPreviewRegion = reqRegion;
          }
        }
      }
    });
    registerAutoSave(() => {
      if (activeSceneKey === "VetravatiScene") {
        return { ...currentSave, ...vetravatiScene.getSaveSnapshot() };
      }
      return currentSave;
    });
    const unlockOnce = () => {
      audio.unlock();
      window.removeEventListener("pointerdown", unlockOnce);
      window.removeEventListener("keydown", unlockOnce);
    };
    window.addEventListener("pointerdown", unlockOnce);
    window.addEventListener("keydown", unlockOnce);
  }
  boot();
})();
