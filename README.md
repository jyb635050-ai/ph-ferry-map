# 菲律宾渡轮地图 · Philippine ferry map

在地图上看菲律宾各码头之间的渡轮航线：船公司、舱位、票价、航行时间，以及跨岛路线规划。中英双语。

An interactive map of ferry routes between Philippine ports, with companies, seat classes, fares, sailing times and a trip planner. Chinese and English.

- 直接打开 `index.html` 即可，无需安装或构建。Open `index.html`; there is nothing to install or build.
- 票价整理于 2026-12-25，不是实时数据，订票前请以船公司为准。Fares were compiled on 25 Dec 2026 and are not live; check with the operator before booking.
- 航线、票价和来源都在 `data.js`。Routes, fares and their sources are in `data.js`.
- 33 条热门航线另有上船地点、末班、码头费和提醒，在 `data.js` 的 `guide` 里。33 popular routes also have boarding, last-boat, fee and tip notes, in `guide` in `data.js`.
- 打开过一次后可离线使用（`sw.js`）。**每次发布前运行 `python3 tools/stamp.py`**，否则访客会一直看到旧资料。The site works offline after one visit. Run `python3 tools/stamp.py` before every publish, or visitors keep the old data.
- 增加码头或航线后，用 `tools/build_geo.py` 重新生成 `geo.js`。After adding ports or routes, regenerate `geo.js` with `tools/build_geo.py`.

## 覆盖范围 Coverage

242 个码头、246 条航线。主要依据菲律宾海事局（MARINA）的航线表、各船公司和 OpenStreetMap，不等于全国每一个民用码头。标“班次和船型未核实”的航线只有开放地图一个来源；灰色码头没有查到定期客船；停航的航线、按船包价的跳岛游和过河小渡口没有逐一收录。

242 ports and 246 routes, based mainly on the maritime authority's (MARINA) route tables, operators and OpenStreetMap. This is not every civilian pier in the country. Routes tagged "Not verified" rest on open map data alone, and grey ports have no scheduled passenger boat that could be found. Suspended lines, chartered island tours and small river crossings are not all listed.

海岸线 Coastline: Natural Earth (public domain); a few missing islets are drawn by hand.

部分航线和码头位置 Some routes and port positions: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. 由此整理的数据同样按 ODbL 提供。Data derived from it is offered under ODbL as well.

字体 Font: Fredoka, SIL Open Font License (`fonts/OFL.txt`).
