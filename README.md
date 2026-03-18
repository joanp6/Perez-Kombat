# Perez-Kombat

Perez Kombat es una aplicacion web responsive de mejora personal para tres hermanos.

## Estado del repo

Este repositorio ya incluye una base real del MVP en archivos:
- backend ASP.NET Core Web API + EF Core + SQLite en `src/PerezKombat.Api`
- frontend React + TypeScript + Vite-style manual en `frontend`
- documentacion actualizada del flujo MVP en `docs`

## Flujo MVP implementado en codigo

- login con JWT simple
- registrar actividad
- validacion por reglas entre hermanos
- progreso del personaje
- historial detallado
- ranking
- retos semanales seed
- desbloqueos cosmeticos automaticos

## Fuera de alcance por ahora

- combate
- IA
- equipamiento manual de cosmeticos
- generacion automatica de retos

## Credenciales seed del MVP

- `small / small123`
- `middle / middle123`
- `big / big123`

## Estructura principal

```txt
src/PerezKombat.Api/
frontend/
docs/
```

## Como levantarlo localmente

### Backend

Requiere .NET SDK 8.

```bash
cd src/PerezKombat.Api
dotnet restore
dotnet run
```

API por defecto esperada en `http://localhost:5087`.

### Frontend

Requiere Node 20+.

```bash
cd frontend
npm install
npm run dev
```

Si el backend corre en otra URL, define `VITE_API_URL`.
