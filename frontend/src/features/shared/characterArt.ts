import type { RoleKey } from '../../types/api';
import middleFullBody from '../../assets/characters/middle-fullbody.png';
import smallFullBody from '../../assets/characters/small-fullbody.png';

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
