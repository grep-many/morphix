import * as THREE from "three";
import { useCallback, useEffect, useMemo, useRef, type JSX } from "react";
import { useFrame, useThree, useLoader } from "@react-three/fiber";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import { VRMLoaderPlugin, VRMUtils, type VRM, type VRMHumanBoneName } from "@pixiv/three-vrm";
import {
  Face,
  Hand,
  Pose,
  type HandKeys,
  type Side,
  type TFace,
  type THand,
  type TPose,
} from "kalidokit";
import { useControls } from "leva";

import { useVideoRecognition } from "@/hooks";
import { remapMixamoAnimationToVrm } from "@/utils";
import type { NormalizedLandmarkList, Results } from "@mediapipe/holistic";
import { FBXBreathingIdle, FBXSwingDancing, FBXThrillerPart2 } from "@/assets";

type GroupProps = JSX.IntrinsicElements["group"];

const tmpQuat = new THREE.Quaternion();
const tmpEuler = new THREE.Euler();
const lookAtDestination = new THREE.Vector3(0, 0, 0);
const lookAtWorldPosition = new THREE.Vector3();

type ResultsWithWorldLandmarks = Results & {
  poseWorldLandmarks?: NormalizedLandmarkList;
  za?: NormalizedLandmarkList;
};

interface VRMAvatarProps extends GroupProps {
  avatar: string;
  rotationY?: number;
}

export const VRMAvatar: React.FC<VRMAvatarProps> = ({ avatar, rotationY = 0, ...props }) => {
  const gltf = useLoader(GLTFLoader, avatar, (loader) => {
    loader.register((parser) => new VRMLoaderPlugin(parser));
  });

  const scene = gltf.scene;
  const currentVrm: VRM = gltf.userData.vrm;

  const [assetA, assetB, assetC] = useLoader(FBXLoader, [
    FBXSwingDancing,
    FBXThrillerPart2,
    FBXBreathingIdle,
  ]);

  // 2. Animation Mixer
  const mixer = useMemo(() => new THREE.AnimationMixer(scene), [scene]);
  const actions = useMemo(() => {
    const clips = [assetA, assetB, assetC].map((asset, i) => {
      const clip = remapMixamoAnimationToVrm(currentVrm, asset);
      clip.name = ["Swing Dancing", "Thriller Part 2", "Idle"][i];
      const action = mixer.clipAction(clip);
      return action;
    });
    return { "Swing Dancing": clips[0], "Thriller Part 2": clips[1], Idle: clips[2] };
  }, [currentVrm, assetA, assetB, assetC, mixer]);

  // 3. Setup and Refs
  const riggedFace = useRef<TFace | null>(null);
  const riggedPose = useRef<TPose | null>(null);
  const riggedLeftHand = useRef<THand<"Left"> | null>(null);
  const riggedRightHand = useRef<THand<"Right"> | null>(null);

  const lookAtTarget = useRef(new THREE.Object3D());
  const camera = useThree((state) => state.camera);

  const videoElement = useVideoRecognition((state) => state.videoElement);
  const setResultsCallback = useVideoRecognition((state) => state.setResultsCallback);

  useEffect(() => {
    camera.add(lookAtTarget.current);
    VRMUtils.removeUnnecessaryVertices(scene);
    VRMUtils.combineSkeletons(scene);
    VRMUtils.combineMorphs(currentVrm);
    scene.traverse((obj) => {
      obj.frustumCulled = false;
    });
  }, [scene, currentVrm, camera]);

  // 4. Mocap Callback
  const resultsCallback = useCallback(
    (results: Results) => {
      if (!videoElement || !currentVrm) return;

      if (results.faceLandmarks) {
        riggedFace.current =
          Face.solve(results.faceLandmarks, {
            runtime: "mediapipe",
            video: videoElement,
            imageSize: { width: 640, height: 480 },
          }) ?? null;
      }

      const extendedResults = results as ResultsWithWorldLandmarks;
      const worldPose = extendedResults.poseWorldLandmarks ?? extendedResults.za;
      if (worldPose && results.poseLandmarks) {
        riggedPose.current =
          Pose.solve(worldPose, results.poseLandmarks, {
            runtime: "mediapipe",
            video: videoElement,
          }) ?? null;
      }

      if (results.leftHandLandmarks)
        riggedRightHand.current = Hand.solve(results.leftHandLandmarks, "Right") ?? null;
      if (results.rightHandLandmarks)
        riggedLeftHand.current = Hand.solve(results.rightHandLandmarks, "Left") ?? null;
    },
    [videoElement, currentVrm],
  );

  useEffect(() => {
    setResultsCallback(resultsCallback);
  }, [resultsCallback, setResultsCallback]);

  // 5. Helpers
  const rotateBone = (
    boneName: VRMHumanBoneName,
    value: { x: number; y: number; z: number } | undefined,
    slerpFactor: number,
    flip = { x: 1, y: 1, z: 1 },
  ) => {
    if (!value) return;
    const bone = currentVrm.humanoid?.getNormalizedBoneNode(boneName);
    if (!bone) return;
    tmpEuler.set(value.x * flip.x, value.y * flip.y, value.z * flip.z);
    tmpQuat.setFromEuler(tmpEuler);
    bone.quaternion.slerp(tmpQuat, slerpFactor);
  };

  const { animation, ...expressions } = useControls("VRM", {
    aa: { value: 0, min: 0, max: 1 },
    ih: { value: 0, min: 0, max: 1 },
    ee: { value: 0, min: 0, max: 1 },
    oh: { value: 0, min: 0, max: 1 },
    ou: { value: 0, min: 0, max: 1 },
    blinkLeft: { value: 0, min: 0, max: 1 },
    blinkRight: { value: 0, min: 0, max: 1 },
    angry: { value: 0, min: 0, max: 1 },
    sad: { value: 0, min: 0, max: 1 },
    happy: { value: 0, min: 0, max: 1 },
    animation: { options: ["None", "Idle", "Swing Dancing", "Thriller Part 2"], value: "Idle" },
  });

  // 6. Frame Loop
  useFrame((_, delta) => {
    if (!currentVrm) return;

    if (!videoElement) {
      mixer.update(delta);
      if (animation !== "None") {
        const action = actions[animation as keyof typeof actions];
        if (action && !action.isRunning()) action.play();
      }
      Object.entries(expressions).forEach(([name, val]) => {
        if (typeof val === "number") currentVrm.expressionManager?.setValue(name, val);
      });
    } else {
      mixer.stopAllAction();

      if (riggedFace.current) {
        const f = riggedFace.current;
        const mouth = f.mouth.shape;
        currentVrm.expressionManager?.setValue("aa", mouth.A);
        currentVrm.expressionManager?.setValue("ih", mouth.I);
        currentVrm.expressionManager?.setValue("ee", mouth.E);
        currentVrm.expressionManager?.setValue("oh", mouth.O);
        currentVrm.expressionManager?.setValue("ou", mouth.U);
        currentVrm.expressionManager?.setValue("blinkLeft", 1 - f.eye.l);
        currentVrm.expressionManager?.setValue("blinkRight", 1 - f.eye.r);

        lookAtDestination.set(-2 * f.pupil.x, 2 * f.pupil.y, 1);
        lookAtTarget.current.position.lerp(lookAtDestination, delta * 5);
        currentVrm.lookAt?.lookAt(lookAtTarget.current.getWorldPosition(lookAtWorldPosition));
        rotateBone("neck", f.head, delta * 5, { x: 0.5, y: 0.5, z: 0.5 });
      }

      if (riggedPose.current) {
        const p = riggedPose.current;
        rotateBone("spine", p.Spine, delta * 5, { x: 0.3, y: 0.3, z: 0.3 });
        rotateBone("hips", p.Hips.rotation, delta * 5);
        rotateBone("leftUpperArm", p.LeftUpperArm, delta * 5);
        rotateBone("leftLowerArm", p.LeftLowerArm, delta * 5);
        rotateBone("rightUpperArm", p.RightUpperArm, delta * 5);
        rotateBone("rightLowerArm", p.RightLowerArm, delta * 5);
      }

      // --- Fixed Finger Logic ---
      const fingers = ["Ring", "Index", "Middle", "Thumb", "Little"] as const;
      const segments = ["Proximal", "Intermediate", "Distal"] as const;

      const processHand = <S extends Side>(ref: THand<S> | null, side: S) => {
        if (!ref) return;
        const sidePrefix = side;
        const boneSide = side === "Left" ? "left" : "right";

        fingers.forEach((f) => {
          segments.forEach((s) => {
            const boneName = `${boneSide}${f}${s}` as VRMHumanBoneName;
            // The key on Kalidokit hands matches "LeftIndexProximal" etc.
            const dataKey = `${sidePrefix}${f}${s}` as HandKeys<S>;
            rotateBone(boneName, ref[dataKey], delta * 12);
          });
        });
      };

      processHand(riggedLeftHand.current, "Left");
      processHand(riggedRightHand.current, "Right");
    }

    currentVrm.update(delta);
  });

  return (
    <group {...props}>
      <primitive object={scene} rotation-y={rotationY} />
    </group>
  );
};
