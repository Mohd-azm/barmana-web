import { Plus } from "lucide-react";
export function Accordion({
  items,
}: {
  items: readonly { question: string; answer: string }[];
}) {
  return (
    <div className="faq-grid">
      {items.map((item) => (
        <details className="accordion-item" key={item.question}>
          <summary>
            {item.question}
            <Plus size={18} aria-hidden="true" />
          </summary>
          <div className="accordion-item__answer">
            <p>{item.answer}</p>
          </div>
        </details>
      ))}
    </div>
  );
}
