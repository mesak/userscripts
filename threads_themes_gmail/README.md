# Threads Gmail Mode

[![安裝腳本](https://img.shields.io/badge/%E5%AE%89%E8%A3%9D%E8%85%B3%E6%9C%AC-Tampermonkey-2ea44f?style=for-the-badge&logo=tampermonkey&logoColor=white)](https://raw.githubusercontent.com/mesak/userscripts/main/threads_themes_gmail/script.user.js)

把 Threads 換成 Gmail（或 Outlook）郵件外觀的油猴腳本。

- 版本：1.4.0
- 腳本檔：`script.user.js`
- Greasy Fork：https://greasyfork.org/scripts/610263
- 適用網站：threads.com、threads.net

## 功能

三版共通：

- 貼文清單、內文與回覆串（含子回覆、載入更多回覆）
- 搜尋、依作者篩選；熱門、附件、星號、趨勢、追蹤建議、已刪除分類
- 圖片影片模糊、燈箱、懸停預覽；按讚、轉發、複製連結、開原文
- `Esc` 老闆鍵、分頁標題與圖示偽裝、`Alt+Shift+O` 開關

本版：

- 左右兩欄郵件版面與分類分頁，可切換 Gmail / Outlook 主題
- 平板版面（1180px、900px）與觸控滑動
- 快速鍵與 `?` 說明；`j` / `k` 直接打開郵件
- 撰寫、行事曆、聯絡人假畫面；排序與篩選選單
- 尚缺：深淺色、游標移動、滾輪自動載入開關

完整對照見 [Threads 三版功能對照](../docs/threads-features.md)。

## 原由

想把 Threads 看起來像 Gmail 信箱，並且用油猴腳本的方式使用，不必另外載入瀏覽器擴充套件。

本腳本 fork 自 [letaidowaht/threads-themes](https://github.com/letaidowaht/threads-themes)（原作者：letaidowaht）。原專案是 Chrome / Edge 擴充套件，已提供 Gmail 與 Outlook 兩種主題，這裡把它改成單一油猴腳本。

## 與原專案的差異

- 打包成單一 `.user.js`，預設使用 Gmail 主題
- 原本 popup 的設定改到油猴選單
- 回覆串改成 Gmail 對話串版面
- 修正貼文內文混入按鈕數字、介面文字與串文編號

## 安裝

1. 瀏覽器安裝 Tampermonkey（油猴）。Chrome / Edge 可能需要開啟「允許使用者指令碼」或開發人員模式。
2. 從 Greasy Fork 安裝；或在 Tampermonkey 新增腳本，貼上 `script.user.js` 的內容後儲存。
3. 重新整理 Threads。

如果同時裝了原本的擴充套件，請先停用，避免衝突。

## 操作

| 按鍵 | 功能 |
|---|---|
| `Esc` | 老闆鍵 |
| `Alt+Shift+O` | 開啟 / 關閉郵件模式 |
| `↑` `↓` / `k` `j` | 切換郵件 |
| `o` / `u` | 打開郵件 / 回到清單 |
| `/`、`n` | 搜尋、載入更多 |
| `s`、`l` | 加星號、按讚 |
| `c`、`v` | 展開回覆、在新分頁開啟原文 |
| `Space` | 顯示圖片與影片 |
| `?` | 快速鍵說明 |

平板與觸控：寬度 1180px 以下改為單欄閱讀（開信後清單收起），900px 以下清單改兩行；向右滑回清單，燈箱左右滑換圖。

油猴選單可以切換主題、圖片模糊、滑鼠懸停預覽、`[外部郵件]` 前綴、分頁偽裝，以及設定信箱帳號、收件者名稱和分頁標題。

## 更新紀錄

| 版本 | 內容 |
|---|---|
| 1.4.0 | 關閉後顯示重新開啟按鈕；多個 Threads 版型同時安裝時只讓一支作用 |
| 1.3.0 | 平板版面與觸控操作；增加鍵盤快速鍵 |
| 1.2.2 | 清除串文編號（1/2、2/2）；修正按鈕數值的移除判斷 |
| 1.2.1 | 修正內文混入按鈕數字與介面文字 |
| 1.2.0 | 回覆串改成 Gmail 對話串版面 |
| 1.1.0 | 第一版油猴腳本 |

腳本會透過 Greasy Fork 檢查更新。修改內容後要提高 `@version`，油猴才會更新。

## 授權

腳本檔頭標示 MIT，但原專案目前沒有附授權條款。公開散布前請先取得原作者同意。
