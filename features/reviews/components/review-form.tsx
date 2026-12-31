"use client";

import { useId, useState } from "react";
import { isAxiosError } from "axios";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Star } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { reviewsService } from "../reviews.service";

export function ReviewForm({ tripId }: { tripId: string }) {
  const t = useTranslations("reviews");
  const id = useId();
  const queryClient = useQueryClient();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const save = useMutation({
    mutationFn: () => reviewsService.create({ tripId, rating, comment: comment.trim() || undefined }),
    onSuccess: () => {
      toast.success(t("thanks"));
      void queryClient.invalidateQueries({ queryKey: ["reviews"] });
    },
    onError: (error) => {
      const reason = isAxiosError<{ reason?: string }>(error) ? error.response?.data?.reason : undefined;
      const known = reason === "review_exists" || reason === "review_not_allowed";
      toast.error(t(known ? `errors.${reason}` : "errors.generic"));
      if (known) void queryClient.invalidateQueries({ queryKey: ["reviews"] });
    },
  });

  return (
    <form
      className="mt-4 space-y-3 border-t border-border pt-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (rating > 0) save.mutate();
      }}
    >
      <fieldset>
        <legend className="text-sm font-medium text-foreground">{t("yourRating")}</legend>
        <div className="mt-1 -ml-2.5 flex">
          {[1, 2, 3, 4, 5].map((n) => (
            <label
              key={n}
              className="flex size-11 cursor-pointer items-center justify-center rounded-lg text-amber-500 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary-500"
            >
              <input
                type="radio"
                name={`${id}-rating`}
                value={n}
                checked={rating === n}
                onChange={() => setRating(n)}
                className="sr-only"
              />
              <span className="sr-only">{t("stars", { count: n })}</span>
              <Star size={26} weight={n <= rating ? "fill" : "regular"} aria-hidden="true" />
            </label>
          ))}
        </div>
      </fieldset>
      <div className="space-y-1.5">
        <label htmlFor={`${id}-comment`} className="text-sm font-medium text-foreground">
          {t("comment")}
        </label>
        <Textarea
          id={`${id}-comment`}
          rows={3}
          maxLength={1000}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">{t("publicHint")}</p>
      </div>
      <Button type="submit" disabled={rating === 0 || save.isPending}>
        {t("publish")}
      </Button>
    </form>
  );
}
