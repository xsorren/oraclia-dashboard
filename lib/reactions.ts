/**
 * Emojis de las reacciones del muro flash. Misma lista y orden que la migración
 * 20261217213442 del repo oraclia, la Edge Function flash-reactions y las dos apps.
 * La base guarda la clave; acá se traduce a emoji para mostrarla.
 */
export const REACTIONS: Array<{ key: string; emoji: string; label: string }> = [
  { key: 'heart', emoji: '❤️', label: 'Corazón' },
  { key: 'pray', emoji: '🙏', label: 'Manos juntas' },
  { key: 'sparkles', emoji: '✨', label: 'Brillos' },
  { key: 'wow', emoji: '😮', label: 'Sorpresa' },
  { key: 'sad', emoji: '😢', label: 'Lágrima' },
  { key: 'fire', emoji: '🔥', label: 'Fuego' },
  { key: 'moved', emoji: '🥹', label: 'Emoción' },
  { key: 'love', emoji: '😍', label: 'Enamorada' },
  { key: 'crystal', emoji: '🔮', label: 'Bola de cristal' },
  { key: 'moon', emoji: '🌙', label: 'Luna' },
  { key: 'clap', emoji: '👏', label: 'Aplausos' },
  { key: 'purple_heart', emoji: '💜', label: 'Corazón violeta' },
];

const BY_KEY = new Map(REACTIONS.map((reaction) => [reaction.key, reaction]));

export function reactionEmoji(key: string): string {
  return BY_KEY.get(key)?.emoji ?? '❔';
}

export function reactionLabel(key: string): string {
  return BY_KEY.get(key)?.label ?? key;
}

/** Orden del selector, para desempatar. */
export function reactionOrder(key: string): number {
  const index = REACTIONS.findIndex((reaction) => reaction.key === key);
  return index === -1 ? REACTIONS.length : index;
}
