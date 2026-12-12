-- Minsta antal behövs inte: lagret inventeras en gång om året och har inget
-- löpande saldo att jämföra med. Tar bort kolumnen (bara testdata använde den).
-- AlterTable
ALTER TABLE "lager_artikel" DROP COLUMN "minAntal";

