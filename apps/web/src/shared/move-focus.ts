let isKeyboardInUse = false;

addEventListener("keydown", () => (isKeyboardInUse = true), { capture: true });
addEventListener("pointerdown", () => (isKeyboardInUse = false), { capture: true });

export function moveFocus(element: HTMLElement) {
  element.focus({ focusVisible: isKeyboardInUse });
}
