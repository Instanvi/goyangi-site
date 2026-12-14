"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import {
  BellRinging,
  Bus,
  CheckCircle,
  Ticket,
} from "@phosphor-icons/react";

interface AppDownloadSectionProps {
  badge: string;
  title: string;
  subtitle: string;
  bullet1: string;
  bullet2: string;
  bullet3: string;
  appStoreSub: string;
  playStoreSub: string;
}

export function AppDownloadSection({
  badge,
  title,
  subtitle,
  bullet1,
  bullet2,
  bullet3,
  appStoreSub,
  playStoreSub,
}: AppDownloadSectionProps) {
  const prefersReducedMotion = useReducedMotion();

  const bullets = [
    { icon: Ticket, text: bullet1 },
    { icon: BellRinging, text: bullet2 },
    { icon: CheckCircle, text: bullet3 },
  ] as const;

  const storeButton =
    "inline-flex min-h-[52px] min-w-[168px] items-center gap-3 rounded-md bg-neutral-900 px-4 py-2 text-white transition-colors hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-100";

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="relative overflow-hidden rounded-lg bg-primary-50 dark:bg-primary-950/40">
        <div className="relative grid grid-cols-1 items-center gap-10 px-6 py-10 sm:px-10 lg:grid-cols-[1.2fr_0.8fr] lg:gap-12 lg:px-14 lg:py-14">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.45, ease: "easeOut" }}
          >
            <p className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-primary-700 dark:text-primary-300">
              <Bus size={14} weight="fill" aria-hidden="true" />
              <span>{badge}</span>
            </p>

            <p className="mt-4 font-heading text-4xl font-medium tracking-tight text-foreground sm:text-5xl">
              Goyanki
            </p>
            <h2 className="mt-2 max-w-xl font-heading text-xl font-medium leading-snug tracking-tight text-neutral-700 sm:text-2xl dark:text-neutral-300">
              {title}
            </h2>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-neutral-600 sm:text-base dark:text-neutral-400">
              {subtitle}
            </p>

            <ul className="mt-6 space-y-3">
              {bullets.map(({ icon: Icon, text }) => (
                <li
                  key={text}
                  className="flex items-start gap-3 text-sm leading-snug text-foreground"
                >
                  <Icon
                    size={20}
                    weight="duotone"
                    className="mt-px shrink-0 text-primary-600 dark:text-primary-400"
                    aria-hidden="true"
                  />
                  <span>{text}</span>
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="#app-store"
                aria-label="Download on the App Store"
                className={storeButton}
              >
                <Image
                  src="/images/Apple_logo_black.svg"
                  alt=""
                  width={22}
                  height={26}
                  className="h-6 w-auto shrink-0 invert dark:invert-0"
                />
                <div className="text-left leading-tight">
                  <div className="text-[10px] opacity-70">{appStoreSub}</div>
                  <div className="font-heading text-base font-medium">
                    App Store
                  </div>
                </div>
              </a>

              <a
                href="#google-play"
                aria-label="Get it on Google Play"
                className={storeButton}
              >
                <Image
                  src="/images/Google_Play_2022_icon.svg.webp"
                  alt=""
                  width={24}
                  height={24}
                  className="h-6 w-6 shrink-0 object-contain"
                />
                <div className="text-left leading-tight">
                  <div className="text-[10px] opacity-70">{playStoreSub}</div>
                  <div className="font-heading text-base font-medium">
                    Google Play
                  </div>
                </div>
              </a>
            </div>
          </motion.div>

          <motion.div
            className="flex justify-center lg:justify-end"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.55, ease: "easeOut", delay: 0.08 }}
          >
            <motion.div
              className="relative w-[240px] sm:w-[280px]"
              animate={prefersReducedMotion ? undefined : { y: [0, -6, 0] }}
              transition={
                prefersReducedMotion
                  ? undefined
                  : { duration: 5, repeat: Infinity, ease: "easeInOut" }
              }
            >
              <Image
                src="/images/goyanki-app-mockup.png"
                alt="Goyanki app live pass on a phone"
                width={699}
                height={976}
                className="relative h-auto w-full drop-shadow-[0_22px_40px_rgba(110,8,8,0.2)]"
                priority={false}
              />
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
