'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { createTranslator } = require('./renderer_i18n.js');

const dict = JSON.parse(fs.readFileSync(path.join(__dirname, 'dict_zh_cn.json'), 'utf8'));
const { translateString } = createTranslator(dict);

assert.strictEqual(translateString('Settings', false), '设置');
assert.strictEqual(translateString('Browser', false), '浏览器');
assert.strictEqual(translateString('Appearance', false), '外观');
assert.strictEqual(translateString('Search Hosts\u2026', true), '搜索主机...');
assert.strictEqual(translateString('97% left', false), '剩余 97%');
assert.strictEqual(translateString('Resets in 6d 20h', false), '距重置还有 6 天 20 小时');
assert.strictEqual(translateString('Welcome back, 小明. Where should we pick up?', false), '欢迎回来，小明。我们从哪里继续？');
assert.strictEqual(translateString('Using browser · Thinking...', false), '正在使用浏览器 · 思考中...');
assert.strictEqual(translateString('8 browser steps', false), '8 个浏览器步骤');
assert.strictEqual(translateString('Gemini 4 Carbon now available!', false), 'Gemini 4 Carbon 现已上线！');
assert.strictEqual(translateString('Gemini 4 Argon now available!', false), 'Gemini 4 Argon 现已上线！');
assert.strictEqual(
  translateString('Both Carbon and Argon are now included as part of the entire Gemini entitlement, so you can use them for much longer.', false),
  'Carbon 与 Argon 现已纳入完整的 Gemini 权益中，因此你可以更长时间地使用它们。'
);
assert.strictEqual(
  translateString('Choose whether to be notified when the agent needs your attention or completes a task.', false),
  '选择在智能体需要你处理或完成任务时是否发送通知。'
);
assert.strictEqual(translateString('Introducing Gemini 4 Neon', false), '全新推出 Gemini 4 Neon');
assert.strictEqual(translateString('Introducing Gemini 4 Carbon', false), '全新推出 Gemini 4 Carbon');
assert.strictEqual(
  translateString('Our best balance of intelligence, cost, and latency. Get building today with Neon.', false),
  '在智能、成本与延迟之间实现最佳平衡。立即使用 Neon 开启构建。'
);
assert.strictEqual(translateString('Fix with Agent', false), '使用智能体修复');
assert.strictEqual(translateString('Interrupt Agent', false), '中断智能体');
assert.strictEqual(translateString('Clone from This Computer', false), '从本机电脑克隆');
assert.strictEqual(translateString('Open in Remote', false), '在远程打开');
assert.strictEqual(translateString('· Open in Remote', false), '· 在远程打开');
assert.strictEqual(translateString('keinx/AntigravityZH · Open in Remote', false), 'keinx/AntigravityZH · 在远程打开');
assert.strictEqual(translateString('Environment', false), '环境');
assert.strictEqual(translateString('Repo', false), '仓库');
assert.strictEqual(translateString('This chat is archived.', false), '此对话已归档。');
assert.strictEqual(translateString('1 pinned conversation', false), '1 个置顶对话');
assert.strictEqual(translateString('3 pinned conversations', false), '3 个置顶对话');
assert.strictEqual(translateString('Delete Permanently', false), '永久删除');
assert.strictEqual(dict.menus['Rename'], '重命名');
assert.strictEqual(dict.menus['Pin'], '置顶');
assert.strictEqual(dict.menus['Unpin'], '取消置顶');
assert.strictEqual(dict.menus['Mark Unread'], '标为未读');
assert.strictEqual(dict.menus['Conversation Name'], '对话名称');
assert.strictEqual(dict.menus['Conversation ID'], '对话 ID');
assert.strictEqual(dict.menus['Project Name'], '项目名称');
assert.strictEqual(dict.menus['Split'], '拆分视图');
assert.strictEqual(dict.menus['Split Right'], '向右拆分');
assert.strictEqual(dict.menus['Split Down'], '向下拆分');
assert.strictEqual(dict.menus['Replace with New'], '替换为新对话');
assert.strictEqual(dict.menus['Stop'], '停止');
assert.strictEqual(dict.menus['Archive'], '归档');
assert.strictEqual(dict.menus['Delete'], '删除');
assert.strictEqual(dict.menus['Restore'], '恢复');
assert.strictEqual(dict.menus['Delete Permanently'], '永久删除');
assert.strictEqual(dict.menus['Copy Project Name'], '复制项目名称');
assert.strictEqual(dict.menus['Project Settings'], '项目设置');
assert.strictEqual(dict.menus['Show in File Explorer'], '在文件资源管理器中显示');
assert.strictEqual(dict.menus['Delete Project'], '删除项目');
assert.strictEqual(dict.menus['Copy Image'], '复制图片');
assert.strictEqual(dict.menus['Save Image'], '保存图片');
assert.strictEqual(dict.menus['Copy Message'], '复制消息');
assert.strictEqual(dict.menus['Undo to Here'], '撤销至此处');
assert.strictEqual(dict.menus['just now'], '刚刚');
assert.strictEqual(dict.menus['Keep Open'], '保持打开');
assert.strictEqual(dict.menus['Pin Tab'], '固定标签页');
assert.strictEqual(dict.menus['Unpin Tab'], '取消固定标签页');
assert.strictEqual(dict.menus['Back'], '后退');
assert.strictEqual(dict.menus['Forward'], '前进');
assert.strictEqual(dict.menus['Open in External Browser'], '在外部浏览器中打开');
assert.strictEqual(dict.menus['Open Link in New Tab'], '在新标签页中打开链接');
assert.strictEqual(dict.menus['Open Link in External Browser'], '在外部浏览器中打开链接');
assert.strictEqual(dict.menus['Comment'], '批注');
assert.strictEqual(dict.menus['Quote'], '引用');
assert.strictEqual(dict.menus['Copy File Path'], '复制文件路径');
assert.strictEqual(dict.menus['Copy File Name'], '复制文件名');
assert.strictEqual(dict.menus['Add to Chat'], '添加到对话');
assert.strictEqual(translateString('New Side Question', false), '新建侧边提问');
assert.strictEqual(translateString('Expand Diffs', false), '展开差异');
assert.strictEqual(translateString('Copy Content', false), '复制内容');
assert.strictEqual(translateString('Download File', false), '下载文件');
assert.strictEqual(translateString('View Diff', false), '查看差异');
assert.strictEqual(translateString('Ask anything', true), '输入任何问题或指令');
assert.strictEqual(translateString('6 Attached', false), '已附加 6 项');
assert.strictEqual(translateString('(7 image attachments)', false), '（7 张图片附件）');
assert.strictEqual(translateString('这些也需要汉化一下 (7 image attachments)', false), '这些也需要汉化一下（7 张图片附件）');
assert.strictEqual(translateString('Commit', false), '提交');
assert.strictEqual(translateString('Stage and commit all changes', true), '暂存并提交所有更改');
assert.strictEqual(translateString('Amend', false), '修订上次提交');
assert.strictEqual(translateString('Push', false), '推送');
assert.strictEqual(translateString('No commits to push', false), '没有可推送的提交');
assert.strictEqual(translateString('Uncommitted', false), '未提交');
assert.strictEqual(translateString('Staged index changes and working tree changes', false), '暂存区与工作区的更改');
assert.strictEqual(translateString('Branch', false), '分支');
assert.strictEqual(translateString('All changes since origin/main', false), '自 origin/main 以来的所有更改');
assert.strictEqual(translateString('Files modified by the agent in this conversation', false), '智能体在当前对话中修改的文件');
assert.strictEqual(translateString('Staged Changes', false), '暂存的更改');
assert.strictEqual(translateString('No file changes', false), '没有文件更改');
assert.strictEqual(translateString('Changes', false), '更改');
assert.strictEqual(translateString('Copy as Markdown', false), '复制为 Markdown');
assert.strictEqual(translateString('Maximize Width', false), '最大化宽度');
assert.strictEqual(translateString('Minimize Width', false), '还原宽度');
assert.strictEqual(translateString('Table options', true), '表格选项');
assert.strictEqual(translateString('Copy code', true), '复制代码');
assert.strictEqual(translateString('Remove from Split', true), '移出拆分视图');
assert.strictEqual(translateString('Conversation History', false), '对话历史');
assert.strictEqual(translateString('Baseline model quota reached', false), '基础模型配额已达上限');
assert.strictEqual(
  translateString("Your plan's baseline quota will refresh on 2026/12/4 20:23:28. To continue using this model now, enable AI Credit overages.", false),
  '你的方案基础配额将于 2026/12/4 20:23:28 重置。如需立即继续使用此模型，请启用 AI 超额抵扣。'
);
assert.strictEqual(translateString('See Plans', false), '查看方案');
assert.strictEqual(translateString('Enable Overages', false), '启用超额抵扣');
assert.strictEqual(
  translateString('You have hit your weekly limit, it refreshes in 5 days, 18 hours. If on a supported paid plan, you can use AI credits in the interim or upgrade to a higher tier.', false),
  '你已达到每周配额上限，将在 5 天 18 小时后重置。如使用受支持的付费方案，你可在此期间使用 AI 额度，或升级至更高等级套餐。'
);
assert.strictEqual(
  translateString('You have hit your weekly limit, the 5-hour limit does not currently apply. Your weekly limit will fully refresh in 5 days, 18 hours.', false),
  '你已达到每周配额上限，当前不适用 5 小时配额限制。你的每周配额将在 5 天 18 小时后完全重置。'
);
assert.strictEqual(translateString('Loading Remote Control QR code...', false), '正在加载远程控制二维码...');
assert.strictEqual(translateString('Open in Remote Control', false), '在远程控制中打开');
assert.strictEqual(
  translateString('Continue your work from another device with Remote Control. Scan the QR code or open the link below.', false),
  '使用远程控制从其他设备继续你的工作。扫描二维码或打开下方链接。'
);
assert.strictEqual(translateString('Enter Sends immediately', false), 'Enter：立即发送');
assert.strictEqual(translateString('Alt+Enter Queues after the turn', false), 'Alt+Enter：当前轮次后排队发送');
assert.strictEqual(translateString('Describe the bug you encountered...', true), '描述你遇到的缺陷...');
assert.strictEqual(translateString('Please list the steps to reproduce the issue', true), '请列出复现该问题的步骤');
assert.strictEqual(translateString('Full View', false), '完整视图');
assert.strictEqual(translateString('Show 25 more subagents', false), '显示另外 25 个子智能体');
assert.strictEqual(translateString('Show 1 more subagent', false), '显示另外 1 个子智能体');
assert.strictEqual(translateString('Message from Parent Agent', false), '来自父智能体的消息');
assert.strictEqual(translateString('Open Subagent:', false), '打开子智能体：');
assert.strictEqual(translateString('Open Subagent: Codebase Researcher', false), '打开子智能体：Codebase Researcher');
assert.strictEqual(translateString('Open Subagent: 代码库调研', false), '打开子智能体：代码库调研');
assert.strictEqual(translateString('Message subagent, @ to mention, / for actions', true), '向子智能体发送消息，@ 提及上下文，/ 调用指令');
assert.strictEqual(translateString('Message subagent, @ to mention, / for actions', false), '向子智能体发送消息，@ 提及上下文，/ 调用指令');
assert.strictEqual(translateString('research', false), '研究');
assert.strictEqual(translateString('(research)', false), '（研究）');
assert.strictEqual(translateString('Codebase Researcher (research)', false), 'Codebase Researcher（研究）');
assert.strictEqual(translateString('代码库调研 (research)', false), '代码库调研（研究）');
assert.strictEqual(translateString('self', false), '自身');
assert.strictEqual(translateString('(self)', false), '（自身）');
assert.strictEqual(translateString('Task Runner (self)', false), 'Task Runner（自身）');
assert.strictEqual(translateString('browser', false), '浏览器');
assert.strictEqual(translateString('(browser)', false), '（浏览器）');
assert.strictEqual(translateString('image-generator', false), '图像生成');
assert.strictEqual(translateString('(image-generator)', false), '（图像生成）');
assert.strictEqual(
  translateString('Ask a quick question without interrupting the main conversation.', false),
  '发起快速提问，不打断当前主对话。'
);
assert.strictEqual(
  translateString('Ask a quick question without interrupting the main conversation.', true),
  '发起快速提问，不打断当前主对话。'
);
assert.strictEqual(translateString('From settings', false), '来自设置');
assert.strictEqual(translateString('Hide Seasonal Touches', false), '隐藏节日装饰');
assert.strictEqual(translateString('Hide snow', false), '隐藏飘雪');
assert.strictEqual(translateString('Seasonal touches', false), '节日装饰');
assert.strictEqual(translateString('Small holiday details through Jan 1', false), '持续至 1 月 1 日的节日小装饰');
assert.strictEqual(translateString('Use Fola', false), '使用 Fola');
assert.strictEqual(translateString('Use Zephyr', false), '使用 Zephyr');
assert.strictEqual(translateString('Context and quota indicator', false), '上下文与配额指示器');
assert.strictEqual(
  translateString('Show how full the context window is next to the send button. Click it for a breakdown and to see your model quota.', false),
  '在发送按钮旁显示上下文窗口的占用情况。点击可查看明细与模型配额。'
);
assert.strictEqual(translateString('Model Quota', false), '模型配额');
assert.strictEqual(
  translateString('Within each group, models share a weekly limit and a 5-hour limit. Quota is consumed proportionally to the cost of the tokens. Thus, limits will last longer with shorter tasks or using more cost-effective models. The 5-hour limit smooths out aggregate demand to fairly distribute global capacity across all users, while your weekly limit is tied directly to your individual tier.', false),
  '同一分组内的模型共享每周限额与 5 小时限额。配额按 Token 成本比例消耗，因此执行较短的任务或使用更具性价比的模型可让限额更耐用。5 小时限额用于平抑整体需求波动，以公平分配面向所有用户的全球算力容量；而每周限额则直接与你的个人套餐等级挂钩。'
);
assert.strictEqual(translateString('Hide name and email', false), '隐藏姓名和邮箱');
assert.strictEqual(
  translateString('Hide your name, email, and profile photo from the greeting, settings, and feedback screens.', false),
  '在欢迎页、设置页和反馈页面中隐藏你的姓名、邮箱和头像。'
);
assert.strictEqual(translateString('Updated 12:23', false), '更新于 12:23');
assert.strictEqual(translateString('Updated 12月3日, 11:31', false), '更新于 12月3日, 11:31');
assert.strictEqual(translateString('Customize Sidebar', false), '自定义侧边栏');
assert.strictEqual(translateString('Filters', false), '筛选');
assert.strictEqual(translateString('Subtitle', false), '副标题');
assert.strictEqual(translateString('Last Activity', false), '最近活动');
assert.strictEqual(translateString('Any time', false), '不限时间');
assert.strictEqual(translateString('Show Automations', false), '显示自动化任务');
assert.strictEqual(translateString('Show Plugins', false), '显示插件');
assert.strictEqual(translateString('7 days', false), '7 天');
assert.strictEqual(translateString('14 days', false), '14 天');
assert.strictEqual(translateString('21 days', false), '21 天');
assert.strictEqual(translateString('Project + Worktree', false), '项目 + Worktree');
assert.strictEqual(
  translateString('Automatically pin conversations when you send a message. Unpin as needed to keep your Pinned list focused.', false),
  '发送消息时自动置顶对话。需要时可随时取消置顶，保持置顶列表精简聚焦。'
);
assert.strictEqual(translateString('Context Window', false), '上下文窗口');
assert.strictEqual(translateString('47% used', false), '已使用 47%');
assert.strictEqual(translateString('240.6K of 512K tokens', false), '240.6K / 512K Token');
assert.strictEqual(translateString('Instructions and tools', false), '指令与工具');
assert.strictEqual(translateString('Free', false), '剩余');
assert.strictEqual(translateString('Needs Input', false), '需要输入');
assert.strictEqual(translateString('Action required', false), '需要操作');
assert.strictEqual(translateString('No', false), '否');
assert.strictEqual(translateString("' in this conversation", false), "'（仅当前对话）");
assert.strictEqual(translateString('in this conversation', false), '（仅当前对话）');
assert.strictEqual(translateString('Allow stage all changes?', false), '允许 stage all changes？');
assert.strictEqual(translateString('Allow 暂存更改?', false), '允许 暂存更改？');
assert.strictEqual(translateString('Raw', false), '源码');
assert.strictEqual(translateString('API Keys', false), 'API 密钥');
assert.strictEqual(translateString('Gemini API Key', false), 'Gemini API 密钥');
assert.strictEqual(translateString('Enter API key', true), '输入 API 密钥');
assert.strictEqual(translateString('your Google AI Studio key', false), '你的 Google AI Studio 密钥');
assert.strictEqual(
  translateString(' to use Gemini models at API pricing for chats on this computer.', false),
  ' 以在本机对话中按 API 计费使用 Gemini 模型。'
);
assert.strictEqual(translateString('Same conversation each run', false), '每次运行复用同一对话');
assert.strictEqual(translateString('New conversation each run', false), '每次运行新建对话');
assert.strictEqual(translateString('Zoom', false), '缩放');
assert.strictEqual(dict.menus['Zoom'], '缩放');
assert.strictEqual(translateString('Search Settings', false), '搜索设置');
assert.strictEqual(translateString('Type to search settings', true), '输入关键词搜索设置');
assert.strictEqual(translateString('Fork', false), '派生对话');
assert.strictEqual(translateString('Fork in Current Folder', false), '在当前文件夹中派生');
assert.strictEqual(translateString('Fork in New Git Worktree', false), '在新的 Git Worktree 中派生');
assert.strictEqual(translateString('No changes to review', false), '暂无需要审查的更改');
assert.strictEqual(
  translateString("Connect an account so the agent can run automations while you're offline.", false),
  '关联账号后，智能体即可在你离线时自动运行定时任务。'
);
assert.strictEqual(translateString('Set up or change a remote automation in chat', false), '在对话中创建或修改远程自动化任务');
assert.strictEqual(
  translateString('Describe what should run and when — the agent will ask any follow-up questions and configure the schedule for you.', false),
  '描述需要执行的任务与运行时间——智能体会自动追问细节并为你配置计划任务。'
);
assert.strictEqual(translateString('Set up in chat', false), '在对话中配置');
assert.strictEqual(translateString('3 tools disabled', false), '已禁用 3 个工具');
assert.strictEqual(translateString('1 tool disabled', false), '已禁用 1 个工具');
assert.strictEqual(translateString('Category', false), '分类');
assert.strictEqual(translateString('Google Workspace', false), 'Google 办公套件');
assert.strictEqual(translateString('Most relevant first', false), '按相关性优先');
assert.strictEqual(
  translateString('Run commands in sandbox; ask before sensitive operations.', false),
  '在沙盒中运行命令；执行敏感操作前请求确认。'
);
assert.strictEqual(translateString('hide snow', false), '隐藏飘雪');
assert.strictEqual(
  translateString('Configure global network secrets and environment variables for your remote environments.', false),
  '为你的远程环境配置全局网络密钥和环境变量。'
);
assert.strictEqual(translateString('Network secrets', false), '网络密钥');
assert.strictEqual(translateString('+ Add secret', false), '+ 添加密钥');
assert.strictEqual(
  translateString('Never exposed inside your environment. Injected by the proxy only on requests to allowed hosts.', false),
  '绝不会暴露在环境内部，仅在向允许的主机发起请求时由代理自动注入。'
);
assert.strictEqual(translateString('No global network secrets saved yet.', false), '尚未保存任何全局网络密钥。');
assert.strictEqual(translateString('Environment variables', false), '环境变量');
assert.strictEqual(translateString('+ Add variable', false), '+ 添加变量');
assert.strictEqual(
  translateString('Available directly inside your environment. Code running in the environment can read these values.', false),
  '在环境内部直接可用，环境中运行的代码可以读取这些值。'
);
assert.strictEqual(translateString('No global environment variables saved yet.', false), '尚未保存任何全局环境变量。');
assert.strictEqual(translateString('No settings match “环境”', false), '未找到匹配「环境」的设置');
assert.strictEqual(translateString('No settings match "proxy"', false), '未找到匹配「proxy」的设置');
assert.strictEqual(translateString('Configure Daloopa', false), '配置 Daloopa');
assert.strictEqual(
  translateString('Enter the required configuration values to install this MCP server.', false),
  '请输入所需的配置项以安装此 MCP 服务。'
);
assert.strictEqual(translateString('Daloopa API Key', false), 'Daloopa API 密钥');
assert.strictEqual(translateString('Daloopa API Key', true), 'Daloopa API 密钥');
assert.strictEqual(
  translateString('Your Daloopa API Key. Generate one from your Daloopa account settings.', false),
  '你的 Daloopa API 密钥。请在你的 Daloopa 账号设置中生成。'
);
assert.strictEqual(translateString('Add Network Secret', false), '添加网络密钥');
assert.strictEqual(translateString('Paste a single KEY=VALUE line or fill fields below', false), '粘贴单行 KEY=VALUE 或填写下方字段');
assert.strictEqual(translateString('Paste .env', false), '粘贴 .env');
assert.strictEqual(translateString('Parse .env', false), '解析 .env');
assert.strictEqual(translateString('No KEY=VALUE entries found in .env text.', false), '在 .env 文本中未找到任何 KEY=VALUE 条目。');
assert.strictEqual(translateString('Custom Header', false), '自定义请求头');
assert.strictEqual(translateString('Query', false), '查询参数');
assert.strictEqual(translateString('Save Secret', false), '保存密钥');
assert.strictEqual(translateString('Add Environment Variable', false), '添加环境变量');
assert.strictEqual(translateString('Enter value (hidden after saving; multiline supported)', true), '输入值（保存后隐藏；支持多行）');
assert.strictEqual(translateString('Save Variable', false), '保存变量');
assert.strictEqual(translateString('Name is required.', false), '请填写名称。');
assert.strictEqual(translateString('Key is required.', false), '请填写键名。');
assert.strictEqual(
  translateString('Key can only use letters, numbers, and underscores, and cannot start with a number or $.', false),
  '键名只能包含字母、数字和下划线，且不能以数字或 $ 开头。'
);
assert.strictEqual(translateString('Value is required.', false), '请填写值。');
assert.strictEqual(translateString('At least one allowed host is required.', false), '至少需要填写一个允许的主机。');
assert.strictEqual(translateString('Saving...', false), '正在保存...');
assert.strictEqual(translateString('Env var', false), '环境变量');
assert.strictEqual(translateString('Replace', false), '替换');
assert.strictEqual(translateString('Replace environment variable: fgdgdf', false), '替换环境变量：fgdgdf');
assert.strictEqual(translateString('New value', false), '新值');
assert.strictEqual(translateString('Replace Variable', false), '替换变量');
assert.strictEqual(translateString('Delete Environment Variable', false), '删除环境变量');
assert.strictEqual(translateString('? Deleted environment variables cannot be recovered.', false), '？已删除的环境变量无法恢复。');
assert.strictEqual(translateString('Placeholder env var is required.', false), '请填写占位环境变量。');
assert.strictEqual(translateString('Header name', false), '请求头名称');
assert.strictEqual(translateString('Username (optional)', false), '用户名（可选）');
assert.strictEqual(translateString('Cookie name', false), 'Cookie 名称');
assert.strictEqual(translateString('Query param', false), '查询参数名');
assert.strictEqual(
  translateString('Cloudproxy: save remote user credential: invalid argument: INVALID_ARGUMENT (code 400): Request contains an invalid argument. (error ID: 3535f91e8813413480d15a4e3a446cff)', false),
  '保存远程用户凭据失败：请求参数无效（错误码 400，错误 ID：3535f91e8813413480d15a4e3a446cff）。'
);
assert.strictEqual(
  translateString('Environment variable name can only use letters, numbers, and underscores, and cannot start with a number or $.', false),
  '环境变量名只能包含字母、数字和下划线，且不能以数字或 $ 开头。'
);
assert.strictEqual(translateString('Upload to Agent', false), '上传到智能体');
assert.strictEqual(dict.menus['Upload to Agent'], '上传到智能体');
assert.strictEqual(translateString('Context Providers', false), '上下文提供器');
assert.strictEqual(translateString('Unauthenticated', false), '未认证');
assert.strictEqual(translateString('gdrive/google is not signed in', false), 'gdrive/google 未登录');
assert.strictEqual(translateString('Included with plugin', false), '随插件附带');
const i18nSrc = fs.readFileSync(path.join(__dirname, 'renderer_i18n.js'), 'utf8');
assert.ok(i18nSrc.includes("if (n.tagName === 'TEXTAREA' || n.isContentEditable)"), 'walkAndTranslate must still translate placeholder/aria-label attributes on textarea elements');
assert.ok(i18nSrc.includes('originalTextMap = new WeakMap();'), 'restoreOriginalDom must clear originalTextMap to avoid stale restoration after repeated toggles');
assert.ok(!i18nSrc.includes('if (tryTranslateConsecutiveTextRuns(parent, true)) return;'), 'walkAndTranslate(textNode) must not return early before translating sibling text node');
assert.ok(i18nSrc.includes("const TEXT_ANCESTOR_SKIP_TAGS = 'pre,code,textarea,script,style,noscript,svg,math';"), 'must skip text inside pre/code/textarea/svg/math ancestors');
assert.ok(i18nSrc.includes('el.closest(textSkipSelector)'), 'isHotSkipTarget and shouldSkipTextContainer must check merged textSkipSelector');
assert.ok(i18nSrc.includes('const failedAt = failedAutoTexts.get(norm);'), 'scheduleAutoTranslate must bail out on failedAutoTexts before binding nodes');
assert.ok(i18nSrc.includes('Date.now() - failedAt < AUTO_FAIL_COOLDOWN_MS'), 'failed auto-translations must retry after a cooldown instead of being blacklisted forever');
assert.ok(i18nSrc.includes('walkAndTranslate(getObserveRoot(), true);'), 're-enabling autoTranslate must recheck untranslated nodes without wiping lastProcessed');
assert.ok(i18nSrc.includes('const canApplyDom = i18nConfig.enabled && i18nConfig.autoTranslate;'), 'applyTranslations must skip DOM mutation when autoTranslate is disabled');
assert.ok(i18nSrc.includes('if (!isOnPluginPageCached()) return false;'), 'isInPluginPageContext must short-circuit on isOnPluginPageCached before closest()');
assert.strictEqual(translateString('已经是中文', false), null);
assert.strictEqual(translateString('a'.repeat(700), false), null);

// Verify skipSelectors include Launcher UI markers.
assert.ok(dict.skipSelectors.includes('[data-aglaunch-skip]'));
assert.ok(dict.skipSelectors.includes('[data-aglaunch-ui]'));

// AutoCache isolation test.
const { translateString: txWithCache } = createTranslator(dict, {
  'Google Docs': '谷歌文档',
  'Read and edit your documents easily.': '轻松阅读和编辑您的文档。'
});
assert.strictEqual(txWithCache('Google Docs', false, false), null);
assert.strictEqual(txWithCache('Read and edit your documents easily.', false, true), '轻松阅读和编辑您的文档。');

// Dictionary fixes & cleanup assertions (Batch 3).
assert.strictEqual(dict.menus['Paste and Match Style'], '粘贴并匹配样式');
assert.strictEqual(dict.exact['MCP'], undefined);
assert.strictEqual(translateString('2 active conversations and 1 archived conversation.', false), '2 个活跃对话和 1 个已归档对话。');
assert.strictEqual(translateString('2 active conversations.', false), '2 个活跃对话。');
assert.strictEqual(translateString('1 archived conversation.', false), '1 个已归档对话。');
assert.strictEqual(translateString('2 active conversations', false), '2 个活跃对话');
assert.strictEqual(translateString('Running build', false), '正在运行 build');
assert.strictEqual(translateString('Running npm test', false), '正在运行 npm test');
assert.strictEqual(
  translateString('Guidelines for interacting with GitHub and request permissions from the user when needed', false),
  '与 GitHub 交互的指南，并在命令因环境权限受限失败时向用户请求授权。'
);

// Verify the 3 tightened conversation-count regexes carry literal "." suffix filters.
const { patterns: compiledPatterns } = createTranslator(dict);
for (const reStr of [
  '^(\\d+)\\s+active conversations? and (\\d+)\\s+archived conversations?\\.$',
  '^(\\d+)\\s+active conversations?\\.$',
  '^(\\d+)\\s+archived conversations?\\.$'
]) {
  const match = compiledPatterns.find((p) => p.re && p.re.source === reStr);
  assert.ok(match, 'expected pattern ' + reStr);
  assert.strictEqual(match.suffix, '.', 'pattern should extract "." literal suffix: ' + reStr);
}

// --- Lightweight DOM harness for renderer_i18n runtime regression tests ---
function createMockDomEnv(customDict, customCache, config) {
  let activeObserver = null;
  let rafQueue = [];
  let dialogQueryCount = 0;
  let dialogClosestCount = 0;
  let mainQueryCount = 0;
  let openDialogEl = null;
  const weakRefCounts = new WeakMap();

  class CountingWeakRef extends WeakRef {
    constructor(target) {
      super(target);
      weakRefCounts.set(target, (weakRefCounts.get(target) || 0) + 1);
    }
  }

  class MockNode {
    constructor(nodeType) {
      this.nodeType = nodeType;
      this.parentNode = null;
      this.childNodes = [];
    }
    get parentElement() {
      return this.parentNode && this.parentNode.nodeType === 1 ? this.parentNode : null;
    }
    get isConnected() {
      let p = this;
      while (p) {
        if (p === body) return true;
        p = p.parentNode;
      }
      return false;
    }
    get previousSibling() {
      if (!this.parentNode) return null;
      const idx = this.parentNode.childNodes.indexOf(this);
      return idx > 0 ? this.parentNode.childNodes[idx - 1] : null;
    }
    get nextSibling() {
      if (!this.parentNode) return null;
      const idx = this.parentNode.childNodes.indexOf(this);
      return idx >= 0 && idx + 1 < this.parentNode.childNodes.length ? this.parentNode.childNodes[idx + 1] : null;
    }
  }

  class MockText extends MockNode {
    constructor(val) {
      super(3);
      this._val = val;
      this.writeCount = 0;
    }
    get nodeValue() { return this._val; }
    set nodeValue(v) {
      this._val = String(v);
      this.writeCount++;
    }
  }

  class MockComment extends MockNode {
    constructor(val) {
      super(8);
      this.nodeValue = String(val || '');
    }
  }

  class MockElement extends MockNode {
    constructor(tagName) {
      super(1);
      this.tagName = String(tagName || 'DIV').toUpperCase();
      this.isContentEditable = false;
      this._attrs = new Map();
    }
    appendChild(child) {
      if (child.parentNode) child.parentNode.removeChild(child);
      child.parentNode = this;
      this.childNodes.push(child);
      return child;
    }
    insertBefore(child, refChild) {
      if (!refChild) return this.appendChild(child);
      if (child.parentNode) child.parentNode.removeChild(child);
      const idx = this.childNodes.indexOf(refChild);
      if (idx < 0) return this.appendChild(child);
      child.parentNode = this;
      this.childNodes.splice(idx, 0, child);
      return child;
    }
    removeChild(child) {
      const idx = this.childNodes.indexOf(child);
      if (idx >= 0) {
        this.childNodes.splice(idx, 1);
        child.parentNode = null;
      }
      return child;
    }
    hasAttributes() { return this._attrs.size > 0; }
    get textContent() {
      let out = '';
      for (const ch of this.childNodes) {
        if (ch.nodeType === 3) out += ch.nodeValue || '';
        else if (ch.nodeType === 1) out += ch.textContent || '';
      }
      return out;
    }
    getAttribute(name) { return this._attrs.has(name) ? this._attrs.get(name) : null; }
    setAttribute(name, val) { this._attrs.set(name, String(val)); }
    matches(sel) {
      if (!sel) return false;
      const parts = sel.split(',').map((s) => s.trim()).filter(Boolean);
      for (const p of parts) {
        if (/^[a-z0-9]+$/i.test(p) && this.tagName === p.toUpperCase()) return true;
        if (p.startsWith('.')) {
          const cls = (this.getAttribute('class') || '').split(/\s+/).filter(Boolean);
          if (cls.includes(p.slice(1))) return true;
        }
        const attrEq = /^\[([^=\]]+)="([^"]*)"\]$/.exec(p);
        if (attrEq && this.getAttribute(attrEq[1]) === attrEq[2]) return true;
        const attrHas = /^\[([^\]]+)\]$/.exec(p);
        if (attrHas && this._attrs.has(attrHas[1])) return true;
      }
      return false;
    }
    closest(sel) {
      if (sel && sel.includes('[role="dialog"]')) dialogClosestCount++;
      let cur = this;
      while (cur && cur.nodeType === 1) {
        if (cur.matches(sel)) return cur;
        cur = cur.parentElement;
      }
      return null;
    }
    querySelector(sel) {
      if (sel && sel.includes('[role="dialog"]')) {
        dialogQueryCount++;
        return openDialogEl;
      }
      const stack = [...this.childNodes];
      while (stack.length) {
        const n = stack.shift();
        if (n.nodeType === 1) {
          if (n.matches(sel)) return n;
          stack.unshift(...n.childNodes);
        }
      }
      return null;
    }
  }

  const body = new MockElement('BODY');
  const main = new MockElement('MAIN');
  body.appendChild(main);

  const NodeFilter = {
    SHOW_ELEMENT: 1,
    SHOW_TEXT: 4,
    FILTER_ACCEPT: 1,
    FILTER_REJECT: 2,
    FILTER_SKIP: 3
  };

  function createTreeWalker(root, whatToShow, filter) {
    const list = [];
    const visit = (node) => {
      for (const child of [...node.childNodes]) {
        const matchType =
          (child.nodeType === 1 && (whatToShow & NodeFilter.SHOW_ELEMENT)) ||
          (child.nodeType === 3 && (whatToShow & NodeFilter.SHOW_TEXT));
        if (matchType) {
          const decision = filter && typeof filter.acceptNode === 'function'
            ? filter.acceptNode(child)
            : NodeFilter.FILTER_ACCEPT;
          if (decision === NodeFilter.FILTER_REJECT) continue;
          if (decision === NodeFilter.FILTER_ACCEPT) list.push(child);
        }
        if (child.nodeType === 1) visit(child);
      }
    };
    visit(root);
    let idx = 0;
    return { nextNode: () => (idx < list.length ? list[idx++] : null) };
  }

  class MockMutationObserver {
    constructor(cb) {
      this._cb = cb;
      this.observing = false;
      activeObserver = this;
    }
    observe() { this.observing = true; }
    disconnect() { this.observing = false; }
    dispatch(records) {
      if (this.observing) this._cb(records);
    }
  }

  const document = {
    title: 'Antigravity',
    readyState: 'complete',
    body,
    createTreeWalker,
    querySelector: (sel) => {
      if (sel && sel.includes('[role="dialog"]')) {
        dialogQueryCount++;
        return openDialogEl;
      }
      if (sel && sel.includes('main')) {
        mainQueryCount++;
      }
      return body.querySelector(sel);
    },
    querySelectorAll: (sel) => {
      if (sel && sel.includes('main')) {
        mainQueryCount++;
      }
      const out = [];
      const visit = (el) => {
        for (const ch of el.childNodes) {
          if (ch.nodeType === 1) {
            if (ch.matches(sel)) out.push(ch);
            visit(ch);
          }
        }
      };
      visit(body);
      return out;
    },
    addEventListener: () => {}
  };
  const location = { protocol: 'http:', hostname: '127.0.0.1', pathname: '/', hash: '' };
  const window = { document, location };
  const sandbox = {
    window,
    document,
    location,
    NodeFilter,
    MutationObserver: MockMutationObserver,
    WeakRef: CountingWeakRef,
    WeakMap,
    WeakSet,
    Set,
    Map,
    Date,
    Object,
    Array,
    RegExp,
    Boolean,
    String,
    Math,
    JSON,
    console: { debug: () => {}, log: () => {}, warn: () => {}, error: () => {} },
    setTimeout: () => 1,
    clearTimeout: () => {},
    requestAnimationFrame: (fn) => { rafQueue.push(fn); return rafQueue.length; },
    __AGL_I18N_INIT__: {
      dict: customDict,
      cache: customCache || {},
      config: config || { enabled: true, autoTranslate: true },
      allowFrame: true
    }
  };
  vm.runInNewContext(i18nSrc, sandbox);

  function flushRaf() {
    while (rafQueue.length > 0) {
      const q = rafQueue;
      rafQueue = [];
      for (const fn of q) fn();
    }
  }

  return {
    api: window.__AGL_I18N__,
    body,
    main,
    MockElement,
    MockText,
    MockComment,
    weakRefCounts,
    dispatchMutations: (recs) => activeObserver && activeObserver.dispatch(recs),
    flushRaf,
    resetDialogCounters: () => { dialogQueryCount = 0; dialogClosestCount = 0; mainQueryCount = 0; },
    getDialogCounters: () => ({ dialogQueryCount, dialogClosestCount, mainQueryCount }),
    setOpenDialog: (el) => { openDialogEl = el; }
  };
}

// Regression Test 1: trackedTextRefs WeakRef deduplication & prune cleanup.
{
  const env = createMockDomEnv(dict);
  const div = new env.MockElement('DIV');
  const timerNode = new env.MockText('Thinking for 1s');
  div.appendChild(timerNode);
  env.main.appendChild(div);

  for (let sec = 1; sec <= 10; sec++) {
    timerNode.nodeValue = `Thinking for ${sec}s`;
    env.api.translateNode(timerNode);
    assert.strictEqual(timerNode.nodeValue, `已思考 ${sec} 秒`);
  }
  assert.strictEqual(
    env.weakRefCounts.get(timerNode),
    1,
    're-translating the same live text node must NOT allocate duplicate WeakRef entries'
  );

  // Disabling restores original text and resets trackedTextNodes; re-enabling tracks cleanly once.
  env.api.applyConfig({ enabled: false });
  assert.strictEqual(timerNode.nodeValue, 'Thinking for 10s');
  env.api.applyConfig({ enabled: true });
  assert.strictEqual(timerNode.nodeValue, '已思考 10 秒');
  assert.strictEqual(env.weakRefCounts.get(timerNode), 2);

  // Disconnected node removed by pruneWeakRefs can be re-tracked when reconnected.
  const transient = new env.MockText('Settings');
  div.appendChild(transient);
  env.api.translateNode(transient);
  assert.strictEqual(env.weakRefCounts.get(transient), 1);
  div.removeChild(transient);

  // Trigger pruneWeakRefs by translating 1030 distinct connected text nodes.
  const bulk = new env.MockElement('DIV');
  env.main.appendChild(bulk);
  for (let i = 0; i < 1030; i++) {
    bulk.appendChild(new env.MockText('Settings'));
  }
  env.api.translateNode(bulk);

  // Reconnect transient node and mutate it so it re-translates; trackedTextNodes must have deleted it on prune.
  transient.nodeValue = 'Appearance';
  div.appendChild(transient);
  env.api.translateNode(transient);
  assert.strictEqual(transient.nodeValue, '外观');
  assert.strictEqual(env.weakRefCounts.get(transient), 2, 'pruned disconnected node must be re-trackable on reconnect');
}

// Regression Test 2: mergedRunNodes isolation & stale merged run cleanup.
{
  const testDict = {
    exact: { Settings: '设置', Browser: '浏览器' },
    patterns: [
      { regex: '^Open\\s+Settings$', replace: '打开设置' },
      { regex: '^(\\d+)%\\s+left$', flags: 'i', replace: '剩余 $1%' },
      { regex: '^Resets in\\s+(\\d+)d\\s+(\\d+)h$', flags: 'i', replace: '距重置还有 $1 天 $2 小时' },
      { regex: '^Resets in\\s+(\\d+)d$', flags: 'i', replace: '距重置还有 $1 天' }
    ]
  };
  const env = createMockDomEnv(testDict);

  // 2a: Individually translated sibling is NOT clobbered when adjacent text node mutates.
  const p1 = new env.MockElement('P');
  const s0 = new env.MockText('Settings');
  const s1 = new env.MockText('alpha');
  p1.appendChild(s0);
  p1.appendChild(s1);
  env.main.appendChild(p1);
  env.api.translateNode(p1);
  assert.strictEqual(s0.nodeValue, '设置');
  assert.strictEqual(s1.nodeValue, 'alpha');

  const writesBefore = s0.writeCount;
  s1.nodeValue = 'beta';
  env.dispatchMutations([{ type: 'characterData', target: s1 }]);
  env.flushRaf();
  assert.strictEqual(s0.nodeValue, '设置');
  assert.strictEqual(s0.writeCount, writesBefore, 'individually translated sibling must not be rewritten/clobbered');

  // 2b: Mutating a merged run node to "" restores & re-translates its sibling cleanly.
  const p2 = new env.MockElement('P');
  const m0 = new env.MockText('Open ');
  const m1 = new env.MockText('Settings');
  p2.appendChild(m0);
  p2.appendChild(m1);
  env.main.appendChild(p2);
  env.api.translateNode(p2);
  assert.strictEqual(m0.nodeValue, '打开设置');
  assert.strictEqual(m1.nodeValue, '');

  m0.nodeValue = '';
  env.dispatchMutations([{ type: 'characterData', target: m0 }]);
  env.flushRaf();
  assert.strictEqual(m0.nodeValue, '');
  assert.strictEqual(m1.nodeValue, '设置', 'emptying first merged node must restore & re-translate remaining sibling');

  // 2c: Removing second node of a 2-node merged run restores remaining first node (no stale merged Chinese).
  const p3 = new env.MockElement('P');
  const r0 = new env.MockText('97');
  const r1 = new env.MockText('% left');
  p3.appendChild(r0);
  p3.appendChild(r1);
  env.main.appendChild(p3);
  env.api.translateNode(p3);
  assert.strictEqual(r0.nodeValue, '剩余 97%');
  assert.strictEqual(r1.nodeValue, '');

  p3.removeChild(r1);
  env.dispatchMutations([{ type: 'childList', target: p3, addedNodes: [], removedNodes: [r1] }]);
  env.flushRaf();
  assert.strictEqual(r0.nodeValue, '97', 'removing merged sibling must restore remaining node instead of keeping stale merged text');

  // 2d: Removing first node of a 2-node merged run restores & translates remaining blanked sibling.
  const p4 = new env.MockElement('P');
  const q0 = new env.MockText('Open ');
  const q1 = new env.MockText('Settings');
  p4.appendChild(q0);
  p4.appendChild(q1);
  env.main.appendChild(p4);
  env.api.translateNode(p4);
  assert.strictEqual(q0.nodeValue, '打开设置');
  assert.strictEqual(q1.nodeValue, '');

  p4.removeChild(q0);
  env.dispatchMutations([{ type: 'childList', target: p4, addedNodes: [], removedNodes: [q0] }]);
  env.flushRaf();
  assert.strictEqual(q1.nodeValue, '设置', 'removing lead merged node must restore & re-translate remaining blanked sibling');

  // 2e: Removing 3rd node of a 3-node merged run re-evaluates remaining 2 nodes cleanly.
  const p5 = new env.MockElement('P');
  const t0 = new env.MockText('Resets in ');
  const t1 = new env.MockText('6d');
  const t2 = new env.MockText(' 20h');
  p5.appendChild(t0);
  p5.appendChild(t1);
  p5.appendChild(t2);
  env.main.appendChild(p5);
  env.api.translateNode(p5);
  assert.strictEqual(t0.nodeValue, '距重置还有 6 天 20 小时');
  assert.strictEqual(t1.nodeValue, '');
  assert.strictEqual(t2.nodeValue, '');

  p5.removeChild(t2);
  env.dispatchMutations([{ type: 'childList', target: p5, addedNodes: [], removedNodes: [t2] }]);
  env.flushRaf();
  assert.strictEqual(t0.nodeValue, '距重置还有 6 天');
  assert.strictEqual(t1.nodeValue, '');
}

// Regression Test 3: isOnPluginPageCached() must NOT stale-cache false across passes,
// and applyConfig must invalidate the plugin-page cache.
{
  const desc = 'A helpful plugin description for testing.';
  const env = createMockDomEnv(
    { exact: {}, patterns: [] },
    { [desc]: '用于测试的插件描述。' },
    { enabled: true, autoTranslate: true }
  );

  // Pass 1: Not on plugin page (Chat view, same SPA route "/").
  const header = new env.MockElement('DIV');
  const headerText = new env.MockText('Chat');
  header.appendChild(headerText);
  env.main.appendChild(header);

  const pChat = new env.MockElement('P');
  const chatDesc = new env.MockText(desc);
  pChat.appendChild(chatDesc);
  env.main.appendChild(pChat);
  env.api.translateNode(pChat);
  assert.strictEqual(chatDesc.nodeValue, desc, 'must not auto-translate outside plugin page');

  // Pass 2 immediately (same ms, same route "/", well within 400ms): SPA switches to Marketplace.
  headerText.nodeValue = 'Marketplace Overview';
  const pMarket = new env.MockElement('P');
  const marketDesc = new env.MockText(desc);
  pMarket.appendChild(marketDesc);
  env.main.appendChild(pMarket);
  env.api.translateNode(pMarket);
  assert.strictEqual(
    marketDesc.nodeValue,
    '用于测试的插件描述。',
    'isOnPluginPageCached must not stale-cache false across passes'
  );

  // Verify applyConfig toggling autoTranslate invalidates positive cache when leaving Marketplace.
  env.api.applyConfig({ autoTranslate: false });
  headerText.nodeValue = 'Chat';
  const pChat2 = new env.MockElement('P');
  const chatDesc2 = new env.MockText(desc);
  pChat2.appendChild(chatDesc2);
  env.main.appendChild(pChat2);
  env.api.applyConfig({ autoTranslate: true });
  assert.strictEqual(chatDesc2.nodeValue, desc, 'applyConfig toggle must invalidate plugin-page cache');
}

// Regression Test 4: hasOpenDialogInPass() short-circuits closest(DIALOG_SELECTOR) when no dialog is open.
{
  const env = createMockDomEnv({ exact: {}, patterns: [] }, {}, { enabled: true, autoTranslate: true });
  const container = new env.MockElement('DIV');
  for (let i = 0; i < 5; i++) {
    const p = new env.MockElement('P');
    p.appendChild(new env.MockText('Some unmatched streaming English sentence number ' + i + '.'));
    container.appendChild(p);
  }
  env.main.appendChild(container);
  env.resetDialogCounters();
  env.api.translateNode(container);
  const counts = env.getDialogCounters();
  assert.strictEqual(counts.dialogClosestCount, 0, 'must not call closest(DIALOG_SELECTOR) when no dialog is open');
  assert.strictEqual(counts.dialogQueryCount, 1, 'must query DIALOG_SELECTOR at most once per pass');
}

// Regression Test 5: Inserting an Element between two mergedRunNodes text nodes restores & re-translates cleanly.
{
  const testDict = {
    exact: { Settings: '设置' },
    patterns: [{ regex: '^Open\\s+Settings$', replace: '打开设置' }]
  };
  const env = createMockDomEnv(testDict);
  const p = new env.MockElement('P');
  const m0 = new env.MockText('Open ');
  const m1 = new env.MockText('Settings');
  p.appendChild(m0);
  p.appendChild(m1);
  env.main.appendChild(p);
  env.api.translateNode(p);
  assert.strictEqual(m0.nodeValue, '打开设置');
  assert.strictEqual(m1.nodeValue, '');

  const sep = new env.MockElement('SPAN');
  p.insertBefore(sep, m1);
  env.dispatchMutations([{ type: 'childList', target: p, addedNodes: [sep], removedNodes: [] }]);
  env.flushRaf();
  assert.strictEqual(m0.nodeValue, 'Open ', 'inserting an element between merged text nodes must restore the first node');
  assert.strictEqual(m1.nodeValue, '设置', 'inserting an element between merged text nodes must restore & re-translate the second node');
}

// Regression Test 6: trackedAttrNodes detach/reattach still restores attribute on restoreOriginalDom().
{
  const env = createMockDomEnv({
    exact: {},
    attributes: { 'Search...': '搜索...', 'Filter...': '筛选...' },
    patterns: []
  });
  const input = new env.MockElement('INPUT');
  input.setAttribute('placeholder', 'Search...');
  env.main.appendChild(input);
  env.api.translateNode(input);
  assert.strictEqual(input.getAttribute('placeholder'), '搜索...');
  assert.strictEqual(env.weakRefCounts.get(input), 1);

  // Detach and trigger pruneWeakRefs on trackedAttrRefs (> 512 distinct elements).
  env.main.removeChild(input);
  const bulk = new env.MockElement('DIV');
  env.main.appendChild(bulk);
  for (let i = 0; i < 520; i++) {
    const el = new env.MockElement('INPUT');
    el.setAttribute('placeholder', 'Search...');
    bulk.appendChild(el);
  }
  env.api.translateNode(bulk);

  // Reattach and translate another attribute value; trackedAttrNodes must allow re-tracking.
  input.setAttribute('placeholder', 'Filter...');
  env.main.appendChild(input);
  env.api.translateNode(input);
  assert.strictEqual(input.getAttribute('placeholder'), '筛选...');
  assert.strictEqual(env.weakRefCounts.get(input), 2, 'pruned detached element must be re-tracked on reattach');

  // Disabling i18n must restore the reattached element's attribute.
  env.api.applyConfig({ enabled: false });
  assert.strictEqual(input.getAttribute('placeholder'), 'Filter...', 'restoreOriginalDom must restore reattached element attribute');
}

// Regression Test 7: isInPluginPageContext short-circuits on .chat-message without querying main or dialog.
{
  const env = createMockDomEnv({ exact: {}, patterns: [] }, {}, { enabled: true, autoTranslate: true });
  const chatMsg = new env.MockElement('DIV');
  chatMsg.setAttribute('class', 'chat-message');
  const p = new env.MockElement('P');
  p.appendChild(new env.MockText('Some streaming English reply inside a chat message.'));
  chatMsg.appendChild(p);
  env.main.appendChild(chatMsg);

  env.resetDialogCounters();
  env.api.translateNode(chatMsg);
  const counts = env.getDialogCounters();
  assert.strictEqual(counts.mainQueryCount, 0, 'isInPluginPageContext must short-circuit on .chat-message without querying main');
}

// Regression Test 8: extractBucket hardening for unescaped pipes, brace quantifiers, and optional leading digits.
{
  const { translateString: txHard } = createTranslator({
    exact: {},
    patterns: [
      { regex: '^foo|bar$', replace: '命中管道' },
      { regex: '^a{0,1}bc$', replace: '命中花括号' },
      { regex: '^\\d?items$', replace: '命中可选数字' },
      { regex: '^(\\d{0,2})boxes$', replace: '命中零次数字' }
    ]
  });
  assert.strictEqual(txHard('bar', false), '命中管道');
  assert.strictEqual(txHard('bc', false), '命中花括号');
  assert.strictEqual(txHard('items', false), '命中可选数字');
  assert.strictEqual(txHard('boxes', false), '命中零次数字');

  const { translateString: txOptGroup } = createTranslator({
    exact: {},
    patterns: [
      { regex: '^(\\d+)?foo$', replace: '命中可选数字分组' },
      { regex: '^(\\d+|no) items$', replace: '命中分组管道' },
      { regex: '^(\\d+){0,1}bar$', replace: '命中分组零次量词' }
    ]
  });
  assert.strictEqual(txOptGroup('foo', false), '命中可选数字分组');
  assert.strictEqual(txOptGroup('no items', false), '命中分组管道');
  assert.strictEqual(txOptGroup('bar', false), '命中分组零次量词');
}

// Regression Test 9: hasTopLevelPipe keeps all 10 pipe-in-group rules in dict_zh_cn.json bucketed & 0 unfiltered fallbacks.
{
  const { fallbackPatterns, translateString: txDict } = createTranslator(dict);
  const unfilteredFallbacks = fallbackPatterns.filter(
    (p) => p.prefix === undefined && p.suffix === undefined && p.contains === undefined
  );
  assert.strictEqual(unfilteredFallbacks.length, 0, 'real dict_zh_cn.json must have 0 unfiltered fallback regexes');
  const pipeInFallback = fallbackPatterns.filter((p) => p.re && p.re.source.includes('|'));
  assert.strictEqual(pipeInFallback.length, 0, 'pipe-in-group rules must remain in their leading-char/digit buckets');
  assert.strictEqual(txDict('Updated 5 mins ago', false), '5 分钟前更新');
  assert.strictEqual(txDict('3 subagents completed', false), '3 个子智能体已完成');
  assert.strictEqual(txDict('Ran npm test', false), '已运行 npm test');
}

// Regression Test 10: translateLongPrefix with prefixByChar matches long (> 640 chars) literal-prefix rules.
{
  const longText = 'Guidelines for interacting with GitHub and request permissions ' + 'x'.repeat(700);
  assert.ok(longText.length > 640);
  assert.strictEqual(
    translateString(longText, false),
    '与 GitHub 交互的指南，并在命令因环境权限受限失败时向用户请求授权。'
  );
  assert.strictEqual(translateString('Unmatched long prefix ' + 'y'.repeat(700), false), null);
}

// Regression Test 11: Comment node (nodeType === 8) inserted between mergedRunNodes triggers re-evaluation.
{
  const testDict = {
    exact: { Settings: '设置' },
    patterns: [{ regex: '^Open\\s+Settings$', replace: '打开设置' }]
  };
  const env = createMockDomEnv(testDict);
  const p = new env.MockElement('P');
  const m0 = new env.MockText('Open ');
  const m1 = new env.MockText('Settings');
  p.appendChild(m0);
  p.appendChild(m1);
  env.main.appendChild(p);
  env.api.translateNode(p);
  assert.strictEqual(m0.nodeValue, '打开设置');
  assert.strictEqual(m1.nodeValue, '');

  const comment = new env.MockComment('react-boundary');
  p.insertBefore(comment, m1);
  env.dispatchMutations([{ type: 'childList', target: p, addedNodes: [comment], removedNodes: [] }]);
  env.flushRaf();
  assert.strictEqual(m0.nodeValue, 'Open ', 'inserting a Comment node between merged text nodes must restore the first node');
  assert.strictEqual(m1.nodeValue, '设置', 'inserting a Comment node between merged text nodes must restore & re-translate the second node');
}

// Regression Test 12: extractLiteralSuffix & extractLiteralContains bail out on \x / \u / \c / \p / \P escapes.
{
  const { translateString: txEsc } = createTranslator({
    exact: {},
    patterns: [
      { regex: '^foo\\x41$', replace: '命中hex转义' },
      { regex: '^foo\\u0042$', replace: '命中unicode转义' },
      { regex: '^prefix\\x41suffix$', replace: '命中中间hex转义' }
    ]
  });
  assert.strictEqual(txEsc('fooA', false), '命中hex转义');
  assert.strictEqual(txEsc('fooB', false), '命中unicode转义');
  assert.strictEqual(txEsc('prefixAsuffix', false), '命中中间hex转义');
}

// Regression Test 13: skipAncestorCache invalidates on each MutationObserver callback (no stale skip cache).
{
  const env = createMockDomEnv({ exact: { Settings: '设置', Browser: '浏览器' }, patterns: [] });
  const box = new env.MockElement('DIV');
  const t0 = new env.MockText('Settings');
  box.appendChild(t0);
  env.main.appendChild(box);
  env.dispatchMutations([{ type: 'childList', target: env.main, addedNodes: [box], removedNodes: [] }]);
  // Now mark box with data-aglaunch-skip BEFORE flushRaf and mutate text inside it in a new MO batch.
  box.setAttribute('data-aglaunch-skip', '1');
  const t1 = new env.MockText('Browser');
  box.appendChild(t1);
  env.dispatchMutations([{ type: 'childList', target: box, addedNodes: [t1], removedNodes: [] }]);
  env.flushRaf();
  assert.strictEqual(t0.nodeValue, 'Settings', 'skipAncestorCache must invalidate when ancestor gains data-aglaunch-skip');
  assert.strictEqual(t1.nodeValue, 'Browser', 'new text added after data-aglaunch-skip must not be translated');
}

// Regression Test 14: dict_zh_cn.json exact has no 100%-identical duplicates of menus, while preserving differing Back.
{
  for (const [k, v] of Object.entries(dict.exact)) {
    if (Object.prototype.hasOwnProperty.call(dict.menus, k)) {
      assert.notStrictEqual(dict.menus[k], v, 'exact must not duplicate identical menus entry: ' + k);
    }
  }
  assert.strictEqual(dict.exact['Back'], '返回');
  assert.strictEqual(dict.menus['Back'], '后退');
}

// Regression Test 15: Orchestrator, browsing data/cookies, skills, fork/exec errors, themes, menus.
{
  assert.strictEqual(translateString('Orchestrator', false), '编排器');
  assert.strictEqual(translateString('Gemini 4 Neon Medium', false), 'Gemini 4 Neon 中');
  assert.strictEqual(translateString('Gemini 4 Neon Extra High', false), 'Gemini 4 Neon 超高');
  assert.strictEqual(
    translateString('Models within this group: Gemini 4 Neon, Gemini 4 Carbon, Gemini 4 Hydrogen, Orchestrator (Neon), Orchestrator (Carbon), Orchestrator (Argon)', false),
    '此分组包含的模型：Gemini 4 Neon, Gemini 4 Carbon, Gemini 4 Hydrogen, 编排器 (Neon), 编排器 (Carbon), 编排器 (Argon)'
  );
  assert.strictEqual(
    translateString('Gemini 4 Neon, Gemini 4 Carbon, Gemini 4 Hydrogen, Orchestrator (Neon), Orchestrator (Carbon), Orchestrator (Argon)', false),
    'Gemini 4 Neon, Gemini 4 Carbon, Gemini 4 Hydrogen, 编排器 (Neon), 编排器 (Carbon), 编排器 (Argon)'
  );
  assert.strictEqual(translateString('Browsing data', false), '浏览数据');
  assert.strictEqual(
    translateString('Clear history, cookies and site data from the built-in browser, or manage cookies for each site.', false),
    '清除内置浏览器的历史记录、Cookie 和网站数据，或按网站管理 Cookie。'
  );
  assert.strictEqual(translateString('Manage', false), '管理');
  assert.strictEqual(translateString('Cookies by Site', false), '按网站管理 Cookie');
  assert.strictEqual(
    translateString("Cookies the built-in browser stores for each site. Deleting a site's cookies usually signs you out of it. Other site data (local storage, IndexedDB, cache) is cleared only by Browsing data \u2192 Clear.", false),
    '内置浏览器为每个网站存储的 Cookie。删除某个网站的 Cookie 通常会使你退出该网站的登录状态。其他网站数据（本地存储、IndexedDB、缓存）仅可通过“浏览数据 → 清空”清除。'
  );
  assert.strictEqual(translateString('Search sites...', true), '搜索网站...');
  assert.strictEqual(translateString('1 cookie', false), '1 个 Cookie');
  assert.strictEqual(translateString('4 cookies', false), '4 个 Cookie');
  assert.strictEqual(translateString('No sites match \u201cw\u201d.', false), '没有与“w”匹配的网站。');
  assert.strictEqual(translateString('Clear Browsing Data?', false), '清除浏览数据？');
  assert.strictEqual(
    translateString("Choose what to clear from the built-in browser. It can't be undone.", false),
    '选择要从内置浏览器中清除的数据。此操作无法撤销。'
  );
  assert.strictEqual(translateString('Visited URLs and autocomplete suggestions.', false), '已访问的网址和自动补全建议。');
  assert.strictEqual(translateString('Cookies and other site data', false), 'Cookie 及其他网站数据');
  assert.strictEqual(
    translateString('Cookies, site storage and cache. Signs you out of all sites in the built-in browser and reloads its open tabs.', false),
    'Cookie、网站存储和缓存。这将使你退出内置浏览器中所有网站的登录状态，并重新加载已打开的标签页。'
  );
  assert.strictEqual(
    translateString('Interactive guide to design, create, verify, and troubleshoot scheduled background automations. Use this skill when the user wants to create an automated or recurring scheduled task', false),
    '交互式引导设计、创建、验证和排查后台定时自动化任务。'
  );
  assert.strictEqual(
    translateString('Produces and verifies spreadsheets (.xlsx), documents (.docx), slide decks (.pptx), and PDFs (.pdf). Use when creating, editing, or filling .xlsx, .docx, .pptx, or .pdf files.', false),
    '生成并校验电子表格 (.xlsx)、文档 (.docx)、演示文稿 (.pptx) 与 PDF (.pdf) 文件。'
  );
  assert.strictEqual(
    translateString('Error: fork/exec D:\\Program Files\\magpie\\magpie.exe: The system cannot find the path specified.', false),
    '错误：无法启动 D:\\Program Files\\magpie\\magpie.exe：系统找不到指定的路径。'
  );
  assert.strictEqual(translateString('All', false), '全部');
  assert.strictEqual(translateString('Manual Order', false), '手动排序');
  assert.strictEqual(translateString('Good response', false), '回答不错');
  assert.strictEqual(translateString('Bad response', false), '回答不佳');
  assert.strictEqual(translateString('Scroll to Top', false), '滚动到顶部');
  assert.strictEqual(translateString('Scroll to Bottom', false), '滚动到底部');
  assert.strictEqual(translateString('Model Context Protocol', false), '模型上下文协议');
  assert.strictEqual(
    translateString('Configure external tools via Model Context Protocol.', false),
    '通过模型上下文协议 (MCP) 配置外部工具。'
  );
  assert.strictEqual(translateString('Send after the current tool call.', false), '在当前工具调用结束后发送。');
  assert.strictEqual(dict.menus['Pin This Conversation'], '置顶当前对话');
  assert.strictEqual(dict.menus['Pin Project'], '置顶项目');
  assert.strictEqual(dict.menus['Pin Entire Project'], '置顶整个项目');
  assert.strictEqual(dict.menus['Fork Conversation'], '派生对话');
  assert.strictEqual(translateString('Catppuccin', false), '卡布奇诺');
  assert.strictEqual(translateString('Tokyo Night', false), '东京之夜');
  assert.strictEqual(translateString('One Dark Pro', false), '经典深色 Pro');
  assert.strictEqual(translateString('Hidden', false), '已隐藏');
  assert.strictEqual(translateString('Binary file not shown', false), '不显示二进制文件');
  assert.strictEqual(translateString('Explored, ran command', false), '已浏览、运行命令');
  assert.strictEqual(translateString('Send feedback or report a problem.', false), '发送反馈或报告问题。');
  assert.strictEqual(
    translateString("CONNECTION_FAILED: Couldn't connect to the SSH host. Check its name, your network and ssh config (e.g. a ProxyCommand), and that ssh to it works in a terminal without a prompt.", false),
    '连接失败：无法连接到 SSH 主机。请检查主机名、网络和 SSH 配置（例如 ProxyCommand），并确认在终端中可以无交互直接 SSH 连接。'
  );
  assert.strictEqual(
    translateString('ssh exited (exit code 255): Connection to 2.179.234.65 port 22 timed out', false),
    'SSH 已退出（退出码 255）：连接到 2.179.234.65（端口 22）超时'
  );
  assert.strictEqual(
    translateString("CONNECTION_FAILED: Couldn't connect to the SSH host. Check its name, your network and ssh config (e.g. a ProxyCommand), and that ssh to it works in a terminal without a prompt.\nssh exited (exit code 255): Connection to 2.179.234.65 port 22 timed out", false),
    '连接失败：无法连接到 SSH 主机。请检查主机名、网络和 SSH 配置（例如 ProxyCommand），并确认在终端中可以无交互直接 SSH 连接。\nSSH 已退出（退出码 255）：连接到 2.179.234.65（端口 22）超时'
  );
  assert.strictEqual(translateString('Show Details', false), '查看详情');
  assert.strictEqual(translateString('Hide Details', false), '隐藏详情');
}

// Regression Test 11: Marketplace sort, plugin detail UI, and newly added plugin descriptions (list & detail views).
{
  assert.strictEqual(translateString('Most popular first', false), '按热门程度优先');
  assert.strictEqual(translateString('Connections', false), '连接');
  assert.strictEqual(translateString('Not connected', false), '未连接');
  assert.strictEqual(translateString('Delete plugin', false), '删除插件');
  assert.strictEqual(translateString('Plugin: mumo', false), '插件：mumo');
  assert.strictEqual(translateString('Create a project on this computer or remotely.', false), '在本机电脑或远程创建项目。');

  const pluginCases = [
    ['Develop, verify, deploy, and monitor mobile ap...', 'Expo'],
    ['Develop, verify, deploy, and monitor mobile apps with Expo and React Native, from Expo docs to EAS builds, TestFlight, and app stores.', 'Expo'],
    ['Bring Claude, GPT, Kimi & more into Antigravity. Run a multi-model panel with cross-model reactions, or ask one model for a second opinion. US & Canada only.', 'Claude'],
    ['For contested decisions or questions with multiple defensible framings, connects to AI models from different labs (Claude, GPT, Gemini, Grok, Kimi, and more) via mumo\'s MCP server. Runs a multi-model deliberation, where the models answer the prompt and then react to each other\'s answers, or asks a single model for a second opinion. Use for architecture/product decisions, design and plan review before implementation, pre-launch pressure tests, or when the user explicitly requests a panel, a second opinion from another model, or another lab\'s model. Especially valuable before implementing changes touching auth, security, tokens, payments, data exposure, or migrations. Also fits when the user says they are going in circles, wants fresh eyes on something, or asks what they are missing or what to cut. Connects via mumo OAuth sign-in in Google Antigravity.', 'mumo'],
    ['3D mechanical & electrical CAD, PCB layout, FE...', 'CAD'],
    ['Work with local Obsidian vaults using the Obsid...', 'Obsidian'],
    ['Search and access more data. Search the web, scrape any page into clean Markdown or structured data, and interact with live pages through hosted Firecrawl MCP.', 'Firecrawl'],
    ['Antigravity CLI plugin for Sinch: Conversation A...', 'Sinch'],
    ['Search patent publications and non-patent liter...', 'Solve Intelligence'],
    ['Build and manage Whenever workflow automat...', 'Whenever'],
    ['Easily deploy managed PostgreSQL (pg), Kafka,...', 'PostgreSQL'],
    ['Bird is the communications infrastructure AI ag...', 'AI 智能体'],
    ['Work with your Ideals virtual data rooms: find a...', 'Ideals'],
    ['General guidance for licensed professionals fac...', '执业委员会'],
    ['Ask questions across your contracts and get an...', 'Syntheia'],
    ['Legal research over national and EU law for law...', '欧盟法'],
    ['Reliable Polish, Lithuanian and EU legal sources – legal acts and court rulings, including ECJ rulings, plus ECHR case law. Every result has a link your agent can cite.', '波兰'],
    ['Research and note up New Zealand case law an...', 'Res Ipsa'],
    ['Draft client-ready legal documents through nat...', 'Smarter Drafter'],
    ['Real-time SAST guardrails, supply chain packag...', 'Cortex AppSec'],
    ['Manage your WordPress website with AI: create...', 'WordPress'],
    ['Run your comethru workspace: events, tickets, ...', 'comethru'],
    ['Use files, terminal and processes on your own c...', 'Desktop Commander'],
    ['Design pages, components, and snippets in Su...', 'Subframe'],
    ["Create images and videos from your store's pro...", 'Tolstoy'],
    ['Generate and edit 3D models from text or imag...', 'Tripo API'],
    ['Create images, logos, slide decks, videos, ads, ...', 'Wixel']
  ];
  for (const [input, expectedSubstr] of pluginCases) {
    const out = translateString(input, false);
    assert.ok(out && out.includes(expectedSubstr), `Expected translation for "${input.slice(0, 40)}" to include "${expectedSubstr}", got: ${out}`);
  }

  assert.ok(
    translateString("Ask Claude and GPT: Postgres or MongoDB for a new SaaS app? Show me where they agree and disagree, then give me your recommendation.", false).includes('Postgres'),
    'mumo suggestedPrompt must translate'
  );

  // Plugin detail view autoTranslate detection via Delete plugin + Connections.
  const detailDesc = 'Custom plugin detail overview paragraph for testing.';
  const env = createMockDomEnv(
    { exact: {}, patterns: [] },
    { [detailDesc]: '用于测试的插件详情页概览段落。' },
    { enabled: true, autoTranslate: true }
  );
  const header = new env.MockElement('DIV');
  header.appendChild(new env.MockText('删除插件 · 连接'));
  env.main.appendChild(header);
  const p = new env.MockElement('P');
  const txt = new env.MockText(detailDesc);
  p.appendChild(txt);
  env.main.appendChild(p);
  env.api.translateNode(p);
  assert.strictEqual(txt.nodeValue, '用于测试的插件详情页概览段落。', 'plugin detail page must trigger autoTranslate');

  // Uninstalled plugin detail view (no "插件市场" or "删除插件" in main, only "概览 技能 (Skills) MCP" tabs)
  // plus prompt/skill descriptions inside header/title-class wrappers.
  {
    const promptTxt = 'Build an iOS and Android app with custom tools';
    const skillTxt = 'Deploy custom routes to cloud hosting and verify production bundles.';
    const env2 = createMockDomEnv(
      { exact: {}, patterns: [] },
      {
        [promptTxt]: '使用自定义工具构建 iOS 与 Android 应用',
        [skillTxt]: '将自定义路由部署到云端托管并验证生产构建产物。'
      },
      { enabled: true, autoTranslate: true }
    );
    const topHeader = new env2.MockElement('HEADER');
    const brandName = new env2.MockElement('SPAN');
    brandName.setAttribute('class', 'plugin-title');
    brandName.appendChild(new env2.MockText('Expo'));
    topHeader.appendChild(brandName);
    const promptNode = new env2.MockElement('DIV');
    promptNode.setAttribute('class', 'prompt-title');
    const promptTextNode = new env2.MockText(promptTxt);
    promptNode.appendChild(promptTextNode);
    topHeader.appendChild(promptNode);
    env2.main.appendChild(topHeader);

    const tabs = new env2.MockElement('DIV');
    tabs.appendChild(new env2.MockText('概览 技能 (Skills) MCP'));
    env2.main.appendChild(tabs);

    const skillRow = new env2.MockElement('DIV');
    skillRow.setAttribute('class', 'skill-name-row');
    const skillTextNode = new env2.MockText(skillTxt);
    skillRow.appendChild(skillTextNode);
    env2.main.appendChild(skillRow);

    env2.api.translateNode(env2.main);
    assert.strictEqual(brandName.childNodes[0].nodeValue, 'Expo', 'short plugin brand name must not be auto-translated');
    assert.strictEqual(promptTextNode.nodeValue, '使用自定义工具构建 iOS 与 Android 应用', 'uninstalled plugin detail prompt must auto-translate');
    assert.strictEqual(skillTextNode.nodeValue, '将自定义路由部署到云端托管并验证生产构建产物。', 'uninstalled plugin detail skill description must auto-translate');
  }

  assert.strictEqual(translateString('Developer', false), '开发者');
  assert.strictEqual(translateString('How do I set up a proxy in the latest Next.js?', false), '如何在最新版 Next.js 中配置代理？');
  assert.strictEqual(translateString('Show me how to define relations in Prisma', false), '向我展示如何在 Prisma 中定义数据关联关系');
  assert.strictEqual(translateString('What are the Supabase auth methods?', false), 'Supabase 有哪些身份认证方式？');
  assert.strictEqual(
    translateString('Build an iOS and Android app with Expo and React Native', false),
    '使用 Expo 和 React Native 构建 iOS 与 Android 应用'
  );
  assert.ok(
    translateString('Guidelines for upgrading Expo SDK versions and fixing dependency issues', false).includes('Expo SDK'),
    'Expo skill description must translate'
  );
  assert.ok(
    translateString('Open the interactive 3D robotic actuator assembly demo in the viewport and inspect its joints, cross-section, and exploded view.', false).includes('3D 机器人执行器'),
    'CAD suggested prompt must translate'
  );
  assert.ok(
    translateString('Desktop PCB layout, schematic capture, ECAD-MCAD co-design, DRC/DFM checks, fabrication exports (...', false).includes('PCB 布局'),
    'CAD skill description must translate'
  );
  assert.ok(
    translateString('Analog circuit verification (`ngspice_run_simulation`), Buck/Boost/4-Switch Buck-Boost/LD...', false).includes('模拟电路仿真验证'),
    'CAD spice skill description must translate'
  );

  // Plugin detail rendered inside role="dialog" must be detected as plugin-detail and allow autoTranslate.
  {
    const dialogSkillTxt = 'Run custom automated security scans across all repositories in this workspace.';
    const env3 = createMockDomEnv(
      { exact: {}, patterns: [] },
      { [dialogSkillTxt]: '在此工作区的所有代码仓库中运行自定义自动化安全扫描。' },
      { enabled: true, autoTranslate: true }
    );
    const dlg = new env3.MockElement('DIV');
    dlg.setAttribute('role', 'dialog');
    const dlgTabs = new env3.MockElement('DIV');
    dlgTabs.appendChild(new env3.MockText('概览 技能 (Skills) MCP 规则 (Rules)'));
    dlg.appendChild(dlgTabs);
    const dlgP = new env3.MockElement('P');
    const dlgTxtNode = new env3.MockText(dialogSkillTxt);
    dlgP.appendChild(dlgTxtNode);
    dlg.appendChild(dlgP);
    env3.body.appendChild(dlg);

    env3.api.translateNode(dlg);
    assert.strictEqual(dlgTxtNode.nodeValue, '在此工作区的所有代码仓库中运行自定义自动化安全扫描。', 'plugin detail inside role="dialog" must auto-translate');
  }

  // Plugin detail with long sidebar (> 4000 chars before content) and plain <button> tabs (no role="tablist").
  {
    const obsidianPrompt = 'Find notes about my current project and summarize the open tasks.';
    const obsidianSkill = 'Extract clean Markdown from HTML pages with Defuddle CLI.';
    const env4 = createMockDomEnv(
      { exact: {}, patterns: [] },
      {
        [obsidianPrompt]: '查找关于我当前项目的笔记并总结未完成的任务。',
        [obsidianSkill]: '使用 Defuddle CLI 从 HTML 页面中提取干净的 Markdown。'
      },
      { enabled: true, autoTranslate: true }
    );
    const sidebar = new env4.MockElement('ASIDE');
    sidebar.appendChild(new env4.MockText('Sidebar conversation history item. '.repeat(140)));
    env4.main.appendChild(sidebar);

    const detail = new env4.MockElement('DIV');
    const promptEl = new env4.MockElement('DIV');
    const promptTxtNode = new env4.MockText(obsidianPrompt);
    promptEl.appendChild(promptTxtNode);
    detail.appendChild(promptEl);

    const tabBar = new env4.MockElement('DIV');
    const btnOverview = new env4.MockElement('BUTTON');
    btnOverview.appendChild(new env4.MockText('概览'));
    const btnSkills = new env4.MockElement('BUTTON');
    btnSkills.appendChild(new env4.MockText('技能 (Skills)'));
    tabBar.appendChild(btnOverview);
    tabBar.appendChild(btnSkills);
    detail.appendChild(tabBar);

    const skillEl = new env4.MockElement('DIV');
    const skillTxtNode = new env4.MockText(obsidianSkill);
    skillEl.appendChild(skillTxtNode);
    detail.appendChild(skillEl);
    env4.main.appendChild(detail);

    env4.api.translateNode(detail);
    assert.strictEqual(promptTxtNode.nodeValue, '查找关于我当前项目的笔记并总结未完成的任务。', 'detail prompt after long sidebar must auto-translate via tab buttons');
    assert.strictEqual(skillTxtNode.nodeValue, '使用 Defuddle CLI 从 HTML 页面中提取干净的 Markdown。', 'detail skill after long sidebar must auto-translate via tab buttons');
  }

  // Verify aglaunch_hook.js multi-engine batch translator helpers.
  {
    const hook = require('./aglaunch_hook.js');
    const chunks = hook.chunkTranslateBatch(['a'.repeat(3000), 'b'.repeat(3000), 'c'.repeat(3000)], 25, 6000);
    assert.strictEqual(chunks.length, 2);
    assert.strictEqual(chunks[0].length, 2);
    assert.strictEqual(chunks[1].length, 1);

    const parsed = hook.parseEdgeTranslateResponse(
      [
        { translations: [{ text: '查找笔记', to: 'zh-Hans' }] },
        { translations: [{ text: 'Same', to: 'zh-Hans' }] },
        { translations: [{ text: '提取 Markdown', to: 'zh-Hans' }] }
      ],
      ['Find notes', 'Same', 'Extract Markdown']
    );
    assert.strictEqual(parsed['Find notes'], '查找笔记');
    assert.strictEqual(parsed['Same'], undefined);
    assert.strictEqual(parsed['Extract Markdown'], '提取 Markdown');
  }

  // Regression Test 12: Antigravity 2.41.1 upgrade banner, side panel setting, MCP tools, and plugin search placeholder.
  assert.strictEqual(translateString('Upgrade to Antigravity 2.41.1', false), '升级到 Antigravity 2.41.1');
  assert.strictEqual(
    translateString('Antigravity is now available to Google Workspace accounts. Upgrade to 2.41.1 today to get all of the capabilities!', false),
    'Antigravity 现已向 Google Workspace 账号开放。立即升级至 2.41.1 以体验全部功能！'
  );
  assert.strictEqual(translateString('Side Panel', false), '侧边面板');
  assert.strictEqual(translateString('Floating chat input', false), '悬浮对话输入框');
  assert.strictEqual(
    translateString('Show a floating input bar at the bottom when the side panel is maximized.', false),
    '当侧边面板最大化时，在底部显示悬浮输入框。'
  );
  assert.strictEqual(translateString('Mcp Tools', false), 'MCP 工具');
  assert.strictEqual(translateString('140 tools', false), '140 个工具');
  assert.strictEqual(translateString('1 tool', false), '1 个工具');
  assert.strictEqual(translateString('Hide tools', false), '隐藏工具');
  assert.strictEqual(translateString('Show tools', false), '显示工具');
  assert.strictEqual(translateString('Search plugins...', true), '搜索插件...');
  assert.strictEqual(translateString('Search plugins\u2026', true), '搜索插件...');
  assert.strictEqual(translateString('Refreshing...', false), '正在刷新...');
  assert.strictEqual(translateString('Refreshing\u2026', false), '正在刷新...');
  assert.ok(
    translateString('Guide and live docs workflow for Google Antigravity (AGY, `agy` CLI, App, IDE, extensions, Python SDK). Activate for questions on Antigravity features, models, sign-in, plans, Google Workspace,...', false).includes('官方指南与实时文档查询工作流'),
    'antigravity-guide skill description must translate'
  );
  assert.strictEqual(translateString('Offline', false), '离线');
  assert.strictEqual(translateString('· Offline', false), '· 离线');
  assert.strictEqual(translateString('keinx-home-deep-titan · Offline', false), 'keinx-home-deep-titan · 离线');
  assert.strictEqual(translateString('Online', false), '在线');
  assert.strictEqual(translateString('keinx-home-deep-titan · Online', false), 'keinx-home-deep-titan · 在线');
  assert.strictEqual(translateString('Its projects appear when it reconnects.', false), '重新连接后将显示其项目。');
  assert.strictEqual(translateString('Refresh plan and quota', false), '刷新方案与配额');
  assert.strictEqual(translateString('Refresh plan and quota', true), '刷新方案与配额');
  assert.strictEqual(translateString(' Customize Sidebar).', false), ' 自定义侧边栏）中查看已归档对话。');
  assert.strictEqual(translateString('Restore Conversation', false), '恢复对话');
  assert.strictEqual(translateString('Restore Conversation', true), '恢复对话');
  assert.strictEqual(translateString('Conversation Unarchived', false), '对话已取消归档');
  assert.strictEqual(
    translateString('The next evolution of Gemini models for efficient, fast tasks.', false),
    '面向高效、快速任务的下一代 Gemini 演进模型。'
  );
  assert.strictEqual(
    translateString('The precursor to Helium for speed and efficiency', false),
    '面向速度与效率的 Helium 前代模型'
  );
  assert.strictEqual(translateString('Robotics & Hardware Engineering', false), '机器人与硬件工程');
  assert.strictEqual(
    translateString('Configure your interface layout, chat input, application behavior, and workspace defaults.', false),
    '配置界面布局、对话输入、应用行为与工作区默认选项。'
  );
  assert.strictEqual(translateString('1 update', false), '1 条更新');
  assert.strictEqual(translateString('3 updates', false), '3 条更新');
  assert.strictEqual(translateString('· 1 update', false), '· 1 条更新');
  assert.strictEqual(translateString('Worked for 55s · 1 update', false), '已耗时 55 秒 · 1 条更新');
  assert.strictEqual(
    translateString('Configure voice mode and speech dictation preferences.', false),
    '配置语音模式与语音听写偏好设置。'
  );
  assert.strictEqual(translateString('Agent', false), '智能体');
  assert.strictEqual(translateString('AGENT', false), '智能体');
  assert.strictEqual(
    translateString('Control what the agent can access and run without asking for approval.', false),
    '控制智能体无需请求批准即可访问与运行的内容。'
  );
  assert.strictEqual(translateString('Environments', false), '环境');
  assert.strictEqual(
    translateString('Configure remote control, network secrets, environment variables, and runtime settings for your local and remote environments.', false),
    '为你的本地与远程环境配置远程控制、网络密钥、环境变量与运行时设置。'
  );
  assert.ok(
    translateString('Create, customize, and package UI theme plugins (color palettes, syntax highlighting, and optional Home and Chat wallpapers). Use when the user types /theme or asks to create, make, customize,...', false).includes('UI 主题插件'),
    'theme skill description must translate'
  );
  assert.strictEqual(translateString('Explored file, ran commands, edited files', false), '已浏览文件、运行多条命令、编辑多个文件');
  assert.strictEqual(translateString('Explored files, ran command, edited files', false), '已浏览文件、运行命令、编辑多个文件');
  assert.strictEqual(translateString('Start Voice Recording', false), '开始语音录制');
  assert.strictEqual(translateString('Stop Voice Recording', false), '停止语音录制');
  assert.strictEqual(translateString('Configure default behaviors, skills, and MCP servers.', false), '配置默认行为、技能与 MCP 服务。');
  assert.strictEqual(translateString('Full machine', false), '整机访问');
  assert.strictEqual(translateString('Turbo mode', false), '极速模式');
  assert.strictEqual(translateString('Security preset', false), '安全预设');
  assert.strictEqual(translateString('Outside of folders file access policy', false), '工作文件夹外的文件访问策略');
  assert.strictEqual(translateString('Always Ask', false), '始终询问');
  assert.strictEqual(translateString('Terminal command auto execution', false), '终端命令自动执行');
  assert.strictEqual(translateString('Require Review', false), '需要审查');
  assert.strictEqual(translateString('Enable sandbox mode', false), '启用沙盒模式');
  assert.strictEqual(translateString('Terminal & Tooling Permissions', false), '终端与工具权限');
  assert.strictEqual(translateString('Commands outside sandbox', false), '沙盒外命令');
  assert.strictEqual(translateString('Commands Outside Sandbox', false), '沙盒外命令');
  assert.strictEqual(translateString('Configure allowed commands outside the sandbox.', false), '配置允许在沙盒外执行的命令。');
  assert.strictEqual(translateString('Allow/deny agent command execution outside the sandbox.', false), '允许/拒绝智能体在沙盒外执行命令。');
  assert.strictEqual(translateString('Too many files to upload', false), '上传的文件过多');
  assert.strictEqual(translateString('You can attach up to 5 files per message.', false), '每条消息最多可附加 5 个文件。');
  assert.strictEqual(
    translateString('Try attaching fewer files at once or splitting large folders into smaller uploads.', false),
    '请尝试一次附加更少的文件，或将大型文件夹拆分为多次上传。'
  );
  assert.strictEqual(
    translateString('Direct upload limits: up to 5 files and 20 MB per message, or 1,000 files per folder.', false),
    '直接上传限制：每条消息最多 5 个文件且不超过 20 MB，每个文件夹最多 1,000 个文件。'
  );
  assert.strictEqual(translateString('Browser JavaScript execution policy', false), '浏览器 JavaScript 执行策略');
  assert.strictEqual(
    translateString('Controls whether the agent can run custom JavaScript to automate complex browser actions.', false),
    '控制智能体是否可运行自定义 JavaScript 以自动化复杂的浏览器操作。'
  );
  assert.strictEqual(
    translateString('Configure allowed and denied URLs for the browser subagent (invoked with /browser). Requires ', false),
    '配置浏览器子智能体（使用 /browser 调用）允许与拒绝访问的网址。需要 '
  );
  assert.strictEqual(translateString('Block all browser JavaScript execution.', false), '阻止所有浏览器 JavaScript 执行。');
  assert.strictEqual(translateString('Prompt for approval before running browser scripts.', false), '在运行浏览器脚本前请求批准。');
  assert.strictEqual(translateString('Allow full browser script execution without prompting.', false), '允许直接执行所有浏览器脚本，无需提示确认。');
  assert.strictEqual(translateString('Exited with code 1', false), '已退出，退出码 1');
  assert.strictEqual(translateString('· Exited with code 127', false), '· 已退出，退出码 127');
  assert.strictEqual(translateString('Preparing tool calls (7)', false), '正在准备工具调用（7）');
  assert.strictEqual(translateString('Preparing tool calls', false), '正在准备工具调用');
  assert.strictEqual(
    translateString('Configure model selection, orchestrator routing, and API keys.', false),
    '配置模型选择、编排器路由与 API 密钥。'
  );
  assert.strictEqual(
    translateString('Manage your plan, model quota, and credits.', false),
    '管理你的方案、模型配额与积分。'
  );
  assert.strictEqual(translateString('No Model Selected', false), '未选择模型');
  assert.strictEqual(translateString('No model selected', false), '未选择模型');
}

// Regression Test 13: extractLiteralContains skips redundant suffix & extractBucket buckets literal punctuation prefixes.
{
  const { patterns: testPats, fallbackPatterns: testFallbacks, translateString: txMeta } = createTranslator({
    exact: {},
    patterns: [
      { regex: '^·\\s*(\\d+)\\s+updates?$', replace: '· $1 条更新' },
      { regex: '^(.+?)\\s+middleToken\\s+endSuffix$', replace: '$1 中间 结尾' },
      { regex: '^(\\d+)\\s+endOnly$', replace: '$1 仅结尾' }
    ]
  });
  assert.strictEqual(txMeta('· 3 updates', false), '· 3 条更新');
  assert.strictEqual(txMeta('foo middleToken endSuffix', false), 'foo 中间 结尾');
  assert.strictEqual(txMeta('7 endOnly', false), '7 仅结尾');
  // '·'-prefixed pattern must be bucketed (not in fallbackPatterns).
  assert.ok(!testFallbacks.some((p) => p.re.source.startsWith('^·')), 'literal punctuation prefix rule must be bucketed');
  const midPat = testPats.find((p) => p.re.source.includes('middleToken'));
  assert.ok(midPat && midPat.suffix === 'endSuffix' && midPat.contains === 'middleToken', 'contains must pick non-suffix literal token');
  const endPat = testPats.find((p) => p.re.source.includes('endOnly'));
  assert.ok(endPat && endPat.suffix === 'endOnly' && endPat.contains === undefined, 'contains must skip literal already covered by suffix');
}

// Performance check (5000 unmatched lookups).
const t0 = Date.now();
for (let i = 0; i < 5000; i++) {
  translateString('Some unmatched English text string number ' + i, false);
}
const elapsedMs = Date.now() - t0;
console.log('ALL JS I18N TESTS PASSED (5000 unmatched lookups: ' + elapsedMs + 'ms)');
