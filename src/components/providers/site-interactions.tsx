"use client";

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { Check, Headphones } from "lucide-react";
import type { ContactMode } from "@/components/contact/contact-modal";
import dynamic from "next/dynamic";
import { Dialog } from "@/components/ui/dialog";
import { Button, type ButtonProps } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { SiteLink } from "@/components/ui/site-link";
import { legalContent, services, type PortfolioProject } from "@/content/site";
import { companyContact } from "@/content/company-profile";
import type { PricingSelection } from "@/lib/pricing";

type InformationKind = keyof typeof legalContent;
const ContactModal = dynamic(
  () =>
    import("@/components/contact/contact-modal").then(
      (module) => module.ContactModal,
    ),
  { ssr: false },
);
type ModalState =
  | {
      type: "contact";
      mode: ContactMode;
      serviceId?: string;
      estimate?: PricingSelection;
    }
  | { type: "service"; id: string }
  | { type: "information"; kind: InformationKind }
  | { type: "portfolio"; project: PortfolioProject }
  | null;
interface SiteActions {
  openContact: (
    mode: ContactMode,
    serviceId?: string,
    estimate?: PricingSelection,
  ) => void;
  openService: (id: string) => void;
  openInformation: (kind: InformationKind) => void;
  openPortfolio: (project: PortfolioProject) => void;
}

const ActionsContext = createContext<SiteActions | null>(null);

export function useSiteActions() {
  const context = useContext(ActionsContext);
  if (!context)
    throw new Error("Site interactions must be used within SiteInteractions.");
  return context;
}

export function SiteInteractions({ children }: { children: ReactNode }) {
  const [modal, setModal] = useState<ModalState>(null);
  const actions = useMemo<SiteActions>(
    () => ({
      openContact: (mode, serviceId, estimate) =>
        setModal({ type: "contact", mode, serviceId, estimate }),
      openService: (id) => setModal({ type: "service", id }),
      openInformation: (kind) => setModal({ type: "information", kind }),
      openPortfolio: (project) => setModal({ type: "portfolio", project }),
    }),
    [],
  );
  const service =
    modal?.type === "service"
      ? services.find((item) => item.id === modal.id)
      : undefined;

  return (
    <ActionsContext.Provider value={actions}>
      {children}
      {modal?.type === "contact" && (
        <ContactModal
          key={`contact-${modal.mode}-${modal.serviceId ?? ""}`}
          mode={modal.mode}
          serviceId={modal.serviceId}
          estimate={modal.estimate}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.type === "information" && (
        <Dialog
          key={modal.kind}
          title={legalContent[modal.kind].title}
          onClose={() => setModal(null)}
        >
          <div className="prose">
            {legalContent[modal.kind].paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
          {modal.kind === "blog" && (
            <SiteLink
              className="button button--outline"
              href="/services"
              onClick={() => setModal(null)}
            >
              آشنایی با خدمات
            </SiteLink>
          )}
        </Dialog>
      )}
      {service && (
        <Dialog
          key={service.id}
          title={service.title}
          description={service.details}
          onClose={() => setModal(null)}
        >
          <div className="service-detail-icon">
            <Icon name={service.icon} size={32} />
          </div>
          <ul className="detail-features">
            {service.features.map((feature) => (
              <li key={feature}>
                <Check size={18} aria-hidden="true" />
                {feature}
              </li>
            ))}
          </ul>
          <Button onClick={() => actions.openContact("project", service.id)}>
            گفت‌وگو درباره این خدمت
          </Button>
        </Dialog>
      )}
      {modal?.type === "portfolio" && (
        <Dialog
          title={modal.project.title}
          description={modal.project.category}
          onClose={() => setModal(null)}
        >
          <div className="prose">
            <p>{modal.project.details}</p>
          </div>
          <Button onClick={() => actions.openContact("project")}>
            گفت‌وگو درباره پروژه شما
          </Button>
        </Dialog>
      )}
    </ActionsContext.Provider>
  );
}

export function ContactButton({
  mode = "project",
  children,
  withIcon = false,
  onBeforeOpen,
  serviceId,
  variant = "primary",
  className = "",
  disabled = false,
  loading = false,
  ...props
}: Omit<ButtonProps, "onClick" | "children"> & {
  mode?: ContactMode;
  children?: ReactNode;
  withIcon?: boolean;
  onBeforeOpen?: () => void;
  serviceId?: string;
}) {
  const { openContact } = useSiteActions();
  if (mode === "consultation") {
    const unavailable = disabled || loading;
    return (
      <a
        href={unavailable ? undefined : companyContact.phoneHref}
        className={`button button--${variant} ${className}`}
        aria-disabled={unavailable || undefined}
        aria-label={props["aria-label"]}
        title={props.title}
        onClick={(event) => {
          if (unavailable) event.preventDefault();
          else onBeforeOpen?.();
        }}
      >
        {withIcon && <Headphones size={18} aria-hidden="true" />}
        {children ?? "مشاوره رایگان"}
      </a>
    );
  }
  return (
    <Button
      {...props}
      variant={variant}
      className={className}
      disabled={disabled}
      loading={loading}
      onClick={() => {
        onBeforeOpen?.();
        openContact(mode, serviceId);
      }}
    >
      {withIcon && <Headphones size={18} aria-hidden="true" />}
      {children ?? (mode === "project" ? "شروع همکاری" : "مشاوره رایگان")}
    </Button>
  );
}

export function InformationButton({
  kind,
  children,
  className = "",
}: {
  kind: InformationKind;
  children: ReactNode;
  className?: string;
}) {
  const { openInformation } = useSiteActions();
  return (
    <button
      className={className}
      type="button"
      onClick={() => openInformation(kind)}
    >
      {children}
    </button>
  );
}
