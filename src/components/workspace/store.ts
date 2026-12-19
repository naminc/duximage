import { createStore } from "zustand/vanilla";
import { defaults, type Options } from "@/lib/contracts";
import type { ToolId } from "@/features/tools";

type State = {
  options: Options; past: Options[]; future: Options[];
  update: (patch: Partial<Options>, record?: boolean) => void;
  commit: (previous: Options) => void;
  reset: () => void; undo: () => void; redo: () => void;
};

export function optionStore(tool: ToolId) {
  return createStore<State>((set) => ({
    options: defaults(tool), past: [], future: [],
    update: (patch, record = true) => set(state => ({ options: { ...state.options, ...patch }, past: record ? [...state.past.slice(-29), state.options] : state.past, future: [] })),
    commit: previous => set(state => ({ past: [...state.past.slice(-29), previous], future: [] })),
    reset: () => set(state => ({ options: defaults(tool), past: [...state.past.slice(-29), state.options], future: [] })),
    undo: () => set(state => {
      const previous = state.past.at(-1);
      return previous ? { options: previous, past: state.past.slice(0, -1), future: [state.options, ...state.future] } : state;
    }),
    redo: () => set(state => {
      const next = state.future[0];
      return next ? { options: next, past: [...state.past.slice(-29), state.options], future: state.future.slice(1) } : state;
    })
  }));
}
