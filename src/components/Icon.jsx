const P = {
  folder: 'M3.5 7.5A1.5 1.5 0 0 1 5 6h4.3l2 2.2H19a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 19.2H5a1.5 1.5 0 0 1-1.5-1.5z',
  chat: 'M4.5 6.5A2.5 2.5 0 0 1 7 4h10a2.5 2.5 0 0 1 2.5 2.5v7A2.5 2.5 0 0 1 17 16h-6.5l-4 3.5V16H7a2.5 2.5 0 0 1-2.5-2.5zM8.5 9h7M8.5 12h4.5',
  home: 'M4 11.5 12 5l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H15v-5.5H9v5.5H5.5A1.5 1.5 0 0 1 4 19z',
  book: 'M5 4.5h5.5A2.5 2.5 0 0 1 13 7v13a2 2 0 0 0-2-2H5zM19 4.5h-3.5A2.5 2.5 0 0 0 13 7v13a2 2 0 0 1 2-2h4z',
  chart: 'M5 20V10M12 20V4M19 20v-7',
  gear: 'M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM19.4 13.5l1.6 1.2-2 3.4-1.9-.7a7 7 0 0 1-1.7 1l-.3 2h-4l-.3-2a7 7 0 0 1-1.7-1l-1.9.7-2-3.4 1.6-1.2a7 7 0 0 1 0-2L3 10.3l2-3.4 1.9.7a7 7 0 0 1 1.7-1l.3-2h4l.3 2a7 7 0 0 1 1.7 1l1.9-.7 2 3.4-1.6 1.2a7 7 0 0 1 0 2z',
  plus: 'M12 5v14M5 12h14',
  close: 'M6 6l12 12M18 6 6 18',
  back: 'M15 5l-7 7 7 7',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  bulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z',
  key: 'M14.5 9.5a3.5 3.5 0 1 1-1-2.5M13.5 7 20 13.5M17 10.5l2-2M15 12.5l1.5-1.5',
  doc: 'M7 3.5h7l4 4V19a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 19V5a1.5 1.5 0 0 1 1-1.5zM14 3.5V8h4M9 13h6M9 16.5h4',
  upload: 'M12 16V4M7 9l5-5 5 5M5 15v3.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V15',
  trash: 'M5 7h14M10 11v6M14 11v6M6.5 7l1 12.5A1.5 1.5 0 0 0 9 21h6a1.5 1.5 0 0 0 1.5-1.5l1-12.5M9.5 7V4.5h5V7',
  cloud: 'M7 18.5h10a4 4 0 0 0 .7-7.9A5.5 5.5 0 0 0 7.1 9.1 4.7 4.7 0 0 0 7 18.5z',
  play: 'M8 5.5v13l10.5-6.5z',
  skip: 'M6 6l8 6-8 6zM17 6v12',
  snow: 'M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.5V12l3 2',
  refresh: 'M20 11a8 8 0 0 0-14.5-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.5 4.5L20 16M20 20v-4h-4',
  zoom: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5 20 20M10.5 7.5v6M7.5 10.5h6',
  download: 'M12 4v12M7 11l5 5 5-5M5 20h14',
  moon: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z',
  sun: 'M12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4',
  cards: 'M8.5 6.5h10A1.5 1.5 0 0 1 20 8v10.5a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 7 18.5V8a1.5 1.5 0 0 1 1.5-1.5zM4 15.5V5.5A1.5 1.5 0 0 1 5.5 4H15',
  flip: 'M4 12a8 8 0 0 1 13.7-5.6L20 8.5M20 4v4.5h-4.5M20 12a8 8 0 0 1-13.7 5.6L4 15.5M4 20v-4.5h4.5',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
  eyeoff: 'M3 3l18 18M10.6 6.1A9.7 9.7 0 0 1 12 6c5 0 8.5 4 9.5 6-.4.9-1.3 2.2-2.6 3.4M6.6 7.6C4.6 8.9 3.2 10.7 2.5 12c1 2 4.5 6 9.5 6 1.6 0 3-.4 4.3-1M9.9 9.9a3 3 0 0 0 4.2 4.2',
  history: 'M4 12a8 8 0 1 0 2.4-5.7L4 8.5M4 4v4.5h4.5M12 8v4.5l3 1.5',
  trophy: 'M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5a3.5 3.5 0 0 0 3.7 4M16 6h3.5a3.5 3.5 0 0 1-3.7 4M12 13v4M8.5 20.5h7M10 17h4',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3.5 9h17M3.5 15h17M12 3c2.5 2.6 3.6 5.6 3.6 9s-1.1 6.4-3.6 9c-2.5-2.6-3.6-5.6-3.6-9S9.5 5.6 12 3z',
  mic: 'M12 3.5a3 3 0 0 1 3 3V12a3 3 0 0 1-6 0V6.5a3 3 0 0 1 3-3zM6 11.5a6 6 0 0 0 12 0M12 17.5V21M9 21h6',
  speaker: 'M4 9.5h3.5L12 5.5v13l-4.5-4H4zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11',
  stop: 'M7 7h10v10H7z',
  shuffle: 'M4 7h3.5c4 0 5 10 9 10H20M4 17h3.5c1.6 0 2.7-1.6 3.6-3.5M14 9.5c.7-1.4 1.6-2.5 2.5-2.5H20M17.5 4.5 20 7l-2.5 2.5M17.5 14.5 20 17l-2.5 2.5',
  qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM7 7h.01M17 7h.01M7 17h.01M14 14h2.5v2.5H14zM17.5 17.5H20V20h-2.5zM14 20h2M20 14v1.5',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  camera: 'M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.5-2.5h6L16.5 7h2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5zM12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  calendar: 'M5.5 5h13A1.5 1.5 0 0 1 20 6.5v12a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5v-12A1.5 1.5 0 0 1 5.5 5zM4 10h16M8.5 3v4M15.5 3v4M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01',
  mindmap: 'M12 14.6a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2zM5 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM19 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM5 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM19 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM10 10.2 6.4 6.4M14 10.2l3.6-3.8M10 13.8l-3.6 3.8M14 13.8l3.6 3.8',
  share: 'M12 15V4M8 7.5 12 3.5l4 4M6 11v8.5A1.5 1.5 0 0 0 7.5 21h9a1.5 1.5 0 0 0 1.5-1.5V11',
  external: 'M14 4h6v6M20 4l-9 9M18 14v4.5A1.5 1.5 0 0 1 16.5 20h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10',
  copy: 'M9 9h10.5v11.5H9zM15 9V4.5H4.5V15H9',
  monitor: 'M3.5 5h17v11h-17zM9 20h6M12 16v4',
  phone: 'M8 3h8a1.5 1.5 0 0 1 1.5 1.5v15A1.5 1.5 0 0 1 16 21H8a1.5 1.5 0 0 1-1.5-1.5v-15A1.5 1.5 0 0 1 8 3zM11 18h2',
  search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5 20 20',
  bag: 'M5.5 8h13l-1 12.5h-11zM9 8V6.5a3 3 0 0 1 6 0V8',
  clip: 'M21 11.5l-8.6 8.6a5 5 0 0 1-7.1-7.1l8.6-8.6a3.3 3.3 0 0 1 4.7 4.7l-8.6 8.6a1.7 1.7 0 0 1-2.4-2.4l7.9-7.9',
  poll: 'M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM7 8h6M7 12h10M7 16h4',
  sparkle: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z',
  chevron: 'M9 5.5l6.5 6.5L9 18.5',
  tools: 'M5.5 4h4A1.5 1.5 0 0 1 11 5.5v4A1.5 1.5 0 0 1 9.5 11h-4A1.5 1.5 0 0 1 4 9.5v-4A1.5 1.5 0 0 1 5.5 4zM14.5 4h4A1.5 1.5 0 0 1 20 5.5v4a1.5 1.5 0 0 1-1.5 1.5h-4A1.5 1.5 0 0 1 13 9.5v-4A1.5 1.5 0 0 1 14.5 4zM5.5 13h4a1.5 1.5 0 0 1 1.5 1.5v4A1.5 1.5 0 0 1 9.5 20h-4A1.5 1.5 0 0 1 4 18.5v-4A1.5 1.5 0 0 1 5.5 13zM16.5 13v7M13 16.5h7',
  print: 'M7 9V3.5h10V9M7 17.5H5A1.5 1.5 0 0 1 3.5 16v-5.5A1.5 1.5 0 0 1 5 9h14a1.5 1.5 0 0 1 1.5 1.5V16a1.5 1.5 0 0 1-1.5 1.5h-2M7 14h10v6.5H7z',
  bolt: 'M13 2.5 5 13.5h6l-1 8 8-11h-6z',
  game: 'M7.5 8h9a4.5 4.5 0 0 1 4.4 5.5l-.8 3.6a2.2 2.2 0 0 1-3.8 1L14.5 16h-5l-1.8 2.1a2.2 2.2 0 0 1-3.8-1l-.8-3.6A4.5 4.5 0 0 1 7.5 8zM8 11v3M6.5 12.5h3M15.5 11.5h.01M17.5 13.5h.01',
  image: 'M4.5 4.5h15v15h-15zM4.5 16l4.5-4.5 4 4 2.5-2.5 4 4M15 9.5h.01',
  note: 'M6 3.5h9l4 4v13H6zM14.5 3.5v4.5h4.5M9 12.5h7M9 16h5',
  read: 'M3.5 5.5c3-1 5.8-.6 8.5 1.3 2.7-1.9 5.5-2.3 8.5-1.3V19c-3-1-5.8-.6-8.5 1.3C9.3 18.4 6.5 18 3.5 19zM12 6.8v13.5',
  ruler: 'M4 4v16h16zM8 13.5V16h2.5M4 8h2M4 12h2',
  atom: 'M12 13.2a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4zM12 16c-5 0-9-1.8-9-4s4-4 9-4 9 1.8 9 4-4 4-9 4zM8.5 14c-2.5-4.3-2.9-8.7-1-9.8s5.5 1.5 8 5.8 2.9 8.7 1 9.8-5.5-1.5-8-5.8zM15.5 14c2.5-4.3 2.9-8.7 1-9.8s-5.5 1.5-8 5.8-2.9 8.7-1 9.8 5.5-1.5 8-5.8z',
  flask: 'M9 3.5h6M10 3.5v6L4.9 18a1.7 1.7 0 0 0 1.5 2.5h11.2a1.7 1.7 0 0 0 1.5-2.5L14 9.5v-6M7.5 14.5h9',
  feather: 'M20 4c-7-.5-13 4-13.5 11.5L4 20M6.5 15.5c6 1 12-2.5 13.5-11.5M9 13l5-4.5M13 15.5h3',
  code: 'M8.5 7.5 4 12l4.5 4.5M15.5 7.5 20 12l-4.5 4.5M13.5 5l-3 14',
  wrench: 'M14.5 9.5a4.5 4.5 0 0 1 5.7-5.7L17.5 6.5l.5 2.5 2.3.3 0-.1a4.5 4.5 0 0 1-6 4.5L7.5 20.5a2.1 2.1 0 0 1-3-3z',
  compass: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15.5 8.5l-2 5-5 2 2-5z',
  warn: 'M12 4 2.8 19.5h18.4zM12 10v4.5M12 17h.01',
  lock: 'M6 10.5h12a1 1 0 0 1 1 1V19a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19v-7.5a1 1 0 0 1 1-1zM8 10.5V8a4 4 0 0 1 8 0v2.5',
  user: 'M12 11.5a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c.5-4 3.5-6 7.5-6s7 2 7.5 6',
  users: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 19.5c.4-3.5 3-5.5 6.5-5.5s6.1 2 6.5 5.5M15.5 4.3a3.5 3.5 0 0 1 0 6.4M18 14.5c2 .7 3.2 2.5 3.5 5',
  crown: 'M4 8l4 4 4-6.5 4 6.5 4-4-1.5 10h-13z',
  pin: 'M9 3.5h6l-1 6 3.5 3.5h-11L10 9.5zM12 13v7.5',
  bell: 'M6 10a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4S6 15 6 10zM10 20h4',
  belloff: 'M7.5 6A6 6 0 0 1 18 10c0 2.5.5 4.1 1 5.1M16.5 16.5H4S6 15 6 10c0-.5.1-1 .2-1.5M10 20h4M3.5 3.5l17 17',
  speakeroff: 'M4 9.5h3.5L12 5.5v13l-4.5-4H4zM16 9.5l5 5M21 9.5l-5 5',
  notebook: 'M7 3.5h10A1.5 1.5 0 0 1 18.5 5v14a1.5 1.5 0 0 1-1.5 1.5H7zM7 3.5v17M4.5 8H7M4.5 12H7M4.5 16H7M11 8.5h4M11 12h4',
  flag: 'M5.5 21V4M5.5 4.5h12.5l-2.5 4 2.5 4H5.5',
  target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM12 12h.01',
  school: 'M3 9.5 12 5l9 4.5-9 4.5zM7 11.7V16c1.4 1.3 3 2 5 2s3.6-.7 5-2v-4.3M21 9.5V15',
  bagpack: 'M7 9.5A5 5 0 0 1 12 4.5a5 5 0 0 1 5 5V19a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 7 19zM10 4.8V3.5h4v1.3M9.5 9.5h5M9.5 20.5V15h5v5.5M7 13H4.5v5H7M17 13h2.5v5H17',
  palette: 'M12 3.5a8.5 8.5 0 1 0 0 17c1.5 0 2-1 1.7-2.2-.4-1.5.4-2.8 2-2.8h2.3a2.5 2.5 0 0 0 2.5-2.6C20.3 7.5 16.5 3.5 12 3.5zM8 11.5h.01M10.5 8h.01M14.5 8h.01',
  okc: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 12.3l2.8 2.7L16 9.5',
  koc: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9 9l6 6M15 9l-6 6',
  exit: 'M14 4H6.5A1.5 1.5 0 0 0 5 5.5v13A1.5 1.5 0 0 0 6.5 20H14M10 12h10.5M17 8.5l3.5 3.5-3.5 3.5',
  clipboard: 'M8.5 5H7a1.5 1.5 0 0 0-1.5 1.5v12.5A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5V6.5A1.5 1.5 0 0 0 17 5h-1.5M9 3.5h6v3H9zM9 11.5h6M9 15.5h4',
  hourglass: 'M6.5 3.5h11M6.5 20.5h11M8 3.5V7c0 2.5 4 3.5 4 5s-4 2.5-4 5v3.5M16 3.5V7c0 2.5-4 3.5-4 5s4 2.5 4 5v3.5',
  star: 'M12 3.8l2.5 5.2 5.7.8-4.1 4 1 5.7L12 16.8l-5.1 2.7 1-5.7-4.1-4 5.7-.8z',
  inbox: 'M4 13.5 6.5 5h11l2.5 8.5V19H4zM4 13.5h4.5l1.5 2.5h4l1.5-2.5H20',
  bug: 'M8 10a4 4 0 0 1 8 0v5a4 4 0 0 1-8 0zM9.5 6.5 8 4.5M14.5 6.5l1.5-2M8 11.5H4M8 15.5l-3.5 2.5M16 11.5h4M16 15.5l3.5 2.5M12 10v9',
  database: 'M12 9c4 0 7-1.2 7-2.7S16 3.5 12 3.5 5 4.7 5 6.3 8 9 12 9zM5 6.3v11.4c0 1.6 3 2.8 7 2.8s7-1.2 7-2.8V6.3M5 12c0 1.5 3 2.7 7 2.7s7-1.2 7-2.7',
  headphones: 'M4.5 15v-3a7.5 7.5 0 0 1 15 0v3M4.5 14.5h3v6H6A1.5 1.5 0 0 1 4.5 19zM19.5 14.5h-3v6H18a1.5 1.5 0 0 0 1.5-1.5z',
  repeat: 'M17 3.5 20.5 7 17 10.5M20 7H7a3.5 3.5 0 0 0-3.5 3.5V12M7 20.5 3.5 17 7 13.5M4 17h13a3.5 3.5 0 0 0 3.5-3.5V12',
  toolbox: 'M4.5 9h15A1.5 1.5 0 0 1 21 10.5V19H3v-8.5A1.5 1.5 0 0 1 4.5 9zM9 9V6.5A1.5 1.5 0 0 1 10.5 5h3A1.5 1.5 0 0 1 15 6.5V9M3 14h6.5M14.5 14H21M9.5 12.5h5v3h-5z',
  medal: 'M12 20.5a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM9 11.5 6 3.5h4l2 5 2-5h4l-3 8',
  scale: 'M12 4v16M8 20h8M5 7h14M5 7l-2.5 6h5zM19 7l-2.5 6h5z',
  rain: 'M7.5 14h9a3.5 3.5 0 0 0 .6-6.9A5 5 0 0 0 7.6 6 4 4 0 0 0 7.5 14zM8 17.5l-1 2.5M12.5 17.5l-1 2.5M17 17.5l-1 2.5',
  swords: 'M4 4l10.5 10.5M20 4 9.5 14.5M12.5 16.5l4-4M11.5 16.5l-4-4M15 15l4.5 4.5M9 15l-4.5 4.5',
  letters: 'M3.5 18 7.5 7l4 11M5 14.5h5M17 18a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM20 11.5V18',
  eye: 'M2.5 12C4 9 7.5 6 12 6s8 3 9.5 6c-1.5 3-5 6-9.5 6s-8-3-9.5-6zM12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  flame: 'M12 21c3.6 0 6.5-2.6 6.5-6.3 0-4.2-3.5-5.7-4-10.7-3 1.5-4.5 4-4.3 6.5-1-.5-1.7-1.5-1.9-2.7-1.8 1.7-2.8 4.2-2.8 6.9C5.5 18.4 8.4 21 12 21z',
  sport: 'M4 9v6M7 7v10M17 7v10M20 9v6M7 12h10',
  hash: 'M5 9h14M5 15h14M10 4 8 20M16 4l-2 16',
  puzzle: 'M4.5 8H9a2.3 2.3 0 1 1 4.5 0H18v4.5a2.3 2.3 0 1 1 0 4.5V20.5H4.5z',
  coin: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM14.5 9.5c-.5-1-1.4-1.5-2.5-1.5-1.5 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.9 2.5 2.1-1 1.9-2.5 1.9c-1.2 0-2.2-.5-2.6-1.5M12 6.5V8M12 16v1.5',
  pause: 'M8.5 5.5v13M15.5 5.5v13',
  curve: 'M4 4v16h16M6.5 16.5c2.5 0 3-9 5.5-9s2.5 6 5 6c1.5 0 2.3-2 3-4.5',
};

export function Icon({ name, size = 22, stroke = 2, fill = false, ...rest }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke="currentColor" stroke-width={stroke} stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" {...rest}>
      <path d={P[name]} />
    </svg>
  );
}

/**
 * Emojis de l'interface → icônes du même trait que le reste (un emoji change d'un téléphone à l'autre,
 * et 🇬🇧 s'affiche « GB » sous Windows). Les emojis absents de cette liste restent des emojis :
 * flamme, médailles, boutique, ambiance, thèmes de vocabulaire…
 */
const GLYPHS = {
  '📐': 'ruler', '⚛': 'atom', '🧪': 'flask', '🇬🇧': 'globe', '📖': 'feather', '📜': 'feather', '💻': 'code', '🐍': 'code', '⚙': 'wrench', '🧭': 'compass',
  '⚠': 'warn', '🔒': 'lock', '👤': 'user', '👑': 'crown', '📌': 'pin', '🔔': 'bell', '🔕': 'belloff', '🔊': 'speaker', '🔈': 'speaker', '🔇': 'speakeroff',
  '📓': 'notebook', '📒': 'notebook', '🏁': 'flag', '🎯': 'target', '🏫': 'school', '🎒': 'bagpack', '🎨': 'palette', '✅': 'okc', '❌': 'koc', '⛔': 'koc',
  '🚪': 'exit', '📋': 'clipboard', '☑': 'clipboard', '⏳': 'hourglass', '📭': 'inbox', '📬': 'inbox', '📮': 'inbox', '🐞': 'bug', '🗃': 'database', '🎧': 'headphones',
  '🔁': 'repeat', '♻': 'repeat', '🧰': 'toolbox', '⚖': 'scale', '🌧': 'rain', '⚔': 'swords', '🔤': 'letters', '📈': 'curve', '✨': 'sparkle', '💡': 'bulb', '📚': 'book',
  '📘': 'book', '📄': 'doc', '📝': 'note', '🗒': 'note', '📅': 'calendar', '🗓': 'calendar', '🔗': 'link', '🗑': 'trash', '✏': 'edit', '✍': 'edit', '🎤': 'mic', '⚡': 'bolt',
  '🔎': 'search', '🔍': 'search', '🕵': 'search', '🙈': 'eyeoff', '📷': 'camera', '📸': 'camera', '🖼': 'image', '🎮': 'game', '☁': 'cloud', '💬': 'chat', '📲': 'phone', '🌐': 'globe',
  '🗂': 'cards', '🃏': 'cards', '📥': 'download', '📂': 'folder', '⏱': 'clock', '🕘': 'history', '🕰': 'history', '📎': 'clip', '➕': 'plus', '🔖': 'pin', '🏅': 'medal', '💾': 'download', '⏸': 'pause',
  '⭐': 'star', '🔢': 'hash', '🕸': 'mindmap', '🪙': 'coin', '🧩': 'puzzle', '🏃': 'sport', '🗣': 'chat', '🔬': 'flask', '🤝': 'users', '🎲': 'shuffle', '📍': 'target', '🧮': 'hash', '🧠': 'bulb', '👀': 'eye', '0\u20E3': 'hash',
};
export const glyphOf = (e) => (e ? GLYPHS[e.replace(/\uFE0F/g, '')] : null) || null;

/** Un emoji de l'interface, dessiné comme nos icônes (ou l'emoji lui-même s'il n'a pas d'équivalent). */
export function Glyph({ e, size, ...rest }) {
  const name = glyphOf(e);
  return name ? <Icon name={name} class="gl" size={size || undefined} style={size ? { width: size, height: size } : undefined} {...rest} /> : <>{e}</>;
}

/** Texte qui commence par un emoji (« 📐 Maths ») : l'emoji devient une icône, le texte reste. */
export function Lab({ t }) {
  const m = typeof t === 'string' && t.match(/^(\p{RI}\p{RI}|\p{Extended_Pictographic}\uFE0F?)\s+(.*)$/su);
  return m && glyphOf(m[1]) ? <><Glyph e={m[1]} /> {m[2]}</> : <>{t}</>;
}

/** Retour à la page parente : le même bouton sur toutes les pages. `mobile` : onglets déjà visibles sur ordinateur. */
export function Back({ href, onClick, mobile, children }) {
  const cls = `back-link${mobile ? ' mobile' : ''}`;
  const inner = <><Icon name="back" size={18} /><span>{children}</span></>;
  return href ? <a class={cls} href={href} onClick={onClick}>{inner}</a> : <button type="button" class={cls} onClick={onClick}>{inner}</button>;
}

const LEVELS = { facile: 'Facile', moyen: 'Moyen', difficile: 'Difficile' };
/** Difficulté d'un texte : pastille de couleur et son nom. */
export const Level = ({ l }) => <span class={`lvl ${l}`}>{LEVELS[l] || l}</span>;
