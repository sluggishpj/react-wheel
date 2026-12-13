# Excel 工具支持 CSV 设计

## 背景

`feat/issue6` / [#6](https://github.com/sluggishpj/react-wheel/issues/6)：办公 Excel 工具目前只接受 xlsx/xls，且合并后只导出 xlsx。需要支持 CSV。

## 需求（已确认）

- 上传：支持 `.csv`，可与 xlsx/xls 混合多选合并
- 导出：合并完成后弹窗选择 `.xlsx` 或 `.csv`
- CSV 编码：UTF-8 带 BOM（方便 Excel 打开中文）

## 方案

扩展现有 `xlsx` 库能力，不新增依赖。

## 架构

| 模块 | 职责 |
| --- | --- |
| `src/utils/excel.ts` | 默认 `accept` 含 csv；抽出可测的解析/导出函数；CSV 导出加 BOM |
| `src/pages/office/excel/index.tsx` | 合并后弹出格式选择；按选择调用导出 |

## 数据流

选文件 → 解析为 `ExcelObj[]` → 两种合并策略之一 → Modal 选格式 → 下载「总表.xlsx」或「总表.csv」

## 错误处理

- 读文件/解析失败、合并失败：`notification.error`
- 未选文件：提示「请先上传文件~」，不弹导出框
- 关闭 Modal：不下载

## 测试

- `excel.test.ts`：解析 CSV buffer、CSV 导出含 BOM、accept 含 csv
- 手动：混合上传、两种合并策略、格式选择与取消
