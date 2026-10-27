import {
  BarChart3,
  Bell,
  ChevronDown,
  Grid2X2,
  Heart,
  Search,
  ShoppingBag,
} from "lucide-react";
import { LineChart, MiniBars } from "@/components/home/hero-illustration";
import type { PreviewKind } from "@/content/site";

function Plant({ variant = "one" }: { variant?: string }) {
  return (
    <div className={`preview-plant preview-plant--${variant}`}>
      <span />
      <span />
      <span />
      <span />
      <span />
      <i />
    </div>
  );
}

export function InterfacePreview({ kind }: { kind: PreviewKind }) {
  return (
    <div
      className={`interface-scene interface-scene--${kind}`}
      aria-hidden="true"
    >
      <Plant />
      <Plant variant="two" />
      <div className="preview-monitor">
        <div className="preview-browser">
          <span />
          <span />
          <span />
          <i />
        </div>
        {kind === "commerce" && (
          <div className="shop-preview" dir="rtl">
            <div className="shop-preview__nav">
              <strong>خانه سبز</strong>
              <span>گیاهان آپارتمانی</span>
              <Search size={9} />
              <ShoppingBag size={9} />
            </div>
            <div className="shop-preview__hero">
              <div>
                <span>کمی طبیعت،</span>
                <strong>برای خانه شما</strong>
                <i>کشف گیاهان</i>
              </div>
              <div className="mini-potted-plant">
                <span />
                <span />
                <span />
                <b />
              </div>
            </div>
            <div className="shop-preview__products">
              {[1, 2, 3, 4].map((item) => (
                <div key={item}>
                  <div className={`product-plant product-plant--${item}`}>
                    <i />
                    <i />
                    <b />
                  </div>
                  <span />
                  <small />
                </div>
              ))}
            </div>
          </div>
        )}
        {kind === "analytics" && (
          <div className="analytics-preview">
            <aside>
              <span>
                <BarChart3 size={12} />
                پیشخوان
              </span>
              {[1, 2, 3, 4].map((item) => (
                <i key={item} />
              ))}
            </aside>
            <div className="analytics-preview__body">
              <div className="analytics-preview__title">
                <strong>داشبورد مدیریتی</strong>
                <Bell size={9} />
              </div>
              <div className="analytics-preview__stats">
                {[1, 2, 3].map((item) => (
                  <div key={item}>
                    <small />
                    <strong /> <span />
                  </div>
                ))}
              </div>
              <div className="analytics-preview__charts">
                <div>
                  <span>گزارش عملکرد</span>
                  <MiniBars />
                </div>
                <div>
                  <span>روند رشد</span>
                  <LineChart id="portfolio-chart" dark />
                </div>
              </div>
              <div className="analytics-preview__bottom">
                <div>
                  <i />
                </div>
                <div>
                  <i />
                  <i />
                  <i />
                </div>
              </div>
            </div>
          </div>
        )}
        {kind === "booking" && (
          <div className="booking-preview" dir="rtl">
            <aside>
              <strong>هم‌سفر</strong>
              <span>
                <Grid2X2 size={9} />
                پیشخوان
              </span>
              <span>
                <Heart size={9} />
                علاقه‌مندی‌ها
              </span>
              <i />
              <i />
            </aside>
            <div className="booking-preview__body">
              <div className="booking-preview__title">
                <strong>مقصد بعدی شما کجاست؟</strong>
                <span>
                  <Search size={8} />
                  جست‌وجوی مقصد
                </span>
              </div>
              <div className="booking-preview__banner">
                <span>
                  یک تجربه تازه
                  <br />
                  <strong>در انتظار شماست</strong>
                </span>
                <svg viewBox="0 0 180 80">
                  <path d="m0 80 42-67 30 32 25-38 40 42 19-22 24 53" />
                </svg>
              </div>
              <div className="booking-preview__filter">
                <span>مقصدهای پیشنهادی</span>
                <ChevronDown size={8} />
              </div>
              <div className="booking-preview__destinations">
                {[1, 2, 3].map((item) => (
                  <div key={item}>
                    <span />
                    <strong />
                    <small />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
      <div className="preview-monitor__stand" />
      <div className="preview-desk" />
    </div>
  );
}
