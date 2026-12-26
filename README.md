# Quiz Studio

一个零依赖、纯静态的多科目刷题与背题前端框架（HTML + CSS + Vanilla JS），内置精简示例题库，双击打开或直接部署到 GitHub Pages 即可运行。

## 核心特性

- **三端自适应排版**：自动识别并在首页随时切换「手机 / Pad / 电脑」三套布局，支持浅色 / 深色主题无缝切换。
- **刷题 / 背题双模式**：
  - 刷题模式：即时判题、自动收录错题本、支持乱序出题、错题重做与本地进度续做。
  - 背题模式：在配置弹窗或练习页顶部一键开启，直接高亮/展示全部题型答案与解析，不计入错题与统计。
- **顶层全屏壳（Persistent Fullscreen）**：通过同源全屏容器托管多科目页面并代理全屏控制，切换科目与返回科目页全程不退出浏览器全屏。
- **Pad / 触屏防闪烁与流畅交互**：
  - 答题与弹窗开关切换均采用原地 DOM Patch（`patchChoiceCardInPlace` / `patchAsideInPlace` / `patchSetupOverlayInPlace`），避免整块重绘与动画重播。
  - 在触屏与平板浏览器自动降级昂贵的 SVG 边缘折射与嵌套 `backdrop-filter`，杜绝 GPU 合成器闪烁与卡顿。
- **多题型支持**：内置单选、判断、名词解释、简答、分步解析计算题、代码填空（程序补全）与编程自评题。
- **细节体验**：完整键盘快捷键支持（`1-4` / `A-D` / `←` `→`）、答题卡筛选跳转、以及底部署名点击触发的 Canvas 烟花彩蛋。

## 快速开始

无需构建工具，任选一种方式即可运行：

```bash
# 方式 1：使用任意静态服务器
npx serve .

# 方式 2：使用 Python 内置服务器
python3 -m http.server 8080
```

浏览器访问 `http://localhost:8080/` 即可体验。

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
└── os-questions.js     # 科目 3 示例题库
```

## 自定义题库格式

每个题库文件只需向 `window.QUIZ_DATA` 赋值：

```js
window.QUIZ_DATA = {
  meta: { title: '科目名称', subtitle: '副标题' },
  types: [
    { key: 'choice', name: '单项选择题', short: '单选', desc: '题型说明' }
  ],
  questions: [
    {
      id: 'c1',
      type: 'choice',
      number: 1,
      stem: '题干支持反引号行内代码，如 `s[1:4]`。',
      options: ['选项 A', '选项 B', '选项 C', '选项 D'],
      answer: 0
    }
  ]
};
```

## License

MIT
