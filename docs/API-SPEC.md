# Perez Kombat · API Spec (MVP)

## Base URL
`/api`

## Auth

### POST /auth/login
Inicia sesion con uno de los tres usuarios seed.

**Request**
```json
{
  "username": "middle",
  "password": "middle123"
}
```

**Response**
```json
{
  "token": "jwt-token",
  "user": {
    "id": 2,
    "username": "middle",
    "displayName": "Hermano mediano",
    "roleKey": "middle"
  }
}
```

## Users

### GET /users/me
Devuelve el usuario autenticado.

### GET /users
Devuelve los tres usuarios visibles para la app.

## Character

### GET /characters/me
Devuelve el personaje del usuario autenticado con stats, level y cosmeticos desbloqueados.

### GET /characters/ranking
Devuelve ranking ordenado por:
1. `Level DESC`
2. `TotalXp DESC`
3. `SumaStats DESC`

## Activities

### POST /activities
Crea una actividad con el payload canonico.

**Request**
```json
{
  "category": "cardio",
  "type": "bici",
  "amountValue": 60,
  "amountUnit": "minutes",
  "intensity": "medium",
  "title": "bici 60 minutes",
  "description": "Sesion continua de una hora",
  "activityDate": "2026-03-18"
}
```

**Notas**
- `title` se puede autogenerar en UI o backend.
- `description` es comentario opcional.
- Si `category/type` no esta en la tabla estructurada, la actividad entra como libre.
- Una actividad libre no recibe scoring automatico; queda pendiente para asignacion manual.

### GET /activities/me
Lista actividades del usuario autenticado.

### GET /activities/pending-validation
Lista actividades pendientes que el usuario actual puede validar segun reglas de negocio.

### GET /activities/{id}
Detalle de actividad.

## Validations

### POST /activities/{id}/approve
Aprueba la propuesta tal cual.

### POST /activities/{id}/adjust
Aprueba con ajuste.

**Request**
```json
{
  "finalGeneralXp": 18,
  "finalPhysicalXp": 0,
  "finalEnduranceXp": 12,
  "finalIntelligenceXp": 0,
  "finalDisciplineXp": 6,
  "comment": "Ajustado por intensidad real"
}
```

**Notas**
- `ApprovedWithAdjustment` cuenta igual que `Approved` para progreso.
- Cuando valida el primer usuario permitido, se persiste como `ValidatorUserId` final.

### POST /activities/{id}/reject
Rechaza la actividad.

**Request**
```json
{
  "comment": "No habia suficiente detalle"
}
```

## Challenges

### GET /challenges/active
Devuelve los 3 retos activos seedados manualmente.

### GET /challenges/progress
Devuelve el progreso del usuario frente a los retos activos.

## History

### GET /history/me
Devuelve el historial del usuario con detalle suficiente para la UI.

**Cada item incluye**
- actividad
- fecha
- estado
- XP final
- stats finales
- comentario del validador

## Response model notes

### ActivityStatus
- pending
- approved
- adjusted
- rejected

### Intensity
- low
- medium
- high

### RoleKey
- small
- middle
- big

## Business rules enforced by API

- nadie puede autoaprobarse
- el validador permitido depende del autor
- el hermano grande puede ser validado por small o middle
- no existe preasignacion obligatoria de `ValidatorUserId`
- solo existen tres usuarios en el MVP
- el progreso se actualiza al aprobar o ajustar
- la formula de subida de stats es `50 + (statActual * 15)`
