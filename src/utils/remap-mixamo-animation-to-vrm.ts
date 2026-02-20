import * as THREE from "three";
import { VRM, VRMHumanBoneName } from "@pixiv/three-vrm";
import { mixamoVRMRigMap } from "@/utils";

/**
 * Remaps Mixamo animation tracks to a VRM compatible AnimationClip.
 * @param vrm The target VRM instance.
 * @param asset The source Mixamo asset (GLTF/FBX) containing animations.
 */
export function remapMixamoAnimationToVrm(
  vrm: VRM,
  asset: THREE.Group | THREE.Object3D | any, // asset is often the result of GLTFLoader
): THREE.AnimationClip {
  const rawClip = THREE.AnimationClip.findByName(
    asset.animations as THREE.AnimationClip[],
    "mixamo.com",
  );

  if (!rawClip) {
    throw new Error("Could not find 'mixamo.com' animation in asset.");
  }

  const clip = rawClip.clone();
  const tracks: THREE.KeyframeTrack[] = [];

  const restRotationInverse = new THREE.Quaternion();
  const parentRestWorldRotation = new THREE.Quaternion();
  const _quatA = new THREE.Quaternion();
  const _vec3 = new THREE.Vector3();

  // 1. Calculate Scale Adjustment
  const mixamoHips = asset.getObjectByName("mixamorigHips");
  if (!mixamoHips) throw new Error("Mixamo Hips not found");

  const motionHipsHeight = mixamoHips.position.y;

  // Get VRM Hips info safely
  const vrmHipsNode = vrm.humanoid?.getNormalizedBoneNode("hips");
  if (!vrmHipsNode) throw new Error("VRM Hips not found");

  const vrmHipsY = vrmHipsNode.getWorldPosition(_vec3).y;
  const vrmRootY = vrm.scene.getWorldPosition(new THREE.Vector3()).y;
  const vrmHipsHeight = Math.abs(vrmHipsY - vrmRootY);
  const hipsPositionScale = vrmHipsHeight / motionHipsHeight;

  // 2. Process Tracks
  clip.tracks.forEach((track) => {
    const trackSplitted = track.name.split(".");
    const mixamoRigName = trackSplitted[0];
    const propertyName = trackSplitted[1];

    // Map mixamo name to VRM bone name, then get the actual node name in the scene
    const vrmBoneName = mixamoVRMRigMap[
      mixamoRigName as keyof typeof mixamoVRMRigMap
    ] as VRMHumanBoneName;
    const vrmNode = vrm.humanoid?.getNormalizedBoneNode(vrmBoneName);
    const vrmNodeName = vrmNode?.name;

    const mixamoRigNode = asset.getObjectByName(mixamoRigName);

    if (vrmNodeName && mixamoRigNode) {
      // Store rotations for coordinate space conversion
      mixamoRigNode.getWorldQuaternion(restRotationInverse).invert();
      if (mixamoRigNode.parent) {
        mixamoRigNode.parent.getWorldQuaternion(parentRestWorldRotation);
      } else {
        parentRestWorldRotation.identity();
      }

      if (track instanceof THREE.QuaternionKeyframeTrack) {
        // Convert rotation to normalized space
        for (let i = 0; i < track.values.length; i += 4) {
          _quatA.fromArray(track.values, i);

          // Transformation: ParentWorld * CurrentTrack * InvRestWorld
          _quatA.premultiply(parentRestWorldRotation).multiply(restRotationInverse);

          _quatA.toArray(track.values, i);
        }

        tracks.push(
          new THREE.QuaternionKeyframeTrack(
            `${vrmNodeName}.${propertyName}`,
            track.times,
            track.values.map((v, i) => (vrm.meta?.metaVersion === "0" && i % 2 === 0 ? -v : v)),
          ),
        );
      } else if (track instanceof THREE.VectorKeyframeTrack) {
        const value = Array.from(track.values).map(
          (v, i) => (vrm.meta?.metaVersion === "0" && i % 3 !== 1 ? -v : v) * hipsPositionScale,
        );

        tracks.push(
          new THREE.VectorKeyframeTrack(`${vrmNodeName}.${propertyName}`, track.times, value),
        );
      }
    }
  });

  return new THREE.AnimationClip("vrmAnimation", clip.duration, tracks);
}
