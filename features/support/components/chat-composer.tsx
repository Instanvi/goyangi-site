"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Image as ImageIcon, PaperPlaneRight, Ticket, X } from "@phosphor-icons/react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { useMediaQuery } from "@/lib/hooks/use-media-query";
import { useErrorText, useTicketPreviews, useUploadImage } from "../hooks/use-support";
import { prepareImage } from "../lib/prepare-image";
import { detectCodes } from "../lib/refs";
import type { OutgoingMessage, SupportConversation, SupportImage } from "../types";
import { TicketCard } from "./ticket-card";
import { TripList } from "./trip-list";

const MAX_LENGTH = 2000;
const MAX_IMAGES = 4;

/** The codes in the text, once typing has paused. */
function useTypedCodes(text: string): string[] {
  const [settled, setSettled] = useState(text);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(text), 500);
    return () => clearTimeout(timer);
  }, [text]);
  return detectCodes(settled);
}

export function ChatComposer({
  conversation,
  initialText,
  onSend,
}: {
  conversation: SupportConversation;
  initialText: string;
  onSend: (message: OutgoingMessage) => void;
}) {
  const t = useTranslations("support");
  const errorText = useErrorText();
  const [body, setBody] = useState(initialText);
  const [images, setImages] = useState<SupportImage[]>([]);
  const [uploading, setUploading] = useState(0);
  const [tripsOpen, setTripsOpen] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const upload = useUploadImage(conversation.id);
  const previews = useTicketPreviews(useTypedCodes(body));
  // On a phone, Enter adds a line, because there is no Shift+Enter.
  const enterSends = useMediaQuery("(pointer: fine)");

  const text = body.trim();
  const canSend = (text.length > 0 || images.length > 0) && text.length <= MAX_LENGTH && uploading === 0;

  const addFiles = async (files: File[]) => {
    const free = Math.max(0, MAX_IMAGES - images.length - uploading);
    if (files.length > free) toast.error(t("errors.too_many_images"));
    const chosen = files.slice(0, free);
    setUploading((n) => n + chosen.length);
    for (const file of chosen) {
      try {
        const photo = await prepareImage(file).catch(() => null);
        if (!photo) {
          toast.error(t("errors.image_type_unsupported"));
          continue;
        }
        const image = await upload.mutateAsync(photo);
        setImages((list) => [...list, image]);
      } catch (error) {
        toast.error(errorText(error));
      } finally {
        setUploading((n) => n - 1);
      }
    }
  };

  const submit = () => {
    if (!canSend) return;
    onSend({ clientMessageId: crypto.randomUUID(), body: text, images });
    setBody("");
    setImages([]);
  };

  return (
    <form
      className="border-t border-border bg-muted px-2 py-2 sm:px-3"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        void addFiles(Array.from(e.dataTransfer.files));
      }}
    >
      {previews.length > 0 ? (
        <div className="mb-2 max-h-48 space-y-2 overflow-y-auto">
          {previews.map((preview) => (
            <TicketCard key={preview.code} preview={preview} recipient={conversation.recipient} />
          ))}
        </div>
      ) : null}
      {images.length > 0 || uploading > 0 ? (
        <div className="mb-2 flex flex-wrap gap-2 pt-1.5">
          {images.map((image) => (
            <div key={image.id} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element -- private, short-lived link */}
              <img
                src={image.thumbUrl}
                alt={t("photo")}
                className="size-16 rounded-lg border border-border object-cover"
              />
              <button
                type="button"
                aria-label={t("removePhoto")}
                onClick={() => setImages((list) => list.filter((i) => i.id !== image.id))}
                className="absolute -right-2 -top-2 flex size-6 items-center justify-center rounded-full bg-foreground text-background"
              >
                <X size={12} weight="bold" />
              </button>
            </div>
          ))}
          {uploading > 0 ? (
            <div
              role="status"
              className="flex h-16 items-center justify-center rounded-lg border border-dashed border-border px-2 text-xs text-muted-foreground"
            >
              {t("uploading")}
            </div>
          ) : null}
        </div>
      ) : null}
      <div className="flex items-end gap-2">
        <div className="flex min-w-0 flex-1 items-end rounded-[24px] border border-border bg-card pl-1 focus-within:border-primary-500">
        <input
          ref={fileInput}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
          className="hidden"
          onChange={(e) => {
            void addFiles(Array.from(e.target.files ?? []));
            e.target.value = "";
          }}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="shrink-0 rounded-full px-0 text-muted-foreground"
          aria-label={t("addPhoto")}
          disabled={images.length + uploading >= MAX_IMAGES}
          onClick={() => fileInput.current?.click()}
        >
          <ImageIcon size={20} />
        </Button>
        <Popover open={tripsOpen} onOpenChange={setTripsOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="shrink-0 rounded-full px-0 text-muted-foreground"
              aria-label={t("myTrips")}
            >
              <Ticket size={20} />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" side="top" className="max-h-80 overflow-y-auto">
            <p className="mb-2 text-sm font-medium">{t("myTrips")}</p>
            <TripList
              onPick={(reference) => {
                setBody((value) => (value.trim() ? `${value.trimEnd()} ${reference}` : reference));
                setTripsOpen(false);
              }}
            />
          </PopoverContent>
        </Popover>
        <Textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onPaste={(e) => {
            const files = Array.from(e.clipboardData.files);
            if (files.length === 0) return;
            e.preventDefault();
            void addFiles(files);
          }}
          onKeyDown={(e) => {
            if (enterSends && e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              submit();
            }
          }}
          rows={1}
          aria-label={t("writeMessage")}
          placeholder={t("writeMessage")}
          aria-invalid={text.length > MAX_LENGTH || undefined}
          className="field-sizing-content max-h-36 min-h-11 resize-none border-0 bg-transparent px-2 py-2.5 shadow-none focus-visible:border-0 focus-visible:ring-0 dark:bg-transparent"
        />
        </div>
        <Button type="submit" size="icon" className="size-11 shrink-0 rounded-full px-0" aria-label={t("send")} disabled={!canSend}>
          <PaperPlaneRight size={20} weight="fill" />
        </Button>
      </div>
      {text.length > MAX_LENGTH - 200 ? (
        <p
          className={`mt-1 text-right text-xs tabular-nums ${text.length > MAX_LENGTH ? "text-red-600" : "text-muted-foreground"}`}
        >
          {text.length} / {MAX_LENGTH}
        </p>
      ) : null}
      {conversation.recipient.type === "agency" ? (
        <p className="mt-1.5 text-center text-xs text-muted-foreground">{t("goyankiCanRead")}</p>
      ) : null}
    </form>
  );
}
