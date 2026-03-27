import type { RoleKey } from '../../types/api';
import middleFullBody from '../../assets/characters/middle-fullbody.png';
import smallFullBody from '../../assets/characters/small-fullbody.png';
import middleBust from '../../assets/characters/middle-bust.png';
import smallBust from '../../assets/characters/small-bust.png';
import middlePortrait from '../../assets/characters/middle-portrait.png';
import smallPortrait from '../../assets/characters/small-portrait.png';

type CharacterArtSet = {
  fullBody: string;
  bust: string;
  portrait: string;
};

const artByRole: Partial<Record<RoleKey, CharacterArtSet>> = {
  small: {
    fullBody: smallFullBody,
    bust: smallBust,
    portrait: smallPortrait,
  },
  middle: {
    fullBody: middleFullBody,
    bust: middleBust,
    portrait: middlePortrait,
  },
};

export function getCharacterFullBody(roleKey?: RoleKey | null): string | null {
  return roleKey ? artByRole[roleKey]?.fullBody ?? null : null;
}

export function getCharacterBust(roleKey?: RoleKey | null): string | null {
  return roleKey ? artByRole[roleKey]?.bust ?? null : null;
}

export function getCharacterPortrait(roleKey?: RoleKey | null): string | null {
  return roleKey ? artByRole[roleKey]?.portrait ?? null : null;
}
