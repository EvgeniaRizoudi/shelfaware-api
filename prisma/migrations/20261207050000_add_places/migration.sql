CREATE TABLE "Place" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "nameEl" TEXT NOT NULL,
    CONSTRAINT "Place_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Place_code_key" ON "Place"("code");

CREATE TABLE "_PlaceToPosition" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL,
    CONSTRAINT "_PlaceToPosition_AB_pkey" PRIMARY KEY ("A","B")
);
CREATE INDEX "_PlaceToPosition_B_index" ON "_PlaceToPosition"("B");
ALTER TABLE "_PlaceToPosition" ADD CONSTRAINT "_PlaceToPosition_A_fkey" FOREIGN KEY ("A") REFERENCES "Place"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "_PlaceToPosition" ADD CONSTRAINT "_PlaceToPosition_B_fkey" FOREIGN KEY ("B") REFERENCES "Position"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "Place" ("code", "nameEn", "nameEl") VALUES
    ('MAIN_KITCHEN', 'Main kitchen', 'Κεντρική κουζίνα'),
    ('TAVERN', 'Tavern', 'Ταβέρνα'),
    ('PASTRY', 'Pastry shop', 'Ζαχαροπλαστείο'),
    ('MAIN_BAR', 'Main bar', 'Κεντρικό μπαρ'),
    ('POOL_BAR', 'Pool bar', 'Μπαρ πισίνας');

ALTER TABLE "StockMovement" ADD COLUMN "placeId" INTEGER;
ALTER TABLE "Order" ADD COLUMN "placeId" INTEGER;

-- shelves used to be one per department
UPDATE "StockMovement" SET "placeId" = p."id" FROM "Place" p
    WHERE p."code" = CASE "StockMovement"."departmentId" WHEN 1 THEN 'MAIN_KITCHEN' WHEN 2 THEN 'PASTRY' WHEN 3 THEN 'MAIN_BAR' END;
UPDATE "Order" SET "placeId" = p."id" FROM "Place" p
    WHERE "Order"."type" = 'transfer'
    AND p."code" = CASE "Order"."departmentId" WHEN 1 THEN 'MAIN_KITCHEN' WHEN 2 THEN 'PASTRY' WHEN 3 THEN 'MAIN_BAR' END;

ALTER TABLE "StockMovement" DROP CONSTRAINT "StockMovement_departmentId_fkey";
ALTER TABLE "StockMovement" DROP COLUMN "departmentId";
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_placeId_fkey" FOREIGN KEY ("placeId") REFERENCES "Place"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Order" ADD CONSTRAINT "Order_placeId_fkey" FOREIGN KEY ("placeId") REFERENCES "Place"("id") ON DELETE SET NULL ON UPDATE CASCADE;
