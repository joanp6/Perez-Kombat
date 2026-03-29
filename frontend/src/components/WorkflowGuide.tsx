import { Link } from 'react-router-dom';
import type { RoleKey } from '../types/api';

type WorkflowGuideProps = {
  roleKey?: RoleKey | null;
  onDismiss: () => void;
};

function getRoleFlowCopy(roleKey?: RoleKey | null) {
  switch (roleKey) {
    case 'small':
      return {
        intro: 'Como Josep, el loop principal es registrar, dejar que Joan revise y volver a entrar con otra actividad o con validaciones pendientes.',
        validateLine: 'Cuando Joan registre, su actividad aparecera aqui para que la cierres tu.',
      };
    case 'middle':
      return {
        intro: 'Como Joan, el loop principal es registrar, dejar que Josep revise y volver a entrar con otra actividad o con validaciones pendientes.',
        validateLine: 'Cuando Josep registre, su actividad aparecera aqui para que la cierres tu.',
      };
    default:
      return {
        intro: 'Este bloque resume el bucle corto del MVP para no perderte dentro de la demo.',
        validateLine: 'Las validaciones aparecen cuando otro usuario crea una actividad que puedes cerrar.',
      };
  }
}

export function WorkflowGuide({ roleKey, onDismiss }: WorkflowGuideProps) {
  const copy = getRoleFlowCopy(roleKey);

  return (
    <section className="panel workflow-guide">
      <div className="workflow-guide-header">
        <div>
          <span className="eyebrow">Onboarding rapido</span>
          <h2>Loop principal del MVP</h2>
          <p className="muted">{copy.intro}</p>
        </div>
        <button className="ghost-button" type="button" onClick={onDismiss}>
          Ocultar guia
        </button>
      </div>

      <div className="workflow-guide-steps">
        <article className="workflow-guide-step">
          <span className="eyebrow">Paso 1</span>
          <strong>Registra una actividad</strong>
          <p className="muted">Empieza con una estructurada si quieres cerrar una vuelta rapida del flujo.</p>
          <Link className="primary-button" to="/activities/new">
            Registrar actividad
          </Link>
        </article>

        <article className="workflow-guide-step">
          <span className="eyebrow">Paso 2</span>
          <strong>Revisa la cola de validaciones</strong>
          <p className="muted">{copy.validateLine}</p>
          <Link className="secondary-button" to="/validations">
            Abrir validaciones
          </Link>
        </article>

        <article className="workflow-guide-step">
          <span className="eyebrow">Paso 3</span>
          <strong>Comprueba progreso y posicion</strong>
          <p className="muted">El cierre del flujo se ve sobre todo en Personaje, Historial y Ranking.</p>
          <div className="workflow-guide-actions">
            <Link className="ghost-button" to="/character">
              Ver personaje
            </Link>
            <Link className="ghost-button" to="/ranking">
              Ver ranking
            </Link>
          </div>
        </article>
      </div>
    </section>
  );
}
