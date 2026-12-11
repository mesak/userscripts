# Threads GitHub Mode

[![安裝腳本](https://img.shields.io/badge/%E5%AE%89%E8%A3%9D%E8%85%B3%E6%9C%AC-Tampermonkey-2ea44f?style=for-the-badge&logo=tampermonkey&logoColor=white)](https://raw.githubusercontent.com/mesak/userscripts/main/threads_themes_github/script.user.js)

把 Threads 換成 GitHub Issues 外觀的油猴腳本：貼文是 issue 清單，點開後是 issue 頁，回覆是留言。深淺色預設跟隨系統。

- 版本：1.1.0
- 腳本檔：`script.user.js`
- 適用網站：threads.com、threads.net
- 狀態：尚未發布到 Greasy Fork

## 安裝

在 Tampermonkey 新增腳本，貼上 `script.user.js` 的內容後儲存，重新整理 Threads。
請停用 [Gmail 版](../threads_themes_gmail/) 與原瀏覽器擴充套件，同時開啟會互相衝突。

## 操作

| 按鍵 | 功能 |
|---|---|
| `Esc` | 老闆鍵 |
| `Alt+Shift+O` | 開啟 / 關閉 GitHub 模式 |
| `↑` `↓` | 切換 issue |
| `Space` | 顯示圖片與影片 |

油猴選單可以切換深淺色（跟隨系統／淺色／深色）、設定 repo 名稱（`owner/repo`）、分頁標題，以及圖片模糊、懸停預覽、分頁偽裝的開關。

## 來源與授權

由 `threads_themes_gmail` 改作，原始專案是 [letaidowaht/threads-themes](https://github.com/letaidowaht/threads-themes)（原作者：letaidowaht）。
腳本檔頭標示 MIT，但原專案目前沒有附授權條款。公開散布前請先取得原作者同意。

老闆鍵畫面、撰寫與行事曆等次要畫面沿用 Gmail 版的內容，文字仍是郵件用語。
