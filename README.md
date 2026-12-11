# userscripts

我的油猴腳本備份。來源：[Greasy Fork](https://greasyfork.org/zh-TW/users/4065-mesak-chuang)

更新備份：`python3 tools/sync.py`

| 腳本 | 版本 | 最後更新 | Greasy Fork |
|---|---|---|---|
| [Threads Gmail Mode](threads_themes_gmail/) | 1.2.2 | 2026-12-11 | [連結](https://greasyfork.org/scripts/610263) |
| [動畫瘋列表顯示巴哈作品評分](anigamer_list_rating/) | 1.3.0 | 2026-11-14 | [連結](https://greasyfork.org/scripts/605276) |
| [DailyGH 劇場模式](dailygh_theater_mode/) | 1.2 | 2025-11-22 | [連結](https://greasyfork.org/scripts/556539) |
| [Sukebei Nyaa 批量查詢收合版](sukebei_batch_search/) | 1.6 | 2025-11-04 | [連結](https://greasyfork.org/scripts/554765) |
| [PCHOME_intercept_EVENT](pchome_intercept_event/) | 2024-12-07 | 2024-12-07 | [連結](https://greasyfork.org/scripts/520047) |
| [taobao_fixed](taobao_fixed/) | 1.7.1 | 2023-09-24 | [連結](https://greasyfork.org/scripts/3780) |
| [pchome_search_title_filter](pchome_search_title_filter/) | 1.1 | 2023-09-05 | [連結](https://greasyfork.org/scripts/452817) |
| [hidden_no_need](hidden_no_need/) | 0.1 | 2023-06-03 | [連結](https://greasyfork.org/scripts/467784) |
| [twidouga_viewer](twidouga_viewer/) | 0.2 | 2023-04-10 | [連結](https://greasyfork.org/scripts/463698) |
| [gmail_filter](gmail_filter/) | 0.1 | 2022-11-08 | [連結](https://greasyfork.org/scripts/454453) |
| [NewFaceForDokiitoys](new_face_for_dokiitoys/) | 1.1 | 2022-10-06 | [連結](https://greasyfork.org/scripts/443585) |
| [twbuyer](twbuyer/) | 0.2 | 2021-12-16 | [連結](https://greasyfork.org/scripts/437120) |
| [yunfile_auto_click](yunfile_auto_click/) | 0.1 | 2014-10-17 | [連結](https://greasyfork.org/scripts/5824) |
| [Threads GitHub Mode](threads_themes_github/) | 1.0.0 | - | 未發布 |

## 放置規則

1. 一支腳本一個資料夾，放在根目錄。資料夾名稱用小寫英文加底線；同一網站的不同外觀用 `<網站>_themes_<外觀>`，例如 `threads_themes_gmail`、`threads_themes_github`。
2. 腳本固定命名 `script.user.js`，檔頭要有 `@name`、`@version`、`@match`、`@license`。
3. 每個資料夾要有 `README.md`：用途、適用網站、授權；改作別人的專案要寫明來源。
4. 修改腳本內容要提高 `@version`。
5. 打包工具等附屬檔放在該腳本的資料夾；整個 repo 共用的工具放 `tools/`。
6. 不放金鑰、密碼、個資；檔名含 `.private.` 的檔案不進版控。
7. 發布到 Greasy Fork 後，在 `tools/sync.py` 的 `FOLDERS` 加上「腳本 ID: 資料夾名稱」。
8. 根目錄 `README.md` 由 `tools/sync.py` 產生，不要手改；要改本規則就改 `sync.py` 裡的 `RULES`。
