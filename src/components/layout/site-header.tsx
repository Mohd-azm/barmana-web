"use client";

import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { SiteLink as Link } from "@/components/ui/site-link";
import { usePathname } from "next/navigation";
import { BrandLogo } from "@/components/layout/brand-logo";
import { ContactButton } from "@/components/providers/site-interactions";
import { navigation } from "@/content/site";
import { isCmsArticlePath } from "@/lib/cms/slug";

function NavigationItems({
  active,
  onNavigate,
}: {
  active: string;
  onNavigate?: () => void;
}) {
  return (
    <>
      {navigation.map((item) => (
        <Link
          key={item.label}
          className={`nav-item ${active === item.href ? "is-active" : ""}`}
          href={item.href}
          aria-current={active === item.href ? "page" : undefined}
          onClick={onNavigate}
        >
          {item.label}
        </Link>
      ))}
    </>
  );
}

export function MobileNavigation({
  open,
  active,
  onClose,
}: {
  open: boolean;
  active: string;
  onClose: () => void;
}) {
  return (
    <nav
      id="mobile-navigation"
      className="mobile-navigation"
      aria-label="منوی اصلی موبایل"
      hidden={!open}
    >
      <NavigationItems active={active} onNavigate={onClose} />
      <div className="mobile-navigation__actions">
        <ContactButton onBeforeOpen={onClose}>شروع همکاری</ContactButton>
        <ContactButton
          mode="consultation"
          variant="secondary"
          onBeforeOpen={onClose}
          withIcon
        />
      </div>
    </nav>
  );
}

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const active =
    navigation.find((item) =>
      item.href === "/"
        ? pathname === "/"
        : pathname === item.href || pathname.startsWith(`${item.href}/`),
    )?.href ?? (isCmsArticlePath(pathname) ? "/blog" : "");
  const [scrolled, setScrolled] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const updateScroll = () => setScrolled(window.scrollY > 24);
    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateScroll);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        toggleRef.current?.focus();
      }
    };
    const outside = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !headerRef.current?.contains(event.target)
      )
        setMenuOpen(false);
    };
    const media = window.matchMedia("(min-width: 1100px)");
    const resize = () => {
      if (media.matches) setMenuOpen(false);
    };
    document.addEventListener("keydown", escape);
    document.addEventListener("pointerdown", outside);
    media.addEventListener("change", resize);
    return () => {
      document.removeEventListener("keydown", escape);
      document.removeEventListener("pointerdown", outside);
      media.removeEventListener("change", resize);
    };
  }, [menuOpen]);

  return (
    <header
      ref={headerRef}
      className={`site-header ${scrolled ? "is-scrolled" : ""}`}
    >
      <div className="container site-header__inner">
        <BrandLogo priority />
        <nav className="desktop-navigation" aria-label="منوی اصلی">
          <NavigationItems active={active} />
        </nav>
        <div className="header-actions">
          <ContactButton mode="consultation" variant="secondary" withIcon />
          <ContactButton />
        </div>
        <button
          ref={toggleRef}
          className="icon-button menu-toggle"
          type="button"
          aria-label={menuOpen ? "بستن منو" : "باز کردن منو"}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
        <MobileNavigation
          open={menuOpen}
          active={active}
          onClose={() => {
            setMenuOpen(false);
            toggleRef.current?.focus();
          }}
        />
      </div>
    </header>
  );
}
