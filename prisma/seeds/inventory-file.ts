import ExcelJS from 'exceljs';
import { fileURLToPath } from 'node:url';

const INVENTORY_FILE = fileURLToPath(new URL('./data/inventory.xlsx', import.meta.url));

export type SheetRow = Record<string, string>;

export async function readSheet(sheetName: string): Promise<SheetRow[]> {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(INVENTORY_FILE);
    const sheet = workbook.getWorksheet(sheetName);
    if (!sheet) throw new Error(`Sheet "${sheetName}" not found`);

    const headers = (sheet.getRow(1).values as ExcelJS.CellValue[]).slice(1).map((h) => String(h ?? '').trim());
    const rows: SheetRow[] = [];
    sheet.eachRow((row, rowNumber) => {
        if (rowNumber === 1) return;
        const record: SheetRow = {};
        headers.forEach((header, index) => {
            record[header] = row.getCell(index + 1).text.trim();
        });
        rows.push(record);
    });
    return rows;
}
