"use client";
import { useState } from "react";
import { Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
export function ShareButton({
  title,
  language = "fa",
}: {
  title: string;
  language?: "fa" | "en";
}) {
  const en = language === "en";
  const [status, setStatus] = useState("");
  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ title, url: window.location.href });
        setStatus(en ? "Article shared." : "اشتراک‌گذاری انجام شد.");
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(window.location.href);
        setStatus(en ? "Article link copied." : "پیوند مقاله کپی شد.");
      } else
        setStatus(
          en
            ? "Automatic copying is unavailable. Copy the link from your address bar."
            : "امکان کپی خودکار وجود ندارد؛ پیوند را از نوار نشانی کپی کنید.",
        );
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError")
        setStatus("");
      else
        setStatus(
          en
            ? "Unable to share. Please try again."
            : "اشتراک‌گذاری انجام نشد؛ دوباره تلاش کنید.",
        );
    }
  }
  return (
    <div>
      <Button variant="outline" onClick={share}>
        <Share2 size={18} aria-hidden="true" />
        {en ? "Share article" : "اشتراک‌گذاری مقاله"}
      </Button>
      <p role="status">{status}</p>
    </div>
  );
}
