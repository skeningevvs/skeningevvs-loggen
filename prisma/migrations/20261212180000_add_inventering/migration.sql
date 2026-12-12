-- Årsinventering (#53). Bara nya tabeller – ingen befintlig data rörs.
-- CreateTable
CREATE TABLE "inventering" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "datum" DATE NOT NULL,
    "skapad" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "avslutad" TIMESTAMP(3),
    "rattarId" TEXT,

    CONSTRAINT "inventering_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inventering_rad" (
    "id" TEXT NOT NULL,
    "inventeringId" TEXT NOT NULL,
    "artikelId" TEXT NOT NULL,
    "antal" DOUBLE PRECISION NOT NULL,
    "benamning" TEXT NOT NULL,
    "artikelnr" TEXT,
    "enhet" TEXT NOT NULL DEFAULT '',
    "inkopsprisOre" INTEGER NOT NULL,

    CONSTRAINT "inventering_rad_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "inventering_rattarId_key" ON "inventering"("rattarId");

-- CreateIndex
CREATE INDEX "inventering_companyId_datum_idx" ON "inventering"("companyId", "datum");

-- CreateIndex
CREATE INDEX "inventering_rad_artikelId_idx" ON "inventering_rad"("artikelId");

-- CreateIndex
CREATE UNIQUE INDEX "inventering_rad_inventeringId_artikelId_key" ON "inventering_rad"("inventeringId", "artikelId");

-- AddForeignKey
ALTER TABLE "inventering" ADD CONSTRAINT "inventering_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventering" ADD CONSTRAINT "inventering_rattarId_fkey" FOREIGN KEY ("rattarId") REFERENCES "inventering"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventering_rad" ADD CONSTRAINT "inventering_rad_inventeringId_fkey" FOREIGN KEY ("inventeringId") REFERENCES "inventering"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventering_rad" ADD CONSTRAINT "inventering_rad_artikelId_fkey" FOREIGN KEY ("artikelId") REFERENCES "lager_artikel"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

