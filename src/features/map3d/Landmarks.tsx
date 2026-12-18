import { useMemo } from 'react';
import type { Theme } from '../../shared/profile';
import { AdditiveGlow, GlbModel } from './models';
import { riverCenterZ, terrainHeight, type WorldNum } from './layout';

/** Marcos arquitetônicos reais (GLBs CC0) específicos para cada mundo SQL. */
export function ValleyLandmarks({ theme, worldNum = 1 }: { theme: Theme; worldNum?: WorldNum }) {
  const isNight = theme === 'night';

  const w1 = useMemo(() => {
    const cafeX = -9.4;
    const cafeZ = 10.6;
    const bridgeX = -0.2;
    const castleX = 0.6;
    const castleZ = -14.8;
    const archX = -0.85;
    const archZ = -5.0;
    const campX = 7.4;
    const campZ = 5.2;
    const fountainX = -4.0;
    const fountainZ = 8.4;

    return {
      cafe: [cafeX, terrainHeight(cafeX, cafeZ, 1) - 0.04, cafeZ] as [number, number, number],
      bridge: [bridgeX, -0.04, riverCenterZ(bridgeX, 1)] as [number, number, number],
      castle: [castleX, terrainHeight(castleX, castleZ, 1) - 0.06, castleZ] as [number, number, number],
      arch: [archX, terrainHeight(archX, archZ, 1) - 0.04, archZ] as [number, number, number],
      camp: [campX, terrainHeight(campX, campZ, 1) - 0.03, campZ] as [number, number, number],
      fountain: [fountainX, terrainHeight(fountainX, fountainZ, 1) - 0.04, fountainZ] as [number, number, number],
    };
  }, []);

  const w2 = useMemo(() => {
    const outpostX = 8.2;
    const outpostZ = 8.8;
    const westBridgeX = -5.6;
    const eastDockX = 5.2;
    const fountainX = 1.8;
    const fountainZ = -2.4;
    const campX = 1.2;
    const campZ = 4.0;
    const citadelX = -0.6;
    const citadelZ = -14.8;

    return {
      outpost: [outpostX, terrainHeight(outpostX, outpostZ, 2) - 0.04, outpostZ] as [number, number, number],
      westBridge: [westBridgeX, -0.04, riverCenterZ(westBridgeX, 2)] as [number, number, number],
      eastDock: [eastDockX, -0.04, riverCenterZ(eastDockX, 2)] as [number, number, number],
      fountain: [fountainX, terrainHeight(fountainX, fountainZ, 2) - 0.04, fountainZ] as [number, number, number],
      camp: [campX, terrainHeight(campX, campZ, 2) - 0.03, campZ] as [number, number, number],
      citadel: [citadelX, terrainHeight(citadelX, citadelZ, 2) - 0.06, citadelZ] as [number, number, number],
    };
  }, []);

  if (worldNum === 2) {
    return (
      <group>
        {/* 1. Posto Avançado do Sudeste (início do Mundo 2) — Pórtico, barraca e fogueira */}
        <group position={w2.outpost} rotation={[0, -0.5, 0]} scale={1.25}>
          <GlbModel url="/models/statue-ring.glb" position={[0, 0, -0.4]} scale={1.35} />
          <GlbModel url="/models/stall-red.glb" position={[-0.95, 0, 0.55]} rotation={[0, 0.35, 0]} scale={1.05} />
          <GlbModel url="/models/sign.glb" position={[-1.4, 0, 1.35]} rotation={[0, 0.2, 0]} scale={0.95} />
          {isNight && <AdditiveGlow position={[0, 1.2, 0.2]} color="#ffb547" scale={2.4} opacity={0.7} />}
        </group>

        {/* Acampamento com fogueira no centro-sul + Fonte central das pontes */}
        <group position={w2.camp}>
          <GlbModel url="/models/campfire.glb" scale={1.3} />
          <AdditiveGlow position={[0, 0.55, 0]} color="#ff8a3d" scale={isNight ? 2.2 : 1.1} opacity={isNight ? 0.8 : 0.4} />
        </group>
        <GlbModel url="/models/fountain.glb" position={w2.fountain} scale={1.25} />
        <GlbModel
          url="/models/fence.glb"
          position={[7.6, terrainHeight(7.6, 8.6, 2), 8.6]}
          rotation={[0, -0.5, 0]}
          scale={1.05}
        />

        {/* 2. Ponte Principal Oeste (fases 16 -> 17) + Ponte Leste ornamental das junções */}
        <group position={w2.westBridge} rotation={[0, Math.PI / 2 - 0.14, 0]}>
          <GlbModel url="/models/bridge-wood.glb" position={[-0.84, 0.08, 0]} scale={[1.75, 1.35, 1.75]} />
          <GlbModel url="/models/bridge-wood.glb" position={[0.84, 0.08, 0]} scale={[1.75, 1.35, 1.75]} />
          {isNight && <AdditiveGlow position={[0, 1.1, 0]} color="#9d7cff" scale={2.5} opacity={0.62} />}
        </group>

        <group position={w2.eastDock} rotation={[0, Math.PI / 2 + 0.18, 0]}>
          <GlbModel url="/models/bridge-wood.glb" position={[-0.84, 0.08, 0]} scale={[1.65, 1.3, 1.65]} />
          <GlbModel url="/models/bridge-wood.glb" position={[0.84, 0.08, 0]} scale={[1.65, 1.3, 1.65]} />
        </group>

        <GlbModel
          url="/models/canoe.glb"
          position={[-0.6, -0.06, riverCenterZ(-0.6, 2) + 0.9]}
          rotation={[0, -0.4, 0]}
          scale={1.2}
        />

        {/* 3. Cidadela Gêmea das Junções (atrás do Chefe 21) */}
        <group position={w2.citadel} scale={1.35}>
          <GlbModel url="/models/tower-base.glb" position={[-1.4, 0, 0]} scale={1.05} />
          <GlbModel url="/models/tower-mid.glb" position={[-1.4, 0.78, 0]} scale={1.05} />
          <GlbModel url="/models/tower-mid.glb" position={[-1.4, 1.38, 0]} scale={1.05} />
          <GlbModel url="/models/tower-roof.glb" position={[-1.4, 1.98, 0]} scale={1.05} />
          <GlbModel url="/models/flag-banner.glb" position={[-1.4, 3.08, 0]} scale={1.1} />

          <GlbModel url="/models/tower-base.glb" position={[1.4, 0, 0]} scale={1.05} />
          <GlbModel url="/models/tower-mid.glb" position={[1.4, 0.78, 0]} scale={1.05} />
          <GlbModel url="/models/tower-mid.glb" position={[1.4, 1.38, 0]} scale={1.05} />
          <GlbModel url="/models/tower-roof.glb" position={[1.4, 1.98, 0]} scale={1.05} />
          <GlbModel url="/models/flag-banner.glb" position={[1.4, 3.08, 0]} scale={1.1} />

          <GlbModel url="/models/castle-gate.glb" position={[0, -0.04, 0.85]} scale={1.2} />

          {isNight && (
            <>
              <pointLight position={[0, 1.6, 1.8]} color="#ffb547" intensity={9} distance={10} decay={2} />
              <AdditiveGlow position={[-1.4, 3.4, 0.3]} color="#9d7cff" scale={2.6} opacity={0.62} />
              <AdditiveGlow position={[1.4, 3.4, 0.3]} color="#9d7cff" scale={2.6} opacity={0.62} />
            </>
          )}
        </group>
      </group>
    );
  }

  return (
    <group>
      {/* 1. Café da Raposa (início do Módulo 1) — peças modulares reais do Kenney Fantasy Town Kit */}
      <group position={w1.cafe} rotation={[0, 0.55, 0]} scale={1.35}>
        <GlbModel url="/models/house-wall-door.glb" position={[0, 0, 0.5]} />
        <GlbModel url="/models/house-wall-window.glb" position={[0, 0, -0.5]} rotation={[0, Math.PI, 0]} />
        <GlbModel url="/models/house-wall-window.glb" position={[0.5, 0, 0]} rotation={[0, Math.PI / 2, 0]} />
        <GlbModel url="/models/house-wall-window.glb" position={[-0.5, 0, 0]} rotation={[0, -Math.PI / 2, 0]} />
        <GlbModel url="/models/house-roof-gable.glb" position={[0, 1.0, 0]} scale={[1.08, 1.08, 1.08]} />
        {/* Barraca de café ao lado da casinha (afastada do círculo da Fase 1) */}
        <GlbModel url="/models/stall-red.glb" position={[1.35, 0, -0.65]} rotation={[0, -0.45, 0]} scale={0.95} />
        <GlbModel url="/models/sign.glb" position={[1.7, 0, 0.35]} rotation={[0, -0.4, 0]} scale={0.9} />
        {isNight && <AdditiveGlow position={[0.7, 1.15, 0.9]} scale={2.4} opacity={0.65} />}
      </group>

      {/* Fonte da pracinha + cerca de madeira */}
      <GlbModel url="/models/fountain.glb" position={w1.fountain} scale={1.1} />
      <GlbModel
        url="/models/fence.glb"
        position={[-6.4, terrainHeight(-6.4, 9.1), 9.1]}
        rotation={[0, 0.45, 0]}
        scale={1.05}
      />
      <GlbModel
        url="/models/fence.glb"
        position={[-5.1, terrainHeight(-5.1, 8.4), 8.4]}
        rotation={[0, 0.45, 0]}
        scale={1.05}
      />

      {/* Fogueira aconchegante perto da fase 5 (halo aditivo sem custo de pointLight) */}
      <group position={w1.camp}>
        <GlbModel url="/models/campfire.glb" scale={1.25} />
        <AdditiveGlow position={[0, 0.55, 0]} color="#ff8a3d" scale={isNight ? 2.2 : 1.1} opacity={isNight ? 0.78 : 0.38} />
      </group>

      {/* 2. Ponte de madeira sobre o rio + canoa na margem */}
      <group position={w1.bridge} rotation={[0, Math.PI / 2 - 0.12, 0]}>
        <GlbModel url="/models/bridge-wood.glb" position={[-0.84, 0.08, 0]} scale={[1.75, 1.35, 1.75]} />
        <GlbModel url="/models/bridge-wood.glb" position={[0.84, 0.08, 0]} scale={[1.75, 1.35, 1.75]} />
        {isNight && <AdditiveGlow position={[0, 1.1, 0]} scale={2.5} opacity={0.6} />}
      </group>

      <GlbModel
        url="/models/canoe.glb"
        position={[-4.6, -0.06, riverCenterZ(-4.6) + 0.95]}
        rotation={[0, 0.42, 0]}
        scale={1.15}
      />

      {/* 3. Arco de pedra na entrada da encosta norte */}
      <GlbModel
        url="/models/statue-ring.glb"
        position={w1.arch}
        rotation={[0, 0.7, 0]}
        scale={1.75}
      />

      {/* 4. Castelo e Torre no fim do Módulo 1 (atrás do Chefe) — Kenney Castle Kit */}
      <group position={w1.castle} scale={1.35}>
        <GlbModel url="/models/tower-base.glb" position={[0, 0, 0]} />
        <GlbModel url="/models/tower-mid.glb" position={[0, 0.78, 0]} />
        <GlbModel url="/models/tower-mid.glb" position={[0, 1.38, 0]} />
        <GlbModel url="/models/tower-roof.glb" position={[0, 1.98, 0]} />
        <GlbModel url="/models/flag-banner.glb" position={[0, 3.05, 0]} scale={1.05} />

        <GlbModel url="/models/tower-base.glb" position={[-1.65, -0.05, 0.5]} scale={0.85} />
        <GlbModel url="/models/tower-roof.glb" position={[-1.65, 0.62, 0.5]} scale={0.85} />
        <GlbModel url="/models/flag-pennant.glb" position={[-1.65, 1.62, 0.5]} scale={0.9} />

        <GlbModel url="/models/tower-base.glb" position={[1.65, -0.05, 0.5]} scale={0.85} />
        <GlbModel url="/models/tower-roof.glb" position={[1.65, 0.62, 0.5]} scale={0.85} />
        <GlbModel url="/models/flag-pennant.glb" position={[1.65, 1.62, 0.5]} scale={0.9} />

        <GlbModel url="/models/castle-gate.glb" position={[0, -0.04, 1.15]} scale={1.05} />

        {isNight && (
          <>
            <pointLight position={[0, 1.6, 1.9]} color="#ffb547" intensity={9} distance={10} decay={2} />
            <AdditiveGlow position={[0, 3.6, 0.6]} color="#8f7cff" scale={2.8} opacity={0.55} />
          </>
        )}
      </group>
    </group>
  );
}
