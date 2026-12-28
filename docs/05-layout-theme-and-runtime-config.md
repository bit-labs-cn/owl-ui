# 独立布局与视觉规范

## 新增客户布局

用 `defineLayout` 声明布局，完整接口见 `ui/contracts/layout.ts`。宿主入口显式导入该布局。测试布局见 `tests/independent/`，仅用于验证登录和部门页，不作为生产样式来源。

1. 声明名称、根组件、外框和系统视图。每套布局自行提供默认登录页。项目替换登录入口时，通过[子系统路由](03-subsystem-contract.md#注册独立登录页)注册完整页面。
2. 用 `components` 把当前布局的实现注册为相同名称。缺少必需组件会报告布局名和组件名。业务页使用 `OwlButton`、`OwlAction`、`OwlSearchBar`、`OwlTableBar`、`OwlTable`、`OwlDialog`、`OwlDrawer`。基础表单继续使用 Element Plus。
3. 在根视图挂载一次 `OwlDialogHost`。它从 `useDialog()` 读取 dialogs，调用 confirm、cancel 或 close。弹窗和抽屉挂到 body，标题和底部操作区固定，正文滚动。遮罩与 Esc 不关闭。保留动作权限和表单校验。
4. 通过布局的 `appearance`、`icon`、`avatar`、`confirmation` 提供主题、图标、头像和确认交互。设置消息显示方式。所有 UI 实现随本布局引入，避免导入其他布局的文件。
5. 根据 [子系统契约](03-subsystem-contract.md) 放置扩展。侧栏、主题、页签和响应式行为中只对本布局有意义的代码放在布局内部。

## 默认布局的行业配色

项目在 `public/platform-config.json` 中指定 `Industry`，例如水务项目填 `"Industry": "water"`。未指定或无法识别时使用企业服务。保留行业键以便按项目分发，设置面板直接展示颜色名称。

| 行业键 | 行业 | 颜色 | 主色 |
| --- | --- | --- | --- |
| `enterprise` | 企业服务 | 晴空蓝 | `#409EFF` |
| `technology` | 信息科技 | 鸢尾紫 | `#885CF6` |
| `water` | 水利水务 | 湖水青 | `#06B1C3` |
| `healthcare` | 医疗健康 | 松叶绿 | `#19B77B` |
| `finance` | 金融服务 | 琥珀金 | `#DCA022` |
| `transport` | 交通物流 | 日落橙 | `#F57039` |
| `industrial` | 工业制造 | 石墨灰 | `#52637B` |

### 设置中的交互

按 [Element Plus 的设计原则](https://element-plus.org/zh-CN/guide/design) 统一选择、反馈与回退。使用 [主色、辅助色与中性色](https://element-plus.org/zh-CN/component/color) 分工，主色标记选择和主要操作，状态色保留成功、警告和危险的业务含义，背景、线条和正文以中性色为主。

- 打开右上角齿轮，在「主题颜色」悬停预览。点击或用方向键选择时才应用并保存，刷新后保留选择。
- 点击「自定义」，拖动取色或输入六位十六进制值，点击「应用」或按 Enter 生效。取消、按 Esc 或关闭抽屉会丢弃尚未提交的预览，Esc 不会关闭整个抽屉。
- 本次应用运行期间可撤销最近一次配色更改，包括恢复项目配色。撤销记录不跨刷新保存。
- 「恢复项目配色」只清除个人颜色偏好，不影响明暗模式和登录。「恢复默认设置并退出登录」需要额外确认。
- 页宽可选择自适应或 1280 至 1600 像素的自定义值。隐藏页签后，页签风格暂时不可选，原选择保留。

`layouts/default/state/industry.ts` 为预设和自选色生成按钮、文本、表头、背景与深色模式的配色。为保证文字对比度，按钮和文字可能比主色更深。项目明确设置的 `EpThemeColor` 优先用于项目默认的实色按钮。状态和存储键在 `state/industryPreference.ts` 管理，按项目和布局隔离。挂到 body 的弹层共享根节点变量，应用卸载时还原。对比度和撤销测试见 `tests/industry.test.mjs`。

## 默认布局的表单和操作

业务按钮用 `OwlButton` 的 `intent` 表达动作，`type="primary"` 用于当前主要操作，次要操作使用浅底，表格内使用 `link` 或 `OwlAction`。图标和颜色来自 `layouts/default/components/buttonIntents.ts`，动作类型在 `ui/contracts/button.ts` 中声明，不依赖按钮文字。已有 `icon` 属性或图标插槽时优先用调用方提供的图标，加载中只显示加载图标。纯图标按钮提供 aria-label。

| 用途 | intent 示例 | 颜色 |
| --- | --- | --- |
| 新增、编辑、查询 | add、edit、search | 当前主题色 |
| 分类、授权、分配 | categories、permissions、assign | 紫色 |
| 导入、下载、复制 | import、download、copy | 青绿色 |
| 保存、完成、启用 | save、finish、enable | 绿色 |
| 审核、重试、停用 | review、retry、disable | 琥珀色 |
| 删除、撤销、紧急救援 | delete、revoke、rescue | 红色 |
| 重置、取消、关闭 | reset、cancel、close | 中性灰 |

筛选栏的“搜索”和“重置”均使用带图标的浅底按钮。重置写作 `<OwlButton intent="reset" plain @click="resetForm(formRef)">重置</OwlButton>`，不加 `text` 或 `link`。

弹窗服务的默认底栏使用 cancel 和 confirm。自定义 footerButtons 可以直接指定 intent。按钮的权限校验、原生提交方式和点击处理仍由调用方提供。

独立布局要提供 `OwlAction`，参数见 `ui/contracts/layout.ts` 的 `OwlActionProps`。业务模块传入动作、可读的操作名和权限，布局负责选择图标、颜色、悬停和键盘焦点。删除等危险操作继续通过业务页的确认流程执行。专有的业务操作保留文字，避免猜测图标含义。

`styles/forms.scss` 管理弹窗、抽屉、表单间距与分栏。使用 `label-position="top"` 配合 `owl-field-grid`。字段数量较多时可以在宽对话框中使用 `owl-field-grid-wide`，跨行内容使用 `full-field`。对话框按可用宽度响应，校验消息保留行高，超出视口时只滚动正文。

服务式弹窗和声明式弹窗采用相同的标题、正文和底栏间距。每个弹窗独立切换全屏。默认弹窗居中，抽屉宽度受视口限制，正文是排版容器。表单短字段放入 `owl-field-grid`，长文本和联动说明使用 `full-field`。正文不超过 540 像素时改为单列。

导入弹窗使用 `owl-import-guide` 和 `owl-import-actions`。成员列表使用 `owl-member-list` 包裹 `owl-member-table` 和分页，详情摘要使用 `owl-detail-summary`。卡片内的页签切换可用 `owl-view-tabs`。

## 默认登录页

默认登录页的磨砂玻璃卡片位于桌面右侧，宽度不超过 680 像素的窗口使用单列居中布局。品牌图标和系统名称读取站点配置，账号登录、账号选择、租户选择与双因素验证共用同一位置和建筑背景。`styles/login.css` 引用本地背景图 `assets/login/atrium.webp`，定义卡片、输入控件及明暗主题。不支持背景模糊的浏览器使用接近不透明的底色，系统开启减少动效时跳过卡片入场动画。独立注册的 [`/login` 页面](03-subsystem-contract.md#注册独立登录页) 自行管理样式。

## 默认布局结构

默认布局的侧栏与顶栏是独立的半透明浮层，品牌区并入侧栏，当前菜单与页签用玻璃胶囊标识。桌面端通过 `--owl-shell-gap` 统一窗口边距和面板间距，侧栏折叠时顶栏与正文同步让出空间。内容卡片使用比导航更浅的阴影。窄屏侧栏覆盖正文并保留四周边距，切换页面后自动收起。开关窄屏菜单不会改变桌面折叠偏好。

模块选择器列出已授权模块，按菜单树解析目标路由。分组标题可独立展开或收起，页签跳转时自动展开目标分组。顶栏包含侧栏折叠按钮、工作页签、搜索、门户、扩展入口、租户和账号。窄屏使用竖向导航，业务页已有标题时不再重复显示路径标题。

通过 Ctrl K 或 ⌘ K 搜索菜单，方向键切换候选，Enter 打开。快捷键和按钮共用一个搜索弹窗，关闭按钮负责退出。Ctrl B 或 ⌘ B 切换侧栏，Alt T 切换明暗。弹窗内的校验信息随内容排版，正文单独滚动，提交操作应返回完整的 Promise，让按钮在请求期间防止重复提交。

`styles/index.scss` 为样式入口。`tokens.scss` 管理字号、间距、控件高度与表格密度，`theme.scss` 区分交互色与业务语义色，`navigation.scss` 管理导航，`pages.scss` 管理页面结构，`workspace.scss` 管理表格、浮层与动效。系统减少动效设置优先。

常规管理列表从 `@bit-labs.cn/owl-ui/ui` 引入 `DEFAULT_PAGE_SIZE` 作为初始分页大小。默认 20 条。树形部门表不强制分页，默认密度优先保证阅读间距。在「密度」中选择「紧凑」可让大屏容纳更多行。窄屏或使用系统放大时，在表格内部滚动。列工具栏通过 `#filters`、`#buttons`、`#title` 接收筛选、主要操作和页内切换。

导航、明暗、页签和页脚仍由 Layout、OverallStyle、DarkMode、HideTabs、HideFooter、KeepAlive 和 MultiTagsCache 等项目字段控制。布局名称参与偏好存储命名空间。会话凭证由认证模块维护。

## 交互动效

默认布局在共享层处理动效，业务页面沿用 `OwlButton` 与 `OwlAction` 即可。悬停时主操作轻微上移，图标根据动作转动或位移。点击回弹由 `components/buttonMotion.ts` 在捕获阶段触发，普通按钮持续 240ms，文字与小按钮持续 180ms。禁用或加载中的按钮不播放回弹，业务事件不等待动画。

桌面侧栏和顶部页签使用半透明玻璃胶囊标记选中项。样式由 `styles/navigation.scss` 提供，`shell/hooks/slideSelection.ts` 沿移动方向分别计算前缘与尾部的进度。前缘先拉长，尾部跟进，抵达时压缩回弹。时长随距离在 480 至 580ms 之间变化，长距离切换限制最大拉伸幅度。文字和点击区域保持原位。连续切换时从正在运动的胶囊位置及尺寸接续。初次进入、隐藏项或相同位置不执行滑动。侧栏分组用 220ms 展开或收起。默认路由离场 70ms、进场 240ms，业务路由指定的自定义转场仍优先。

系统开启“减少动态效果”时跳过按钮回弹和背景滑动，保留颜色与键盘焦点。测试见 `tests/motion.test.mjs`。

## 界面文案

标题说明当前对象，主操作用明确的动词。按钮、选中态和字段标签能表达的内容不再加段落说明。无数据时只说明当前结果。将可选规则放在相关控件旁按需展开，必要的权限范围、格式限制、安全风险和不可撤销后果在动作前可见。图标按钮提供可访问名称，状态用文字或符号配合颜色区分。

## 默认布局的列表层级

在 `OwlTableBar` 传入业务标题。带筛选区的列表在卡片外显示菜单路径、标题和可选的查询总数，description 用作标题的无障碍说明，主操作通过 `#actions` 或 `#buttons` 放在标题右侧。保留 `#title` 给卡片内的分类切换，`#filters` 放查询条件。仅需自定义卡内标题时省略 title 属性。`#aside` 在内容左侧放部门树等辅助导航。分栏在窄屏上下排列。

```vue
<OwlTableBar
  title="角色管理"
  description="配置角色权限和数据范围"
  :total="pagination.total"
  :loading="loading"
  :columns="columns"
  @refresh="onSearch"
>
  <template #filters>
    <OwlSearchBar class="search-form" @submit.prevent="onSearch">
      <OwlButton native-type="submit" :loading="loading">搜索</OwlButton>
    </OwlSearchBar>
  </template>
  <template #default="{ size, dynamicColumns }">
    <OwlTable height="100%" :columns="dynamicColumns" :data="dataList" :size="size" />
  </template>
</OwlTableBar>
```

选择列表统计时先判断数字能否帮助用户决定下一步。待审核、异常处理、执行进度等需要比较多个指标的场景使用 `#summary`。仅需知道查询规模的列表传入 `total`，在标题旁显示数量。树形配置、表单、工具页没有有意义的总数时不展示统计。数据为零时显示 0，缺权限或取数失败时不以 0 代替结果。

`#summary` 在标题与列表之间渲染统计卡，传入该插槽后标题旁不重复显示总数。`owl-stat` 与 `owl-stat-icon` 共用强调色，默认使用主题色，已启用用 success，待处理用 warning，类别用 category，已停用用 muted，失败用 danger。数字保留正文色，标签保留语义，窄容器下用色条代替图标。

总数来自服务端分页结果，不能用本页长度代替。跨页时，本地分项统计须明确标注“本页”。`#activeFilters` 在工具栏下方显示本次查询的条件，提交前的输入不参与展示。

列设置将已显示和已隐藏的列分组。点列名切换显示，拖动把手或聚焦后按上下键调整次序。固定列不参与排序，重置恢复初始配置。

表格与工具栏共享请求状态。选中多条记录时，在默认插槽的表格之前显示 `owl-batch-actions`。列配置使用 `className` 指定主名称 `owl-cell-title` 或辅助信息 `owl-cell-meta`。名称与账号、编码在同一列时，使用 `owl-entity` 容纳图标与 `owl-entity-text`，后者用 strong 和 small 分两行显示。宽松、标准、紧凑三档基准行高为 60、44、34 像素，实际内容允许撑高。

## 详情和仪表盘模板

多组详情使用 `el-descriptions` 搭配 `owl-detail` 和分组标题。保留默认水平方向，样式让同一个单元格内的标签与值上下排列，正文容器较窄时整行改为单列。长参数用 span 跨列。不要再设置独立的标签宽度或边框。

仪表盘用 `owl-page-heading` 包含左侧 `owl-page-intro` 和右侧操作区。标题下放 `owl-metrics`，每个 `owl-metric` 依次显示名称、离线图标、主值和辅助说明。根据宽度自动排成六、三、二或一列。图标在布局的 `components/ReIcon/src/offlineIcon.ts` 注册，业务页按图标名称使用。
