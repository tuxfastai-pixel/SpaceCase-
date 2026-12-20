export type PhotoControlState = "loading" | "unavailable" | "collect-only" | "storage-unavailable" | "ready";

export function photoControls(input: {pending: boolean; loaded: boolean; blocked: boolean; open: boolean; storageReady: boolean}): PhotoControlState {
  if (input.pending) return "loading";
  if (!input.loaded || input.blocked) return "unavailable";
  if (!input.open) return "collect-only";
  return input.storageReady ? "ready" : "storage-unavailable";
}

export function canCollectPhotos(state: PhotoControlState) {
  return state === "collect-only" || state === "storage-unavailable" || state === "ready";
}

export function canUploadPhotos(state: PhotoControlState) {
  return state === "ready";
}
