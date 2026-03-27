import type { ActivityStatus, Intensity, RoleKey } from '../../types/api';

export function getRoleLabel(roleKey?: RoleKey | null) {
  switch (roleKey) {
    case 'small':
      return 'Hermano pequeno';
    case 'middle':
      return 'Hermano mediano';
    case 'big':
      return 'Hermano mayor';
    default:
      return 'Invitado';
  }
}

export function getRoleBadgeLabel(roleKey?: RoleKey | null) {
  switch (roleKey) {
    case 'small':
      return 'pequeno';
    case 'middle':
      return 'mediano';
    case 'big':
      return 'mayor';
    default:
      return 'invitado';
  }
}

export function getIntensityLabel(intensity: Intensity) {
  switch (intensity) {
    case 'low':
      return 'Baja';
    case 'medium':
      return 'Media';
    case 'high':
      return 'Alta';
    default:
      return intensity;
  }
}

export function getActivityStatusLabel(status: ActivityStatus) {
  switch (status) {
    case 'pending':
      return 'pendiente';
    case 'approved':
      return 'aprobada';
    case 'adjusted':
      return 'ajustada';
    case 'rejected':
      return 'rechazada';
    default:
      return status;
  }
}
