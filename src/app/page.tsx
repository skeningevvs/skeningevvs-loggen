import Link from "next/link";
import { Button } from "@/components/ui/button";
import Image from "next/image";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center bg-background">
      <main className="flex w-full max-w-xl flex-col items-center gap-3 px-6 py-8 text-center sm:gap-4 sm:py-12">
        <Image
          src="/skeningevvs-faktura-logga.png"
          alt="Skeninge VVS logotyp"
          width={300}
          height={300}
          className="h-24 w-24 object-contain sm:h-32 sm:w-32"
          priority
        />
        <h1 className="text-3xl font-semibold tracking-tight text-primary">
          LOGGEN
        </h1>

        <Image
          src="/kristian.png"
          alt=""
          width={300}
          height={300}
          className="h-40 w-40 object-contain sm:h-56 sm:w-56"
          priority
        />

        <p className="max-w-md text-lg text-muted-foreground">
          Din personliga loggbok.
        </p>
        <div className="flex flex-col gap-4 text-base font-medium sm:flex-row">
          <Button asChild size="lg" className="sm:w-40">
            <Link href="/logga-in">Logga in</Link>
          </Button>
        </div>
      </main>
    </div>
  );
}
