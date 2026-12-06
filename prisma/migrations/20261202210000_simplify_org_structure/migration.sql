-- DropForeignKey
ALTER TABLE "Department" DROP CONSTRAINT "Department_parentId_fkey";

-- DropForeignKey
ALTER TABLE "UserDepartmentRole" DROP CONSTRAINT "UserDepartmentRole_departmentId_fkey";

-- DropForeignKey
ALTER TABLE "UserDepartmentRole" DROP CONSTRAINT "UserDepartmentRole_roleId_fkey";

-- DropForeignKey
ALTER TABLE "UserDepartmentRole" DROP CONSTRAINT "UserDepartmentRole_userId_fkey";

-- DropForeignKey
ALTER TABLE "_DepartmentToPosition" DROP CONSTRAINT "_DepartmentToPosition_A_fkey";

-- DropForeignKey
ALTER TABLE "_DepartmentToPosition" DROP CONSTRAINT "_DepartmentToPosition_B_fkey";

-- DropForeignKey
ALTER TABLE "_DepartmentToRole" DROP CONSTRAINT "_DepartmentToRole_A_fkey";

-- DropForeignKey
ALTER TABLE "_DepartmentToRole" DROP CONSTRAINT "_DepartmentToRole_B_fkey";

-- DropForeignKey
ALTER TABLE "_PositionToRole" DROP CONSTRAINT "_PositionToRole_A_fkey";

-- DropForeignKey
ALTER TABLE "_PositionToRole" DROP CONSTRAINT "_PositionToRole_B_fkey";

-- DropForeignKey
ALTER TABLE "_PositionToUser" DROP CONSTRAINT "_PositionToUser_A_fkey";

-- DropForeignKey
ALTER TABLE "_PositionToUser" DROP CONSTRAINT "_PositionToUser_B_fkey";

-- AlterTable
ALTER TABLE "Department" DROP COLUMN "parentId";

-- AlterTable
ALTER TABLE "Position" ADD COLUMN     "departmentId" INTEGER;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "departmentId" INTEGER,
ADD COLUMN     "positionId" INTEGER NOT NULL,
ADD COLUMN     "roleId" INTEGER NOT NULL;

-- DropTable
DROP TABLE "UserDepartmentRole";

-- DropTable
DROP TABLE "_DepartmentToPosition";

-- DropTable
DROP TABLE "_DepartmentToRole";

-- DropTable
DROP TABLE "_PositionToRole";

-- DropTable
DROP TABLE "_PositionToUser";

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_positionId_fkey" FOREIGN KEY ("positionId") REFERENCES "Position"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Position" ADD CONSTRAINT "Position_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE SET NULL ON UPDATE CASCADE;

