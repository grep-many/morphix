import { Camera } from "@mediapipe/camera_utils";
import { drawConnectors, drawLandmarks } from "@mediapipe/drawing_utils";
import {
  FACEMESH_TESSELATION,
  HAND_CONNECTIONS,
  Holistic,
  POSE_CONNECTIONS,
  type Results,
} from "@mediapipe/holistic";
import { useEffect, useRef, useState } from "react";
// Assuming useVideoRecognition is a Zustand store or similar custom hook
import { useVideoRecognition } from "@/hooks";
import { VideoIcon, VideoOffIcon } from "@/assets";

export const CameraWidget: React.FC = () => {
  const [start, setStart] = useState<boolean>(false);

  // Explicitly type the Refs
  const videoElement = useRef<HTMLVideoElement>(null);
  const drawCanvas = useRef<HTMLCanvasElement>(null);

  // Get store actions/state
  const setVideoElement = useVideoRecognition((state) => state.setVideoElement);

  /**
   * Logic to draw the landmarks onto the canvas
   */
  const drawResults = (results: Results) => {
    if (!drawCanvas.current || !videoElement.current) return;

    const canvasCtx = drawCanvas.current.getContext("2d");
    if (!canvasCtx) return;

    // Set canvas dimensions to match video stream
    drawCanvas.current.width = videoElement.current.videoWidth;
    drawCanvas.current.height = videoElement.current.videoHeight;

    canvasCtx.save();
    canvasCtx.clearRect(0, 0, drawCanvas.current.width, drawCanvas.current.height);

    // 1. Pose
    drawConnectors(canvasCtx, results.poseLandmarks, POSE_CONNECTIONS, {
      color: "#00cff7",
      lineWidth: 4,
    });
    drawLandmarks(canvasCtx, results.poseLandmarks, {
      color: "#ff0364",
      lineWidth: 2,
    });

    // 2. Face Tesselation
    drawConnectors(canvasCtx, results.faceLandmarks, FACEMESH_TESSELATION, {
      color: "#C0C0C070",
      lineWidth: 1,
    });

    // 3. Iris / Pupils (Iris tracking requires refineFaceLandmarks: true)
    if (results.faceLandmarks && results.faceLandmarks.length === 478) {
      drawLandmarks(
        canvasCtx,
        [results.faceLandmarks[468], results.faceLandmarks[473]], // Corrected indices for left/right pupils
        { color: "#ffe603", lineWidth: 2 },
      );
    }

    // 4. Hands
    const handStyle = [
      { color: "#eb1064", connect: "#00cff7" }, // Left
      { color: "#ff0364", connect: "#22c3e3" }, // Right
    ];

    [results.leftHandLandmarks, results.rightHandLandmarks].forEach((hand, index) => {
      if (hand) {
        drawConnectors(canvasCtx, hand, HAND_CONNECTIONS, {
          color: handStyle[index].connect,
          lineWidth: 5,
        });
        drawLandmarks(canvasCtx, hand, {
          color: handStyle[index].color,
          lineWidth: 2,
        });
      }
    });

    canvasCtx.restore();
  };

  useEffect(() => {
    let camera: Camera | null = null;
    let holistic: Holistic | null = null;

    if (!start) {
      setVideoElement(null);
      return;
    }

    // Check if video is already being used elsewhere via store
    if (useVideoRecognition.getState().videoElement) {
      return;
    }

    if (videoElement.current) {
      setVideoElement(videoElement.current);

      holistic = new Holistic({
        locateFile: (file) =>
          `https://cdn.jsdelivr.net/npm/@mediapipe/holistic@0.5.1635989137/${file}`,
      });

      holistic.setOptions({
        modelComplexity: 1,
        smoothLandmarks: true,
        minDetectionConfidence: 0.7,
        minTrackingConfidence: 0.7,
        refineFaceLandmarks: true,
      });

      holistic.onResults((results: Results) => {
        drawResults(results);
        useVideoRecognition.getState().resultsCallback?.(results);
      });

      camera = new Camera(videoElement.current, {
        onFrame: async () => {
          if (videoElement.current && holistic) {
            await holistic.send({ image: videoElement.current });
          }
        },
        width: 640,
        height: 480,
      });

      camera.start();
    }

    return () => {
      camera?.stop();
      holistic?.close();
    };
  }, [start, setVideoElement]);

  return (
    <>
      <button
        onClick={() => setStart((prev) => !prev)}
        className={`fixed right-4 bottom-4 cursor-pointer ${
          start ? "bg-red-500 hover:bg-red-700" : "bg-indigo-400 hover:bg-indigo-700"
        } z-20 flex items-center justify-center rounded-full p-4 text-white drop-shadow-sm transition-colors duration-200`}
      >
        {!start ? <VideoIcon /> : <VideoOffIcon />}
      </button>

      <div
        className={`absolute right-4 bottom-24 z-999999 h-60 w-[320px] overflow-hidden rounded-[20px] ${
          !start ? "hidden" : ""
        }`}
      >
        <canvas ref={drawCanvas} className="absolute top-0 left-0 z-10 h-full w-full bg-black/50" />
        <video
          ref={videoElement}
          className="absolute top-0 left-0 z-0 h-full w-full"
          playsInline
          muted
        />
      </div>
    </>
  );
};
