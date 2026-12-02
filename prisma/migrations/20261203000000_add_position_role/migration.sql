-- AlterTable
ALTER TABLE "Position" ADD COLUMN     "roleId" INTEGER;

UPDATE "Position" p SET "roleId" = r."id" FROM "Role" r
WHERE r."name" = CASE
    WHEN p."name" = 'Admin' THEN 'admin'
    WHEN p."name" = 'Storekeeper' THEN 'storekeeper'
    WHEN p."name" IN ('Chef', 'Sous Chef', 'Pastry Chef', 'F&B Manager') THEN 'manager'
    ELSE 'staff'
END;

ALTER TABLE "Position" ALTER COLUMN "roleId" SET NOT NULL;

-- AddForeignKey
ALTER TABLE "Position" ADD CONSTRAINT "Position_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
