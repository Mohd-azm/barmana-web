"use client";
import { useState } from "react";
import { Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
export function ShareButton({ title }: { title: string }) {
  const [status, setStatus] = useState("");
  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ title, url: window.location.href });
        setStatus("اشتراک‌گذاری انجام شد.");
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(window.location.href);
        setStatus("پیوند مقاله کپی شد.");
      } else
        setStatus(
          "امکان کپی خودکار وجود ندارد؛ پیوند را از نوار نشانی کپی کنید.",
        );
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError")
        setStatus("");
      else setStatus("اشتراک‌گذاری انجام نشد؛ دوباره تلاش کنید.");
    }
  }
  return (
    <div>
      <Button variant="outline" onClick={share}>
        <Share2 size={18} aria-hidden="true" />
        اشتراک‌گذاری مقاله
      </Button>
      <p role="status">{status}</p>
    </div>
  );
}
