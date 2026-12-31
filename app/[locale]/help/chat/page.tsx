import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { ChatView } from "@/features/support/components/chat-view";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("support");
  return { title: t("title"), robots: { index: false } };
}

export default function SupportChatPage() {
  return (
    <Suspense>
      <ChatView />
    </Suspense>
  );
}
