import {
  DEFAULT_UPLOAD_ACCEPT,
  parseSpreadsheetBuffer,
  aoaToCsvWithBom,
  jsonToCsvWithBom,
} from './excel';

describe('excel csv support', () => {
  it('DEFAULT_UPLOAD_ACCEPT 应包含 csv', () => {
    expect(DEFAULT_UPLOAD_ACCEPT).toMatch(/\.csv|text\/csv/);
  });

  it('parseSpreadsheetBuffer 应能解析 CSV 为 ExcelObj', async () => {
    const csvText = '姓名,年龄\n张三,18\n李四,20\n';
    const data = new TextEncoder().encode(csvText);
    const result = await parseSpreadsheetBuffer(data, 'demo.csv');

    expect(result).toHaveLength(1);
    expect(result[0].filename).toBe('demo.csv');
    expect(result[0].data[0]).toEqual(['姓名', '年龄']);
    // SheetJS 会把纯数字单元格转成 number
    expect(result[0].data[1]).toEqual(['张三', 18]);
    expect(result[0].data[2]).toEqual(['李四', 20]);
  });

  it('parseSpreadsheetBuffer 应能解析带 BOM 的 CSV', async () => {
    const csvText = '\uFEFF姓名,年龄\n张三,18\n';
    const data = new TextEncoder().encode(csvText);
    const result = await parseSpreadsheetBuffer(data, 'bom.csv');

    expect(result[0].data[0]).toEqual(['姓名', '年龄']);
    expect(result[0].data[1]).toEqual(['张三', 18]);
  });

  it('parseSpreadsheetBuffer 在无 .csv 后缀但 MIME 为 text/csv 时应按 CSV 解析', async () => {
    const csvText = '姓名,年龄\n王五,22\n';
    const data = new TextEncoder().encode(csvText);
    const result = await parseSpreadsheetBuffer(data, 'unknown', 'text/csv');

    expect(result[0].data[0]).toEqual(['姓名', '年龄']);
    expect(result[0].data[1]).toEqual(['王五', 22]);
  });

  it('aoaToCsvWithBom 应以 UTF-8 BOM 开头且含数据', async () => {
    const csv = await aoaToCsvWithBom([
      ['姓名', '年龄'],
      ['张三', 18],
    ]);

    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain('姓名');
    expect(csv).toContain('张三');
  });

  it('jsonToCsvWithBom 应以 UTF-8 BOM 开头', async () => {
    const csv = await jsonToCsvWithBom([{ 姓名: '张三', 年龄: 18 }], ['姓名', '年龄']);

    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain('张三');
  });
});
