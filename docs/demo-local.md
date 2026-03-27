# Perez Kombat Demo Local

## Requisitos minimos

- Windows con `cmd`
- .NET SDK 8
- Node.js 20+
- dependencias del frontend ya instaladas con `npm install` en `frontend`

## Arranque rapido

1. Desde la raiz del repo, ejecuta `start-dev.bat`
2. Backend esperado en `http://127.0.0.1:5087`
3. Frontend esperado en `http://127.0.0.1:5173`
4. Swagger esperado en `http://127.0.0.1:5087/swagger`

## Usuarios demo

- `Josep / Silver` -> `Titan Josep`
- `Joan / Sklen` -> `Titan Joan`
- `big / big123` -> `Titan Kevin`

## Flujo MVP a demostrar

`login -> registrar actividad -> validar -> progresar -> history -> ranking`

## Prueba manual corta

1. Entra con `Joan / Sklen`
   - crea una actividad estructurada, por ejemplo `cardio / bici`
   - resultado esperado: queda pendiente

2. Entra con `Josep / Silver`
   - abre `Validaciones`
   - resultado esperado: ve la actividad de `Joan`
   - accion: `Aprobar propuesta`
   - resultado esperado: la actividad queda `approved`

3. Entra con `big / big123`
   - crea una actividad libre, por ejemplo `free / libre`
   - resultado esperado: queda pendiente

4. Entra con `Josep / Silver` o `Joan / Sklen`
   - abre `Validaciones`
   - resultado esperado: ve la actividad libre de `big`
   - accion: `Aprobar con ajuste`
   - resultado esperado: la actividad queda `adjusted`

5. Entra con `big / big123`
   - abre `History`
   - resultado esperado: ve la actividad aprobada o ajustada con estado final, XP final y comentario del validador si existe

6. Entra con `Josep / Silver`
   - abre `Ranking`
   - resultado esperado: el orden refleja el progreso aplicado

## Como resetear la demo

1. Desde la raiz del repo, ejecuta `reset-demo.bat`
2. El script:
   - detiene backend y frontend si siguen abiertos
   - borra `src\PerezKombat.Api\perezkombat.db`
   - borra los sidecars SQLite `perezkombat.db-wal` y `perezkombat.db-shm` si existen
3. Ejecuta otra vez `start-dev.bat`
4. Al arrancar el backend, el seed regenera usuarios, personajes y retos demo en limpio

## Notas importantes

- No cambies los puertos `127.0.0.1:5087` y `127.0.0.1:5173` para la demo salvo que ajustes tambien el proxy del frontend
- Si `start-dev.bat` abre la web antes de que el backend termine de arrancar, espera unos segundos y recarga
- Si quieres volver al estado inicial exacto, usa siempre `reset-demo.bat` antes de una nueva demo
