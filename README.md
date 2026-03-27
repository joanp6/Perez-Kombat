# Perez-Kombat

Perez-Kombat es una demo tecnica de mejora personal gamificada para tres hermanos. La version 1 convierte actividades cotidianas en un flujo simple de registro, validacion cruzada y progreso visible en personaje, historial y ranking.

## Estado actual del proyecto

Este README corresponde a la `v1/demo` actual del proyecto.

La v1 ya cubre:
- login demo con usuarios seed
- registro de actividades
- validacion entre roles `small`, `middle` y `big`
- resolucion de actividades con `approve`, `adjust` y `reject`
- aplicacion de progreso al personaje
- consulta de `History`
- consulta de `Ranking`
- tests minimos de integracion backend para el flujo principal y sus guardrails
- scripts para arranque, parada y reset de demo local

La v1 no pretende cubrir todavia:
- nuevas mecanicas de juego fuera del MVP
- despliegue, CI o infraestructura adicional
- endurecimiento de producto mas alla del entorno demo local

## Funcionalidades de la v1

- `Login demo`: acceso con credenciales seed para `Josep`, `Joan` y `big`
- `Registro de actividades`: alta de actividades estructuradas y libres
- `Validacion entre roles`: reglas cruzadas entre hermanos para decidir quien puede validar a quien
- `Approve / Adjust / Reject`:
  - `approve` para actividades estructuradas
  - `adjust` para actividades libres
  - `reject` sin aplicar progreso
- `Aplicacion de progreso`: XP, stats, nivel, retos y efectos visibles en personaje
- `History`: vista del estado final, XP final, stats aplicados y comentario del validador
- `Ranking`: ordenado por `level DESC -> totalXp DESC -> sumStats DESC`

## Reglas clave del MVP

- `small` puede validar actividades de `middle`
- `middle` puede validar actividades de `small`
- `big` puede ser validado por `small` o `middle`
- un usuario nunca valida su propia actividad
- una actividad `estructurada` se resuelve con `approve`
- una actividad `libre` se resuelve con `adjust`
- `reject` deja la actividad rechazada y no aplica progreso

Resumen practico:
- `approve`: acepta la propuesta automatica
- `adjust`: acepta con XP final manual
- `reject`: cierra la actividad sin progreso

Detalle completo del flujo y checklist:
- [docs/demo-local.md](docs/demo-local.md)
- [docs/mvp-validation-checklist.md](docs/mvp-validation-checklist.md)

## Stack tecnologico

- `Frontend`: React + TypeScript + Vite
- `Backend`: ASP.NET Core Minimal API sobre .NET 8
- `Persistencia`: EF Core + SQLite
- `Tests backend`: xUnit + `Microsoft.AspNetCore.Mvc.Testing`
- `Scripts de demo local`:
  - `start-dev.bat`
  - `stop-dev.bat`
  - `reset-demo.bat`

## Como arrancar el proyecto

### Opcion recomendada

1. Primera vez: instala dependencias del frontend

```bash
cd frontend
npm install
```

2. Desde la raiz del repo, arranca la demo

```bat
start-dev.bat
```

### URLs esperadas

- Frontend: `http://127.0.0.1:5173`
- Backend: `http://127.0.0.1:5087`
- Swagger: `http://127.0.0.1:5087/swagger`

### Credenciales demo

- `Josep / Silver` -> `Titan Josep`
- `Joan / Sklen` -> `Titan Joan`
- `big / big123` -> `Titan Kevin`

Para el detalle completo de arranque y reseteo:
- [docs/demo-local.md](docs/demo-local.md)

## Como probar la demo

Checklist corta de punta a punta:

1. entra con `Joan / Sklen`
2. registra una actividad estructurada
3. entra con `Josep / Silver`
4. abre `Validaciones` y aprueba la actividad
5. entra con `big / big123`
6. registra una actividad libre
7. entra con `Josep` o `Joan` y ajusta esa actividad
8. revisa `History`
9. revisa `Ranking`

Checklist ampliada:
- [docs/mvp-validation-checklist.md](docs/mvp-validation-checklist.md)

## Tests

Los tests backend estan en:

```txt
tests/PerezKombat.Api.Tests/
```

Cobertura actual a alto nivel:
- flujo MVP principal
- reglas de validacion entre `small`, `middle` y `big`
- `approve` en estructuradas
- `adjust` en libres
- `reject` sin progreso
- `history` y `ranking`
- guardrails de acciones invalidas en validacion

Ejecutar tests:

```bash
dotnet test tests/PerezKombat.Api.Tests/PerezKombat.Api.Tests.csproj
```

## Reset de demo

Para volver al estado seed inicial:

```bat
reset-demo.bat
```

Importante:
- este script detiene backend/frontend si siguen abiertos
- borra la base demo SQLite local
- al volver a arrancar, el backend regenera usuarios, personajes y retos demo desde seed

Guia completa:
- [docs/demo-local.md](docs/demo-local.md)

## Estructura basica del proyecto

```txt
frontend/                     UI React + TypeScript
src/PerezKombat.Api/          API ASP.NET Core + EF Core + SQLite
tests/PerezKombat.Api.Tests/  tests de integracion backend
docs/                         guia de demo y checklist MVP
start-dev.bat                 arranque local de frontend + backend
stop-dev.bat                  parada de procesos de desarrollo
reset-demo.bat                reset del estado demo local
```

## Limitaciones actuales de la v1

- orientado a demo local en Windows
- sin despliegue ni automatizacion de CI en esta fase
- la demo depende de puertos locales fijos `127.0.0.1:5087` y `127.0.0.1:5173`
- el reset es explicito: no se hace automaticamente al arrancar
- el alcance funcional sigue centrado en el flujo MVP, no en una capa completa de juego

## Version 2

La siguiente etapa deberia construir sobre esta base ya congelada, no rehacerla. El foco natural es ampliar el producto por encima del MVP ya estable: mas profundidad de juego, mejor operativa de demo y mayor cobertura de pruebas donde aporte valor real.
