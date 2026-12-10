# 拾光理財｜個人財務管理系統

依 PRD v2.0 建置的繁體中文個人財務管理網站，採 HTML、CSS、原生 JavaScript、Firebase Authentication、Cloud Firestore 與 Chart.js。正式網站：https://jr37222485-del.github.io/my---finance/

## 功能

- Email／密碼與 Google 登入、建立帳戶及登出
- 收支新增、查詢、搜尋、篩選、修改、刪除與 CSV 匯出
- 資產、負債、投資持倉、每月預算及儲蓄目標管理
- 財務總覽、近六個月收支圖、支出分類、資產配置與投資損益分析
- 桌機與手機響應式介面

## 本機預覽

使用 VS Code 開啟專案，以 Live Server 開啟 index.html。登入與雲端資料需要 Firebase 網路服務；請不要把服務帳戶金鑰、使用者密碼或真實財務資料提交至公開程式庫。

## Firebase 與資料安全

- Email／密碼與 Google 登入提供者已啟用。
- 個人資料存放於 users/{uid} 下的子集合。
- Firestore Rules 限制登入者只能讀寫自己的 UID 範圍。
- Firebase 網頁端設定供瀏覽器連線使用；不可將服務帳戶私鑰或其他伺服器憑證加入公開程式碼。
- 股票及 ETF 價格由使用者自行輸入，系統不連接銀行、券商或即時報價 API。

## GitHub Pages

網站由 GitHub Actions 發布至上方網址。部署只打包 index.html、app.js、style.css 與 Firebase 網頁設定檔；報告與工作檔不會被複製到網站部署目錄。

期末規劃與成果報告文件保存在專案本機，未納入公開程式碼或網站部署。
