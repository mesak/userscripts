# Threads GitHub Mode

[![安裝腳本](https://img.shields.io/badge/%E5%AE%89%E8%A3%9D%E8%85%B3%E6%9C%AC-Tampermonkey-2ea44f?style=for-the-badge&logo=tampermonkey&logoColor=white)](https://raw.githubusercontent.com/mesak/userscripts/main/threads_themes_github/script.user.js)

把 Threads 換成 GitHub Issues 外觀的油猴腳本：貼文是 issue 清單，點開後是 issue 頁，回覆是留言。深淺色預設跟隨系統。

- 版本：1.3.0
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

- Issues 清單與 issue 頁版面
- 深淺色選單（跟隨系統 / 淺色 / 深色）
- `j` / `k` 先移游標、`?` 分組說明；排序與篩選選單
- 尚缺：平板與觸控、滾輪自動載入開關

完整對照見 [Threads 三版功能對照](../docs/threads-features.md)。

## 安裝

在 Tampermonkey 新增腳本，貼上 `script.user.js` 的內容後儲存，重新整理 Threads。
請停用 [Gmail 版](../threads_themes_gmail/) 與原瀏覽器擴充套件，同時開啟會互相衝突。

## 操作

按 `?` 會跳出快速鍵說明。

| 按鍵 | 功能 |
|---|---|
| `j` / `↓`、`k` / `↑` | 下一則 / 上一則（清單上移動游標，issue 頁直接換則） |
| `o` / `Enter` | 打開 issue |
| `u` | 回到清單 |
| `/` | 搜尋 |
| `n` | 載入更多 |
| `s` | 加星號 |
| `c` | 展開 / 收合留言 |
| `l` | 按讚 |
| `v` | 在新分頁開啟原文 |
| `Space` | 顯示 / 隱藏圖片與影片 |
| `Esc` | 老闆鍵 / 關閉視窗 |
| `Alt+Shift+O` | 開關 GitHub 模式 |

油猴選單可以切換深淺色（跟隨系統／淺色／深色）、設定 repo 名稱（`owner/repo`）、分頁標題，以及圖片模糊、懸停預覽、分頁偽裝的開關。

## 來源與授權

由 `threads_themes_gmail` 改作，原始專案是 [letaidowaht/threads-themes](https://github.com/letaidowaht/threads-themes)（原作者：letaidowaht）。
腳本檔頭標示 MIT，但原專案目前沒有附授權條款。公開散布前請先取得原作者同意。

老闆鍵畫面、撰寫與行事曆等次要畫面沿用 Gmail 版的內容，文字仍是郵件用語。
