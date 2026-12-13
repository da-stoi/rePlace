export interface FaceDetails {
  leftEye: [number, number]
  rightEye: [number, number]
  mouth: [number, number]
  mouthType: 'arch' | 'ellipse'
}

export interface ScreenCreatorProps {
  theme: 'dark' | 'light'
  faceDetails: FaceDetails
  linkedEyes: boolean
}

export interface CreatorSidebarProps extends ScreenCreatorProps {
  onFaceDetailChange: (updatedFaceDetail: FaceDetails) => void
  onThemeChange: (newTheme: 'dark' | 'light') => void
  onLinkEyesChange: (value: boolean) => void
  onSave: () => void
  onCancel: () => void
}
