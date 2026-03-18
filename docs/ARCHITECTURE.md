# Perez Kombat · Architecture

## 1. Enfoque

Arquitectura simple, modular y fácil de extender. La meta de la primera fase es llegar rápido a un producto usable sin sobrediseñar.

## 2. Stack

### Frontend
- React
- TypeScript
- Vite
- Tailwind CSS o librería UI ligera
- React Router
- TanStack Query

### Backend
- ASP.NET Core Web API
- C#
- Entity Framework Core
- SQLite en desarrollo inicial

## 3. Módulos funcionales

### Frontend
- auth
- dashboard
- activities
- validations
- character
- challenges
- ranking
- shared-ui

### Backend
- Auth
- Users
- Characters
- Activities
- Validations
- Progression
- Challenges
- Cosmetics

## 4. Entidades base

### User
- Id
- Username
- PasswordHash
- DisplayName
- RoleKey

### Character
- Id
- UserId
- Name
- Level
- TotalXp
- PhysicalStat
- EnduranceStat
- IntelligenceStat
- DisciplineStat
- AvatarStage

### Activity
- Id
- UserId
- Category
- Type
- Title
- Description
- AmountValue
- AmountUnit
- Intensity
- ActivityDate
- Status
- ProposedGeneralXp
- FinalGeneralXp
- ProposedPhysicalXp
- FinalPhysicalXp
- ProposedEnduranceXp
- FinalEnduranceXp
- ProposedIntelligenceXp
- FinalIntelligenceXp
- ProposedDisciplineXp
- FinalDisciplineXp
- ValidatorUserId
- ValidatorComment
- ValidatedAt

### Challenge
- Id
- Title
- Description
- Category
- StartDate
- EndDate
- BonusGeneralXp
- BonusStatType
- BonusStatXp
- IsActive

### UserChallengeProgress
- Id
- UserId
- ChallengeId
- ProgressValue
- TargetValue
- Status
- CompletedAt

### CosmeticUnlock
- Id
- CharacterId
- CosmeticKey
- Slot
- UnlockedAt
- IsEquipped

## 5. Reglas de negocio críticas

- Un usuario no puede validar su propia actividad.
- La validación depende del rol del autor.
- Solo existen tres usuarios en el MVP.
- La progresión se calcula al aprobar una actividad.
- El combate no participa en el MVP base.

## 6. Flujo principal

1. Usuario inicia sesión.
2. Registra actividad.
3. El backend calcula propuesta inicial de XP.
4. La actividad queda pendiente.
5. El validador correspondiente la revisa.
6. Aprueba, ajusta o rechaza.
7. Si se aprueba, se actualizan XP, stats, nivel y retos.

## 7. Organización sugerida de carpetas

### Frontend
```txt
src/
  app/
  pages/
    Login/
    Dashboard/
    Activities/
    Validations/
    Character/
    History/
    Ranking/
  features/
    auth/
    activities/
    validations/
    character/
    challenges/
    ranking/
  components/
  services/
  hooks/
  types/
  utils/
```

### Backend
```txt
src/
  PerezKombat.Api/
  PerezKombat.Application/
  PerezKombat.Domain/
  PerezKombat.Infrastructure/
tests/
  PerezKombat.Tests/
```

## 8. Evolución posterior

- Servicio de IA para sugerencia de puntos y retos
- Servicio de combate automático
- Módulo de generación visual o cosméticos más complejos
- Moneda interna y tienda ligera
