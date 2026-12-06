-- AlterTable
ALTER TABLE "Supplier" DROP COLUMN "deliveryDays";

-- CreateTable
CREATE TABLE "Weekday" (
    "id" INTEGER NOT NULL,
    "nameEn" TEXT NOT NULL,
    "nameEl" TEXT NOT NULL,

    CONSTRAINT "Weekday_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_SupplierToWeekday" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL,

    CONSTRAINT "_SupplierToWeekday_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE UNIQUE INDEX "Weekday_nameEn_key" ON "Weekday"("nameEn");

-- CreateIndex
CREATE INDEX "_SupplierToWeekday_B_index" ON "_SupplierToWeekday"("B");

-- AddForeignKey
ALTER TABLE "_SupplierToWeekday" ADD CONSTRAINT "_SupplierToWeekday_A_fkey" FOREIGN KEY ("A") REFERENCES "Supplier"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_SupplierToWeekday" ADD CONSTRAINT "_SupplierToWeekday_B_fkey" FOREIGN KEY ("B") REFERENCES "Weekday"("id") ON DELETE CASCADE ON UPDATE CASCADE;

