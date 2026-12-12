import type { AnimePetState } from "./contracts";

export type AnimePetEvent =
  | "TICK"
  | "CLICK"
  | "DOUBLE_CLICK"
  | "DRAG_START"
  | "DRAG_END"
  | "INTERACTION"
  | "CELEBRATE"
  | "HIDE";

export function nextAnimePetState(state: AnimePetState, event: AnimePetEvent): AnimePetState {
  if (event === "HIDE") return "HIDDEN";
  if (state === "HIDDEN") return event === "CLICK" ? "IDLE" : "HIDDEN";
  if (event === "DRAG_START") return "DRAG";
  if (event === "DRAG_END") return "LAND";
  if (event === "DOUBLE_CLICK") return "SPECIAL_ACTION";
  if (event === "CLICK") return "CLICK_REACTION";
  if (event === "INTERACTION") return "INTERACT";
  if (event === "CELEBRATE") return "CELEBRATE";
  if (event === "TICK" && state === "JUMP") return "FALL";
  if (event === "TICK" && state === "FALL") return "LAND";
  if (event === "TICK" && state === "RUN") return "WALK";
  if (event === "TICK" && state === "SLEEP") return "IDLE";
  if (event === "TICK" && state === "LAND") return "IDLE";
  if (event === "TICK" && ["CLICK_REACTION", "SPECIAL_ACTION", "INTERACT", "CELEBRATE"].includes(state)) return "IDLE";
  return state;
}

export function getAnimePetStateDuration(state: AnimePetState) {
  switch (state) {
    case "CLICK_REACTION":
      return 550;
    case "SPECIAL_ACTION":
      return 1200;
    case "INTERACT":
      return 900;
    case "CELEBRATE":
      return 1100;
    case "LAND":
      return 320;
    default:
      return 0;
  }
}
