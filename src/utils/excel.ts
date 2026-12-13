export interface ExcelObj {
  filename: string;
  sheetname: string;
  data: any[];
}

export type ExportFormat = 'xlsx' | 'csv';

/** 上传表格文件默认 accept（含 csv） */
export const DEFAULT_UPLOAD_ACCEPT =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel, .xlsx, .xls, .csv, text/csv';

const UTF8_BOM = '\uFEFF';

// 获取文件 binaryString
async function fileToUint8Array(file: File) {
  if (!file) return Promise.reject();

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsArrayBuffer(file);
    reader.onload = function (e) {
      resolve(new Uint8Array(e.target!.result as ArrayBuffer));
    };
    reader.onerror = function (ex) {
      console.error(ex);
      reject(ex);
    };
  });
}

function isCsvFile(filename: string, mimeType?: string) {
  return /\.csv$/i.test(filename) || mimeType === 'text/csv';
}

/** 将表格二进制解析为 ExcelObj[]（xlsx / xls / csv） */
export async function parseSpreadsheetBuffer(
  data: Uint8Array,
  filename: string,
  mimeType?: string,
): Promise<ExcelObj[]> {
  const XLSX = await import('xlsx');
  let workbook: import('xlsx').WorkBook;
  if (isCsvFile(filename, mimeType)) {
    // CSV 按 UTF-8 解码（兼容带 BOM），避免中文乱码
    let text = new TextDecoder('utf-8').decode(data);
    if (text.charCodeAt(0) === 0xfeff) {
      text = text.slice(1);
    }
    workbook = XLSX.read(text, { type: 'string' });
  } else {
    workbook = XLSX.read(data, { type: 'array' });
  }

  const result: ExcelObj[] = [];
  workbook.SheetNames.forEach(function (sheetName) {
    const sheet = workbook.Sheets[sheetName];
    const sheetData = XLSX.utils.sheet_to_json(sheet, { header: 1 });
    result.push({ filename, sheetname: sheetName, data: sheetData as any[] });
  });
  return result;
}

/** AOA 转带 UTF-8 BOM 的 CSV 字符串 */
export async function aoaToCsvWithBom(aoa: any[][]): Promise<string> {
  const XLSX = await import('xlsx');
  const worksheet = XLSX.utils.aoa_to_sheet(aoa);
  return `${UTF8_BOM}${XLSX.utils.sheet_to_csv(worksheet)}`;
}

/** JSON 行 + header 转带 UTF-8 BOM 的 CSV 字符串 */
export async function jsonToCsvWithBom(
  rows: Record<string, any>[],
  header: string[],
): Promise<string> {
  const XLSX = await import('xlsx');
  const worksheet = XLSX.utils.json_to_sheet(rows, { header });
  return `${UTF8_BOM}${XLSX.utils.sheet_to_csv(worksheet)}`;
}

function downloadTextFile(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();
  // 延迟 revoke，避免部分浏览器下载尚未开始就释放 blob
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * 导出合并结果
 * - xlsx：沿用 SheetJS writeFile
 * - csv：UTF-8 BOM
 */
export async function exportMergedSheet(options: {
  format: ExportFormat;
  filename?: string;
  /** aoa 模式 */
  aoa?: any[][];
  /** json 模式 */
  rows?: Record<string, any>[];
  header?: string[];
}) {
  const { format, filename = '总表', aoa, rows, header } = options;
  const XLSX = await import('xlsx');

  if (format === 'csv') {
    let csv: string;
    if (aoa) {
      csv = await aoaToCsvWithBom(aoa);
    } else {
      csv = await jsonToCsvWithBom(rows || [], header || []);
    }
    downloadTextFile(csv, `${filename}.csv`, 'text/csv;charset=utf-8;');
    return;
  }

  let worksheet;
  if (aoa) {
    worksheet = XLSX.utils.aoa_to_sheet(aoa);
  } else {
    worksheet = XLSX.utils.json_to_sheet(rows || [], { header });
  }
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet);
  XLSX.writeFile(workbook, `${filename}.xlsx`);
}

// 上传xlsx/csv文件并获取其内容
export const uploadXlsxFile = async function (accept = DEFAULT_UPLOAD_ACCEPT) {
  return new Promise((resolve, reject) => {
    const inputElement = document.createElement('input');
    inputElement.type = 'file';
    inputElement.accept = accept;
    inputElement.multiple = true;
    inputElement.onchange = async () => {
      try {
        if (inputElement.value.length === 0) {
          resolve([]);
        } else {
          const { files } = inputElement;
          const result: ExcelObj[] = [];

          for (let i = 0; i < files!.length; i++) {
            const file = files![i];
            const { name: filename } = file;

            const data = (await fileToUint8Array(file)) as Uint8Array;
            const parsed = await parseSpreadsheetBuffer(data, filename, file.type);
            result.push(...parsed);
          }

          resolve(result);
        }
      } catch (e) {
        reject(e);
      }
    };

    inputElement.click();
  });
};

/**
 * 导出 xlsx 文件
 * @param {Array} rows 数据
 * @param {Array} fields 表头
 * @param {String} filename 文件名
 */
// 导出方式1
// const fields = [
//   { label: '姓名', value: 'name' },
//   { label: '性别', value: 'gender' }
// ]
// const data = [
//   { name: 'xjj', gender: '男' },
//   { name: 'xkl', gender: '男' }
// ]

// 导出方式2
// const fields = ['姓名', '性别']
// const data = [
//   { 姓名: 'xjj', 性别: '男' },
//   { 姓名: 'xkl', 性别: '男' }
// ]
export const exportTableToXlsx = async (
  rows = [],
  fields = [],
  filename = 'downloadExcel',
  multiHeader = false,
) => {
  const XLSX = await import('xlsx');
  let worksheet;
  if (typeof fields[0] !== 'object') {
    // 说明是导出方式2
    worksheet = XLSX.utils.json_to_sheet(rows, { header: fields });
  } else {
    // 导出方式1
    const dataArr: string[][] = [];
    for (let i = 0, len = rows.length; i <= len; i++) {
      dataArr[i] = [];
    }
    fields.forEach((item: { label: string; value: any }) => {
      dataArr[0].push(item.label);
      rows.forEach((row, rowIdx) => {
        dataArr[rowIdx + 1].push(row[item.value]);
      });
    });

    // 多级表头 ==
    if (Array.isArray(multiHeader)) {
      if (Array.isArray(multiHeader[0])) {
        dataArr.unshift(...multiHeader);
      } else {
        dataArr.unshift(multiHeader);
      }
    }

    worksheet = XLSX.utils.aoa_to_sheet(dataArr);
  }

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet);
  XLSX.writeFile(workbook, `${filename}.xlsx`);
};
