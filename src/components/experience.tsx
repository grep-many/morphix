import { SoundStageFinalGLB, VRM262410318834873893, VRM3636451243928341470, VRM3859814441197244330, VRM8087383217573817818 } from "@/assets";
import { CameraControls, Environment, Gltf } from "@react-three/drei";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import { useControls } from "leva";
import { useRef } from "react";

export const Experience = () => {
  const controlsRef = useRef<CameraControls>(null);

  const { avatar } = useControls("VRM", {
    avatar: {
      value: VRM3859814441197244330,
      options: {
        VRM262410318834873893,
        VRM3636451243928341470,
        VRM8087383217573817818,
        VRM3859814441197244330,
      },
    },
  });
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
