# 教学偏好与维护说明

- 请求：`/teach 学习三角形有关的定理，先整理查找出来小学生要学习使用到的三角形相关的定理做成列表，然后对每个定理做详细的教学，教学页面需要有一个简单的视频`。按项目记忆一次完成七课、七份纸笔版和定理清单速查卡，使用默认三年级画像，不假定已掌握任何一课。
- 清单来源：先由调研核对课标（2022 年版，按印刷页码）、人教版四下与五上、沪教版新版三上与五上电子教材，再定出七条规律（见 `unit.md` 的定理清单）。“定理”是用户的说法；小学课本多叫特性、性质、规律或公式，速查卡开头写明。外角、全等、勾股定理列为“初中再学”，不开课。
- 年级：整个单元相对三年级是适度超前。上海新版三上已学按角分类；三边关系、内角和在课标第三学段；面积在五上；稳定性、等腰底角、等边 60°、多边形内角和在课标里是初中定理，人教四下以实验和测量引入。各课只要求操作、测量和说明道理，不要求证明。

## 共享组件

- 样式：`assets/course.css` 导入多位数乘法单元的 `course.css`（其又导入括号单元、幂单元样式和视频播放器样式），再加紫色主题、几何图形配色、实验台布局和打印规则。图形里颜色不是唯一线索：相等的边画同样数量的短线（`.tick`），三个角分别画一、二、三条弧（`.arc.angle-1/2/3`），直角画小方框（`.right-mark`），高用虚线（`.height-line`）。
- 脚本顺序（都用 `defer`）：`../../powers-and-scientific-notation/assets/lesson.js` → `../assets/triangle-lab.js` → 本课的 `../assets/<名字>-lab.js` → `../../multi-digit-multiplication/assets/cartoon-video.js`。纸笔版只加载 `lesson.js`（打印按钮），图形用静态 SVG，不依赖脚本。
- `assets/triangle-lab.js` 提供 `window.KnowtrailTriangle`（SVG 绘制、角度计算、`roundToTotal` 把三个角凑整成和为 180、角弧、等边短线、直角符号、`markGoal` / `enableCompletion` / `setReadout`）和视频道具 `window.KnowtrailVideoCast`：`stick`（`data-label` 为厘米数，每厘米 36 px，颜色取外层 CSS `color`）、`protractor`、`scissors`。
- 实验台契约（每课一个 `assets/<名字>-lab.js`，只依赖 `KnowtrailTriangle`）：根元素带 `data-checkpoint` / `data-checkpoint-id`；内含 `<ul class="lab-goals">` 和 `li[data-goal]`，全部完成后启用初始 `disabled` 的 `[data-complete-checkpoint]` 按钮；读数写在 `[data-lab-feedback]`（`aria-live`）；SVG 设 `role="img"` 并随状态更新 `aria-label`；只用按钮、滑杆和步进器，不靠拖拽；尊重减少动画设置。
- 各课实验台（共享契约之外的标记）：
  - `assets/frame-lab.js` `[data-frame-lab]`（第 1 课）：`svg[data-frame-svg]`；按钮 `[data-frame-push="triangle|quad"]`、`[data-frame-brace]`（切换，`aria-pressed`）、`[data-frame-reset]`；目标 `push-triangle`、`push-quad`、`push-braced`。三角形三边 8/6/7 厘米，长方形 8 × 6 厘米，斜杆 10 厘米；推时最多歪 30°，四边长度不变；加斜杆时先自动扶正。
  - `assets/stick-lab.js` `[data-stick-lab]`（第 2 课）：可选 `data-start="4,5,6"`；每根小棒 `[data-stick-dec]`、`output[data-stick-value]`、`[data-stick-inc]`（1–12 厘米）；`[data-stick-try]` 围一围；`tbody[data-stick-log]` 记录最近 6 次；目标 `can`、`equal`、`less`。最长的作底边，能围成时按每厘米 26 px 画出。
  - `assets/angle-lab.js` + `angle-lab.css`（第 3、4 课）：`[data-angle-lab]` 有 `svg[data-angle-svg]`、`button[data-angle-shape="acute|right|obtuse"]`、`input[data-angle-apex]`（60–540，步长 10，170 与 430 为直角）、`output[data-angle-kind]`、`button[data-angle-tear]`、`button[data-angle-reset]`、`[data-angle-readout]`，目标 `acute`、`right`、`obtuse`（该类三角形拼成平角后打勾），度数用 `roundToTotal` 凑整；`[data-fold-lab]` 有 `svg[data-fold-svg]`、`input[data-fold-apex]`（顶角 20°–160°，步长 10°）、`output[data-fold-apex-label]`、`button[data-fold-toggle]`（`aria-pressed`）、`[data-fold-readout]`，目标 `fold`、`equilateral`、`right-45`。
  - `assets/area-lab.js` `[data-area-lab]`（第 5、6 课）：`data-mode="double"`（拼平行四边形、剪拼成长方形，目标 `double`、`cut`、`sizes`）或 `"slide"`（顶点在平行线上滑，目标 `positions`、`outside`、`change-height`）；`svg[data-area-svg]` 一格 1 厘米；滑杆 `input[data-area-input="base|height|apex"]` 配 `output[data-area-output]`，`apex` 是垂足离底左端的厘米数（double 取 0…底，slide 取 −3…底 + 3，页面上写成“在底的左端外面 2 厘米”）；按钮 `[data-area-action="double|cut"]`。底 × 高为奇数时读数写“12.5（12 个半）平方厘米”，计分题不出现。
  - `assets/polygon-lab.js` `[data-polygon-lab]`（第 7 课）：`svg[data-polygon-svg]`、`output[data-polygon-sides]`；按钮 `[data-polygon-fewer]` / `[data-polygon-more]`（3–8 边）、`[data-polygon-cut]`（从顶点 A 多画一条对角线）、`[data-polygon-reset]`、可选 `[data-polygon-centre]`（从中间一点分成 n 个三角形再减 360°）；目标 `quad`、`five-six`、`seven-eight`。顶点按角度顺序放在椭圆上，保证是凸多边形。
- 句中下拉框用 `select.blank`（`course.css`）；也可以让下拉框单独成行，用基础样式的整行宽度。
- 视频：沿用多位数乘法单元的页面内动画组件，向导是内置角色松鼠果果（`data-character="squirrel"`，动作 `wave / point / think / surprised / cheer`）。时间线唯一来源是 `[data-video-shots] > li`；每课 10–14 幕、总长 90–125 秒、3–5 个章节、恰好一次暂停预测题（`data-prompt`）。舞台 id 和渐变 id 用课号前缀（`t1-stage`、`t1-sky`）避免冲突；带 `data-from` 的层不加 `transform` 属性，位置写在子元素上。进度条 `max` 和时间标签与总时长一致。成品七段视频 11–13 幕、1:46–2:02，名称见 `unit.md` 学习路径表。朗读默认开启（组件按实际状态同步按钮，设备没有离线中文语音时显示“关”并禁用）。

## 题目与数字

- 选择题选项字数相同（尽量字符数也相同），正确答案位置在同一课内轮换，不靠格式或顺序暗示；错误选项的 `data-hint` 先帮助定位，正确选项的 `data-success` 说明理由。
- 填空用 `input[data-correct]`，“能 / 不能”“相等 / 不相等”之类用 `select[data-correct]`（`lesson.js` 已支持），三年级孩子不用打汉字。度数的“°”写在输入框外。
- 只用整厘米、整度数、整数平方厘米。三边关系的每个例子三种两两相加都核对过；每组三角形的三个角相加正好 180；等腰三角形底角是整数；面积题底 × 高为偶数。所有数字独立复算。
- 每课独立检查 4 题（网页与纸笔 C 区题目不同）；第 1–5 课 C 区共 20 题，单元主线门槛 18 题。

## 进度与隐私

- 进度键：`knowtrail:triangle-0001:v1:progress`，其余课类推；纸笔版 `triangle-print-1` 等，速查卡 `triangle-reference`。只记录活动完成标记，不保存姓名、原始作答或时间。改变检查题或判定含义时递增 HTML 的 `data-lesson-version`。
- 每份打印材料为学习页（含视频分镜）、练习页、独立检查页（C 区）、答案页，A4 黑白；不设姓名栏。
- 安全：剪纸条、剪纸片由成人剪或改为撕；不用美工刀、图钉；吸管框架用毛线或扭扭棒穿。
- 课程预先编写不表示学习完成；收到真实学习证据后再创建 `learning-records/`。

## 本次验证（2026-10-18）

- 制作方式：定理清单、单元文档和共享组件先完成，再由四个并行代理分别编写第 1–2、3–4、5–6、7 课，最后统一复核；各课的数字、选项和画面均由协调者再次核对。
- `python3 tools/build_site.py`：52 个页面、910 条 HTML/CSS 链接全部有效。
- Chrome 无头实测（DevTools 协议脚本，只存在临时目录）：7 课、7 份纸笔版和速查卡在 375px 与 1100px 宽下无控制台报错、无外部请求、无横向溢出；视频幕数、总时长、时间标签和进度条一致，每课恰好一次暂停预测题，答对才可继续；实验台目标完成后才启用完成按钮；表单按 `data-correct` 提交显示成功，答错标出；七段视频逐幕联系表目视检查。
- 朗读：用模拟的本机中文语音验证默认开启、播放时朗读、点按钮可关可开；无语音时按钮显示“关”并禁用。
- 静态审计：选择题选项等长，同课正确位置轮换；进度键不重复；脚本顺序一致；纸笔版各 4 页。
- A4 渲染：七份纸笔版各 4 页、速查卡 2 页，已用 PDF 目视检查。
- 数字复算：三边关系每例三种两两相加、每组三个角和为 180、等腰三角形底角为整数、面积题为整数，均已独立复算。
- 未能执行：真实设备上的离线中文语音朗读效果；智慧教育平台同步课的实际播放（需要登录）。
