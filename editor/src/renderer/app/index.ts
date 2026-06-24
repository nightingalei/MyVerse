import type { EditorState } from "../core/editor-state.js";

export interface MapEditorApp {
  readonly state: EditorState;
  mount(root: HTMLElement): void;
}
