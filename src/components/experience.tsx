import { useRef } from "react";
import { CameraControls, Environment, Gltf } from "@react-three/drei";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import { useControls } from "leva";
import { VRMAvatar } from "@/components/vrm-avatar";

// Assets imported from your index/assets file
import {
  SoundStageFinalGLB,
  VRM262410318834873893,
  VRM3636451243928341470,
  VRM3859814441197244330,
  VRM8087383217573817818,
} from "@/assets";

export const Experience = () => {
  const controlsRef = useRef<CameraControls>(null);

  const avatarMap = {
    "Avatar 1": VRM262410318834873893,
    "Avatar 2": VRM3636451243928341470,
    "Avatar 3": VRM8087383217573817818,
    "Avatar 4": VRM3859814441197244330,
  } as const;
  type AvatarKey = keyof typeof avatarMap;

  const { avatar: avatarKey } = useControls("VRM", {
    avatar: {
      value: "Avatar 4" as AvatarKey,
      options: Object.keys(avatarMap) as AvatarKey[],
    },
  });
  const avatar = avatarMap[avatarKey as AvatarKey];
  const avatarRotationY = avatarKey !== "Avatar 2" ? Math.PI : 0;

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
        {/* avatar here is now the path/URL provided by your asset import */}
        <VRMAvatar key={avatar} avatar={avatar} rotationY={avatarRotationY} />

        <Gltf src={SoundStageFinalGLB} position-z={-1.4} position-x={-0.5} scale={0.65} />
      </group>

      <EffectComposer>
        <Bloom mipmapBlur intensity={0.7} />
      </EffectComposer>
    </>
  );
};
