# Perez Kombat

Aplicacion web responsive para 3 hermanos donde cada uno tiene un personaje propio y lo hace progresar con actividades reales validadas por otro hermano.

## Idea central

- Registrar esfuerzo real: gimnasio, bici, lectura, estudio, rutinas.
- Validar entre hermanos segun reglas cerradas.
- Convertir actividades aprobadas en XP, stats y niveles.
- Anadir una capa visual divertida con cosmeticos y evolucion del personaje.
- Mantener el combate como parte secundaria, no como nucleo.

## Reglas de validacion

- Actividad del hermano pequeno -> valida el mediano.
- Actividad del hermano mediano -> valida el pequeno.
- Actividad del hermano grande -> valida el pequeno o el mediano.
- Nadie puede autoaprobarse.
- No se preasigna `ValidatorUserId` al crear la actividad.
- El primer usuario valido que aprueba o rechaza queda guardado como validador final.

## Payload canonico de actividad

- category
- type
- amountValue
- amountUnit
- intensity
- title
- description
- activityDate

La UI puede simplificar campos, pero siempre mapea a ese contrato. `title` se puede autogenerar y `description` es el comentario opcional.

## Actividades libres

- Entran en el MVP.
- No tienen scoring automatico por IA.
- Las actividades estructuradas usan tabla automatica.
- Las libres quedan pendientes para asignacion manual de XP y stats por el validador.

## MVP

Incluye:
- login JWT simple
- 3 usuarios fijos
- personaje por usuario
- registro de actividad
- validaciones
- progresion por XP
- retos semanales seed manual
- historial detallado
- ranking
- cosmeticos basicos con desbloqueo automatico

No incluye:
- combate jugable
- app nativa
- IA obligatoria
- generacion visual por IA
- integraciones externas
- equipamiento manual de cosmeticos

## Reglas cerradas del MVP

- `ApprovedWithAdjustment` cuenta como aprobacion efectiva.
- XP para subir una stat = `50 + (statActual * 15)`.
- Ranking ordenado por `Level DESC`, `TotalXp DESC`, `SumaStats DESC`.
- Historial devuelve actividad, fecha, estado, XP final, stats finales y comentario del validador.

## Stack

- Frontend: React + TypeScript + Vite
- Backend: ASP.NET Core Web API
- Base de datos: SQLite
- Auth: JWT simple
