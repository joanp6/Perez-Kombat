import type { RoleKey } from '../../types/api';
import middleFullBody from '../../assets/characters/middle-fullbody.png';
import smallFullBody from '../../assets/characters/small-fullbody.png';
import middleBust from '../../assets/characters/middle-bust.png';
import smallBust from '../../assets/characters/small-bust.png';

export function getCharacterFullBody(roleKey?: RoleKey | null): string | null {
  switch (roleKey) {
    case 'small':
      return smallFullBody;
    case 'middle':
      return middleFullBody;
    default:
      return null;
  }
}

export function getCharacterBust(roleKey?: RoleKey | null): string | null {
  switch (roleKey) {
    case 'small':
      return smallBust;
    case 'middle':
      return middleBust;
    default:
      return null;
  }
}
