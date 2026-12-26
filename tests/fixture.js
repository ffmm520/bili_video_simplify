const $ = selector => document.querySelector(selector);
const ctrl = name => $('.bpx-player-ctrl-' + name);
const shown = element => element.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
const tick = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
const key = (node, key) => node.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
function check(result, message) {
  if (!result) throw Error(message);
}

async function test(width, height) {
  const player = $('#delayed-player').content.firstElementChild;
  const barBeforeReady = player.querySelector(BVS.bar);
  const controlParent = barBeforeReady.parentElement;
  barBeforeReady.remove();
  const send = player.querySelector(BVS.send);
  send.remove();
  const stop = BVS.start(() => true);
  const wrap = $(BVS.wrap);
  const placeholder = $('#bilibili-player-placeholder');
  check(!$(BVS.player) && wrap.getBoundingClientRect().bottom <= $('#viewbox_report').getBoundingClientRect().top,
    '播放器脚本未加载时标题已经在下方');
  if (width >= 1000) {
    check($('[data-bvs-layout]') && placeholder.offsetHeight === wrap.offsetHeight, '首屏占位与双栏布局');
  }
  const reserved = wrap.offsetHeight;
  placeholder.remove();
  $('#bilibili-player').append(player);
  await tick();
  check(!$(BVS.bar) && wrap.offsetHeight === reserved, '控制栏未加载时保留首屏高度');
  controlParent.append(barBeforeReady);
  await tick();
  const volume = ctrl('volume');
  const original = $(BVS.rightBar);
  let changed = 0;
  volume.onclick = () => changed++;
  const rightColumn = $(BVS.right);
  rightColumn.remove();
  await tick();
  check(!$('[data-bvs-layout]'), '右栏未就绪时保留原布局');
  $(BVS.page).append(rightColumn);
  player.append(send);
  await tick();
  await tick();
  check(wrap.offsetHeight === reserved, `弹幕栏加载前后高度 ${reserved} → ${wrap.offsetHeight}，视口 ${width}`);
  check(innerWidth === width && innerHeight === height, '窗口尺寸');
  const left = $(BVS.left).getBoundingClientRect();
  const right = $(BVS.right).getBoundingClientRect();
  const picture = $('.bpx-player-video-area').getBoundingClientRect();
  const info = $('#viewbox_report');
  const belowPlayer = () => info.getBoundingClientRect().top >= $(BVS.wrap).getBoundingClientRect().bottom;
  check(belowPlayer() && info.getBoundingClientRect().bottom <= $('.toolbar').getBoundingClientRect().top,
    '标题与播放信息位于弹幕栏下方、操作栏上方');
  check(picture.top === left.top + 12, '播放器上方不保留原来的标题占位');
  if (width >= 1000) {
    check(left.left >= 15 && left.left <= 33 && Math.abs(right.right + left.left - document.body.clientWidth) < 2, `页面边距 ${left.left} ${right.right} ${document.body.clientWidth}`);
    check(Math.round(right.left - left.right) === 24 && right.width >= 320 && right.width <= 400, '右栏宽度与间隔');
    check(picture.bottom <= height && picture.width === left.width, '视频画面完整可见');
    check(Math.abs(picture.height - Math.min(left.width * 9/16, height - picture.top - 8)) < 2, '视频高度');
  } else {
    check(!$('[data-bvs-layout]'), '窄窗口恢复');
  }
  // Simulate BPX switching to a floating player after scrolling past the frame.
  send.style.height = '50px';
  await tick();
  const comments = $('.comments');
  const before = comments.getBoundingClientRect();
  scrollTo(0, Math.ceil(before.top));
  await tick();
  check(wrap.getBoundingClientRect().bottom < 0, '播放器滚出视口');
  player.dataset.screen = 'mini';
  await tick();
  const after = comments.getBoundingClientRect();
  const sidebar = rightColumn.getBoundingClientRect();
  check(after.left === before.left && after.width === before.width &&
    sidebar.left === right.left && sidebar.width === right.width, '小窗模式下评论区和推荐栏保持原位和宽度');
  check(belowPlayer() && after.top + scrollY === before.top, '切换小窗保留标题顺序和播放器占位');
  check(player.offsetWidth === 320 && player.offsetHeight === 180, '小窗沿用原生尺寸');
  // Return just far enough to see the bottom edge, where BPX leaves mini mode.
  scrollBy(0, Math.floor(wrap.getBoundingClientRect().bottom) - 2);
  await tick();
  const edgeY = scrollY;
  const edgeTop = comments.getBoundingClientRect().top;
  check(wrap.getBoundingClientRect().bottom > 0 && wrap.getBoundingClientRect().bottom <= 3,
    '向上滚动到播放器底部刚露出');
  // BPX may keep the danmaku row hidden until its controls finish restoring.
  send.hidden = true;
  player.dataset.screen = 'normal';
  await tick();
  const stayed = () => scrollY === edgeY && comments.getBoundingClientRect().top === edgeTop;
  check(stayed(),
    `播放器底部刚露出时评论不跳动，视口 ${width}，滚动位置 ${edgeY} → ${scrollY}`);
  send.hidden = false;
  await tick();
  check(stayed(), '弹幕栏恢复后滚动位置保持不变');
  scrollTo(0, 0);
  send.style.height = '';
  await tick();
  check(wrap.offsetHeight === reserved && player.getBoundingClientRect().width === left.width && belowPlayer(),
    '滚回顶部恢复播放器尺寸与标题顺序');
  check(!shown(ctrl('next')) && !shown(ctrl('prev')), '上下集隐藏');
  check(ctrl('play').nextElementSibling === volume, '音量位置');
  volume.click();
  check(changed === 1 && volume.querySelector('input'), '原生音量事件与滑杆');
  const quality = ctrl('quality');
  const panel = ctrl('quality-menu-wrap');
  quality.classList.add('hover');
  check(!shown(panel), '悬停不能打开菜单');
  quality.click();
  quality.classList.remove('hover');
  quality.dispatchEvent(new MouseEvent('mouseleave'));
  check(shown(panel), '点击展开，移出不收起');
  player.dataset.ctrlHidden = 'true';
  const entity = $('.bpx-player-control-entity');
  entity.style.display = 'none';
  check(shown(panel.querySelector('li')), '清晰度内层列表与自动隐藏');
  entity.style.display = '';
  check(getComputedStyle($('.bpx-player-control-wrap')).opacity === '1', '控制栏保持可见');
  delete player.dataset.ctrlHidden;
  quality.click();
  check(!shown(panel), '重复点击收起');
  key(quality, 'Enter');
  check(shown(panel), '键盘展开');
  key(quality, 'Escape');
  check(!shown(panel), 'Esc 收起');
  let selection = 0;
  panel.querySelector('li').onclick = () => selection++;
  quality.click();
  panel.querySelector('li').click();
  await tick();
  check(selection === 1 && !shown(panel), '原生清晰度选择');
  ctrl('playbackrate').click();
  check(shown(ctrl('playbackrate-menu')), '倍速展开');
  ctrl('setting').click();
  const settings = ctrl('setting-box');
  settings.firstChild.click();
  check(settings.firstChild.checked && shown(settings) && !shown(ctrl('playbackrate-menu')), '菜单互斥，设置开关不收起');
  ctrl('subtitle').click();
  check(shown(ctrl('subtitle-box')) && !$('[data-bvs-shortcut]'), '原生字幕菜单');
  document.body.click();
  check(!shown(ctrl('subtitle-box')), '外部点击');
  player.dataset.screen = 'full';
  const episodes = document.createElement('div');
  episodes.setAttribute('aria-label', '选集');
  episodes.innerHTML = '<div class="bpx-player-ctrl-eplist-menu-wrap"><button>第 2 集</button></div>';
  $(BVS.rightBar).prepend(episodes);
  await tick();
  check(!$('[data-bvs-layout]') && ctrl('play').nextElementSibling === volume, '全屏布局和音量');
  check(!shown(episodes.firstChild) && episodes.firstChild.offsetWidth > 0, '选集隐藏时可测量');
  episodes.click();
  check(shown(episodes.firstChild), '全屏选集');
  episodes.firstChild.firstChild.click();
  await tick();
  check(!shown(episodes.firstChild), '全屏选择后收起');
  episodes.remove();
  player.dataset.screen = 'web';
  await tick();
  check(!document.querySelector('[data-bvs-layout]'), '网页全屏不干预布局');
  player.dataset.screen = 'wide';
  await tick();
  check(!document.querySelector('[data-bvs-layout]') && !belowPlayer(), '宽屏不干预布局');
  player.dataset.screen = 'normal';
  await tick();
  check(belowPlayer(), '退出宽屏后恢复标题位置');
  stop();
  check(!belowPlayer(), '停用后还原标题位置');
  check(volume.parentElement === original && shown(ctrl('next')) && !$('[data-bvs-panel]'), '清理和还原');
  const end = BVS.start(() => true);
  const bar = $(BVS.bar);
  bar.replaceWith(template.querySelector('template').content.querySelector(BVS.bar).cloneNode(true));
  await tick();
  ctrl('quality').click();
  check(shown(ctrl('quality-menu-wrap')) && document.querySelectorAll(BVS.volume).length === 1, '控件重建');
  const subtitle = ctrl('subtitle');
  subtitle.querySelector('[data-action="close"]').remove();
  subtitle.replaceWith(subtitle.cloneNode(true));
  await tick();
  let toggles = 0;
  ctrl('subtitle').onclick = () => toggles++;
  ctrl('subtitle').click();
  check(toggles === 0 && shown(ctrl('subtitle-box')), '字幕按钮不直接切换');
  $('[data-bvs-shortcut]').click();
  check(toggles === 1 && !shown(ctrl('subtitle-box')), '字幕快捷开关');
  const late = document.createElement('div');
  late.className = 'bpx-player-ctrl-btn';
  $(BVS.rightBar).append(late);
  await tick();
  late.innerHTML = '<div role="menu" class="native">音轨</div>';
  await tick();
  late.click();
  check(shown(late.firstChild), '延迟加载菜单');
  end();
  // Reset the fixture, including original native attributes, for the next size.
  $(BVS.page).replaceWith(template.cloneNode(true));
  return width + ' × ' + height + ' 通过，画面 ' + Math.round(picture.width) + ' × ' + Math.round(picture.height);
}

let template;
window.addEventListener('message', async e => {
  if (e.source !== parent) return;
  try {
    parent.postMessage({ passed: await test(e.data.width, e.data.height) }, '*');
  } catch (error) {
    parent.postMessage({ error: error.message + '\n' + error.stack }, '*');
  }
});
tick().then(() => {
  if (!startedBeforeBody || !$('[data-bvs-video-first]') || $(BVS.player)) {
    parent.postMessage({ error: '文档开始阶段初始化失败' }, '*');
    return;
  }
  stopEarly();
  template = $(BVS.page).cloneNode(true);
  parent.postMessage('ready', '*');
});
