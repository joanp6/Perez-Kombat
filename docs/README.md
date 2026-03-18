# Perez Kombat

Aplicación web responsive para 3 hermanos donde cada uno tiene un personaje propio y lo hace progresar con actividades reales validadas por otro hermano.

## Idea central

- Registrar esfuerzo real: gimnasio, bici, lectura, estudio, rutinas.
- Validar entre hermanos según reglas cerradas.
- Convertir actividades aprobadas en XP, stats y niveles.
- Añadir una capa visual divertida con cosméticos y evolución del personaje.
- Mantener el combate como parte secundaria, no como núcleo.

## Reglas de validación

- Actividad del hermano pequeño → valida el mediano.
- Actividad del hermano mediano → valida el pequeño.
- Actividad del hermano grande → valida el pequeño o el mediano.
- Nadie puede autoaprobarse.

## Stats base

- Físico
- Resistencia
- Inteligencia
- Disciplina

## MVP

Incluye:
- login simple
- 3 usuarios fijos
- personaje por usuario
- registro de actividad
- validaciones
- progresión por XP
- retos semanales
- historial
- ranking simple
- cosméticos básicos

No incluye:
- combate jugable
- app nativa
- IA obligatoria
- generación visual por IA
- integraciones externas

## Stack propuesto

- Frontend: React + TypeScript + Vite
- Backend: ASP.NET Core Web API
- Base de datos: SQLite
- Auth: simple propia en primera fase

## Documentación incluida

- Documento maestro
- MVP exacto
- Roadmap
- Arquitectura
- Especificación de API
- Prompt para Codex
- Backlog inicial

## Objetivo inmediato

Construir una primera versión usable por los tres hermanos y validar que el bucle registrar → validar → progresar funciona de verdad.
