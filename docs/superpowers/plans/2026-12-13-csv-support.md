# CSV 支持 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Excel 工具支持上传 CSV，合并后可选导出 xlsx 或 UTF-8 BOM CSV。

**Architecture:** 在 `excel.ts` 抽出可测的解析/导出 API；页面合并后 Modal 选格式；继续用 `xlsx`，不加新依赖。

**Tech Stack:** React、antd Modal、xlsx、Jest（umi test）

---

### Task 1: 可测工具函数（TDD）

**Files:**

- Create: `src/utils/excel.test.ts`
- Modify: `src/utils/excel.ts`

- [x] 写失败测试：`DEFAULT_UPLOAD_ACCEPT` 含 csv；`parseSpreadsheetBuffer` 能解析 CSV；`sheetDataToCsvWithBom` 以 `\uFEFF` 开头
- [x] 跑测试确认失败
- [x] 实现最小通过代码
- [x] 跑测试确认通过

### Task 2: 上传 accept + 导出 API

**Files:**

- Modify: `src/utils/excel.ts`

- [x] `uploadXlsxFile` 默认 accept 使用 `DEFAULT_UPLOAD_ACCEPT`
- [x] 新增 `exportMergedSheet({ data, header?, mode, format, filename })`：xlsx 用 writeFile；csv 用 BOM + Blob 下载

### Task 3: 页面接入格式选择

**Files:**

- Modify: `src/pages/office/excel/index.tsx`

- [x] 合并成功后 `chooseExportFormat()` → `'xlsx' | 'csv' | null`
- [x] 两种合并路径都走统一导出
- [x] 关闭弹窗不下载

### Task 4: 验证 + Review

- [x] `npm test`（至少 excel 相关）
- [x] 必要时 `tsc` / lint 相关文件
- [x] Code review 并修 Important+ 问题
