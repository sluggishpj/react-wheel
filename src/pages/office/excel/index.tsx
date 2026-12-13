import { Button, Card, message, Modal, notification, Radio, Row } from 'antd';
import React, { useState } from 'react';
import { exportMergedSheet, uploadXlsxFile } from '@/utils/excel';
import type { ExcelObj, ExportFormat } from '@/utils/excel';

function chooseExportFormat(): Promise<ExportFormat | null> {
  return new Promise((resolve) => {
    let format: ExportFormat = 'xlsx';
    let settled = false;
    const finish = (value: ExportFormat | null) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };

    Modal.confirm({
      title: '选择导出格式',
      icon: null,
      content: (
        <Radio.Group
          defaultValue="xlsx"
          onChange={(e) => {
            format = e.target.value;
          }}
        >
          <Radio value="xlsx">Excel (.xlsx)</Radio>
          <Radio value="csv">CSV (.csv，UTF-8 BOM)</Radio>
        </Radio.Group>
      ),
      okText: '导出',
      cancelText: '取消',
      onOk: () => finish(format),
      onCancel: () => finish(null),
    });
  });
}

function ExcelTools() {
  const [uploading, setUploading] = useState(false);
  const [uploadingByFirstRow, setUploadingByFirstRow] = useState(false);

  async function handleUploadExcel() {
    try {
      const res = await uploadXlsxFile();
      setUploading(true);
      await mergeAndExportExcel(res as ExcelObj[]);
    } catch (e: any) {
      notification.error({ message: 'Excel合并失败', description: e.message, duration: 0 });
      console.error(e);
    } finally {
      setUploading(false);
    }
  }

  async function mergeAndExportExcel(arr: ExcelObj[]) {
    if (arr.length === 0) {
      message.info('请先上传文件~');
      return;
    }
    const headerRowCount: number = 1;
    let res: any[][] = [];
    const header = [...(arr[0].data[0] || [])];
    header.unshift('filename-sheetname');
    res.push(header);
    for (const item of arr) {
      const { filename, sheetname } = item;
      let { data } = item;
      // 移除多余表头
      data = data.slice(headerRowCount).map((row) => [...row]);
      // 新增来源列
      data.forEach((row) => {
        row.unshift(`${filename}-${sheetname}`);
      });
      res = res.concat(data);
    }

    const format = await chooseExportFormat();
    if (!format) return;

    await exportMergedSheet({
      format,
      filename: '总表',
      aoa: res,
    });
  }

  /** 上传并合并Excel（第一行作为标题列一一对应） */
  async function mergeAndExportExcelByFirstRow(arr: ExcelObj[]) {
    if (arr.length === 0) {
      message.info('请先上传文件~');
      return;
    }

    let res: Record<string, any>[] = [];
    const header = [
      ...new Set(
        arr
          .reduce((prev, cur) => prev.concat(cur.data?.[0] || []), [] as string[])
          .filter((item) => item !== undefined && item !== null),
      ),
    ];
    header.unshift('filename-sheetname');

    for (const sheet of arr) {
      const { filename, sheetname } = sheet;
      let { data } = sheet;
      if (!data || data.length === 0) {
        // eslint-disable-next-line no-continue
        continue;
      }

      const sheetDataObjectArr: Record<string, any>[] = [];

      const sheetHeader = data[0];
      // 移除多余表头
      data = data.slice(1);

      // 转成JSON对象
      data.forEach((row) => {
        const sheetDataObject: Record<string, any> = {};
        sheetHeader.forEach((key: string, index: number) => {
          sheetDataObject[key] = row[index];
        });
        sheetDataObject['filename-sheetname'] = `${filename}-${sheetname}`;
        sheetDataObjectArr.push(sheetDataObject);
      });

      res = res.concat(sheetDataObjectArr);
    }

    const format = await chooseExportFormat();
    if (!format) return;

    await exportMergedSheet({
      format,
      filename: '总表',
      rows: res,
      header,
    });
  }

  async function handleUploadExcelByFirstRow() {
    try {
      const res = await uploadXlsxFile();
      setUploadingByFirstRow(true);
      await mergeAndExportExcelByFirstRow(res as ExcelObj[]);
    } catch (e: any) {
      notification.error({ message: 'Excel合并失败', description: e.message, duration: 0 });
      console.error(e);
    } finally {
      setUploadingByFirstRow(false);
    }
  }

  return (
    <Card title="Excel">
      <Row style={{ marginBottom: 16 }}>
        <Button onClick={handleUploadExcel} loading={uploading}>
          上传并合并Excel（列号一一对应）
        </Button>
      </Row>

      <Row style={{ marginBottom: 16 }}>
        <Button type="primary" onClick={handleUploadExcelByFirstRow} loading={uploadingByFirstRow}>
          上传并合并Excel（第一行作为标题列，各标题列一一对应）
        </Button>
      </Row>
    </Card>
  );
}

export default ExcelTools;
