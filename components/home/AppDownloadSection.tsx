import Image from "next/image";
import {
  Bus,
  QrCode,
  CheckCircle,
  BellRinging,
  Ticket,
} from "@phosphor-icons/react/dist/ssr";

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
  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="overflow-hidden rounded-xl border border-border bg-gradient-to-br from-neutral-900 via-neutral-900 to-primary-950 text-white shadow-lg">
        <div className="grid grid-cols-1 items-center gap-8 p-6 sm:p-8 lg:grid-cols-[1.15fr_0.85fr] lg:p-10">
          {/* Left Copy & Store Buttons */}
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-md bg-primary-500/20 px-2.5 py-1 text-xs font-semibold text-primary-200 ring-1 ring-primary-400/30">
              <Bus size={14} weight="fill" aria-hidden="true" />
              {badge}
            </span>

            <h2 className="mt-3 font-heading text-xl font-bold tracking-tight text-white sm:text-2xl lg:text-3xl">
              {title}
            </h2>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-neutral-300">
              {subtitle}
            </p>

            <ul className="mt-5 space-y-2.5 text-sm text-neutral-200">
              <li className="flex items-center gap-2.5">
                <Ticket size={17} weight="duotone" className="shrink-0 text-primary-400" />
                <span>{bullet1}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <BellRinging size={17} weight="duotone" className="shrink-0 text-primary-400" />
                <span>{bullet2}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle size={17} weight="duotone" className="shrink-0 text-emerald-400" />
                <span>{bullet3}</span>
              </li>
            </ul>

            {/* Store Badges using Kasongo Apple & Google Play assets */}
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href="#app-store"
                aria-label="Download on the App Store"
                className="inline-flex min-h-[48px] items-center gap-3 rounded-lg border border-white/15 bg-white px-4 py-2 text-neutral-950 shadow-xs transition-transform hover:-translate-y-0.5 hover:bg-neutral-100"
              >
                <Image
                  src="/images/Apple_logo_black.svg"
                  alt="Apple logo"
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
                className="inline-flex min-h-[48px] items-center gap-3 rounded-lg border border-white/15 bg-white/10 px-4 py-2 text-white backdrop-blur-xs transition-transform hover:-translate-y-0.5 hover:bg-white/15"
              >
                <Image
                  src="/images/Google_Play_2022_icon.svg.webp"
                  alt="Google Play logo"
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
          </div>

          {/* Right: Crisp Phone Mockup */}
          <div className="flex justify-center lg:justify-end">
            <div className="relative w-[250px] rounded-[28px] border-[6px] border-neutral-800 bg-neutral-950 p-3 shadow-2xl ring-1 ring-white/10 sm:w-[270px]">
              <div className="mx-auto mb-3 h-4 w-20 rounded-full bg-neutral-800" />

              <div className="overflow-hidden rounded-xl bg-white text-neutral-900">
                <div className="flex items-center justify-between bg-primary-500 px-3.5 py-3 text-white">
                  <div className="flex items-center gap-1.5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/brand/emptyfood.png"
                      alt=""
                      width={16}
                      height={16}
                      className="h-4 w-4 object-contain"
                      aria-hidden="true"
                    />
                    <span className="font-heading text-xs font-extrabold">Goyanki</span>
                  </div>
                  <span className="rounded bg-white/20 px-1.5 py-0.5 text-[10px] font-bold">
                    LIVE PASS
                  </span>
                </div>

                <div className="p-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <div>
                      <div className="text-[10px] text-neutral-500">Douala</div>
                      <div className="font-heading text-base font-extrabold text-neutral-900">
                        06:00
                      </div>
                    </div>
                    <div className="flex-1 px-2 text-center">
                      <div className="text-[10px] font-medium text-neutral-400">
                        3h 35m
                      </div>
                      <div className="my-1 h-[1.5px] w-full bg-neutral-200" />
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] text-neutral-500">Yaoundé</div>
                      <div className="font-heading text-base font-extrabold text-neutral-900">
                        09:35
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between rounded-lg bg-neutral-50 px-2.5 py-2 text-[11px]">
                    <div>
                      <div className="text-[10px] text-neutral-500">Operator</div>
                      <div className="font-bold text-neutral-900">Finexs VIP</div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] text-neutral-500">Seat</div>
                      <div className="font-bold text-primary-600">3A · Window</div>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-col items-center justify-center rounded-lg border border-dashed border-neutral-200 py-3">
                    <QrCode size={68} weight="regular" className="text-neutral-900" />
                    <span className="tabular-nums mt-1 text-[10px] font-bold tracking-wider text-neutral-500">
                      BK-8F3K2A
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
