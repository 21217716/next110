import { create } from 'zustand'

/** 纯 UI 状态：弹窗开关，与业务 store 分离 */
interface UiState {
  previewCameraId: string | null
  commsApplyOpen: boolean
  openVideoPreview: (cameraId: string) => void
  closeVideoPreview: () => void
  openCommsApply: () => void
  closeCommsApply: () => void
}

export const useUiStore = create<UiState>((set) => ({
  previewCameraId: null,
  commsApplyOpen: false,
  openVideoPreview: (cameraId) => set({ previewCameraId: cameraId }),
  closeVideoPreview: () => set({ previewCameraId: null }),
  openCommsApply: () => set({ commsApplyOpen: true }),
  closeCommsApply: () => set({ commsApplyOpen: false }),
}))
