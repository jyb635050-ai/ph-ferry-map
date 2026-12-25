# 菲律宾渡轮地图 · Philippine ferry map

在地图上看菲律宾各码头之间的渡轮航线：船公司、舱位、票价、航行时间，以及跨岛路线规划。中英双语。

An interactive map of ferry routes between Philippine ports, with companies, seat classes, fares, sailing times and a trip planner. Chinese and English.

- 直接打开 `index.html` 即可，无需安装或构建。Open `index.html`; there is nothing to install or build.
- 票价整理于 2026-12-25，不是实时数据，订票前请以船公司为准。Fares were compiled on 25 Dec 2026 and are not live; check with the operator before booking.
- 航线、票价和来源都在 `data.js`。Routes, fares and their sources are in `data.js`.
- 增加码头或航线后，用 `tools/build_geo.py` 重新生成 `geo.js`。After adding ports or routes, regenerate `geo.js` with `tools/build_geo.py`.

海岸线 Coastline: Natural Earth (public domain).
