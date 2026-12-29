-- AlterTable
ALTER TABLE "Hotspot" ADD COLUMN     "lastOccurredOn" DATE NOT NULL,
ADD COLUMN     "problemGroup" TEXT NOT NULL,
ADD COLUMN     "reviewNote" TEXT;

-- AlterTable
ALTER TABLE "HotspotCase" ADD COLUMN     "occurrence" INTEGER NOT NULL;


-- Not expressible in schema.prisma. One open proposal per place and kind of problem.
CREATE UNIQUE INDEX "Hotspot_open_key" ON "Hotspot"("taluka", lower("locality"), "problemGroup") WHERE "status" = 'PROPOSED';
