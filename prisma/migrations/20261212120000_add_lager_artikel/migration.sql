-- Lagerregister (#52). Bara en ny tabell – ingen befintlig data rörs.
-- CreateTable
CREATE TABLE "lager_artikel" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "artikelnr" TEXT,
    "benamning" TEXT NOT NULL,
    "enhet" TEXT NOT NULL DEFAULT '',
    "inkopsprisOre" INTEGER NOT NULL DEFAULT 0,
    "minAntal" DOUBLE PRECISION,
    "aktiv" BOOLEAN NOT NULL DEFAULT true,
    "skapad" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "lager_artikel_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "lager_artikel_companyId_aktiv_idx" ON "lager_artikel"("companyId", "aktiv");

-- CreateIndex
CREATE UNIQUE INDEX "lager_artikel_companyId_artikelnr_key" ON "lager_artikel"("companyId", "artikelnr");

-- AddForeignKey
ALTER TABLE "lager_artikel" ADD CONSTRAINT "lager_artikel_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

