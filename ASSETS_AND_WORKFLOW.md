# 暖冬圣诞氛围小屋 × MAGIC CHRISTMAS — 影视级真 3D 生产管线指南

本项目已解除单文件画布的 6MB 体积限制，采用 **Vite + Three.js (r169) + DRACOLoader + RGBELoader (HDRI IBL)** 现代架构，可直接承载美术雕刻高精度 `.glb` 与 2K/4K PBR 贴图。

## 一、快速启动（开箱即跑）

```bash
npm install
npm run dev
```

启动后默认加载 `public/models/cabin_base.glb` 作为占位底模；当你用 Blender 导出精雕模型 `public/models/cabin_baked.glb` 并放入 `public/hdr/warm_cabin_2k.hdr` 后，页面会自动优先加载高精度版本。

---

## 二、真 3D 精雕资产采购与替换清单

建议按以下面数预算采购/生成（推荐渠道：**Poly Haven (CC0 免费)**、**Sketchfab**、**BlenderKit**、**Tripo3D / Meshy**）：

| 场景模块 | 建议渠道 / 搜索关键词 | 建议三角面数 | 贴图规格 | 必须保留的交互节点名 |
| :--- | :--- | :--- | :--- | :--- |
| **客厅建筑与护墙板** | Poly Haven 材质：`herringbone_parquet`、`red_brick`、`velvet` | 15k–25k | 2K PBR (Base/Normal/Rough/AO) | `Win_SkyPlane` |
| **壁炉、木柴与雕花油画** | Sketchfab: `victorian fireplace ornate` / `baroque gold frame` | 15k–25k | 2K PBR + 烘焙间接光 | `Stocking_0..3` |
| **丝绒扶手椅与靠枕** | Poly Haven / BlenderKit: `chesterfield armchair` / `boucle armchair` | 12k–20k | 2K Fabric Normal | — |
| **熟睡小橘猫** | Tripo3D / Meshy / Sketchfab: `sleeping ginger cat curled` | 10k–18k | 2K Fur Albedo + Normal | `SleepingCat` |
| **旋转木马八音盒** | Sketchfab / Tripo3D: `vintage christmas carousel music box` | 15k–25k | 2K Brass Metallic/Rough | `Toy_Carousel`, `Toy_Carousel_Spin` |
| **立体书 / 胡桃夹子 / 惊喜盒** | Tripo3D / Sketchfab: `nutcracker soldier`、`jack in the box` | 各 6k–12k | 1K–2K PBR | `Toy_PopupBook`, `Toy_Nutcracker`, `Toy_JackInTheBox` |
| **礼物盒（6 个）** | BlenderKit: `christmas gift box ribbon bow` | 总计 10k | 1K Wrapping PBR | `GiftBox_0..5`, `GiftBox_0..5_Lid` |
| **环境 HDRI** | Poly Haven (CC0): `fireplace_2k.hdr` 或 `warm_restaurant_2k.hdr` | — | 2K `.hdr` | 放入 `public/hdr/warm_cabin_2k.hdr` |

> **关键提示**：圣诞树位置 `(x = +1.78, y = 0, z = +1.78)` 留空即可，实时 32,000 粒子 **MAGIC CHRISTMAS** 树与双缎带会自动精准落在该位置。

---

## 三、Blender 烘焙与 Draco 导出流程

1. 在本地 Blender 中将精雕资产摆放到对应位置（推荐在 Blender 中直接把圣诞树留空位放在 `+X` 左侧、壁炉居中、极光窗与茶几在 `-X` 右侧，然后删掉 `src/main.js` 中 `root.scale.x = -1` 这一行）。
2. 为墙面、地板、壁炉等静态建筑开启 **Cycles Lightmap 烘焙**（Diffuse Direct + Indirect，2048×2048，Denoiser 开启），将温暖的壁炉火光与软阴影直接烤进贴图里——这样在浏览器里零算力开销就能呈现 Cycles 级全局光照。
3. 运行内置校验与压缩导出脚本：

```bash
blender -b your_sculpted_cabin.blend --python blender/bake_and_export.py -- --out public/models/cabin_baked.glb
```

脚本会自动校验全部交互节点命名，并以 **Draco + WebP** 压缩导出（通常可将 60 MB 精雕场景压缩至 6–10 MB）。

---

## 四、打包上线

```bash
npm run build
```

生成的 `dist/` 目录可直接部署至 Vercel、Cloudflare Pages 或 GitHub Pages。
