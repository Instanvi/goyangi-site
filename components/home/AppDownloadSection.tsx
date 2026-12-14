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
    "inline-flex min-h-[44px] items-center gap-2.5 rounded-md bg-neutral-900 px-3.5 py-2 text-white transition-colors hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-100";

  return (
    <section className="bg-primary-50 py-20 dark:bg-primary-950/35 sm:py-24">
      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:gap-12 lg:px-8">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.4, ease: "easeOut" }}
        >
          <p className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-primary-700 dark:text-primary-300">
            <Bus size={13} weight="fill" aria-hidden="true" />
            <span>{badge}</span>
          </p>

          <h2 className="mt-3 max-w-lg font-heading text-xl font-medium tracking-tight text-foreground sm:text-2xl">
            {title}
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
            {subtitle}
          </p>

          <ul className="mt-6 space-y-3">
            {bullets.map(({ icon: Icon, text }) => (
              <li
                key={text}
                className="flex items-start gap-2.5 text-sm leading-relaxed text-foreground"
              >
                <Icon
                  size={18}
                  weight="regular"
                  className="mt-0.5 shrink-0 text-primary-600 dark:text-primary-400"
                  aria-hidden="true"
                />
                <span>{text}</span>
              </li>
            ))}
          </ul>

          <div className="mt-7 flex flex-wrap gap-2.5">
            <a
              href="#app-store"
              aria-label="Download on the App Store"
              className={storeButton}
            >
              <Image
                src="/images/Apple_logo_black.svg"
                alt=""
                width={18}
                height={22}
                className="h-5 w-auto shrink-0 invert dark:invert-0"
              />
              <div className="text-left leading-tight">
                <div className="text-[10px] opacity-70">{appStoreSub}</div>
                <div className="font-heading text-sm font-medium">App Store</div>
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
                width={20}
                height={20}
                className="h-5 w-5 shrink-0 object-contain"
              />
              <div className="text-left leading-tight">
                <div className="text-[10px] opacity-70">{playStoreSub}</div>
                <div className="font-heading text-sm font-medium">
                  Google Play
                </div>
              </div>
            </a>
          </div>
        </motion.div>

        <motion.div
          className="flex justify-center lg:justify-end"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.5, ease: "easeOut", delay: 0.06 }}
        >
          <motion.div
            className="relative w-[220px] sm:w-[270px]"
            animate={prefersReducedMotion ? undefined : { y: [0, -6, 0] }}
            transition={
              prefersReducedMotion
                ? undefined
                : { duration: 4.5, repeat: Infinity, ease: "easeInOut" }
            }
          >
            <Image
              src="/images/goyanki-app-mockup.png"
              alt="Goyanki app live pass on a phone"
              width={371}
              height={923}
              className="h-auto w-full drop-shadow-[0_16px_28px_rgba(26,5,5,0.18)]"
              priority={false}
            />
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
