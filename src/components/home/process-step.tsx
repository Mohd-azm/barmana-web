import { Icon } from "@/components/ui/icon";
import type { processSteps } from "@/content/site";

export function ProcessStep({ step }: { step: (typeof processSteps)[number] }) {
  return (
    <li className="process-step">
      <span
        className="process-step__number"
        aria-label={`مرحله ${step.number}`}
      >
        {step.number}
      </span>
      <span className="process-step__icon">
        <Icon name={step.icon} size={26} />
      </span>
      <div>
        <h3>{step.title}</h3>
        <p>{step.description}</p>
      </div>
    </li>
  );
}
