// Shared only by this extension's content scripts in Chrome's isolated world.
const BVS = {
  page: '#mirror-vdcon, .video-container-v1',
  left: '.left-container',
  right: '.right-container',
  wrap: '#playerWrap, .player-wrap',
  player: '#bilibili-player .bpx-player-container, .bpx-player-container[data-screen]',
  send: '.bpx-player-sending-area',
  bar: '.bpx-player-control-bottom',
  leftBar: '.bpx-player-control-bottom-left',
  rightBar: '.bpx-player-control-bottom-right',
  play: '.bpx-player-ctrl-play, [aria-label="播放/暂停"]',
  volume: '.bpx-player-ctrl-volume, [aria-label="音量"]',
  skip: [
    '.bpx-player-ctrl-prev', '.bpx-player-ctrl-next', '.bpx-player-ctrl-previous',
    '[aria-label="上一个"]', '[aria-label="下一个"]', '[aria-label="上一集"]',
    '[aria-label="下一集"]', '[aria-label="上一P"]', '[aria-label="下一P"]'
  ].join(','),
  menus: [
    ['quality', '.bpx-player-ctrl-quality, [aria-label="清晰度"]',
      '.bpx-player-ctrl-quality-menu-wrap, .bpx-player-ctrl-quality-menu'],
    ['rate', '.bpx-player-ctrl-playbackrate, [aria-label="倍速"]',
      '.bpx-player-ctrl-playbackrate-menu'],
    ['subtitle', '.bpx-player-ctrl-subtitle, [aria-label="字幕"]',
      '.bpx-player-ctrl-subtitle-box, .bpx-player-ctrl-subtitle-menu'],
    ['setting', '.bpx-player-ctrl-setting, [aria-label="设置"]',
      '.bpx-player-ctrl-setting-box, .bpx-player-ctrl-setting-menu'],
    ['episodes',
      '.bpx-player-ctrl-eplist, .bpx-player-ctrl-playlist, .bpx-player-ctrl-episodes, [aria-label="选集"]',
      '[class*="-eplist-menu"], [class*="-playlist-menu"], [class*="-episodes-menu"], [class*="-eplist-box"], [class*="-playlist-box"]']
  ],
  genericPanel: ':scope > [role="menu"], :scope > [role="listbox"], :scope > [class$="-menu"], :scope > [class$="-menu-wrap"]'
};
