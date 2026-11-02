"use client";
import { useState } from "react";
import { Coffee, QrCode, Utensils } from "lucide-react";
const groups = [
  { id: "coffee", title: "قهوه", items: ["اسپرسو", "لاته", "قهوه سرد"] },
  { id: "tea", title: "چای و دمنوش", items: ["چای", "دمنوش"] },
  { id: "food", title: "خوراک", items: ["ساندویچ", "سالاد"] },
] as const;
export function DigitalMenuPreview() {
  const [active, setActive] = useState<string>("coffee");
  const group = groups.find((item) => item.id === active)!;
  return (
    <figure className="digital-menu-preview">
      <div className="menu-phone">
        <span className="menu-phone__notch" aria-hidden="true" />
        <div className="menu-phone__brand">
          <Coffee size={32} aria-hidden="true" />
          <strong>منوی مجموعه شما</strong>
          <span>یک انتخاب ساده، یک تجربه بهتر</span>
        </div>
        <div
          className="menu-demo-tabs"
          role="group"
          aria-label="دسته‌بندی نمونه منو"
        >
          {groups.map((item) => (
            <button
              type="button"
              key={item.id}
              aria-pressed={active === item.id}
              onClick={() => setActive(item.id)}
            >
              {item.title}
            </button>
          ))}
        </div>
        <ul aria-live="polite" className="menu-demo-items">
          {group.items.map((item) => (
            <li key={item}>
              <span className="menu-demo-item-icon">
                {active === "food" ? (
                  <Utensils aria-hidden="true" />
                ) : (
                  <Coffee aria-hidden="true" />
                )}
              </span>
              <div>
                <strong>{item}</strong>
                <small>تصویر و توضیح به انتخاب شما</small>
                <span>قیمت درج‌شده در منو</span>
              </div>
            </li>
          ))}
        </ul>
        <div className="menu-phone__qr">
          <QrCode size={27} aria-hidden="true" />
          <span>دسترسی از طریق کد کیوآر</span>
        </div>
      </div>
      <figcaption>
        نمونه نمایشی چیدمان؛ مربوط به کافه یا پروژه واقعی نیست.
      </figcaption>
    </figure>
  );
}
