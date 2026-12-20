# 暖冬圣诞氛围小屋 × MAGIC CHRISTMAS (Pro 3D) — 完整交接与实操教程文档

> **项目根目录**：`C:\Users\ems\.gemini\antigravity\scratch\christmas_cabin_magic_pro_extracted\christmas_cabin_magic_pro`  
> **当前版本状态**：已完成全场景零成本精雕、动态 GLSL 着色器、物理铰链动画与 Draco+WebP 压缩导出（`cabin_baked.glb` = `7.81 MB`，`badTex: 0, badMesh: 0`，浏览器 `http://localhost:5173/` 实测 **0 控制台报错**，生产构建 `npm run build` 通过）。

---

## 一、项目架构与管线总览

```mermaid
flowchart LR
    A["Blender 5.2.3 LTS<br/>(my_cabin_pro.blend)"] -->|"Draco + WebP 压缩导出"| B["public/models/cabin_baked.glb<br/>(7.81 MB)"]
    C["Poly Haven CC0 2K HDRI<br/>(warm_cabin_2k.hdr)"] --> D["Three.js r169 + Vite 5<br/>(src/main.js)"]
    E["32,000 粒子圣诞树<br/>(src/magicTree.js)"] --> D
    B --> D
    F["4 张回忆照片<br/>(public/photos/memory_1..4.jpg)"] --> E
    D -->|"npm run build"| G["dist/ 生产静态包<br/>(Vercel / Cloudflare / GitHub Pages)"]
```

### 核心目录结构

| 路径 | 说明 |
| :--- | :--- |
| `index.html` | 页面骨架：勃艮第红火漆信封开场、复古信纸、左上角星云展开面板、底部 8 键视角/功能 HUD、复古明信片灯箱 |
| `src/main.js` | Three.js 场景主控：HDRI IBL、Draco GLB 加载与安全探测、全节点点击交互、纯铰链立体书折立、GLSL 壁炉火焰与流动极光飘雪窗景、Web Audio 呼噜声与留声机圣诞旋律 |
| `src/magicTree.js` | 32,000 粒子圣诞树：紧凑模式 / 星云模式变形、3D 金色五角星树顶、38 颗金属彩球、72 颗闪烁灯串、红金双缎带与 4 张拍立得照片卡 |
| `src/style.css` | 玻璃拟态 HUD、火漆信封开场与窄屏自适应双行换行样式 |
| `vite.config.js` | Vite 构建配置（已设置 `server.watch.ignored: ['**/blender/**']` 防止导出时触发 Windows `EBUSY` 监听锁死） |
| `public/models/cabin_baked.glb` | 最终精雕 Draco+WebP 压缩场景（**7.81 MB**，优先加载） |
| `public/models/cabin_base.glb` | 原始占位底模（仅作兜底回退，正常情况不会请求） |
| `public/hdr/warm_cabin_2k.hdr` | Poly Haven CC0 2K 真实壁炉环境光 HDRI（6.01 MB） |
| `public/textures/` | `parquet/`、`brick/`、`dark_wood/`（2K PBR Diffuse/Normal/Roughness）与 `art/`（定制雪山油画 & 极光窗景） |
| `public/photos/memory_1..4.jpg` | 圣诞树悬挂与明信片灯箱展示的 4 张回忆照片 |
| `blender/my_cabin_pro.blend` | 完整可编辑 Blender 5.2 工程文件（所有外部贴图已执行 `pack_all()` 打包内嵌） |
| `blender/*.py` | 自动化精雕、摆放、装饰与 Draco 校验导出脚本集合 |

---

## 二、本机环境与 Blender MCP 配置

### 1. 已验证的软件版本
- **Node.js**：`v26.13.1`（npm `11.20.0`）
- **Blender**：`5.2.3 LTS`（安装路径：`D:\blender\blender.exe`）
- **Blender MCP 插件**：`C:\Users\ems\AppData\Roaming\Blender Foundation\Blender\5.2\scripts\addons\blender_mcp.py`（v2.3，Protocol 19）
- **MCP 服务程序**：`C:\Users\ems\.local\bin\mcp-for-blender.exe`

### 2. Antigravity MCP 配置文件
位置：`C:\Users\ems\.gemini\config\mcp_config.json`
```json
{
  "mcpServers": {
    "LibTV": {
      "url": "https://mcp.liblib.tv/mcp"
    },
    "blender": {
      "command": "C:\\Users\\ems\\.local\\bin\\mcp-for-blender.exe"
    }
  }
}
```
**日常启动 Blender MCP 实时联动步骤**：
1. 打开 `D:\blender\blender.exe` 并载入 `blender/my_cabin_pro.blend`。
2. 在 3D 视口按 `N` 打开右侧栏 → 切换到 **`MCP for Blender`** → 点击 **`Connect to MCP server`**（默认监听 `127.0.0.1:9876`）。
3. 如不想开桌面窗口，也可直接命令行无头批量执行 Python 脚本：
   ```powershell
   D:\blender\blender.exe -b blender\my_cabin_pro.blend --python blender\bake_and_export.py -- --out public\models\cabin_baked.glb
   ```

---

## 三、全场景零成本精雕资产清单

| 类别 | 资产 / 节点名 | 来源 / 工艺 | 核心特点 |
| :--- | :--- | :--- | :--- |
| **环境与材质** | `warm_cabin_2k.hdr`、`Wood_OakFloor`、`Brick_Fireplace`、`Wood_Walnut` | Poly Haven (CC0 2K) | `fireplace_2k.hdr` + `herringbone_parquet` + `red_bricks_04` + `dark_wood` |
| **定制画作** | `Art_Canvas` / `Win_SkyPlane` | AI 定制生成（已备份至 `D:\Antigravity\`） | 维多利亚厚涂雪山木屋油画 + 极光雪夜山景（叠加实时 GLSL 流动着色器） |
| **实拍扫描高模** | `PH_BaroqueFrame`、`PH_MantelClock`、`PH_ArmChair_Holder`、`PH_Plate_Root`、`PH_TeaSet_Root`、`PH_CandleL/R` | Poly Haven CC0 实拍扫描 | 巴洛克雕花金框、维多利亚古董座钟、拉扣扶手椅、雕花木盘、10 件套瓷器茶具、古董黄铜烛台 |
| **Blender 手雕高模** | `Toy_Carousel` + `Toy_Carousel_Spin` | `bmesh` 曲线钟罩 + Catmull-Clark Level 2 | 16 瓣弧顶红白丝绒伞盖、金肋条、流苏灯珠、镜面八角柱、螺旋金柱、发条钥匙与 4 匹精雕跃动骏马 |
| **Blender 手雕高模** | `SleepingCat` (`Cat_Body` / `SleepingCat_Head` / `Cat_Tail`) | Blender 5.2 手工精雕 | 红丝绒金边软垫上的毛绒卡通小橘猫，虎斑条纹、粉耳蜗、弯弯笑眼、胡须、红围巾金铃铛与条纹尾巴 |
| **Blender 手雕高模** | `Stocking_0..3` | `bmesh` 曲面放样 + Subsurf L2 | 红绿交替曲面针织袜身、毛绒翻边、冬青红果、黄铜挂环与垂坠毛球 |
| **Blender 手雕高模** | `Plush_Snowman`、`TeddyBear_Left/Right` | Blender 5.2 精雕 | 维多利亚礼帽冬青雪人；左右两只带亮瞳高光、奶油吻部、爪垫与丝绒领结的收藏级泰迪熊（均正对镜头） |
| **Blender 手雕高模** | `FloorLamp`、`Vintage_SideTable`、`Vintage_Phonograph` | `bmesh` 32 褶皱灯罩 + 12 瓣花朵铜喇叭 | 32 褶皱丝绸黄铜落地灯；雪人沙发旁胡桃木圆边桌 + 复古大喇叭黑胶留声机 |
| **节日氛围组件** | `Win_Wreath`、`Mantel_ScentedCandles`、`Window_FrostIcicles`、`Festive_Pendants` | Blender 5.2 精雕 | 多层松针松果红果花环、壁炉台 6 支玻璃香氛蜡烛、拱窗晶莹冰棱与微霜、顶部垂坠雪花/金铃铛/彩球 |

---

## 四、交互节点命名规范与前端效果对照

前端通过 `root.getObjectByName(...)` 精准绑定互动，**任何时候修改或替换模型都必须保留以下节点名称**：

| 节点名（父 / 子） | 触发交互 | 动画与音效机制 |
| :--- | :--- | :--- |
| `MagicTree` (`src/magicTree.js`) | 点击圣诞树 / 顶部滑块 / `Space` 键 | 32,000 粒子 + 3D 金星树顶 + 38 彩球 + 72 灯串 + 双缎带 + 4 张照片卡在紧凑树形与星云轨道间平滑变形 |
| `GiftBox_0..5` / `GiftBox_0..5_Lid` | 点击礼盒 | 盒盖绕 `+X` 向上开启（`+1.42 rad`），礼盒外扩至距树心 `1.52m+` 绝不穿模；弹出 6 款多零件微缩藏品 + 红金白礼花粒子 |
| `Toy_PopupBook` / `Toy_PopupBook_Cover` / `Toy_PopupBook_Popup` | 点击立体书 | **纯物理铰链折立（零 Y 轴缩放）**：封面沿 `+Z` 摊平 `175°`（`+3.05 rad`）露出对称米白左页；星夜背板与雪山小村按封面开启进度 `1:1` 沿折痕从平折状态旋转立起 |
| `Toy_Carousel` / `Toy_Carousel_Spin` | 点击旋转木马 | 平滑加减速启停旋转 |
| `Toy_JackInTheBox` / `_Crank` / `_Lid` / `_Spring` | 点击弹簧盒 | 摇柄转动 + 盒盖绕 `+X` 向上弹开（`+1.75 rad`，不向下穿模）+ 弹簧小兔弹性弹出 |
| `Toy_Nutcracker` / `Toy_Nutcracker_ArmR` | 点击胡桃夹子 | 右臂朝**前上方**自然挥动行礼（`+1.65 + sin * 0.42`） |
| `SleepingCat` (`Cat_Body` / `SleepingCat_Head` / `Cat_Tail`) | 点击小橘猫 | 安稳趴在软垫上**轻蹭歪头 + 慢摇尾巴**，并触发 Web Audio 低频柔声呼噜 |
| `Stocking_0..3` | 点击圣诞袜 | 物理阻尼单摆轻晃 + 日常微风摆动 |
| `Vintage_Phonograph` / `Phonograph_Disc` | 点击复古留声机 | 黑胶唱片平滑旋转 + Web Audio 播放复古温暖圣诞八音盒旋律（可随时暂停） |
| `Win_SkyPlane` | 点击拱形窗外 | 实时 GLSL 流动极光幕布 + 微闪星光 + 3 层景深飘雪；点击循环切换 3 套极光与窗外补光色系 |
| `Fireplace_Flames` | 常驻动态 | 隐藏旧扁平椭圆，替换为 3 层交叉 GLSL 程序化火焰着色器 + 底部余烬 + 36 颗升腾火星 |

**快捷操作**：键盘 `1`–`4` 切换视角（全景客厅 / 圣诞树 / 壁炉小猫 / 茶几玩具），`Space` 切换星云展开，`Esc` 关闭回忆明信片灯箱。

---

## 五、二次开发与常用操作教程

### 1. 本地启动与预览
```powershell
cd C:\Users\ems\.gemini\antigravity\scratch\christmas_cabin_magic_pro_extracted\christmas_cabin_magic_pro
npm install
npm run dev
# 浏览器访问 http://localhost:5173
```

### 2. 替换你的 4 张个人回忆照片与信件文字
- **替换照片**：直接用你的 4 张高清图覆盖 `public/photos/memory_1.jpg` ～ `memory_4.jpg`（也可在网页底部点 `📷 上传照片` 临时预览）。
- **修改照片标题与日期**：编辑 `src/main.js` 顶部的 `MEMORIES` 数组（第 12–17 行）。
- **修改信封收件人与信件正文**：编辑 `index.html` 第 26–41 行（`#env-recipient`、`.letter-salutation`、`.letter-body`、`.letter-sign`）。

### 3. 在 Blender 中修改模型并安全重新导出
1. 用 Blender 5.2 打开 `blender/my_cabin_pro.blend` 进行编辑（或通过脚本修改）。
2. **如果要旋转任何导入模型的朝向**：务必先将其 `rotation_mode` 改为 `'XYZ'` 再修改 `rotation_euler`（否则原生 `QUATERNION` 模式会忽略欧拉角写入）。
3. **如导入了新的外部 `.glb` / `.fbx` 模型**：
   - 将其挂到原有交互节点名下，确保材质中**没有任何空/丢失文件路径的 `TEX_IMAGE` 节点**；
   - 执行 `bpy.ops.file.pack_all()` 打包贴图后再保存。
4. **一键校验节点并 Draco+WebP 压缩导出**：
   ```powershell
   D:\blender\blender.exe -b blender\my_cabin_pro.blend --python blender\bake_and_export.py -- --out public\models\cabin_baked.glb
   ```
5. **导出后必跑 Node 完整性自检**（确保 `badTex: 0` 且 `badMesh: 0`，避免 Three.js 静默回退到 `cabin_base.glb`）：
   ```powershell
   node -e "const fs=require('fs');const b=fs.readFileSync('public/models/cabin_baked.glb');const len=b.readUInt32LE(12);const j=JSON.parse(b.slice(20,20+len).toString('utf8'));const badTex=(j.textures||[]).map((t,i)=>({i,t})).filter(x=>x.t.source===undefined && !(x.t.extensions&&x.t.extensions.EXT_texture_webp&&x.t.extensions.EXT_texture_webp.source!==undefined));const badMesh=(j.meshes||[]).filter(m=>m.primitives.some(p=>!p.attributes||p.attributes.POSITION===undefined));console.log({badTex:badTex.length,badMesh:badMesh.length,sizeMB:(b.length/1048576).toFixed(2)});"
   ```

### 4. Blender 自动化脚本索引
| 脚本文件 | 用途 |
| :--- | :--- |
| `blender/build_pro_cabin.py` | 从 `cabin_base.glb` 初始化工程、绑定 Poly Haven PBR 与 HDRI |
| `blender/sculpt_upgrade_pro.py` | 倒角/细分升级、嵌入定制油画与极光窗景 |
| `blender/upgrade_table_and_carousel.py` | 重构博物馆级旋转木马、精雕两只小熊、32 褶皱落地灯、圆边桌+留声机、茶几净空重排、树下礼盒防穿模外扩 |
| `blender/add_christmas_elements.py` | 添加壁炉台 6 支香氛玻璃蜡烛、拱窗晶莹冰棱与微霜、顶部垂坠雪花/铃铛/彩球 |
| `blender/bake_and_export.py` | 校验 14 个必选交互节点并以 Draco + WebP 导出 `public/models/cabin_baked.glb` |

### 5. 生产构建与免费部署上线
```powershell
npm run build
```
生成的 `dist/` 目录为纯静态站点，直接拖入 **Vercel**、**Cloudflare Pages** 或推送至 **GitHub Pages** 即可在线分享（`vite.config.js` 已配置 `base: './'`，兼容任意子路径部署）。

---

## 六、踩坑与故障排查手册（Troubleshooting）

| 现象 | 根因 | 已落实的解决方案 / 排查方法 |
| :--- | :--- | :--- |
| **修改并导出 `cabin_baked.glb` 后网页却突然退回最老的占位场景** | 某个材质节点带入了空贴图槽（glTF JSON 出现 `{ extensions: {}, sampler: 0 }` 无 `source`），导致 Three.js 解析失败并静默回退 `cabin_base.glb` | 跑上方 Node 自检脚本定位 `badTex`，清理该材质的坏 `TEX_IMAGE` 节点并 `pack_all()` 后重导 |
| **控制台报 `Cannot read properties of undefined (reading 'image')`** | Vite 对缺失的 `.hdr`/`.glb` 默认返回 200 状态码的 `index.html` | 已在 `src/main.js` 用 `assetExists()` 先做 `HEAD` 请求并排除 `text/html` |
| **在 Blender 脚本里改了 `rotation_euler` 但导出后朝向完全没变** | 从 glTF 导入的物体默认 `rotation_mode = 'QUATERNION'` | 修改旋转前必须先写 `obj.rotation_mode = 'XYZ'` |
| **弹簧盒向下穿模 / 立体书立着挡住画面 / 胡桃夹子往背后挥手** | `root.scale.x = -1` 镜像坐标系 + 合页符号与开合角错误 | 已校准：`jibLid` 为 `+1.75 rad`，`bookCover` 为 `+3.05 rad`（`175°` 完全摊平），`nutcrackerArm` 为 `+1.65 + wave` |
| **下载素材到 `blender/assets/` 时 Vite 开发服务报 `EBUSY` 崩溃** | Windows 文件写入锁冲突触发 Vite Watcher 报错 | 已在 `vite.config.js` 添加 `server.watch.ignored: ['**/blender/**']` |
| **未来如想把部分道具升级为 AI 生成超高模** | Poly Haven 无写实旋转木马/卡通动物，Tripo 3D 插件当前余额为 `0` | 充值 Tripo 或从 Sketchfab 下载免费 `.glb`，导入 `my_cabin_pro.blend` 对齐到对应父节点名下，再跑 `bake_and_export.py` + Node 校验即可 |
