import * as THREE from 'three';

/**
 * Procedural PBR Texture & Asset Manager with SRGBColorSpace & anisotropy calibration.
 * Guarantees zero external 404 network failures while providing rich material variation.
 */
export class AssetManager {
  constructor(renderer) {
    this.renderer = renderer;
    this.textures = {};
    this.materials = {};
    this.disposables = [];
    this.maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 4);
  }

  generateAll() {
    this.textures.jungleGround = this._makeNoiseTexture({
      size: 256,
      base: [42, 54, 34],
      accent: [64, 48, 30],
      repeat: 28,
      srgb: true,
    });
    this.textures.stoneRuins = this._makeStoneTexture(256, 12);
    this.textures.bark = this._makeBarkTexture(256);
    this.textures.woodPlank = this._makePlankTexture(256);
    this.textures.metalWorn = this._makeNoiseTexture({
      size: 256,
      base: [78, 86, 92],
      accent: [46, 40, 36],
      repeat: 4,
      srgb: true,
    });
    this.textures.fabric = this._makeNoiseTexture({
      size: 128,
      base: [195, 195, 195],
      accent: [165, 165, 165],
      repeat: 6,
      srgb: true,
    });
    this.textures.bumpGrain = this._makeNoiseTexture({
      size: 256,
      base: [128, 128, 128],
      accent: [210, 210, 210],
      repeat: 16,
      srgb: false,
    });
    this.textures.contactShadow = this._makeRadialShadowTexture(128);
    this.textures.bloomSpore = this._makeRadialGlowTexture(128, '#38f2d9', '#0a6158');
    this.textures.particleSoft = this._makeRadialGlowTexture(64, '#ffffff', '#666666');

    return this.textures;
  }

  _makeNoiseTexture({ size, base, accent, repeat, srgb }) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size);
    let seed = 91823;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < img.data.length; i += 4) {
      const n = rand();
      const m = rand() * 0.25;
      img.data[i] = Math.min(255, base[0] * (0.8 + n * 0.4) + (accent[0] - base[0]) * m);
      img.data[i + 1] = Math.min(255, base[1] * (0.8 + n * 0.4) + (accent[1] - base[1]) * m);
      img.data[i + 2] = Math.min(255, base[2] * (0.8 + n * 0.4) + (accent[2] - base[2]) * m);
      img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);

    // Subtle organic blotches
    for (let k = 0; k < 48; k++) {
      ctx.fillStyle = `rgba(${accent[0]}, ${accent[1]}, ${accent[2]}, 0.16)`;
      ctx.beginPath();
      ctx.arc(rand() * size, rand() * size, 6 + rand() * 18, 0, Math.PI * 2);
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
    tex.anisotropy = this.maxAnisotropy;
    tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    this.disposables.push(tex);
    return tex;
  }

  _makeStoneTexture(size, repeat) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#5e6261';
    ctx.fillRect(0, 0, size, size);

    const rows = 4;
    const h = size / rows;
    for (let r = 0; r < rows; r++) {
      const cols = 3;
      const w = size / cols;
      const offset = (r % 2) * (w * 0.5);
      for (let c = -1; c <= cols; c++) {
        const shade = 82 + ((r * 19 + c * 31) & 31);
        ctx.fillStyle = `rgb(${shade}, ${shade + 4}, ${shade + 2})`;
        ctx.fillRect(c * w + offset + 2, r * h + 2, w - 4, h - 4);
      }
    }

    // Moss & weather patches
    ctx.fillStyle = 'rgba(42, 74, 46, 0.28)';
    for (let i = 0; i < 32; i++) {
      const x = ((i * 73) % size);
      const y = ((i * 137) % size);
      ctx.beginPath();
      ctx.arc(x, y, 8 + (i % 14), 0, Math.PI * 2);
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
    tex.anisotropy = this.maxAnisotropy;
    tex.colorSpace = THREE.SRGBColorSpace;
    this.disposables.push(tex);
    return tex;
  }

  _makeBarkTexture(size) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#473628';
    ctx.fillRect(0, 0, size, size);

    for (let x = 0; x < size; x += 6) {
      ctx.fillStyle = x % 12 === 0 ? 'rgba(25, 18, 12, 0.48)' : 'rgba(92, 72, 52, 0.3)';
      ctx.fillRect(x, 0, 3, size);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 4);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.disposables.push(tex);
    return tex;
  }

  _makePlankTexture(size) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#624831';
    ctx.fillRect(0, 0, size, size);

    const plankH = size / 6;
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#5c432d' : '#6c5036';
      ctx.fillRect(0, i * plankH + 1, size, plankH - 2);
      ctx.fillStyle = 'rgba(24, 16, 10, 0.55)';
      ctx.fillRect(0, i * plankH, size, 2);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.disposables.push(tex);
    return tex;
  }

  _makeRadialShadowTexture(size) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const g = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
    g.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
    g.addColorStop(0.55, 'rgba(0, 0, 0, 0.34)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.disposables.push(tex);
    return tex;
  }

  _makeRadialGlowTexture(size, inner, outer) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const g = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
    g.addColorStop(0, inner);
    g.addColorStop(0.45, outer);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.disposables.push(tex);
    return tex;
  }

  track(resource) {
    if (resource && typeof resource.dispose === 'function') {
      this.disposables.push(resource);
    }
    return resource;
  }

  dispose() {
    for (const d of this.disposables) {
      d.dispose();
    }
    this.disposables = [];
  }
}
