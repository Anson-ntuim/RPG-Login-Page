安全與用途說明

- 這是用 Vite + React 建立的「模擬社群網站登入」範例，僅供你的 RPG/ARG 劇本使用。
- 不提供、也不鼓勵任何真實滲透、破解或規避執法行為。

快速開始

1) 進入資料夾

   cd sim-social-login-react

2) 安裝與啟動

   npm install
   npm run dev

   開發伺服器啟動後，依照終端機顯示的 URL 造訪。

3) 建置（部署用）

   npm run build
   npm run preview  # 本地預覽 dist

   產物位於 `dist/`，可部署到任意靜態主機（GitHub Pages、Netlify、Vercel、S3、Nginx）。
   若部署在子路徑（如 https://user.github.io/repo/），請於 `vite.config.js` 設定：

   // vite.config.js
   export default defineConfig({
     plugins: [react()],
     base: '/repo/'
   })

密碼規則與劇本對接

- 設定檔：`src/config.js`
  - `CLUES.artistEnName`、`CLUES.studioDoorNum`、`CLUES.extraGossip`
  - `LOCK_AFTER`（預設 3）
  - `buildExpectedPassword(teamId)` 預設規則：`<artistEnName>@<studioDoorNum>-<teamId>`
    - 例：artistEnName=`jianing`、studioDoorNum=`0426`、teamId=`7` → 密碼 `jianing@0426-7`
- 劇本建議：
  - 電腦位置：家寧工作室（實體場景提示玩家到此裝置）
  - 線索來源：崴崴（頁面文字）＋ 工作室藏的線索（道具/海報顯示）

功能摘要

- 小隊編號分流：每隊獨立統計錯誤與鎖定（localStorage 持久化）。
- 分支：
  - 一次登入成功：證據 + 額外八卦。
  - 三次內成功：證據。
  - 錯誤達 3 次：鎖定，不可再嘗試。
- 警報效果：錯誤時紅色閃爍 + 蜂鳴音（WebAudio）。
- 管理面板（GM）：長按標題 2 秒開啟，可重置單一小隊或清空全部。

