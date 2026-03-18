# Perez Kombat · API Spec (MVP)

## Base URL
`/api`

## Auth

### POST /auth/login
Inicia sesión con uno de los tres usuarios.

**Request**
```json
{
  "username": "mediano",
  "password": "******"
}
```

**Response**
```json
{
  "token": "jwt-or-session-token",
  "user": {
    "id": 2,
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
Devuelve el personaje del usuario autenticado.

### GET /characters/ranking
Devuelve ranking simple de los tres hermanos.

## Activities

### POST /activities
Crea una actividad.

**Request**
```json
{
  "category": "cardio",
  "type": "bici",
  "amountValue": 60,
  "amountUnit": "minutes",
  "intensity": "medium",
  "title": "Bici estática",
  "description": "Sesión continua de una hora",
  "activityDate": "2026-03-18"
}
```

### GET /activities/me
Lista actividades del usuario autenticado.

### GET /activities/pending-validation
Lista actividades que el usuario actual puede validar.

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

### POST /activities/{id}/reject
Rechaza la actividad.

**Request**
```json
{
  "comment": "No había suficiente detalle"
}
```

## Challenges

### GET /challenges/active
Devuelve los 3 retos activos.

### GET /challenges/progress
Devuelve el progreso del usuario frente a los retos activos.

## History

### GET /history/me
Devuelve el historial resumido del usuario autenticado.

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
- solo existen tres usuarios en el MVP
- el progreso se actualiza al aprobar o ajustar
