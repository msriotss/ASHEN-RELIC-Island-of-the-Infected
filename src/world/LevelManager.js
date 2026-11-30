import * as THREE from 'three';
import { SkySystem } from './Sky.js';
import { WeatherSystem } from './Weather.js';
import { Chapter1 } from './Chapter1.js';

/**
 * Coordinates Chapter loading, Sky, Weather, and extensible chapter stubs (Ch. 2-4).
 */
export const CHAPTER_METADATA = [
  {
    id: 1,
    title: 'Chapter 1: Wreckage',
    subtitle: 'Isla Cenizas Canopy & Outer Gorge',
    playable: true,
  },
  {
    id: 2,
    title: 'Chapter 2: The Sunken Temple',
    subtitle: 'Subterranean Flooded Ruins & Jeep Chase (Architecture Stub)',
    playable: false,
  },
  {
    id: 3,
    title: 'Chapter 3: Helix Facility',
    subtitle: 'Containment Corridors & Bio-Lab (Architecture Stub)',
    playable: false,
  },
  {
    id: 4,
    title: 'Chapter 4: Ember Descent',
    subtitle: 'Volcano Crater, The Ashen Warden & Extraction (Architecture Stub)',
    playable: false,
  },
];

export class LevelManager {
  constructor(scene, renderer, assets, physicsWorld, qualityConfig, eventBus, story, audio) {
    this.scene = scene;
    this.renderer = renderer;
    this.assets = assets;
    this.physicsWorld = physicsWorld;
    this.qualityConfig = qualityConfig;
    this.bus = eventBus;
    this.story = story;
    this.audio = audio;

    this.sky = new SkySystem(scene, renderer, qualityConfig);
    this.weather = new WeatherSystem(scene, audio);
    this.activeLevel = null;

    // God rays in atmospheric jungle clearings
    this.sky.addGodRay(-2, 0.5, 8, 4.4, 18, '#a6ded1', 0.075);
    this.sky.addGodRay(-10, 1.5, -94, 4.8, 18, '#ffd49b', 0.08);
    this.sky.addGodRay(0, 2.0, -206, 5.2, 20, '#8fe8db', 0.09);
  }

  loadChapter(chapterNum = 1) {
    if (chapterNum !== 1) {
      this.bus.emit('toast', `Chapter ${chapterNum} is a vertical-slice stub — launching Chapter 1.`);
    }
    this.activeLevel = new Chapter1(
      this.scene,
      this.assets,
      this.physicsWorld,
      this.qualityConfig,
      this.bus,
      this.story,
      this.audio
    );
    return this.activeLevel;
  }

  applyQuality(q) {
    this.qualityConfig = q;
    this.sky.applyQuality(q);
  }

  update(dt, player, inventory, weaponSystem) {
    const lightning = this.weather.update(dt, player.position);
    this.sky.update(player.position, lightning);
    this.activeLevel?.update(dt, player, inventory, weaponSystem);
  }
}
