-- AlterTable
ALTER TABLE "Item" ADD COLUMN     "pieceWeight" DECIMAL(8,4);

-- AlterTable
ALTER TABLE "StockMovement" ALTER COLUMN "quantity" SET DATA TYPE DECIMAL(14,6);

