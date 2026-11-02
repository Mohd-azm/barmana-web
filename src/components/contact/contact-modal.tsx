"use client";
import { Dialog } from "@/components/ui/dialog";
import { ContactForm } from "./contact-form";
import type { PricingSelection } from "@/lib/pricing";
export type ContactMode = "project" | "consultation";
export function ContactModal({
  mode,
  serviceId,
  estimate,
  onClose,
}: {
  mode: ContactMode;
  serviceId?: string;
  estimate?: PricingSelection;
  onClose: () => void;
}) {
  return (
    <Dialog
      title={
        mode === "project"
          ? "از ایده شما شروع کنیم"
          : "یک گفت‌وگو، یک مسیر روشن‌تر"
      }
      description={
        mode === "project"
          ? "کمی از کسب‌وکار و ایده‌تان بگویید تا نقطه شروع همکاری مشخص شود."
          : "درباره چالش یا ایده‌تان بنویسید تا موضوع مشاوره مشخص شود."
      }
      onClose={onClose}
      className="contact-dialog"
    >
      <ContactForm serviceId={serviceId} kind={mode} estimate={estimate} />
    </Dialog>
  );
}
