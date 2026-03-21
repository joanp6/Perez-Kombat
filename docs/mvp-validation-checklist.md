# Perez Kombat MVP Validation Checklist

## Flujo MVP

`login -> registrar actividad -> validar -> progresar -> history -> ranking`

## Reglas de validacion

- `small` puede validar actividades de `middle`
- `middle` puede validar actividades de `small`
- `big` puede ser validado por `small` o `middle`
- un usuario nunca valida su propia actividad

## Estados de validacion

- `approve`: solo para actividades estructuradas; aplica la propuesta de XP tal cual
- `adjust`: para actividades libres; aprueba con XP final manual
- `reject`: rechaza la actividad y no aplica progreso

## Que debe verse en history

- la actividad registrada
- la fecha de actividad
- el estado final: `approved`, `adjusted` o `rejected`
- el XP final aplicado
- los stats finales aplicados
- el comentario final del validador, si existe

## Que debe verse en ranking

- los tres usuarios
- ordenado por `level DESC -> totalXp DESC -> sumStats DESC`
- el usuario validado y progresado debe reflejar su nuevo `totalXp`

## Prueba manual guiada

1. `middle / middle123`
   - registra una actividad estructurada, por ejemplo `cardio / bici`
   - resultado esperado: queda `pending`

2. `small / small123`
   - abre Validaciones
   - resultado esperado: ve la actividad de `middle`
   - accion: `Aprobar propuesta`
   - resultado esperado: la actividad pasa a `approved`

3. `small / small123`
   - registra una actividad estructurada, por ejemplo `study / estudio`
   - resultado esperado: queda `pending`

4. `middle / middle123`
   - abre Validaciones
   - resultado esperado: ve la actividad de `small`
   - accion: `Aprobar propuesta`
   - resultado esperado: la actividad pasa a `approved`

5. `big / big123`
   - registra una actividad estructurada
   - resultado esperado: queda `pending`

6. `small / small123` o `middle / middle123`
   - abre Validaciones
   - resultado esperado: cualquiera de los dos ve la actividad de `big`

7. `big / big123`
   - registra una actividad libre, por ejemplo `free / libre`
   - resultado esperado: queda `pending`

8. `small / small123`
   - abre Validaciones
   - resultado esperado: en la actividad libre aparece `Aprobar con ajuste`
   - accion: ajustar y aprobar
   - resultado esperado: la actividad pasa a `adjusted`

9. `middle / middle123`
   - registra una actividad estructurada o libre para rechazar
   - resultado esperado: queda `pending`

10. `small / small123`
   - abre Validaciones
   - accion: `Rechazar`
   - resultado esperado: la actividad pasa a `rejected` y el XP del autor no cambia

11. `small`, `middle` y `big`
   - revisan `History`
   - resultado esperado: se ven los estados finales y el XP/comentario asociado

12. `small / small123`
   - revisa `Ranking`
   - resultado esperado: el orden refleja el progreso aplicado
