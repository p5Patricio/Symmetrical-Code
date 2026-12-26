import { useTranslation } from 'react-i18next';
import './ProjectWorkflow.css';

interface WorkflowStep {
  id: string;
  title: string;
  description: string;
  deliverables: string[];
  touchpoint: string;
}

/**
 * Four phases around one axis. The last two mirror the first two, so the whole block
 * reads the same when turned 180°.
 */
export default function ProjectWorkflow() {
  const { t } = useTranslation();
  const raw = t('team.workflow_steps', { returnObjects: true });
  const steps = Array.isArray(raw) ? (raw as WorkflowStep[]) : [];

  return (
    <section id="process" className="flow">
      <div className="lp-head">
        <h2 className="lp-title">{t('team.workflow_title')}</h2>
        <p className="lp-sub">{t('team.workflow_subtitle')}</p>
      </div>

      <ol className="flow__list">
        {steps.map((step, i) => (
          <li key={step.id} className="flow__step" data-side={i < steps.length / 2 ? 'a' : 'b'}>
            <div className="flow__what">
              <span className="flow__phase">{`${t('team.workflow_phase_label')} 0${i + 1}`}</span>
              <h3 className="flow__name">{step.title}</h3>
              <p className="flow__desc">{step.description}</p>
            </div>
            <dl className="flow__share">
              <div>
                <dt>{t('team.workflow_touchpoint_label')}</dt>
                <dd>{step.touchpoint}</dd>
              </div>
              <div>
                <dt>{t('team.workflow_deliverables_label')}</dt>
                {step.deliverables.map((item) => (
                  <dd key={item}>{item}</dd>
                ))}
              </div>
            </dl>
          </li>
        ))}
      </ol>
    </section>
  );
}
