import { useMemo } from 'react';
import type { Theme } from '../../shared/profile';
import { GlbModel } from './models';
import { riverCenterZ, terrainHeight } from './layout';

/** Marcos arquitetônicos montados exclusivamente com modelos GLB prontos (Kenney Fantasy Town, Castle e Nature Kits). */
export function ValleyLandmarks({ theme }: { theme: Theme }) {
  const positions = useMemo(() => {
    const cafeX = -9.4;
    const cafeZ = 10.6;
    const cafeY = terrainHeight(cafeX, cafeZ);

    const bridgeX = -0.2;
    const bridgeZ = riverCenterZ(bridgeX);

    const castleX = 0.6;
    const castleZ = -14.8;
    const castleY = terrainHeight(castleX, castleZ);

    const archX = -0.85;
    const archZ = -5.0;
    const archY = terrainHeight(archX, archZ);

    const campX = 7.4;
    const campZ = 5.2;
    const campY = terrainHeight(campX, campZ);

    const fountainX = -4.0;
    const fountainZ = 8.4;
    const fountainY = terrainHeight(fountainX, fountainZ);

    return {
      cafe: [cafeX, cafeY - 0.04, cafeZ] as [number, number, number],
      bridge: [bridgeX, -0.04, bridgeZ] as [number, number, number],
      castle: [castleX, castleY - 0.06, castleZ] as [number, number, number],
      arch: [archX, archY - 0.04, archZ] as [number, number, number],
      camp: [campX, campY - 0.03, campZ] as [number, number, number],
      fountain: [fountainX, fountainY - 0.04, fountainZ] as [number, number, number],
    };
  }, []);

  const isNight = theme === 'night';

  return (
    <group>
      {/* 1. Café da Raposa (início do Módulo 1) — peças modulares reais do Kenney Fantasy Town Kit */}
      <group position={positions.cafe} rotation={[0, 0.55, 0]} scale={1.35}>
        <GlbModel url="/models/house-wall-door.glb" position={[0, 0, 0.5]} />
        <GlbModel url="/models/house-wall-window.glb" position={[0, 0, -0.5]} rotation={[0, Math.PI, 0]} />
        <GlbModel url="/models/house-wall-window.glb" position={[0.5, 0, 0]} rotation={[0, Math.PI / 2, 0]} />
        <GlbModel url="/models/house-wall-window.glb" position={[-0.5, 0, 0]} rotation={[0, -Math.PI / 2, 0]} />
        <GlbModel url="/models/house-roof-gable.glb" position={[0, 1.0, 0]} scale={[1.08, 1.08, 1.08]} />
        {/* Barraca de café ao lado da casinha (afastada do círculo da Fase 1) */}
        <GlbModel url="/models/stall-red.glb" position={[1.35, 0, -0.65]} rotation={[0, -0.45, 0]} scale={0.95} />
        <GlbModel url="/models/sign.glb" position={[1.7, 0, 0.35]} rotation={[0, -0.4, 0]} scale={0.9} />
        {isNight && (
          <pointLight position={[0.8, 1.3, 1.2]} color="#ffb547" intensity={7} distance={8} decay={2} />
        )}
      </group>

      {/* Fonte da pracinha + cerca de madeira */}
      <GlbModel url="/models/fountain.glb" position={positions.fountain} scale={1.1} />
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

      {/* Fogueira aconchegante perto da fase 3 */}
      <group position={positions.camp}>
        <GlbModel url="/models/campfire.glb" scale={1.25} />
        <pointLight
          position={[0, 0.7, 0]}
          color="#ff8a3d"
          intensity={isNight ? 8 : 2}
          distance={isNight ? 9 : 4}
          decay={2}
        />
      </group>

      {/* 2. Ponte de madeira sobre o rio + canoa na margem */}
      <group position={positions.bridge} rotation={[0, Math.PI / 2 - 0.12, 0]}>
        <GlbModel url="/models/bridge-wood.glb" position={[-0.84, 0.08, 0]} scale={[1.75, 1.35, 1.75]} />
        <GlbModel url="/models/bridge-wood.glb" position={[0.84, 0.08, 0]} scale={[1.75, 1.35, 1.75]} />
        {isNight && (
          <pointLight position={[0, 1.4, 0]} color="#ffb547" intensity={7} distance={9} decay={2} />
        )}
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
        position={positions.arch}
        rotation={[0, 0.7, 0]}
        scale={1.75}
      />

      {/* 4. Castelo e Torre no fim do Módulo 1 (atrás do Chefe) — Kenney Castle Kit */}
      <group position={positions.castle} scale={1.35}>
        {/* Torre central alta (encaixe justo sem vãos) */}
        <GlbModel url="/models/tower-base.glb" position={[0, 0, 0]} />
        <GlbModel url="/models/tower-mid.glb" position={[0, 0.78, 0]} />
        <GlbModel url="/models/tower-mid.glb" position={[0, 1.38, 0]} />
        <GlbModel url="/models/tower-roof.glb" position={[0, 1.98, 0]} />
        <GlbModel url="/models/flag-banner.glb" position={[0, 3.05, 0]} scale={1.05} />

        {/* Torres laterais + portão */}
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
            <pointLight position={[0, 3.6, 0.6]} color="#8f7cff" intensity={4.5} distance={9} decay={2} />
          </>
        )}
      </group>
    </group>
  );
}
