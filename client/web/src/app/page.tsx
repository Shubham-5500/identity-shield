import {
  ArrowDown,
  ArrowUpRight,
  BadgeCheck,
  FileCheck2,
  Fingerprint,
  ScanLine,
  ShieldCheck,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import Link from "next/link";
import Image from "next/image";
import myImg from "../../public/img.png";

export default function Home() {
  return (
    <div className="min-h-screen overflow-x-clip">
      <header className="mx-auto flex min-h-17 w-full max-w-[1440px] items-center justify-between px-5 sm:min-h-20 sm:px-8">
        <Link href="/" className="inline-flex items-center gap-2.5 text-lg font-bold">
          <span className="grid size-8.5 place-items-center rounded-lg border bg-card text-primary">
            <Fingerprint className="size-4.5 stroke-[1.8]" />
          </span>
          <span>Identity Shield</span>
        </Link>

        <nav className="ml-auto mr-8 hidden items-center gap-8 md:flex">
          <a
            href="#approach"
            className="text-xs font-semibold text-muted-foreground transition-colors hover:text-primary"
          >
            Our approach
          </a>
          <Link
            href="/screening"
            className="text-xs font-semibold text-muted-foreground transition-colors hover:text-primary"
          >
            Document screening
          </Link>
        </nav>

        <Link
          href="/screening"
          className={cn(buttonVariants({ size: "sm" }), "rounded-md")}
        >
          Start a review
          <ArrowUpRight className="size-4" />
        </Link>
      </header>

      <main>
        <section className="relative isolate flex min-h-[620px] items-start overflow-hidden border-y sm:min-h-[min(670px,calc(100svh-80px))] sm:items-center">
          <div className="absolute inset-0 -z-10 bg-secondary">
            <Image
              src={myImg}
              alt=""
              fill
              priority
              className="object-cover object-[64%_center] sm:object-[center_57%]"
            />
            <div className="hero-fade absolute inset-0" />
          </div>

          <div className="mx-auto w-full max-w-[1300px] px-5 pt-14 pb-28 sm:px-8 sm:py-20">
            <div className="max-w-[580px]">
              <p className="flex items-center gap-2.5 font-mono text-[11px] font-medium uppercase text-primary">
                <span className="size-2 rounded-full bg-signal-foreground" />
                Identity review, made clear
              </p>

              <h1 className="mt-6 mb-4 text-[42px] font-semibold leading-[1.04] tracking-tight sm:text-6xl">
                Identity screening, grounded in evidence.
              </h1>

              <p className="max-w-[480px] text-base leading-relaxed text-muted-foreground sm:text-[17px]">
                A careful place to submit identity documents, surface review
                signals, and keep people in control of the final decision.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-5 sm:gap-7">
                <Link
                  href="/screening"
                  className={cn(
                    buttonVariants({ size: "lg" }),
                    "h-12 rounded-md px-5 text-sm"
                  )}
                >
                  Screen a document
                  <ArrowUpRight className="size-4" />
                </Link>

                <a
                  href="#approach"
                  className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground transition-colors hover:text-primary"
                >
                  See our approach
                  <ArrowDown className="size-3.5" />
                </a>
              </div>

              <p className="mt-8 flex items-center gap-2 text-xs text-muted-foreground">
                <ShieldCheck className="size-4 text-primary" />
                Your documents are not saved by this prototype.
              </p>
            </div>
          </div>

          <div className="absolute inset-x-5 bottom-4 mx-auto flex max-w-[1300px] justify-between font-mono text-[9px] text-muted-foreground sm:inset-x-8 sm:bottom-6 sm:text-[10px]">
            <span>IDENTITY SHIELD / DOCUMENT REVIEW</span>
            <span>01 — 03</span>
          </div>
        </section>

        <section className="border-b bg-foreground text-background">
          <div className="mx-auto grid max-w-[1300px] divide-y divide-background/20 px-5 py-2 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:px-8 sm:py-7">
            <div className="flex min-h-11 items-center gap-3 text-xs font-medium sm:min-h-8 sm:text-[13px]">
              <span className="font-mono text-[11px] text-signal">01</span>
              <span>Evidence before assumptions</span>
            </div>
            <div className="flex min-h-11 items-center gap-3 text-xs font-medium sm:min-h-8 sm:pl-6 sm:text-[13px]">
              <span className="font-mono text-[11px] text-signal">02</span>
              <span>Signals, not verdicts</span>
            </div>
            <div className="flex min-h-11 items-center gap-3 text-xs font-medium sm:min-h-8 sm:pl-6 sm:text-[13px]">
              <span className="font-mono text-[11px] text-signal">03</span>
              <span>People make final decisions</span>
            </div>
          </div>
        </section>

        <section
          id="approach"
          className="mx-auto grid max-w-[1300px] gap-10 px-5 py-20 sm:px-8 md:grid-cols-[0.8fr_1.2fr] md:gap-[10%] md:py-28"
        >
          <div>
            <p className="flex items-center gap-2.5 font-mono text-[11px] font-medium uppercase text-primary">
              <span className="size-2 rounded-full bg-signal-foreground" />
              A more considered review
            </p>
            <h2 className="mt-5 mb-3.5 max-w-[450px] text-3xl font-semibold leading-[1.12] sm:text-[40px]">
              Make every signal explain itself.
            </h2>
            <p className="max-w-[410px] text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
              Screening can help surface what deserves attention. It should
              never replace a thoughtful, human decision.
            </p>
          </div>

          <div className="divide-y border-y">
            <article className="grid grid-cols-[42px_1fr] items-start gap-4 py-5">
              <span className="grid size-10.5 place-items-center rounded-lg bg-secondary text-primary">
                <FileCheck2 className="size-5 stroke-[1.8]" />
              </span>
              <div>
                <h3 className="mb-1 text-[15px] font-semibold">
                  Document-first
                </h3>
                <p className="text-[13px] leading-relaxed text-muted-foreground">
                  Start with the evidence in the identity document, not a guess
                  about a person.
                </p>
              </div>
            </article>

            <article className="grid grid-cols-[42px_1fr] items-start gap-4 py-5">
              <span className="grid size-10.5 place-items-center rounded-lg bg-signal text-signal-foreground">
                <ScanLine className="size-5 stroke-[1.8]" />
              </span>
              <div>
                <h3 className="mb-1 text-[15px] font-semibold">
                  Explainable signals
                </h3>
                <p className="text-[13px] leading-relaxed text-muted-foreground">
                  Make findings readable and useful for a trained reviewer.
                </p>
              </div>
            </article>

            <article className="grid grid-cols-[42px_1fr] items-start gap-4 py-5">
              <span className="grid size-10.5 place-items-center rounded-lg bg-review text-review-foreground">
                <BadgeCheck className="size-5 stroke-[1.8]" />
              </span>
              <div>
                <h3 className="mb-1 text-[15px] font-semibold">
                  Human-led outcomes
                </h3>
                <p className="text-[13px] leading-relaxed text-muted-foreground">
                  Keep consequential identity decisions with the people
                  responsible for them.
                </p>
              </div>
            </article>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex min-h-20 w-full max-w-[1440px] items-center justify-between gap-3 border-t px-5 sm:px-8">
        <Link href="/" className="inline-flex items-center gap-2.5 text-lg font-bold">
          <span className="grid size-8.5 place-items-center rounded-lg border bg-card text-primary">
            <Fingerprint className="size-4.5 stroke-[1.8]" />
          </span>
          <span>Identity Shield</span>
        </Link>

        <p className="hidden text-xs text-muted-foreground sm:block">
          Identity review with care.
        </p>

        <div className="inline-flex items-center gap-2 text-[11px] text-muted-foreground sm:text-xs">
          <span className="size-2 rounded-full bg-primary" />
          <span>Human review stays central</span>
        </div>
      </footer>
    </div>
  );
}
