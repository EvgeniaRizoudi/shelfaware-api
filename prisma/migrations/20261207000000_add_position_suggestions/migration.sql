-- CreateTable
CREATE TABLE "PositionSuggestedCategory" (
    "positionId" INTEGER NOT NULL,
    "categoryId" INTEGER NOT NULL,

    CONSTRAINT "PositionSuggestedCategory_pkey" PRIMARY KEY ("positionId","categoryId")
);

-- CreateTable
CREATE TABLE "PositionSuggestedItem" (
    "positionId" INTEGER NOT NULL,
    "itemId" INTEGER NOT NULL,

    CONSTRAINT "PositionSuggestedItem_pkey" PRIMARY KEY ("positionId","itemId")
);

-- AddForeignKey
ALTER TABLE "PositionSuggestedCategory" ADD CONSTRAINT "PositionSuggestedCategory_positionId_fkey" FOREIGN KEY ("positionId") REFERENCES "Position"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PositionSuggestedCategory" ADD CONSTRAINT "PositionSuggestedCategory_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PositionSuggestedItem" ADD CONSTRAINT "PositionSuggestedItem_positionId_fkey" FOREIGN KEY ("positionId") REFERENCES "Position"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PositionSuggestedItem" ADD CONSTRAINT "PositionSuggestedItem_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "Item"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

