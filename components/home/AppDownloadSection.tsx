"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import {
  BellRinging,
  Bus,
  CheckCircle,
  QrCode,
  Ticket,
} from "@phosphor-icons/react";
import { BrandMark } from "@/components/brand/BrandMark";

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

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="relative overflow-hidden rounded-2xl border border-primary-800/40 bg-[#1a0606] text-white shadow-xl">
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(160,12,12,0.45),transparent_55%)]"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -right-16 top-1/2 h-[28rem] w-[28rem] -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(160,12,12,0.35),transparent_65%)] blur-2xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")",
          }}
          aria-hidden="true"
        />

        <div className="relative grid grid-cols-1 items-center gap-10 p-7 sm:p-9 lg:grid-cols-[1.2fr_0.8fr] lg:gap-12 lg:p-12">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.45, ease: "easeOut" }}
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-primary-400/25 bg-primary-500/15 px-3 py-1.5 text-xs font-semibold tracking-wide text-primary-100">
              <Bus size={14} weight="fill" aria-hidden="true" />
              <span>{badge}</span>
            </div>

            <p className="mt-5 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Goyanki
            </p>
            <h2 className="mt-2 max-w-xl font-heading text-xl font-bold leading-snug tracking-tight text-primary-50/95 sm:text-2xl">
              {title}
            </h2>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-primary-100/75 sm:text-[15px]">
              {subtitle}
            </p>

            <ul className="mt-6 space-y-3">
              {bullets.map(({ icon: Icon, text }) => (
                <li
                  key={text}
                  className="flex items-start gap-3 text-sm leading-snug text-primary-50/90"
                >
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary-500/20 ring-1 ring-primary-400/25">
                    <Icon
                      size={15}
                      weight="duotone"
                      className="text-primary-300"
                      aria-hidden="true"
                    />
                  </span>
                  <span>{text}</span>
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="#app-store"
                aria-label="Download on the App Store"
                className="inline-flex min-h-[52px] items-center gap-3 rounded-xl bg-white px-4 py-2.5 text-[#1a1212] shadow-md transition-transform hover:-translate-y-0.5 hover:bg-primary-50"
              >
                <Image
                  src="/images/Apple_logo_black.svg"
                  alt=""
                  width={22}
                  height={26}
                  className="h-6 w-auto shrink-0"
                />
                <div className="text-left leading-tight">
                  <div className="text-[10px] font-medium text-neutral-600">
                    {appStoreSub}
                  </div>
                  <div className="font-heading text-sm font-bold">App Store</div>
                </div>
              </a>

              <a
                href="#google-play"
                aria-label="Get it on Google Play"
                className="inline-flex min-h-[52px] items-center gap-3 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-white backdrop-blur-sm transition-transform hover:-translate-y-0.5 hover:bg-white/15"
              >
                <Image
                  src="/images/Google_Play_2022_icon.svg.webp"
                  alt=""
                  width={24}
                  height={24}
                  className="h-6 w-6 shrink-0 object-contain"
                />
                <div className="text-left leading-tight">
                  <div className="text-[10px] font-medium text-neutral-300">
                    {playStoreSub}
                  </div>
                  <div className="font-heading text-sm font-bold">Google Play</div>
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
              className="relative w-[236px] sm:w-[252px]"
              animate={prefersReducedMotion ? undefined : { y: [0, -8, 0] }}
              transition={
                prefersReducedMotion
                  ? undefined
                  : { duration: 4.5, repeat: Infinity, ease: "easeInOut" }
              }
            >
              <div
                className="pointer-events-none absolute -inset-8 rounded-full bg-primary-500/25 blur-3xl"
                aria-hidden="true"
              />

              {/* Real phone chrome + in-app ticket UI (not a photo) */}
              <div
                className="relative overflow-hidden rounded-[2.15rem] border-[3px] border-[#3a1a1a] bg-[#0c0606] p-[10px] shadow-2xl ring-1 ring-white/15"
                aria-hidden="true"
              >
                <div className="absolute left-1/2 top-[10px] z-20 h-[26px] w-[96px] -translate-x-1/2 rounded-full bg-black" />
                <div className="absolute right-[10px] top-[92px] z-20 h-10 w-[3px] rounded-l-sm bg-[#2a1515]" />
                <div className="absolute left-[8px] top-[88px] z-20 h-7 w-[3px] rounded-r-sm bg-[#2a1515]" />
                <div className="absolute left-[8px] top-[124px] z-20 h-7 w-[3px] rounded-r-sm bg-[#2a1515]" />

                <div className="relative overflow-hidden rounded-[1.7rem] bg-[#fffaf8] text-[#1a1212]">
                  <div className="flex items-center justify-between bg-primary-500 px-3.5 pb-3 pt-8 text-white">
                    <div className="flex items-center gap-1.5">
                      <BrandMark onBrand className="h-4 w-4" />
                      <span className="font-heading text-xs font-extrabold">
                        Goyanki
                      </span>
                    </div>
                    <motion.span
                      className="rounded-md bg-white/20 px-1.5 py-0.5 text-[10px] font-bold tracking-wide"
                      animate={
                        prefersReducedMotion
                          ? undefined
                          : { opacity: [1, 0.55, 1] }
                      }
                      transition={
                        prefersReducedMotion
                          ? undefined
                          : {
                              duration: 2.2,
                              repeat: Infinity,
                              ease: "easeInOut",
                            }
                      }
                    >
                      LIVE PASS
                    </motion.span>
                  </div>

                  <div className="p-3.5 pb-5">
                    <div className="flex items-center justify-between text-xs">
                      <div>
                        <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-neutral-600">
                          Douala
                        </div>
                        <div className="tabular-nums font-heading text-lg font-extrabold">
                          06:00
                        </div>
                      </div>
                      <div className="flex-1 px-2 text-center">
                        <div className="text-[10px] font-semibold text-neutral-500">
                          3h 35m
                        </div>
                        <div className="my-1 h-px w-full bg-neutral-200" />
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-neutral-600">
                          Yaoundé
                        </div>
                        <div className="tabular-nums font-heading text-lg font-extrabold">
                          09:35
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between rounded-xl bg-primary-50 px-2.5 py-2.5 text-[11px]">
                      <div>
                        <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-neutral-600">
                          Operator
                        </div>
                        <div className="font-bold text-foreground">Finexs VIP</div>
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-neutral-600">
                          Seat
                        </div>
                        <div className="font-bold text-primary-600">3A · Window</div>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-col items-center justify-center rounded-xl border border-dashed border-neutral-300 bg-white py-4">
                      <QrCode
                        size={84}
                        weight="regular"
                        className="text-[#1a1212]"
                      />
                      <span className="tabular-nums mt-2 text-[10px] font-bold tracking-[0.18em] text-neutral-600">
                        BK-8F3K2A
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
