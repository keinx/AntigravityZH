'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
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
const i18nSrc = fs.readFileSync(path.join(__dirname, 'renderer_i18n.js'), 'utf8');
assert.ok(i18nSrc.includes("if (n.tagName === 'TEXTAREA' || n.isContentEditable)"), 'walkAndTranslate must still translate placeholder/aria-label attributes on textarea elements');
assert.ok(i18nSrc.includes('originalTextMap = new WeakMap();'), 'restoreOriginalDom must clear originalTextMap to avoid stale restoration after repeated toggles');
assert.ok(!i18nSrc.includes('if (tryTranslateConsecutiveTextRuns(parent, true)) return;'), 'walkAndTranslate(textNode) must not return early before translating sibling text node');
assert.ok(i18nSrc.includes("const TEXT_ANCESTOR_SKIP_TAGS = 'pre,code,textarea,script,style,noscript,svg,math';"), 'must skip text inside pre/code/textarea/svg/math ancestors');
assert.ok(i18nSrc.includes('el.closest(textSkipSelector)'), 'isHotSkipTarget and shouldSkipTextContainer must check merged textSkipSelector');
assert.ok(i18nSrc.includes('const failedAt = failedAutoTexts.get(norm);'), 'scheduleAutoTranslate must bail out on failedAutoTexts before binding nodes');
assert.ok(i18nSrc.includes('Date.now() - failedAt < AUTO_FAIL_COOLDOWN_MS'), 'failed auto-translations must retry after a cooldown instead of being blacklisted forever');
assert.ok(i18nSrc.includes('walkAndTranslate(document.body, true);'), 're-enabling autoTranslate must recheck untranslated nodes without wiping lastProcessed');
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

// Performance check (5000 unmatched lookups).
const t0 = Date.now();
for (let i = 0; i < 5000; i++) {
  translateString('Some unmatched English text string number ' + i, false);
}
const elapsedMs = Date.now() - t0;
console.log('ALL JS I18N TESTS PASSED (5000 unmatched lookups: ' + elapsedMs + 'ms)');
