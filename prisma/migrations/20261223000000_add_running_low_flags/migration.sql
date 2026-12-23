-- CreateTable
CREATE TABLE "RunningLowFlag" (
    "id" SERIAL NOT NULL,
    "itemVariantId" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RunningLowFlag_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "RunningLowFlag_itemVariantId_key" ON "RunningLowFlag"("itemVariantId");

-- AddForeignKey
ALTER TABLE "RunningLowFlag" ADD CONSTRAINT "RunningLowFlag_itemVariantId_fkey" FOREIGN KEY ("itemVariantId") REFERENCES "ItemVariant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RunningLowFlag" ADD CONSTRAINT "RunningLowFlag_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
