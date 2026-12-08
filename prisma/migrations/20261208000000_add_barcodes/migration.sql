-- AlterTable
ALTER TABLE "OrderLine" ADD COLUMN "boughtElsewhere" BOOLEAN NOT NULL DEFAULT false,
ALTER COLUMN "receivedQuantity" SET DATA TYPE DECIMAL(14,6);

-- CreateTable
CREATE TABLE "Barcode" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "itemVariantId" INTEGER NOT NULL,
    "amount" DECIMAL(10,3) NOT NULL,

    CONSTRAINT "Barcode_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Barcode_code_key" ON "Barcode"("code");

-- AddForeignKey
ALTER TABLE "Barcode" ADD CONSTRAINT "Barcode_itemVariantId_fkey" FOREIGN KEY ("itemVariantId") REFERENCES "ItemVariant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
