import { SoundStageFinalGLB } from "@/assets";
import { CameraControls, Environment, Gltf } from "@react-three/drei";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import { useRef } from "react";

export const Experience = () => {
  const controlsRef = useRef<CameraControls>(null);
  return (
    <>
      <CameraControls
        ref={controlsRef}
        maxPolarAngle={Math.PI / 2}
        minDistance={1}
        maxDistance={10}
      />
      <Environment preset="sunset" />
      <directionalLight intensity={2} position={[10, 10, 5]} />
      <directionalLight intensity={2} position={[-10, 10, 2]} />

      <group position-y={-1.25}>
        <Gltf src={SoundStageFinalGLB} position-z={-1.4} position-x={-0.5} scale={0.65} />
      </group>
      <EffectComposer>
        <Bloom minmapBlur intensity={0.7} />
      </EffectComposer>
    </>
  );
};
