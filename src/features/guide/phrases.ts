/**
 * Everything Worti says to the child, in German, grouped by situation.
 * `{name}` is replaced with the child's name. Add a line to a pool and it is
 * picked up automatically — no other code needs to change.
 */
export const GUIDE_PHRASES = {
  hello: [
    'Hallo, {name}!',
    'Schön, dich zu sehen, {name}!',
    'Hallo {name}! Ich freue mich auf dich!',
  ],
  praise: [
    'Das machst du toll, {name}!',
    'Super, weiter so!',
    'Das hast du wunderbar gemacht!',
    'Klasse, {name}!',
    'Prima gemacht!',
    'Richtig, {name}!',
  ],
  tryAgain: [
    'Versuch es noch einmal!',
    'Fast, {name}! Versuch es noch einmal!',
    'Kein Problem! Probier es noch einmal!',
    'Schau noch einmal genau hin!',
  ],
  newAdventure: [
    'Bist du bereit für ein neues Abenteuer?',
    'Bereit für ein neues Abenteuer, {name}?',
    'Komm, {name}! Wohin gehen wir heute?',
  ],
  breakTime: [
    'Möchtest du eine kleine Pause machen?',
    '{name}, möchtest du eine kleine Pause machen?',
  ],
  // Mal-Atelier
  atelierWelcome: [
    'Was möchtest du malen, {name}?',
    'Willkommen im Mal-Atelier, {name}!',
    'Such dir ein Bild aus, {name}!',
  ],
  askColor: [
    'Welche Farbe möchtest du?',
    'Welche Farbe nimmst du, {name}?',
    'Such dir eine Farbe aus!',
  ],
  paintPraise: [
    'Du malst wunderschön!',
    'Das machst du toll, {name}!',
    'Super, weiter so!',
    'Was für schöne Farben!',
    'Oh, das wird ein tolles Bild!',
    'So schön bunt, {name}!',
  ],
  paintFinished: [
    'Das hast du wunderbar gemacht!',
    'Bravo, {name}! Dein Bild ist wunderschön!',
    'Wow, {name}! So ein schönes Bild!',
  ],
  askAnother: ['Möchtest du noch ein Bild ausmalen?'],
  artSaved: ['Dein Bild ist jetzt in der Galerie.', 'Ich hänge dein Bild in die Galerie!'],
  yes: ['Ja!'],
  no: ['Nein.'],
  // Mini games
  shadowPrompt: ['Wer versteckt sich hier?', 'Was ist das, {name}?', 'Welches Bild passt zum Schatten?'],
  puzzlePrompt: ['Setz das Bild zusammen!', 'Kannst du das Bild zusammensetzen, {name}?'],
  puzzleDone: ['Das Bild ist fertig!', 'Geschafft, {name}!'],
} as const;

export type GuidePool = keyof typeof GUIDE_PHRASES;

export function fillName(template: string, name: string): string {
  return template.replace(/\{name\}/g, name);
}
