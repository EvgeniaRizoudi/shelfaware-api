CREATE TABLE "Batch" (
    "id" SERIAL NOT NULL,
    "itemVariantId" INTEGER NOT NULL,
    "expiresOn" DATE NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Batch_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Batch_itemVariantId_expiresOn_key" ON "Batch"("itemVariantId", "expiresOn");

ALTER TABLE "Batch" ADD CONSTRAINT "Batch_itemVariantId_fkey" FOREIGN KEY ("itemVariantId") REFERENCES "ItemVariant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "StockMovement" ADD COLUMN "batchId" INTEGER;

ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "Batch"("id") ON DELETE SET NULL ON UPDATE CASCADE;
