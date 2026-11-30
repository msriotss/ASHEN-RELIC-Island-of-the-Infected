import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { SSAOPass } from 'three/addons/postprocessing/SSAOPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';

import { EventBus } from './core/EventBus.js';
import { STATES, QUALITY_PRESETS, GameStateManager } from './core/GameState.js';
import { InputManager } from './core/Input.js';
import { AssetManager } from './core/AssetManager.js';
import { AudioManager } from './audio/AudioManager.js';
import { SaveSystem } from './save/SaveSystem.js';
import { Inventory } from './survival/Inventory.js';
import { SafeRoomManager } from './survival/SafeRoom.js';
import { StoryManager } from './story/StoryManager.js';
import { Player } from './player/Player.js';
import { ThirdPersonCamera } from './camera/ThirdPersonCamera.js';
import { EffectsManager } from './weapons/Effects.js';
import { ProjectileManager } from './weapons/Projectile.js';
import { WeaponSystem } from './weapons/WeaponSystem.js';
import { LevelManager } from './world/LevelManager.js';
import { InfectedWolf } from './enemies/InfectedWolf.js';
import { InfectedCultist } from './enemies/InfectedCultist.js';
import { HelixMutant } from './enemies/HelixMutant.js';
import { BossWarden } from './enemies/Boss.js';
import { Motorcycle } from './vehicles/Motorcycle.js';
import { Jeep } from './vehicles/Jeep.js';
import { Helicopter } from './vehicles/Helicopter.js';
import { DebugPanel } from './debug/DebugPanel.js';
import { LoadingScreen } from './ui/Loading.js';
import { MainMenu } from './ui/MainMenu.js';
import { HUD } from './ui/HUD.js';
import { InventoryUI } from './ui/InventoryUI.js';
import { WardrobeUI } from './ui/WardrobeUI.js';
import { MapUI } from './ui/MapUI.js';
import { JournalUI } from './ui/JournalUI.js';
import { SettingsUI } from './ui/SettingsUI.js';
import { PauseMenu } from './ui/PauseMenu.js';

/**
 * Custom Color-Grading (Teal-Amber mood), Vignette, Film Grain, and Damage Chromatic Aberration shader.
 */
const ColorGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uDamage: { value: 0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uDamage;
    varying vec2 vUv;

    float rand(vec2 co) {
      return fract(sin(dot(co.xy, vec2(12.9898, 78.233))) * 43758.5453);
    }

    void main() {
      vec2 offset = vec2(uDamage * 0.006, 0.0);
      float r = texture2D(tDiffuse, vUv + offset).r;
      float g = texture2D(tDiffuse, vUv).g;
      float b = texture2D(tDiffuse, vUv - offset).b;
      vec3 col = vec3(r, g, b);

      // Subtle teal shadows & warm amber highlights
      float luma = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(col, col * vec3(0.92, 1.03, 1.04), (1.0 - smoothstep(0.0, 0.45, luma)) * 0.35);
      col = mix(col, col * vec3(1.06, 1.0, 0.92), smoothstep(0.55, 1.0, luma) * 0.28);

      // Vignette
      float d = distance(vUv, vec2(0.5));
      col *= 1.0 - smoothstep(0.45, 0.95, d) * (0.38 + uDamage * 0.25);

      // Subtle film grain
      col += (rand(vUv + fract(uTime)) - 0.5) * 0.025;
      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

class AshenRelicGame {
  constructor() {
    this.canvasMount = document.getElementById('canvas-mount');
    this.uiRoot = document.getElementById('ui-root');
    this.bus = new EventBus();
    this.gameState = new GameStateManager(this.bus);

    this.settings = SaveSystem.loadSettings({
      quality: 'High',
      sensitivity: 1.0,
      invertY: false,
      touchControls: false,
      volumes: { master: 0.75, music: 0.55, sfx: 0.85, ambient: 0.7 },
      bindings: null,
    });

    this.loadingUI = new LoadingScreen(this.uiRoot);
    this.loadingUI.setProgress(15, 'Configuring WebGL renderer & lighting...');

    this._initRenderer();
    this._initPostProcessing();
    this._initCoreSystems();
    this._initUI();
    this._bindGlobalEvents();

    this.loadingUI.setProgress(85, 'Loading Isla Cenizas Chapter 1...');
    this._startWorld(1, null, true);

    this.lastTime = performance.now();
    this.physicsAccum = 0;
    this.fpsCounter = 60;
    this.fpsFrames = 0;
    this.fpsTimer = 0;
    this.killCount = 0;
    this.wheelOpen = false;
    this.wardrobeReturnState = STATES.MENU;
    this.settingsReturnState = STATES.MENU;

    setTimeout(() => {
      this.loadingUI.hide();
      this.gameState.setState(STATES.MENU);
      this.mainMenu.show();
    }, 320);

    requestAnimationFrame((t) => this._loop(t));
  }

  _initRenderer() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.15, 650);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;

    // Detect software WebGL (SwiftShader / llvmpipe) to keep frame pacing fluid
    const gl = this.renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererName = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '';
    this.isSoftwareGl = /SwiftShader|llvmpipe|Software/i.test(rendererName);

    const q = QUALITY_PRESETS[this.settings.quality] || QUALITY_PRESETS.High;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.isSoftwareGl ? 1 : q.pixelRatioCap));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && q.shadows;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.canvasMount.appendChild(this.renderer.domElement);
  }

  _initPostProcessing() {
    if (this.isSoftwareGl) {
      this.composer = null;
      return;
    }
    const w = window.innerWidth;
    const h = window.innerHeight;
    const q = QUALITY_PRESETS[this.settings.quality] || QUALITY_PRESETS.High;

    this.composer = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(this.renderPass);

    this.ssaoPass = new SSAOPass(this.scene, this.camera, w, h);
    this.ssaoPass.kernelRadius = 0.65;
    this.ssaoPass.enabled = Boolean(q.ssao);
    this.composer.addPass(this.ssaoPass);

    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.32, 0.45, 0.84);
    this.bloomPass.enabled = Boolean(q.bloom);
    this.composer.addPass(this.bloomPass);

    this.gradePass = new ShaderPass(ColorGradeShader);
    this.composer.addPass(this.gradePass);

    this.fxaaPass = new ShaderPass(FXAAShader);
    this.fxaaPass.uniforms.resolution.value.set(1 / w, 1 / h);
    this.composer.addPass(this.fxaaPass);

    this.composer.addPass(new OutputPass());
  }

  _initCoreSystems() {
    this.input = new InputManager(this.renderer.domElement, this.bus);
    this.input.sensitivity = this.settings.sensitivity;
    this.input.invertY = this.settings.invertY;
    if (this.settings.bindings) {
      Object.assign(this.input.bindings, this.settings.bindings);
    }

    this.audio = new AudioManager();
    Object.entries(this.settings.volumes).forEach(([k, v]) => this.audio.setVolume(k, v));

    this.assets = new AssetManager(this.renderer);
    this.assets.generateAll();

    this.physicsWorld = new CANNON.World({ gravity: new CANNON.Vec3(0, -18, 0) });

    this.inventory = new Inventory(this.bus);
    this.safeRoom = new SafeRoomManager(this.bus);
    this.story = new StoryManager(this.bus);

    this.player = new Player(this.scene, this.assets, this.bus);
    this.cameraCtrl = new ThirdPersonCamera(this.camera);
    this.effects = new EffectsManager(this.scene, this.assets);
    this.projectiles = new ProjectileManager(this.scene, this.effects);
    this.weapons = new WeaponSystem(
      this.scene,
      this.player,
      this.inventory,
      this.projectiles,
      this.effects,
      this.cameraCtrl,
      this.audio,
      this.bus
    );

    this.levelManager = new LevelManager(
      this.scene,
      this.renderer,
      this.assets,
      this.physicsWorld,
      QUALITY_PRESETS[this.settings.quality] || QUALITY_PRESETS.High,
      this.bus,
      this.story,
      this.audio
    );
  }

  _initUI() {
    this.hud = new HUD(this.uiRoot, this.bus);
    this.hud.setTouchEnabled(this.settings.touchControls);
    const touchPad = this.hud.el.querySelector('#touch-pad');
    if (touchPad) {
      let padActive = false;
      const updatePad = (ev) => {
        const rect = touchPad.getBoundingClientRect();
        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top + rect.height * 0.5;
        const dx = THREE.MathUtils.clamp((ev.clientX - cx) / (rect.width * 0.5), -1, 1);
        const dy = THREE.MathUtils.clamp((cy - ev.clientY) / (rect.height * 0.5), -1, 1);
        this.input.virtualMove.x = dx;
        this.input.virtualMove.y = dy;
      };
      touchPad.addEventListener('pointerdown', (ev) => {
        padActive = true;
        touchPad.setPointerCapture?.(ev.pointerId);
        updatePad(ev);
      });
      touchPad.addEventListener('pointermove', (ev) => {
        if (padActive) updatePad(ev);
      });
      const resetPad = () => {
        padActive = false;
        this.input.virtualMove.x = 0;
        this.input.virtualMove.y = 0;
      };
      touchPad.addEventListener('pointerup', resetPad);
      touchPad.addEventListener('pointercancel', resetPad);
      this.hud.el.querySelector('#touch-jump')?.addEventListener('click', () => {
        this.input.justPressed.add(this.input.bindings.jump);
      });
      this.hud.el.querySelector('#touch-interact')?.addEventListener('click', () => {
        this.input.justPressed.add(this.input.bindings.interact);
      });
    }

    this.mainMenu = new MainMenu(this.uiRoot, {
      onContinue: () => this._continueSavedGame(),
      onNewGame: (diff) => this._startNewGame(diff),
      onWardrobe: () => {
        this.wardrobeReturnState = STATES.MENU;
        this.mainMenu.hide();
        this.gameState.setState(STATES.WARDROBE);
        this.wardrobeUI.show();
      },
      onSettings: () => {
        this.settingsReturnState = STATES.MENU;
        this.mainMenu.hide();
        this.gameState.setState(STATES.PAUSED);
        this.pauseMenu.open('settings', false);
      },
    });

    this.wardrobeUI = new WardrobeUI(this.uiRoot, this.player, this.inventory, this.cameraCtrl, () => {
      this.wardrobeUI.hide();
      if (this.wardrobeReturnState === STATES.MENU) {
        this.gameState.setState(STATES.MENU);
        this.mainMenu.show();
      } else {
        const safe = this.wardrobeReturnState === STATES.SAFE_ROOM;
        this.gameState.setState(this.wardrobeReturnState);
        this.pauseMenu.open('inventory', safe);
      }
    });

    this.inventoryUI = new InventoryUI(this.inventory, this.player, this.audio, this.bus);
    this.mapUI = new MapUI(this.player, this.story);
    this.journalUI = new JournalUI(this.story);
    this.settingsUI = new SettingsUI(
      this.settings,
      this.audio,
      this.input,
      (qName) => this._applyQuality(qName),
      (enabled) => this.hud.setTouchEnabled(enabled)
    );

    this.pauseMenu = new PauseMenu(
      this.uiRoot,
      {
        inventory: this.inventory,
        weapons: this.weapons,
        audio: this.audio,
        onResume: () => this._resumePlay(),
        onOpenWardrobe: () => {
          this.wardrobeReturnState = this.gameState.current;
          this.pauseMenu.close();
          this.gameState.setState(STATES.WARDROBE);
          this.wardrobeUI.show();
        },
        onManualSave: () => this._manualSave(),
        onLoadLastSave: () => this._continueSavedGame(),
        onRestartChapter: () => this._startNewGame(this.gameState.difficulty),
        onQuitToMenu: () => {
          if (this.settingsReturnState === STATES.MENU && this.gameState.previous === STATES.MENU) {
            this.pauseMenu.close();
            this.gameState.setState(STATES.MENU);
            this.mainMenu.show();
            return;
          }
          this.pauseMenu.close();
          this.hud.hide();
          this.input.exitPointerLock();
          this.gameState.setState(STATES.MENU);
          this.mainMenu.show();
        },
      },
      {
        inventoryUI: this.inventoryUI,
        mapUI: this.mapUI,
        journalUI: this.journalUI,
        settingsUI: this.settingsUI,
      }
    );

    this.debugPanel = new DebugPanel(this.uiRoot, this);
  }

  _bindGlobalEvents() {
    window.addEventListener('resize', () => this._onResize());

    const unlockAudio = () => this.audio.init();
    window.addEventListener('pointerdown', unlockAudio, { once: true });
    window.addEventListener('keydown', unlockAudio, { once: true });

    this.renderer.domElement.addEventListener('click', () => {
      if (this.gameState.is(STATES.PLAYING) && !this.wheelOpen) {
        this.input.requestPointerLock();
      }
    });

    this.bus.on('bonusLoot', ({ id, qty }) => this.inventory.addItem(id, qty));
    this.bus.on('enemyKilled', () => {
      this.killCount += 1;
    });

    this.bus.on('openSafeRoom', (roomData) => {
      this.safeRoom.enter(roomData);
      this.player.heal(100);
      this.input.exitPointerLock();
      this.gameState.setState(STATES.SAFE_ROOM);
      this.audio.setMood('saferoom');
      this.pauseMenu.open('inventory', true);
    });

    this.bus.on('playerDied', (source) => {
      this.input.exitPointerLock();
      this.gameState.setState(STATES.DEAD);
      this.audio.setMood('tension');
      this.pauseMenu.showDeath(source);
    });

    this.bus.on('chapterComplete', () => {
      this.input.exitPointerLock();
      this.gameState.setState(STATES.ENDING);
      this.audio.setMood('menu');
      this.pauseMenu.showEnding({
        playtimeSeconds: this.gameState.playtimeSeconds,
        kills: this.killCount,
        docs: this.story.journal.getUnlockedDocs().length,
        totalDocs: this.story.journal.getAllDocsCount(),
        difficulty: this.gameState.difficulty,
      });
    });

    this.bus.on('rawKeyDown', (code) => {
      if (code === 'F3') {
        this.debugPanel.toggle();
        return;
      }

      if (this.gameState.is(STATES.CUTSCENE)) {
        if (code === 'Space' || code === 'Escape') {
          this.story.dialogue.skipCutscene();
        }
        return;
      }

      if (code === 'Escape') {
        if (this.gameState.is(STATES.PLAYING)) {
          this._openHub('inventory');
        } else if (this.gameState.is(STATES.PAUSED) || this.gameState.is(STATES.SAFE_ROOM)) {
          if (this.settingsReturnState === STATES.MENU && this.gameState.previous === STATES.MENU) {
            this.pauseMenu.close();
            this.gameState.setState(STATES.MENU);
            this.mainMenu.show();
          } else {
            this._resumePlay();
          }
        }
      } else if (this.gameState.is(STATES.PLAYING)) {
        if (code === this.input.bindings.inventory) {
          this._openHub('inventory');
        } else if (code === this.input.bindings.map) {
          this._openHub('map');
        } else if (code === 'KeyJ') {
          this._openHub('journal');
        } else if (code === 'KeyH') {
          this._toggleWeaponWheel();
        }
      }
    });
  }

  _applyQuality(qName) {
    const q = QUALITY_PRESETS[qName] || QUALITY_PRESETS.High;
    if (!this.isSoftwareGl) {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q.pixelRatioCap));
      this.renderer.shadowMap.enabled = q.shadows;
      if (this.ssaoPass) this.ssaoPass.enabled = q.ssao;
      if (this.bloomPass) this.bloomPass.enabled = q.bloom;
    }
    this.levelManager.applyQuality(q);
  }

  _startWorld(chapterNum, saveData = null, previewOnly = false) {
    // Clear existing level entities if restarting
    if (this.levelManager.activeLevel) {
      const prev = this.levelManager.activeLevel;
      prev.enemies.forEach((e) => this.scene.remove(e.root));
      prev.vehicles.forEach((v) => v.dispose());
    }

    const level = this.levelManager.loadChapter(chapterNum);
    this.enemies = level.enemies;
    this.vehicles = level.vehicles;

    // Reset player starting supplies
    this.inventory.slots = new Array(16).fill(null);
    this.inventory.chest = [];
    this.inventory.upgradeParts = 2;
    this.inventory.setCapacity(this.player.character.getBackpackCapacity());
    this.inventory.addItem('arrows', 12);
    this.inventory.addItem('green_herb', 2);
    this.inventory.addItem('bandage', 1);

    this.weapons.weapons.forEach((w) => {
      w.unlocked = w.id === 'bow';
      w.levels = { damage: 0, magSize: 0, reloadSpeed: 0, accuracy: 0 };
      w.recalculateStats();
    });
    this.weapons.equip(0);

    const startY = level.getHeightAt(0, 10) + 0.1;
    this.player.hp = 100;
    this.player.stamina.current = 100;
    this.player.mountedVehicle = null;
    this.player.setPosition(0, startY, 10);
    this.killCount = 0;

    if (saveData) {
      this.gameState.difficulty = saveData.difficulty || 'Explorer';
      this.gameState.playtimeSeconds = saveData.playtimeSeconds || 0;
      this.player.deserialize(saveData.player);
      this.inventory.deserialize(saveData.inventory);
      this.weapons.deserialize(saveData.weapons);
      this.story.deserialize(saveData.story);
    } else if (!previewOnly) {
      this.story.resetForNewGame();
      this.gameState.playtimeSeconds = 0;
    }
  }

  _startNewGame(difficulty) {
    this.audio.init();
    this.gameState.difficulty = difficulty || 'Explorer';
    this.mainMenu.hide();
    this._startWorld(1, null, false);
    this.hud.show();
    this.gameState.setState(STATES.CUTSCENE);
    this.audio.setMood('exploration');
    this.story.playOpeningCutscene(() => {
      this.gameState.setState(STATES.PLAYING);
      this.hud.showHint('Follow the jungle trail North toward the smoke & River Gorge. [Space] Jump · [Shift] Sprint · [RMB+LMB] Aim & Fire', 6);
      this.input.requestPointerLock();
    });
  }

  _continueSavedGame() {
    const data = SaveSystem.load();
    if (!data) return;
    this.audio.init();
    this.mainMenu.hide();
    this._startWorld(data.chapter || 1, data, false);
    this.hud.show();
    this.gameState.setState(STATES.PLAYING);
    this.audio.setMood('exploration');
    this.input.requestPointerLock();
  }

  _manualSave() {
    const diffCfg = this.gameState.getDifficultyConfig();
    if (!this.safeRoom.canSave(diffCfg, this.inventory)) {
      this.bus.emit('toast', 'Ink Ribbon required to save on Survivor/Nightmare difficulty!');
      return;
    }
    this.safeRoom.consumeSaveToken(diffCfg, this.inventory);
    const ok = SaveSystem.save({
      chapter: this.gameState.chapter,
      checkpoint: this.story.objectives.getCurrent().checkpoint,
      playtimeSeconds: this.gameState.playtimeSeconds,
      difficulty: this.gameState.difficulty,
      player: this.player.serialize(),
      inventory: this.inventory.serialize(),
      weapons: this.weapons.serialize(),
      story: this.story.serialize(),
    });
    if (ok) {
      this.audio.sfx?.playUI('confirm');
      this.bus.emit('toast', 'Expedition Progress Saved!');
      this.pauseMenu.render();
    }
  }

  _openHub(tab) {
    this.settingsReturnState = STATES.PLAYING;
    this.input.exitPointerLock();
    this.gameState.setState(STATES.PAUSED);
    this.pauseMenu.open(tab, false);
  }

  _resumePlay() {
    this.pauseMenu.close();
    this.safeRoom.leave();
    this.hud.show();
    this.gameState.setState(STATES.PLAYING);
    this.input.requestPointerLock();
  }

  _toggleWeaponWheel() {
    const wheelEl = this.hud.el.querySelector('#hud-wheel');
    this.wheelOpen = !this.wheelOpen;
    wheelEl.classList.toggle('hidden', !this.wheelOpen);
    if (this.wheelOpen) {
      this.input.exitPointerLock();
      wheelEl.innerHTML = this.weapons.weapons
        .map(
          (w, i) => `
        <button class="wheel-sector ${i === this.weapons.activeIndex ? 'active' : ''}" data-wheel="${i}" ${w.unlocked ? '' : 'disabled'} style="opacity:${w.unlocked ? 1 : 0.35}">
          <span>${w.id.toUpperCase()}</span>
          <span style="font-size:10px;color:#d9822b;">[${i + 1}]</span>
        </button>`
        )
        .join('');
      wheelEl.querySelectorAll('[data-wheel]').forEach((b) => {
        b.addEventListener('click', () => {
          this.weapons.equip(parseInt(b.dataset.wheel, 10));
          this._toggleWeaponWheel();
        });
      });
    } else {
      this.input.requestPointerLock();
    }
  }

  debugSpawn(kind, pos) {
    const level = this.levelManager.activeLevel;
    pos.y = level.getHeightAt(pos.x, pos.z);
    if (kind === 'wolf') this.enemies.push(new InfectedWolf(this.scene, pos));
    else if (kind === 'cultist') this.enemies.push(new InfectedCultist(this.scene, pos, true));
    else if (kind === 'mutant') this.enemies.push(new HelixMutant(this.scene, pos));
    else if (kind === 'boss') this.enemies.push(new BossWarden(this.scene, pos));
    else if (kind === 'moto') this.vehicles.push(new Motorcycle(this.scene, this.physicsWorld, pos.clone().add(new THREE.Vector3(0, 0.5, 0))));
    else if (kind === 'jeep') this.vehicles.push(new Jeep(this.scene, this.physicsWorld, pos.clone().add(new THREE.Vector3(0, 0.5, 0))));
    else if (kind === 'heli') this.vehicles.push(new Helicopter(this.scene, this.physicsWorld, pos.clone().add(new THREE.Vector3(0, 0.5, 0))));
  }

  _handleGameplayActions() {
    const level = this.levelManager.activeLevel;

    if (this.input.wasPressed('quickHeal')) {
      if (this.inventory.quickHeal(this.player)) {
        this.audio.sfx?.playUI('confirm');
      } else {
        this.bus.emit('toast', 'No healing herbs or medkits available.');
      }
    }

    if (this.input.wasPressed('flashlight')) {
      if (this.player.mountedVehicle) {
        this.player.mountedVehicle.toggleHeadlights();
      } else {
        this.player.toggleFlashlight();
      }
    }

    if (this.input.wasPressed('shoulderSwap')) {
      this.cameraCtrl.swapShoulder();
    }

    if (this.player.mountedVehicle && this.input.wasPressed('crouch')) {
      this.cameraCtrl.cycleVehicleMode();
    }

    if (this.input.wasPressed('interact')) {
      if (this.player.mountedVehicle) {
        const v = this.player.mountedVehicle;
        v.occupied = false;
        this.player.mountedVehicle = null;
        const disPos = v.getDismountPosition();
        disPos.y = level.getHeightAt(disPos.x, disPos.z) + 0.1;
        this.player.setPosition(disPos.x, disPos.y, disPos.z);
        return;
      }

      const inter = level.getClosestInteractable(this.player.position);
      if (inter) {
        if (inter.vehicle) {
          inter.vehicle.occupied = true;
          this.player.mountedVehicle = inter.vehicle;
          this.hud.showHint(`Driving ${inter.vehicle.name} · [WASD] Steer · [Shift] Boost · [C] Camera · [E] Exit`, 5);
        } else if (inter.onInteract) {
          inter.onInteract({ inventory: this.inventory, weapons: this.weapons });
        }
      }
    }
  }

  _updatePlaying(dt) {
    this.gameState.playtimeSeconds += dt;
    this._handleGameplayActions();

    const level = this.levelManager.activeLevel;
    const isRaining = this.levelManager.weather.isRaining();
    const diffMult = this.gameState.getDifficultyConfig().damageMult;

    this.player.update(dt, this.input, this.cameraCtrl.yaw, level, this.audio, this.weapons, isRaining);

    if (!this.player.mountedVehicle) {
      this.weapons.update(dt, this.input, this.enemies, level);
    }

    for (const v of this.vehicles) {
      v.update(dt, v.occupied ? this.input : null, level);
    }

    let highestAwareness = 0;
    for (const e of this.enemies) {
      e.update(dt, this.player, level, this.enemies, this.audio, this.effects, diffMult);
      if (!e.dead) {
        highestAwareness = Math.max(highestAwareness, e.awareness);
        if (e.awareness > 0.65) {
          this.story.journal.unlockEnemy(e.type);
        }
      }
    }

    this.projectiles.update(dt, this.enemies, level, this.player, this.inventory, this.audio);
    this.effects.update(dt);
    this.levelManager.update(dt, this.player, this.inventory, this.weapons);
    this.story.update(dt);
    this.cameraCtrl.update(dt, this.input, this.player, level, this.weapons);

    // Adaptive audio mood & heartbeat on low HP
    if (highestAwareness > 0.78) this.audio.setMood('combat');
    else if (highestAwareness > 0.35) this.audio.setMood('tension');
    else this.audio.setMood('exploration');

    this.audio.update(
      isRaining,
      Boolean(this.player.mountedVehicle),
      this.player.mountedVehicle?.rpm || 0,
      this.player.mountedVehicle?.id === 'helicopter'
    );
    this.audio.sfx?.updateLowHealthHeartbeat(dt, this.player.hp);

    this.hud.update(dt, this);
  }

  _onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.composer) {
      this.composer.setSize(w, h);
      this.fxaaPass.uniforms.resolution.value.set(1 / w, 1 / h);
    }
  }

  _loop(now) {
    requestAnimationFrame((t) => this._loop(t));
    let dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;

    // FPS tracking
    this.fpsFrames++;
    this.fpsTimer += dt;
    if (this.fpsTimer >= 0.5) {
      this.fpsCounter = Math.round(this.fpsFrames / this.fpsTimer);
      this.fpsFrames = 0;
      this.fpsTimer = 0;
      this.debugPanel.update(this.fpsCounter);
    }

    // Brief hitstop slow-mo on critical strikes
    if (this.cameraCtrl.hitStopTimer > 0) {
      this.cameraCtrl.hitStopTimer -= dt;
      dt *= 0.2;
    }

    const state = this.gameState.current;
    if (state === STATES.PLAYING) {
      this.physicsAccum += dt;
      while (this.physicsAccum >= 1 / 60) {
        this.physicsWorld.step(1 / 60);
        this.physicsAccum -= 1 / 60;
      }
      this._updatePlaying(dt);
    } else if (state === STATES.CUTSCENE) {
      this.story.update(dt);
      this.levelManager.update(dt, this.player, this.inventory, this.weapons);
      this.player.anim.update(dt, { mode: 'idle', horizontalSpeed: 0 });
      this.cameraCtrl.updateCutscene(dt, this.player.position);
    } else if (state === STATES.WARDROBE) {
      this.player.updateWardrobePreview(dt);
      this.cameraCtrl.updateWardrobe(dt, this.player.position, this.wardrobeUI.consumeDragDelta());
    } else if (state === STATES.MENU) {
      this.levelManager.update(dt, this.player, this.inventory, this.weapons);
      this.cameraCtrl.updateMenuPreview(dt, new THREE.Vector3(-12, 1.8, -96));
    }

    if (this.gradePass) {
      this.gradePass.uniforms.uTime.value = now * 0.001;
      this.gradePass.uniforms.uDamage.value = this.player.damageFlash;
    }

    if (this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    this.input.endFrame();
  }
}

new AshenRelicGame();
