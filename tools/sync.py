#!/usr/bin/env python3
"""從 Greasy Fork 備份腳本。用法：python3 tools/sync.py

- 只有線上版本號較新（或本機沒有）時才覆寫 script.user.js
- 各資料夾的 README.md 只在不存在時產生，手動修改不會被蓋掉
- 根目錄 README.md 每次重新產生
"""
import json
import re
import subprocess
from datetime import date
import urllib.request
from pathlib import Path

USER_URL = "https://greasyfork.org/zh-TW/users/4065-mesak-chuang"
ROOT = Path(__file__).resolve().parent.parent
RAW_URL = "https://raw.githubusercontent.com/mesak/userscripts/main"
BADGE = "https://img.shields.io/badge/%E5%AE%89%E8%A3%9D%E8%85%B3%E6%9C%AC-Tampermonkey-2ea44f"
FOLDERS = {
    610263: "threads_themes_gmail",
    605276: "anigamer_list_rating",
    556539: "dailygh_theater_mode",
    554765: "sukebei_batch_search",
    520047: "pchome_intercept_event",
    467784: "hidden_no_need",
    463698: "twidouga_viewer",
    454453: "gmail_filter",
    452817: "pchome_search_title_filter",
    443585: "new_face_for_dokiitoys",
    437120: "twbuyer",
    5824: "yunfile_auto_click",
    3780: "taobao_fixed",
}

RULES = """## 放置規則

1. 一支腳本一個資料夾，放在根目錄。資料夾名稱用小寫英文加底線；同一網站的不同外觀用 `<網站>_themes_<外觀>`，例如 `threads_themes_gmail`、`threads_themes_github`。
2. 腳本固定命名 `script.user.js`，檔頭要有 `@name`、`@version`、`@match`、`@license`。
3. 每個資料夾要有 `README.md`：安裝按鈕（`sync.py` 自動加）、用途、適用網站、授權；改作別人的專案要寫明來源。
4. 修改腳本內容要提高 `@version`。
5. 打包工具等附屬檔放在該腳本的資料夾；整個 repo 共用的工具放 `tools/`。
6. 不放金鑰、密碼、個資；檔名含 `.private.` 的檔案不進版控。
7. 發布到 Greasy Fork 後，在 `tools/sync.py` 的 `FOLDERS` 加上「腳本 ID: 資料夾名稱」。
8. 同網站多版本的功能對照放 `docs/`，改功能時一起更新：[Threads 三版功能對照](docs/threads-features.md)。
9. 廢棄的腳本不刪除，把資料夾名稱加進 `sync.py` 的 `ARCHIVED`。
10. 根目錄 `README.md` 由 `tools/sync.py` 產生，不要手改；要改本規則就改 `sync.py` 裡的 `RULES`。
"""


# 封存（廢棄）：保留備份，不再維護
ARCHIVED = {"new_face_for_dokiitoys", "twbuyer", "yunfile_auto_click"}
ARCHIVE_NOTE = "> **已封存（廢棄）**：此腳本不再維護，僅保留備份。"


def add_archive_notes():
    """封存腳本的資料夾 README 缺註記時，插在標題下面。"""
    for folder in sorted(ARCHIVED):
        readme = ROOT / folder / "README.md"
        if not readme.exists():
            continue
        text = readme.read_text(encoding="utf-8")
        if ARCHIVE_NOTE in text:
            continue
        title, _, rest = text.partition("\n")
        readme.write_text(f"{title}\n\n{ARCHIVE_NOTE}\n{rest}", encoding="utf-8")


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "userscript-backup"})
    with urllib.request.urlopen(req, timeout=60) as res:
        return res.read()


def meta(code, key):
    return re.findall(rf"^//\s*@{key}[ \t]+(.+?)\s*$", code.decode("utf-8", "replace"), re.M)


def install_button(folder, style="?style=for-the-badge&logo=tampermonkey&logoColor=white"):
    return f"[![安裝腳本]({BADGE}{style})]({RAW_URL}/{folder}/script.user.js)"


def add_install_buttons():
    """資料夾 README 缺安裝按鈕時，插在標題下面。"""
    for script in ROOT.glob("*/script.user.js"):
        readme = script.parent / "README.md"
        if not readme.exists():
            continue
        text = readme.read_text(encoding="utf-8")
        if f"{RAW_URL}/{script.parent.name}/script.user.js" in text:
            continue
        title, _, rest = text.partition("\n")
        readme.write_text(f"{title}\n\n{install_button(script.parent.name)}\n{rest}", encoding="utf-8")


def version_key(version):
    return [int(n) for n in re.findall(r"\d+", version)]


def last_commit_date(path):
    """未發布的腳本沒有線上日期，用最後一次 commit 日期；還沒 commit 就用今天。"""
    out = subprocess.run(
        ["git", "log", "-1", "--format=%cs", "--", str(path)],
        cwd=ROOT, capture_output=True, text=True,
    ).stdout.strip()
    return out or date.today().isoformat()


def script_readme(s, code):
    sites = meta(code, "match") or meta(code, "include")
    return "\n".join([
        f"# {s['name']}",
        "",
        s.get("description") or "",
        "",
        f"- Greasy Fork：https://greasyfork.org/scripts/{s['id']}",
        "- 腳本檔：`script.user.js`",
        f"- 授權：{s.get('license') or '未標示'}",
        "",
        "## 適用網站",
        "",
        *[f"- `{x}`" for x in sites],
        "",
    ])


def main():
    scripts = json.loads(fetch(USER_URL + ".json"))["scripts"]
    rows = []
    for s in scripts:
        folder = FOLDERS.get(s["id"], f"script_{s['id']}")
        target = ROOT / folder / "script.user.js"
        target.parent.mkdir(exist_ok=True)
        old = target.read_bytes() if target.exists() else None
        local = (meta(old, "version") or [""])[0] if old else ""
        if old is None or version_key(s["version"]) > version_key(local):
            code = fetch(s["code_url"])
            target.write_bytes(code)
            print(f"更新 {folder} {local or '-'} -> {s['version']}")
        else:
            code = old
        readme = target.parent / "README.md"
        if not readme.exists():
            readme.write_text(script_readme(s, code), encoding="utf-8")
        updated = s["code_updated_at"][:10]
        rows.append((
            folder,
            f"| [{s['name']}]({folder}/) | {(meta(code, 'version') or [s['version']])[0]} "
            f"| {updated} | [連結](https://greasyfork.org/scripts/{s['id']}) "
            f"| {install_button(folder, '')} |",
        ))
    listed = {FOLDERS.get(s["id"], f"script_{s['id']}") for s in scripts}
    for path in sorted(ROOT.glob("*/script.user.js")):
        if path.parent.name in listed:
            continue
        code = path.read_bytes()
        name = (meta(code, "name") or [path.parent.name])[0]
        updated = last_commit_date(path)
        rows.append((path.parent.name, f"| [{name}]({path.parent.name}/) | {(meta(code, 'version') or ['-'])[0]} | {updated} | 未發布 | {install_button(path.parent.name, '')} |"))
    add_install_buttons()
    add_archive_notes()
    (ROOT / "README.md").write_text("\n".join([
        "# userscripts",
        "",
        f"我的油猴腳本備份。來源：[Greasy Fork]({USER_URL})",
        "",
        "更新備份：`python3 tools/sync.py`",
        "",
        "| 腳本 | 版本 | 最後更新 | Greasy Fork | 安裝 |",
        "|---|---|---|---|---|",
        *[row for folder, row in sorted(rows) if folder not in ARCHIVED],  # 依資料夾名稱，與 GitHub 首頁的檔案清單同順序
        "",
        "## 已封存（廢棄）",
        "",
        "不再維護，僅保留備份。",
        "",
        "| 腳本 | 版本 | 最後更新 | Greasy Fork | 安裝 |",
        "|---|---|---|---|---|",
        *[row for folder, row in sorted(rows) if folder in ARCHIVED],
        "",
        RULES,
    ]), encoding="utf-8")


if __name__ == "__main__":
    main()
