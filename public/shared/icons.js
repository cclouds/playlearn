/* PlayLearn V7.1–V8.0 · 原创矢量图标库（减少 Emoji 堆砌，保持清晰统一） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.PlayLearnIcons = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const PATHS = {
    play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>',
    home: '<path d="M4 11.2 12 4.5l8 6.7V19a1.5 1.5 0 0 1-1.5 1.5H14.5v-5.2h-5v5.2H5.5A1.5 1.5 0 0 1 4 19z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    games: '<rect x="3" y="7" width="18" height="11" rx="5.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M7.5 12.5h3M9 11v3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="15.2" cy="11.4" r="1.1" fill="currentColor"/><circle cx="17.2" cy="13.4" r="1.1" fill="currentColor"/>',
    companion: '<path d="M7 8.5 5 4.5l4.2 1.8a7 7 0 0 1 5.6 0L19 4.5l-2 4a6.6 6.6 0 0 1 1.5 4.2c0 3.7-2.9 6.3-6.5 6.3s-6.5-2.6-6.5-6.3c0-1.6.5-3.1 1.5-4.2Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="9.6" cy="12.4" r="1.1" fill="currentColor"/><circle cx="14.4" cy="12.4" r="1.1" fill="currentColor"/><path d="M10.4 15.2c.9.8 2.3.8 3.2 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    me: '<circle cx="12" cy="8.2" r="3.6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5.2 19.2c1.2-3.2 3.8-4.7 6.8-4.7s5.6 1.5 6.8 4.7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    search: '<circle cx="10.8" cy="10.8" r="6.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="m15.6 15.6 4.4 4.4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    star: '<path d="m12 3.6 2.5 5.1 5.6.8-4.1 4 1 5.6-5-2.7-5 2.7 1-5.6-4.1-4 5.6-.8z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    starFilled: '<path d="m12 3.6 2.5 5.1 5.6.8-4.1 4 1 5.6-5-2.7-5 2.7 1-5.6-4.1-4 5.6-.8z" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>',
    coin: '<circle cx="12" cy="12" r="8.5" fill="#FFB800" stroke="#9A5B00" stroke-width="1.8"/><circle cx="12" cy="12" r="5.3" fill="#FFE073"/><path d="M12 8.7v6.6M10.2 10.6h3.6" stroke="#9A5B00" stroke-width="1.7" stroke-linecap="round"/>',
    flame: '<path d="M12.3 3.2c1.4 2.5 4.4 4.4 4.4 8.2a5.5 5.5 0 0 1-11 0c0-2.1 1.1-3.9 2.3-5.1.2 1.4 1.1 2.2 2 2.2-.3-2.1.6-4.1 2.3-5.3Z" fill="#FF7A2F" stroke="#B83B0B" stroke-width="1.5" stroke-linejoin="round"/>',
    parent: '<circle cx="9" cy="8.2" r="2.8" fill="none" stroke="currentColor" stroke-width="1.9"/><circle cx="16.2" cy="9.4" r="2.2" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M4.2 18.6c.8-2.7 2.6-4.1 4.8-4.1s4 1.4 4.8 4.1M13.6 18.6c.6-2 1.9-3.1 3.4-3.1 1.4 0 2.5.9 3.1 2.6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
    lock: '<rect x="5" y="10.5" width="14" height="9.5" rx="2.8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8.5 10.5V7.8a3.5 3.5 0 0 1 7 0v2.7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="15.2" r="1.4" fill="currentColor"/>',
    audioOn: '<path d="M4.5 9.8h3.6l4.6-3.8v12l-4.6-3.8H4.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M16 9a4.4 4.4 0 0 1 0 6M18.6 6.6a7.6 7.6 0 0 1 0 10.8" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
    audioOff: '<path d="M4.5 9.8h3.6l4.6-3.8v12l-4.6-3.8H4.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="m16 9.5 4.5 5M20.5 9.5l-4.5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    motion: '<path d="m12 3.5 1.8 4.6 4.7 1.9-4.7 1.8-1.8 4.7-1.8-4.7-4.7-1.8 4.7-1.9z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><circle cx="18.5" cy="17.5" r="1.6" fill="currentColor"/>',
    fullscreen: '<path d="M4.5 9V5.5A1 1 0 0 1 5.5 4.5H9M15 4.5h3.5a1 1 0 0 1 1 1V9M19.5 15v3.5a1 1 0 0 1-1 1H15M9 19.5H5.5a1 1 0 0 1-1-1V15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    exitFullscreen: '<path d="M9 4.5V8a1 1 0 0 1-1 1H4.5M15 4.5V8a1 1 0 0 0 1 1h3.5M15 19.5V16a1 1 0 0 1 1-1h3.5M9 19.5V16a1 1 0 0 0-1-1H4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    pause: '<rect x="6.5" y="5" width="4" height="14" rx="1.6" fill="currentColor"/><rect x="13.5" y="5" width="4" height="14" rx="1.6" fill="currentColor"/>',
    restart: '<path d="M19 12a7 7 0 1 1-2.1-5" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><path d="M17 3.8v3.9h-3.9" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>',
    menu: '<path d="M4.5 7h15M4.5 12h15M4.5 17h15" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    arrowLeft: '<path d="M15 6 9 12l6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
    arrowRight: '<path d="m9 6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
    close: '<path d="m6.5 6.5 11 11M17.5 6.5l-11 11" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    check: '<path d="m5.5 12.5 4.2 4.2 8.8-9.2" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>',
    trophy: '<path d="M7 5h10v4.8a5 5 0 0 1-10 0zM7 6.5H4.5a2 2 0 0 0 0 4H7M17 6.5h2.5a2 2 0 0 1 0 4H17M12 14.8v4.2M8.5 19h7" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
    chart: '<path d="M5 18.5h14M7.5 16v-5M12 16V7.5M16.5 16v-8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    book: '<path d="M4.5 6.2A2.2 2.2 0 0 1 6.7 4H12v15.5H6.7a2.2 2.2 0 0 0-2.2 2.2zM19.5 6.2A2.2 2.2 0 0 0 17.3 4H12v15.5h5.3a2.2 2.2 0 0 1 2.2 2.2z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>',
    camera: '<rect x="3.5" y="7" width="17" height="12.5" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8.5 7 10 4.8h4L15.5 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="13.2" r="3" fill="none" stroke="currentColor" stroke-width="2"/>',
    sync: '<path d="M7.2 16.5H17a3.5 3.5 0 0 0 .5-6.9A5.2 5.2 0 0 0 7.4 8a4 4 0 0 0-.2 8.5Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>',
    backup: '<path d="M12 4.5v10m0 0-3.5-3.5M12 14.5l3.5-3.5M5 18.5h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    shield: '<path d="M12 3.8 18.5 6.5v5.3c0 4.3-2.7 7.1-6.5 8.6-3.8-1.5-6.5-4.3-6.5-8.6V6.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    map: '<path d="m4.5 6.5 5-2 5 2 5-2v13l-5 2-5-2-5 2zM9.5 4.5v13M14.5 6.5v13" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>',
    bag: '<rect x="5" y="8" width="14" height="12" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8.8 8V6.5a3.2 3.2 0 0 1 6.4 0V8" fill="none" stroke="currentColor" stroke-width="2"/>',
    quest: '<rect x="5.5" y="4.5" width="13" height="15" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8.5 9.2h7M8.5 13h7M8.5 16.5h4.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
    settings: '<circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 4.2v2.1M12 17.7v2.1M4.2 12h2.1M17.7 12h2.1M6.5 6.5l1.5 1.5M16 16l1.5 1.5M17.5 6.5 16 8M8 16l-1.5 1.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    help: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9.6 9.4a2.5 2.5 0 0 1 4.7 1.1c0 1.6-2.3 2-2.3 3.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="16.9" r="1.1" fill="currentColor"/>',
    spark: '<path d="m12 3 2.2 6.2L20.5 12l-6.3 2.2L12 20.5l-2.2-6.3L3.5 12l6.3-2.8z" fill="currentColor"/>',
    adventure: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m15.6 8.4-2.2 5.2-5 2 2.2-5.2z" fill="currentColor"/>',
    arena: '<path d="M6 18 18 6M14.5 5.5l4 4M5.5 14.5l4 4" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><path d="M18 18 6 6" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>',
    creative: '<path d="M12 4.5a7.5 7.5 0 1 0 0 15h1.5a2 2 0 0 0 0-4h-1a1.5 1.5 0 0 1 0-3H16a3.5 3.5 0 0 0 0-7z" fill="none" stroke="currentColor" stroke-width="1.9"/><circle cx="8.5" cy="10" r="1" fill="currentColor"/><circle cx="11.5" cy="7.8" r="1" fill="currentColor"/><circle cx="15.2" cy="9" r="1" fill="currentColor"/>',
    lab: '<path d="M9.5 4.5h5M10.5 4.5v5.2L6.2 17a2 2 0 0 0 1.7 3h8.2a2 2 0 0 0 1.7-3l-4.3-7.3V4.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M8.5 15h7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    device: '<rect x="6" y="3.5" width="12" height="17" rx="2.6" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="17.2" r="1" fill="currentColor"/>'
  };

  function icon(name, opts) {
    const o = opts || {};
    const size = Number(o.size) || 18;
    const cls = o.className ? ` ${o.className}` : '';
    const inner = PATHS[name] || PATHS.spark;
    return `<svg class="pl-ico${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${inner}</svg>`;
  }

  return {
    PATHS,
    icon,
    listNames: () => Object.keys(PATHS)
  };
});
