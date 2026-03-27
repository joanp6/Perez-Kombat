# Perez Kombat · Architecture

## 1. Enfoque

Arquitectura simple, modular y facil de extender. La meta de la primera fase es llegar rapido a un producto usable sin sobredisenar.

## 2. Stack

### Frontend
- React
- TypeScript
- Vite
- React Router
- fetch nativo para consumo de API

### Backend
- ASP.NET Core Web API
- C#
- Entity Framework Core
- SQLite
- JWT Bearer

## 3. Modulos funcionales

### Frontend
- auth
- dashboard
- activities
- validations
- history
- ranking
- shared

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
- PhysicalProgressXp
- EnduranceProgressXp
- IntelligenceProgressXp
- DisciplineProgressXp
- AvatarStage

### Activity
- Id
- UserId
- Category
- Type
- AmountValue
- AmountUnit
- Intensity
- Title
- Description
- ActivityDate
- Status
- IsFreeActivity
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
- CreatedAt

### Challenge
- Id
- Title
- Description
- Category
- TargetValue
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
- RewardApplied

### CosmeticUnlock
- Id
- CharacterId
- CosmeticKey
- Slot
- UnlockedAt
- IsEquipped

## 5. Reglas de negocio criticas

- Un usuario no puede validar su propia actividad.
- La validacion depende del rol del autor.
- Actividad del autor `big` puede ser validada por `small` o `middle`.
- No existe preasignacion obligatoria de validador al registrar actividad.
- Solo existen tres usuarios en el MVP.
- Las actividades estructuradas reciben propuesta automatica por tabla.
- Las actividades libres quedan con propuesta 0 y requieren asignacion manual del validador.
- La progresion se calcula al aprobar una actividad o aprobarla con ajuste.
- El combate no participa en el MVP base.
- No hay IA en el MVP.

## 6. Flujo principal

1. Usuario inicia sesion.
2. Registra actividad con payload canonico.
3. El backend calcula propuesta inicial de XP si la actividad es estructurada.
4. La actividad queda pendiente.
5. El validador permitido la revisa.
6. Aprueba, ajusta o rechaza.
7. Si se aprueba o ajusta, se actualizan XP, stats, nivel, retos y cosmeticos.

## 7. Estructura real del repositorio

```txt
src/
  PerezKombat.Api/
    Contracts/
    Data/
    Models/
    Services/
    Program.cs
frontend/
  src/
    app/
    components/
    features/shared/
    pages/
    services/
    types/
    utils/
docs/
```

## 8. Formulas clave

- Level base: `1 + TotalXp / 100`
- XP necesaria para subir una stat: `50 + (statActual * 15)`
- Ranking: `Level DESC`, `TotalXp DESC`, `SumaStats DESC`

## 9. Evolucion posterior

- Servicio de IA para sugerencia de puntos y retos
- Servicio de combate automatico
- Equipamiento manual de cosmeticos
- Generacion automatica de retos
