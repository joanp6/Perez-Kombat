# Prompt maestro para Codex · Perez Kombat

Quiero que generes la base de un proyecto llamado **Perez Kombat**.

## Objetivo del producto

Aplicación web responsive para 3 hermanos donde cada uno tiene un personaje. El personaje mejora según actividades reales de progreso personal: gimnasio, bici, lectura, estudio, rutinas y retos. Las actividades deben ser validadas por otro hermano según reglas cerradas. Al aprobarse, otorgan XP, mejoran stats y permiten desbloquear cambios visuales.

## Prioridad funcional

El núcleo del producto es:
1. registrar actividad
2. validar actividad
3. convertirla en progreso
4. mostrar personaje, nivel y stats

El combate no es prioritario y no debe entrar en la primera implementación.

## Reglas de validación

- Actividad del pequeño → valida el mediano
- Actividad del mediano → valida el pequeño
- Actividad del grande → valida el pequeño o el mediano
- Nadie puede autoaprobarse

## Stats base

- Físico
- Resistencia
- Inteligencia
- Disciplina

## MVP que sí debe cubrir la base del proyecto

- login simple
- 3 usuarios seed
- personaje por usuario
- dashboard
- registro de actividad
- validaciones
- cálculo de propuesta de XP por tablas internas
- aprobación, ajuste o rechazo
- progresión automática
- retos semanales simples
- historial
- ranking básico
- cosméticos mínimos

## Stack deseado

### Frontend
- React
- TypeScript
- Vite
- routing limpio
- estructura por features
- componentes reutilizables

### Backend
- ASP.NET Core Web API
- C#
- Entity Framework Core
- SQLite

## Lo que necesito de ti

1. Crear estructura completa de proyecto frontend + backend.
2. Proponer organización de carpetas clara y mantenible.
3. Crear modelos base de dominio.
4. Crear seed de los 3 usuarios.
5. Implementar endpoints básicos del MVP.
6. Implementar cálculo inicial de XP por actividad.
7. Preparar una UI limpia y responsive.
8. No meter combate todavía.
9. No meter IA todavía salvo dejar puntos de extensión.

## Importante

- Prefiero código limpio y mantenible sobre soluciones “ingeniosas”.
- Quiero nombres claros, arquitectura simple y comentarios solo cuando aporten.
- No sobrediseñes con patrones innecesarios.
- Si hay que elegir, prioriza que el flujo principal funcione de punta a punta.

## Flujo mínimo que debe funcionar al terminar

1. Login de uno de los hermanos.
2. Registro de una actividad.
3. Cálculo automático de propuesta de XP.
4. Visualización de la actividad pendiente.
5. Validación por el hermano permitido.
6. Actualización del personaje, XP y stats.
7. Visualización del historial y ranking.
