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
      <directionalLight intensity={2} position={[-10, 10, 5]} />

      <group>
        <Gltf src={SoundStageFinalGLB} position={[0, -0.25, -1.4]} scale={0.05} />
      </group>
      <EffectComposer>
        <Bloom minmapBlur intensity={0.7} />
      </EffectComposer>
    </>
  );
};
