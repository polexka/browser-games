export type GlitchType =
  | 'icon_drift'
  | 'cursor_lag'
  | 'fake_popup'
  | 'text_corruption'
  | 'flicker'
  | 'ghost_cursor'

export interface FakePopup {
  id: string
  title: string
  message: string
}
