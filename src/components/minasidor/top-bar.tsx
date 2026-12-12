"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, LogOut } from "lucide-react";
import { signOut } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { toppradItems } from "./nav-items";
import { arUtskrift } from "./mina-sidor-nav";

// Logotypen till vänster. Till höger: på mobilen ikoner för sidorna som inte
// får plats i bottenmenyn (lager, statistik, företag, inställningar), och
// alltid Logga ut. Ikonerna har aria-label och title, eftersom de saknar text.
// Fem ikoner à 40 px och loggan ryms precis på 320 px – under sm är loggan
// därför mindre och mellanrummen borta.

const IKONKNAPP =
  "inline-flex size-10 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50 [&_svg]:size-5";

export function TopBar() {
  const router = useRouter();
  const pathname = usePathname();
  const [loading, setLoading] = useState(false);
  // Utskrifterna saknar meny och dokumentet står mitt på skärmen – då står
  // loggan också i mitten, och ikonerna till höger ligger kvar i hörnet
  const utskrift = arUtskrift(pathname);

  async function handleLogout() {
    setLoading(true);
    await signOut();
    router.push("/logga-in");
    router.refresh();
  }

  return (
    // print:hidden – syns inte på utskrivna fakturor och offerter
    <header
      className={cn(
        "relative flex h-14 shrink-0 items-center gap-2 border-b bg-background px-2 sm:px-4 print:hidden",
        // Bara från md – på mobilen krockar en centrerad logga med ikonerna
        "justify-between",
        utskrift && "md:justify-center",
      )}
    >
      <Link href="/mina-sidor" aria-label="Till jobben" className="shrink-0">
        <Image
          src="/skeningevvs-faktura-logga.png"
          alt="Skeninge VVS"
          width={800}
          height={271}
          className="h-8 w-auto sm:h-10"
          priority
        />
      </Link>

      <nav
        aria-label="Fler sidor"
        className={cn(
          "flex items-center sm:gap-1",
          utskrift && "md:absolute md:inset-y-0 md:right-4",
        )}
      >
        {toppradItems.map(({ href, mobileLabel, icon: Icon, isActive }) => {
          const aktiv = isActive(pathname);
          return (
            <Link
              key={href}
              href={href}
              aria-label={mobileLabel}
              title={mobileLabel}
              aria-current={aktiv ? "page" : undefined}
              className={cn(
                IKONKNAPP,
                "md:hidden",
                aktiv && "bg-muted text-foreground",
              )}
            >
              <Icon aria-hidden />
            </Link>
          );
        })}
        <button
          type="button"
          onClick={handleLogout}
          disabled={loading}
          aria-label={loading ? "Loggar ut" : "Logga ut"}
          title="Logga ut"
          className={IKONKNAPP}
        >
          {loading ? (
            <Loader2 className="animate-spin" aria-hidden />
          ) : (
            <LogOut aria-hidden />
          )}
        </button>
      </nav>
    </header>
  );
}
