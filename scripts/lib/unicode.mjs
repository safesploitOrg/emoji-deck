export function codepointsFor(value) {
  return [...value].map(
    (character) => `U+${character.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`,
  );
}

export function idFor(value) {
  return [...value].map((character) => character.codePointAt(0).toString(16)).join('-');
}
