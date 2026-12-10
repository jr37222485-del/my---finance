# 拾光理財｜個人財務管理

依 PRD v2.0 規劃的靜態 HTML、CSS、JavaScript 專案，使用 Firebase Authentication、Cloud Firestore 與 Chart.js。

## 本機預覽

在 VS Code 開啟專案根目錄，使用 Live Server 開啟 index.html。Firebase 設定由既有 firebase-config.js 載入。請勿將私密憑證放入 Git。Firestore 安全規則須限制使用者只能讀寫自己的 users/{uid} 子集合。

## 功能

- Email/密碼與 Google 登入、建立帳戶、登出
- 收支紀錄與 CSV 匯出
- 資產、負債、手動投資持倉、每月預算、儲蓄目標
- 收支趨勢圖與預算超額提示
- 響應式版面

## Firebase 上線前檢查（需專案管理者登入）

1. Firebase Console 啟用 Authentication 的 Email/Password 與 Google 提供者。
2. 建立或確認 Firestore Database。
3. 審查並設定 Firestore Rules，確保登入者只能存取自己的資料；本程式沒有修改雲端規則。
4. 在 Firebase Authentication 的授權網域加入正式網站網域。
5. 驗證登入、資料新增/修改/刪除與不同帳戶資料隔離。

## GitHub Pages 準備

專案使用相對路徑，不依賴建置工具，可由 GitHub Pages 提供靜態頁面。設定 Pages 前，先確認 repository 包含 index.html、style.css、app.js 和 Firebase 網頁設定檔，並核對 Firebase 登入授權網域。發布會讓網站公開可連線；本次沒有啟用 Pages、推送或部署。

## 資料模型與本階段範圍

資料位於 users/{uid} 下的 transactions、assets、liabilities、investments、budgets、savings_goals 子集合。投資價格由使用者手動輸入，未串接即時報價。此版本先提供基本介面與資料操作；投資損益、資產計算、完整情境及 Firebase Rules 仍須依 PRD 完成並驗證。

