# Quiz Studio

<p align="center">
  <strong>零依赖、纯静态的多科目刷题与背题前端框架</strong><br/>
  HTML + CSS + Vanilla JS · 三端自适应 · 顶层全屏托管 · 原地 DOM Patch 零闪烁
</p>

<p align="center">
  <img src="docs/screenshots/home-light.png" alt="Quiz Studio 首页预览" width="100%" />
</p>

双击打开或直接部署到 GitHub Pages 即可运行，无需构建工具或后端服务。内置精简示例题库，完整展示单选、判断、名词解释、简答、分步解析计算题、代码填空（程序补全）与编程自评题。

---

## 界面预览

| 科目选择页（浅色桌面端） | 开始练习弹窗（顺序/乱序 · 刷题/背题） |
| :---: | :---: |
| ![科目选择页](docs/screenshots/gate-light.png) | ![开始练习弹窗](docs/screenshots/setup-overlay-light.png) |

| 背题模式（浅色 · 直接高亮答案） | 分步讲解计算题（深色模式） |
| :---: | :---: |
| ![背题模式浅色](docs/screenshots/practice-study-light.png) | ![分步讲解深色](docs/screenshots/practice-calc-dark.png) |

<p align="center">
  <img src="docs/screenshots/mobile-gate-dark.png" alt="移动端深色适配" width="280" />
  <br/>
  <sub>移动端深色模式自适应（支持手机 / Pad / 电脑三套排版随时切换）</sub>
</p>

---

## 核心特性

- **三端自适应排版**：自动识别并在首页随时切换「手机 / Pad / 电脑」三套布局，支持浅色 / 深色主题无缝切换。
- **刷题 / 背题双模式**：
  - **刷题模式**：即时判题、自动收录错题本、支持乱序出题、错题重做与本地进度续做。
  - **背题模式**：在配置弹窗或练习页顶部一键开启，直接高亮/展示全部题型答案与解析，不计入错题与统计。
- **顶层全屏壳（Persistent Fullscreen）**：通过同源全屏容器托管多科目页面并代理全屏控制，切换科目与返回科目页全程不退出浏览器全屏。
- **Pad / 触屏防闪烁与流畅交互**：
  - 答题与弹窗开关切换均采用原地 DOM Patch（`patchChoiceCardInPlace` / `patchAsideInPlace` / `patchSetupOverlayInPlace`），避免整块重绘与动画重播。
  - 在触屏与平板浏览器自动降级昂贵的 SVG 边缘折射与嵌套 `backdrop-filter`，统一补充 `touch-action: manipulation`，杜绝 GPU 合成器闪烁与连点卡顿。
- **键盘快捷键与彩蛋**：支持 `1-4` / `A-D` 快速选择、`←` / `→` 翻题、答题卡筛选跳转，点击底部署名可触发 Canvas 烟花彩蛋。

---

## 架构设计

```mermaid
flowchart TD
  Top["index.html（顶层全屏壳）"] --> Gate["科目选择页 (#qz-subject-gate)"]
  Top --> Py["科目 1：Python 示例（内联挂载）"]
  Top --> Frame["同源全屏容器 (&lt;iframe id='qz-subject-frame'&gt;)"]
  Frame --> Net["net.html（科目 2：计网示例）"]
  Frame --> Os["os.html（科目 3：操作系统示例）"]

  Net -. "委托全屏 / 呼出科目页" .-> Top
  Os -. "委托全屏 / 呼出科目页" .-> Top
```

- **不卸载顶层文档**：进入 `net.html` / `os.html` 或点击「切换科目」返回时，仅切换容器显隐并更新 `#hash`，规避浏览器导航强制退出全屏的限制。
- **统一状态同步**：顶层监听 `fullscreenchange` 后同步刷新科目选择页与所有子页面中的全屏按钮状态。

---

## 快速开始

无需安装依赖，任选一种方式启动本地静态服务：

```bash
# 方式 1：Python 内置服务器
python3 -m http.server 8080

# 方式 2：Node 静态服务器
npx serve .
```

打开浏览器访问 `http://localhost:8080/` 即可体验。

---

## 题库配置示例

每个题库文件只需向 `window.QUIZ_DATA` 赋值，支持以下 5 类常见题型：

```js
window.QUIZ_DATA = {
  meta: {
    title: '示例科目',
    subtitle: '纯前端演示'
  },
  types: [
    { key: 'choice', name: '单项选择题', short: '单选', desc: '概念与代码输出' },
    { key: 'tf', name: '判断题', short: '判断', desc: '易错细节辨析' },
    { key: 'calc', name: '计算题', short: '计算', desc: '含分步讲解' },
    { key: 'completion', name: '程序补充题', short: '补全', desc: '补全代码空白' },
    { key: 'coding', name: '编程题', short: '编程', desc: '写出完整程序' }
  ],
  questions: [
    // 1. 单选题（支持反引号行内代码）
    {
      id: 'c1',
      type: 'choice',
      number: 1,
      stem: '已知字符串 `s = "Python"`，表达式 `s[1:4]` 的值是（ ）。',
      options: ['`"yth"`', '`"ytho"`', '`"Pyt"`', '`"tho"`'],
      answer: 0
    },

    // 2. 判断题
    {
      id: 't1',
      type: 'tf',
      number: 2,
      stem: '集合（Set）中的元素是无序且唯一的，不能通过下标索引访问。',
      answer: true
    },

    // 3. 带分步讲解的计算题（net-app.js 支持 guide 折叠展开）
    {
      id: 'calc1',
      type: 'calc',
      number: 3,
      stem: '一个 IP 数据报总长 4000 字节（首部 20 字节），经过 MTU 为 1500 字节的链路，应分为几片？',
      answer: '共分 3 片：1480B（偏移 0，MF=1）、1480B（偏移 185，MF=1）、1020B（偏移 370，MF=0）。',
      guide: '① 有效载荷 = 4000 - 20 = 3980B。\n② 每片最大载荷 = 1500 - 20 = 1480B。\n③ 片偏移以 8B 为单位：0、185、370。'
    },

    // 4. 代码填空（程序补全）
    {
      id: 'f1',
      type: 'completion',
      number: 4,
      title: '计算 1 到 n 之间所有偶数之和。',
      prompt: '补全代码中的 2 处空白。',
      code: [
        'def sum_even(n):',
        '    total = {{1}}',
        '    for i in range(2, n + 1, 2):',
        '        total += {{2}}',
        '    return total'
      ],
      accept: [['0'], ['i']],
      swapGroups: [],
      reference: ['0', 'i'],
      referenceNote: 'range 步长为 2 时，直接累加循环变量 i 即可。'
    },

    // 5. 编程自评题
    {
      id: 'p1',
      type: 'coding',
      number: 5,
      title: '反转字符串',
      stem: '编写函数 `reverse_str(s)`，返回输入字符串的反转结果。',
      answer: 'def reverse_str(s):\n    return s[::-1]'
    }
  ]
};
```

---

## 📄 PDF 题库一键生成器（Windows `.exe` + 命令行脚本）

内置 `tools/` 工具，可将文字版 **PDF 题库** 自动解析并打包为：
1. **离线网页包**（`offline/index.html`）与 **单文件离线 HTML**（`<slug>-offline.html`，发给微信/QQ/平板双击即可离线刷题）
2. **服务器导入包**（`<slug>.html` / `<slug>-styles.css` / `<slug>-app.js` / `<slug>-questions.js`），并自动生成或直接执行 **一键 SSH/SCP 上传命令**导入已有服务器。

### 支持两种 PDF 解析模式
- **本地规则解析（免费离线）**：自动识别「单选题（A/B/C/D）、判断题（对/错/√/×）、简答题、编程题」以及行内/行尾答案与解析。
- **大模型 API 解析（准确度高）**：支持任意 OpenAI 兼容接口（内置 DeepSeek / OpenAI 快捷预设），适合排版不规整的复杂 PDF。

### 使用方式

#### 方式 A：Windows 免安装 `.exe`（推荐）
前往本仓库 **Releases** 或 **Actions → Build Windows Builder EXE** 下载 `QuizStudio-Builder-win64.exe`，双击即可使用，无需安装 Python。

#### 方式 B：Windows 双击脚本 / Python 图形界面
```bash
# Windows 直接双击 tools/start_gui.bat
# 或手动运行：
pip install -r tools/requirements.txt
python tools/quiz_gui.py
```

#### 方式 C：命令行一键生成 + 导出服务器导入命令
```bash
# 本地规则离线解析
python tools/quiz_cli.py --pdf exam.pdf --title "数据结构" --slug ds --out ./dist

# 大模型 API 解析 + 生成并执行一键 SCP 导入已有服务器
python tools/quiz_cli.py \
  --pdf exam.pdf --title "数据结构" --slug ds --out ./dist \
  --mode llm --api-base https://api.deepseek.com/v1 --api-key sk-xxx --model deepseek-chat \
  --deploy-host root@your-server-ip --deploy-dir /opt/quiz/static --deploy-now
```

---

## 项目结构

```text
.
├── index.html          # 科目选择页 + 顶层全屏托管壳 + 科目 1 入口
├── net.html            # 科目 2 入口
├── os.html             # 科目 3 入口
├── app.js              # 科目 1 练习引擎
├── net-app.js          # 科目 2 练习引擎（支持分步折叠解析）
├── os-app.js           # 科目 3 练习引擎
├── styles.css          # 浅/深色磨砂玻璃与三端响应式样式
├── net-styles.css      # 科目 2 样式
├── os-styles.css       # 科目 3 样式
├── questions.js        # 科目 1 示例题库
├── net-questions.js    # 科目 2 示例题库
├── os-questions.js     # 科目 3 示例题库
├── tools/              # PDF 题库一键生成器（GUI + CLI + Win .bat）
│   ├── quiz_builder.py
│   ├── quiz_gui.py
│   ├── quiz_cli.py
│   ├── start_gui.bat
│   └── requirements.txt
├── .github/workflows/  # GitHub Actions 自动打包 Windows .exe
└── docs/screenshots/   # README 预览截图
```

## License

MIT
