# Threads Excel Mode

[![安裝腳本](https://img.shields.io/badge/%E5%AE%89%E8%A3%9D%E8%85%B3%E6%9C%AC-Tampermonkey-2ea44f?style=for-the-badge&logo=tampermonkey&logoColor=white)](https://raw.githubusercontent.com/mesak/userscripts/main/threads_themes_excel/script.user.js)

把 Threads 換成 Excel 試算表外觀的油猴腳本：每則貼文是一列，資料編輯列顯示目前那列的全文，點開後在右側「註解」窗格看內容與回覆。`Esc` 老闆鍵會切成假的部門預算表。

- 版本：1.1.0
- 腳本檔：`script.user.js`
- 適用網站：threads.com、threads.net
- 狀態：尚未發布到 Greasy Fork

## 功能

三版共通：

- 貼文清單、內文與回覆串（含子回覆、載入更多回覆）
- 搜尋、依作者篩選；熱門、附件、星號、趨勢、追蹤建議、已刪除分類
- 圖片影片模糊、燈箱、懸停預覽；按讚、轉發、複製連結、開原文
- `Esc` 老闆鍵、分頁標題與圖示偽裝、`Alt+Shift+O` 開關

本版：

- 試算表版面、資料編輯列、右側註解窗格、工作表分頁
- 老闆鍵切成假部門預算表
- 深淺色選單；`j` / `k` 先移游標、`?` 分組說明
- 滾輪自動載入與開關（預設開啟）
- 尚缺：平板與觸控、排序與篩選選單

完整對照見 [Threads 三版功能對照](../docs/threads-features.md)。

## 安裝

點上面的安裝按鈕（推送到 GitHub 後才有效），或在 Tampermonkey 新增腳本、貼上 `script.user.js` 的內容後儲存。
請停用 [Gmail 版](../threads_themes_gmail/)、[GitHub 版](../threads_themes_github/) 與原瀏覽器擴充套件，同時開啟會互相衝突。

## 操作

按 `?` 會跳出快速鍵說明。

| 按鍵 | 功能 |
|---|---|
| `j` / `↓`、`k` / `↑` | 下一列 / 上一列 |
| `o` / `Enter` | 打開註解窗格 |
| `u` | 關閉窗格 |
| `/` | 搜尋 |
| `n` | 載入更多 |
| `s` `c` `l` `v` | 星號、留言、按讚、開原文 |
| `Space` | 顯示 / 隱藏圖片與影片 |
| `Esc` | 老闆鍵 / 關閉視窗 |
| `Alt+Shift+O` | 開關 Excel 模式 |

滾輪捲到清單底部會自動載入新貼文（預設開啟）；可按右下角「自動載入：開 / 關」或油猴選單切換。
下方工作表分頁可切換：熱門、附件、星號、趨勢、追蹤建議、已刪除。
油猴選單可以切換深淺色、設定檔案名稱與分頁標題，以及圖片模糊、懸停預覽、分頁偽裝的開關。

## 來源與授權

由 `threads_themes_github` 改作，原始專案是 [letaidowaht/threads-themes](https://github.com/letaidowaht/threads-themes)（原作者：letaidowaht）。
腳本檔頭標示 MIT，但原專案目前沒有附授權條款。
