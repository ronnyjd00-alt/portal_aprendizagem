import { describe, it, expect } from 'vitest';
import {
  detectInitialQuality,
  QUALITY_PRESETS,
  resolveQuality,
  stepQualityDown,
  stepQualityUp,
} from '../src/features/map3d/quality';

describe('níveis automáticos de qualidade do mapa 3D', () => {
  it('mantém os 4 níveis alinhados ao orçamento de desempenho', () => {
    expect(QUALITY_PRESETS.high.dpr[1]).toBeLessThanOrEqual(1.5);
    expect(QUALITY_PRESETS.high.shadowMapSize).toBeLessThanOrEqual(1024);
    expect(QUALITY_PRESETS.medium.envFps).toBeLessThanOrEqual(30);
    expect(QUALITY_PRESETS.medium.vegetationRatio).toBe(0.6);
    expect(QUALITY_PRESETS.low.shadows).toBe(false);
    expect(QUALITY_PRESETS.low.bakedTreeShadows).toBe(true);
    expect(QUALITY_PRESETS.low.particles).toBe(false);
    expect(QUALITY_PRESETS.economy.use3d).toBe(false);
  });

  it('detecta hardware forte vs fraco e aplica rebaixamento para saveData / reducedMotion', () => {
    expect(detectInitialQuality({ cores: 8, memoryGb: 8, width: 1440, saveData: false, reducedMotion: false, gpuRenderer: 'NVIDIA RTX' })).toBe('high');
    expect(detectInitialQuality({ cores: 8, memoryGb: 8, width: 1440, saveData: true, reducedMotion: false })).toBe('medium');
    expect(detectInitialQuality({ cores: 4, memoryGb: 4, width: 390, saveData: false, reducedMotion: false })).toBe('medium');
    expect(detectInitialQuality({ cores: 2, memoryGb: 2, width: 390, saveData: false, reducedMotion: false })).toBe('low');
    expect(detectInitialQuality({ cores: 8, memoryGb: 8, width: 1280, saveData: false, reducedMotion: false, gpuRenderer: 'Google SwiftShader' })).toBe('low');
  });

  it('sobe e desce de nível sem sair de 3D em queda pontual e respeita escolha manual do perfil', () => {
    expect(stepQualityDown('high')).toBe('medium');
    expect(stepQualityDown('medium')).toBe('low');
    expect(stepQualityDown('low')).toBe('low');
    expect(stepQualityUp('low')).toBe('medium');
    expect(stepQualityUp('high')).toBe('high');

    expect(resolveQuality('auto', 'medium')).toBe('medium');
    expect(resolveQuality('economy', 'high')).toBe('economy');
    expect(resolveQuality('high', 'low')).toBe('high');
  });
});
