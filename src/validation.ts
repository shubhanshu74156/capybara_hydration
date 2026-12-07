export const SOURCES = ['Water', 'Tea', 'Juice', 'Milk', 'Coconut water', 'Soup', 'Other'] as const;
export const MIN_NOTE_LENGTH = 15;

export type NoteCheck = { ok: boolean; message: string };

export function validateNote(source: string | null, text: string): NoteCheck {
  const t = text.trim();
  if (!source) return { ok: false, message: 'Pick what you drank.' };
  if (t.length < MIN_NOTE_LENGTH) {
    return { ok: false, message: `${MIN_NOTE_LENGTH - t.length} more characters needed.` };
  }
  const distinctChars = new Set(t.toLowerCase().replace(/\s/g, '')).size;
  if (distinctChars < 5) {
    return { ok: false, message: 'Write a real description, not repeated characters.' };
  }
  if (t.split(/\s+/).length < 3) {
    return { ok: false, message: 'Use at least 3 words (e.g. "500ml glass of water").' };
  }
  return { ok: true, message: 'Looks good.' };
}
