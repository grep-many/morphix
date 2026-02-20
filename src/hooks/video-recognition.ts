import { create } from "zustand";
import type { Results } from "@mediapipe/holistic";

interface VideoRecognitionState {
  videoElement: HTMLVideoElement | null;
  resultsCallback: ((results: Results) => void) | null;

  setVideoElement: (videoElement: HTMLVideoElement | null) => void;
  setResultsCallback: (callback: (results: Results) => void) => void;
}

export const useVideoRecognition = create<VideoRecognitionState>((set) => ({
  videoElement: null,
  resultsCallback: null,

  setVideoElement: (videoElement) => set({ videoElement }),
  setResultsCallback: (resultsCallback) => set({ resultsCallback }),
}));
