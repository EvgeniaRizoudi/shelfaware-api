-- AlterTable
ALTER TABLE "Item" DROP COLUMN "minStock",
DROP COLUMN "reorderPoint";

-- CreateTable
CREATE TABLE "ItemVariant" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "itemId" INTEGER NOT NULL,
    "brandId" INTEGER NOT NULL,
    "purchaseUnitId" INTEGER NOT NULL,
    "packageQuantity" DECIMAL(10,3) NOT NULL,
    "unitId" INTEGER NOT NULL,
    "estimatedCost" DECIMAL(10,2) NOT NULL,
    "priceBasis" TEXT NOT NULL,
    "actualCost" DECIMAL(10,2),
    "supplierSku" TEXT,
    "minStock" DOUBLE PRECISION,
    "reorderPoint" DOUBLE PRECISION,

    CONSTRAINT "ItemVariant_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ItemVariant_code_key" ON "ItemVariant"("code");

-- AddForeignKey
ALTER TABLE "ItemVariant" ADD CONSTRAINT "ItemVariant_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "Item"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItemVariant" ADD CONSTRAINT "ItemVariant_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItemVariant" ADD CONSTRAINT "ItemVariant_purchaseUnitId_fkey" FOREIGN KEY ("purchaseUnitId") REFERENCES "PurchaseUnit"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItemVariant" ADD CONSTRAINT "ItemVariant_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "Unit"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

