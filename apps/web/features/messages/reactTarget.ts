/** Ephemeral target for emoji → reaction (not composer insert). */
let reactTarget: { channelId: string; messageId: string } | null = null;

export function setReactTarget(target: { channelId: string; messageId: string } | null) {
  reactTarget = target;
}

export function takeReactTarget() {
  const t = reactTarget;
  reactTarget = null;
  return t;
}

export function peekReactTarget() {
  return reactTarget;
}
