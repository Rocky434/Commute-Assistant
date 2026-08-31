# 通勤備忘錄

整合 YouBike、台鐵、市區公車與天氣資訊的通勤規劃工具。使用者可建立由多個路段組成的通勤路線，快速掌握附近站點、即時車位／到站資訊、未來兩小時的火車班次與降雨機率。

> 本專案僅整合公開資料與地圖服務，並非任何資料提供者的官方合作產品。

## 功能

- 建立、命名、排序與保存多條通勤路線
- YouBike 借車／還車站選擇、地圖標記與即時可借車／可還車位
- 台鐵車站搜尋、鄰近車站偵測、未來兩小時班次及誤點資訊
- 市區公車站點搜尋、地圖選站、可搭乘路線及預估到站時間
- 依路線位置顯示逐時氣溫與降雨機率
- 瀏覽器定位與 Android Capacitor 定位支援
- 將路線設定保存於瀏覽器本機儲存空間

## 技術架構

| 區域 | 技術 | 職責 |
| --- | --- | --- |
| 前端 | React、TypeScript、Vite、Tailwind CSS、Zustand | 路線設定、儀表板與地圖互動 |
| 行動版 | Capacitor Android | 封裝 Web 前端並取得裝置定位 |
| 後端 | FastAPI、httpx、Pydantic Settings | 統一介接外部資料、快取及錯誤處理 |
| 地圖 | Leaflet、OpenStreetMap | YouBike／公車／台鐵站點地圖選擇 |
| 資料來源 | TDX、YouBike 開放資料、Open-Meteo | 班次、到站、站點、即時車位與天氣 |

```text
React / Capacitor App
        │  /api/*
        ▼
FastAPI backend
        ├── TDX：台鐵與市區公車
        ├── YouBike 開放資料：台北、新北、桃園
        └── Open-Meteo：逐時天氣
```

前端只會向本專案後端呼叫資料；TDX 憑證不會暴露在瀏覽器端。

## 專案結構

```text
.
├── commute-app/          # React + Vite 前端與 Capacitor Android 專案
│   └── src/
│       ├── components/   # 路線設定、儀表板與地圖元件
│       ├── hooks/        # 定位及各資料來源的輪詢 Hook
│       ├── services/     # 後端 API client
│       └── store/        # Zustand 路線狀態
├── backend/
│   └── app/
│       ├── routers/      # HTTP API 端點
│       ├── services/     # TDX、YouBike、天氣整合
│       ├── cache.py      # 非同步 TTL 快取與 per-key lock
│       └── poller.py     # YouBike 與火車誤點背景更新
├── start.bat             # Windows 本機啟動捷徑
└── stop.bat              # Windows 本機停止捷徑
```

## 快速開始

### 需求

- Python 3.11+
- Node.js 18+
- TDX Client ID 與 Client Secret（台鐵與公車功能需要）

### 1. 設定後端

```powershell
cd backend
python -m pip install -r requirements.txt
```

在 `backend/.env` 建立或更新下列設定：

```dotenv
TDX_CLIENT_ID=你的_TDX_Client_ID
TDX_CLIENT_SECRET=你的_TDX_Client_Secret
```

可選擇設定允許呼叫 API 的前端來源；未設定時會允許本機 Vite 與 Capacitor 預設來源。

```dotenv
CORS_ORIGINS=["http://localhost:5173","https://localhost","capacitor://localhost"]
```

啟動 API：

```powershell
uvicorn app.main:app --reload --port 3001
```

健康檢查：<http://localhost:3001/api/health>

### 2. 設定前端

```powershell
cd ../commute-app
npm install
```

可選擇建立 `commute-app/.env.local`，供行動版或獨立部署的前端指定後端網址：

```dotenv
VITE_API_BASE_URL=https://你的後端網域
```

本機 Vite 開發伺服器已將 `/api` 代理到 `http://localhost:3001`，因此不設定此變數也能開發。前端地圖使用 OpenStreetMap，不需要也不應放置瀏覽器 API 金鑰。

啟動開發伺服器：

```powershell
npm run dev
```

瀏覽器開啟 Vite 顯示的網址（預設為 <http://localhost:5173>）。

### Windows 快捷啟動

完成初次安裝與環境變數設定後，可在專案根目錄執行：

```powershell
.\start.bat
```

`stop.bat` 會停止使用 3001 連接埠的後端與所有 Node.js 行程；若同一台電腦有其他 Node.js 專案在執行，請勿使用它。

## API 概覽

| 分類 | 端點 | 說明 |
| --- | --- | --- |
| 系統 | `GET /api/health` | 健康檢查 |
| YouBike | `GET /api/youbike?lat=&lng=` | 所有或指定位置附近的站點 |
| YouBike | `GET /api/youbike/nearby?lat=&lng=&radius=` | 指定半徑內站點 |
| 台鐵 | `GET /api/trains?from=&to=` | 起訖站間未來兩小時班次 |
| 台鐵 | `GET /api/trains/nearest?lat=&lng=` | 最近台鐵站 |
| 台鐵 | `GET /api/trains/stations` | 台鐵站點清單 |
| 台鐵 | `GET /api/trains/counties` | 有站點的縣市清單 |
| 台鐵 | `GET /api/trains/counties/{county}/stations` | 指定縣市的車站 |
| 台鐵 | `GET /api/trains/station/{station_id}` | 該站當日後續班次 |
| 公車 | `GET /api/bus/cities` | 支援的縣市 |
| 公車 | `GET /api/bus/stops?city=&q=&limit=` | 搜尋站點 |
| 公車 | `GET /api/bus/stops/all?city=` | 指定縣市的完整站點 |
| 公車 | `GET /api/bus/stops/nearby?city=&lat=&lng=&radius=` | 指定位置附近站點 |
| 公車 | `GET /api/bus/routes/between?city=&from=&to=` | 兩站之間可搭乘的路線 |
| 公車 | `GET /api/bus/eta?city=&stationId=&routeUid=&direction=` | 特定站點與路線的 ETA |
| 天氣 | `GET /api/weather?lat=&lng=` | 逐時氣溫與降雨機率 |

## 快取與更新

後端使用記憶體中的非同步 TTL 快取，並以每個快取鍵的 lock 避免同時間對上游送出重複請求。

| 資料 | 快取／更新策略 |
| --- | --- |
| TDX access token | 1 小時 |
| 台鐵完整時刻表 | 至台灣時間當日午夜 |
| 台鐵誤點 | 150 秒快取，背景每 120 秒更新 |
| YouBike 全站資料 | 90 秒快取，背景每 60 秒更新 |
| 公車站點與路線站序 | 24 小時 |
| 公車 ETA | 25 秒 |
| 天氣 | 10 分鐘 |

前端在可見、需要資料的畫面才會進行輪詢，以降低不必要的網路請求與地圖重繪。

## 建置與檢查

```powershell
# 前端型別檢查與正式建置
cd commute-app
npm run build

# 前端 lint
npm run lint
```

後端部署設定位於 `backend/Dockerfile` 與 `backend/fly.toml`。正式環境請以環境變數或部署平台的 Secret 管理 `TDX_CLIENT_ID`、`TDX_CLIENT_SECRET` 與前端 API 網址，切勿將金鑰提交至版本控制。

## 安全性

- `.env`、憑證、Android 簽署檔與 Capacitor 產生的 web bundle 已由 `.gitignore` 排除。
- 請從 `backend/.env.example` 與 `commute-app/.env.example` 複製建立本機設定；範本只包含佔位文字。
- 前端不儲存或載入任何 API key。TDX 憑證只可存在於後端執行環境或部署平台的 Secret。
- 提交前可執行 `node scripts/check-secrets.mjs --staged`。目前工作目錄已設定 `.githooks/pre-commit`；新的 clone 請執行一次 `git config core.hooksPath .githooks` 啟用它。
- GitHub Actions 會在每次 push 與 pull request 掃描所有已追蹤檔案。
- GitHub Actions 也會阻擋高嚴重度的 production npm 依賴漏洞；Dependabot 每週檢查 npm、Python 與工作流程更新。

## 資料與授權

- 台鐵與市區公車資料：TDX 運輸資料流通服務
- YouBike 資料：各地方政府公開資料 API
- 天氣資料：Open-Meteo
- 地圖資料：OpenStreetMap contributors

使用這些服務前，請分別遵守各資料提供者與 OpenStreetMap 的使用條款及合理使用規範。
