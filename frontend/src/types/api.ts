export type RoleKey = 'small' | 'middle' | 'big';
export type ActivityStatus = 'pending' | 'approved' | 'adjusted' | 'rejected';
export type Intensity = 'low' | 'medium' | 'high';

export interface UserSummary {
  id: number;
  username: string;
  displayName: string;
  roleKey: RoleKey;
}

export interface AuthResponse {
  token: string;
  user: UserSummary;
}

export interface Cosmetic {
  cosmeticKey: string;
  slot: string;
  isEquipped: boolean;
}

export interface Character {
  userId: number;
  name: string;
  level: number;
  totalXp: number;
  physicalStat: number;
  enduranceStat: number;
  intelligenceStat: number;
  disciplineStat: number;
  avatarStage: string;
  cosmetics: Cosmetic[];
}

export interface Activity {
  id: number;
  userId: number;
  authorDisplayName: string;
  category: string;
  type: string;
  amountValue: number;
  amountUnit: string;
  intensity: Intensity;
  title: string;
  description?: string | null;
  activityDate: string;
  status: ActivityStatus;
  isFreeActivity: boolean;
  proposedGeneralXp: number;
  finalGeneralXp: number;
  proposedPhysicalXp: number;
  finalPhysicalXp: number;
  proposedEnduranceXp: number;
  finalEnduranceXp: number;
  proposedIntelligenceXp: number;
  finalIntelligenceXp: number;
  proposedDisciplineXp: number;
  finalDisciplineXp: number;
  validatorUserId?: number | null;
  validatorDisplayName?: string | null;
  validatorComment?: string | null;
  validatedAt?: string | null;
  createdAt: string;
}

export interface HistoryItem {
  activityId: number;
  title: string;
  category: string;
  type: string;
  activityDate: string;
  status: ActivityStatus;
  finalGeneralXp: number;
  finalPhysicalXp: number;
  finalEnduranceXp: number;
  finalIntelligenceXp: number;
  finalDisciplineXp: number;
  validatorComment?: string | null;
}

export interface RankingItem {
  userId: number;
  displayName: string;
  characterName: string;
  level: number;
  totalXp: number;
  sumStats: number;
  physicalStat: number;
  enduranceStat: number;
  intelligenceStat: number;
  disciplineStat: number;
}

export interface Challenge {
  id: number;
  title: string;
  description: string;
  category: string;
  targetValue: number;
  startDate: string;
  endDate: string;
  bonusGeneralXp: number;
  bonusStatType: string;
  bonusStatXp: number;
  isActive: boolean;
}

export interface ChallengeProgress {
  challengeId: number;
  title: string;
  progressValue: number;
  targetValue: number;
  status: 'inprogress' | 'completed';
  rewardApplied: boolean;
}

export interface CreateActivityPayload {
  category: string;
  type: string;
  amountValue: number;
  amountUnit: string;
  intensity: Intensity;
  title?: string;
  description?: string;
  activityDate: string;
}

export interface AdjustActivityPayload {
  finalGeneralXp: number;
  finalPhysicalXp: number;
  finalEnduranceXp: number;
  finalIntelligenceXp: number;
  finalDisciplineXp: number;
  comment?: string;
}
