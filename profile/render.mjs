import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import sharp from "sharp";
import * as simpleIcons from "simple-icons";
import subsetFont from "subset-font";

const ROOT = process.cwd();
const CONFIG_PATH = path.join(ROOT, "profile", "config.json");
const DATA_PATH = path.join(ROOT, "profile", "data", "github.json");
const CARDS_DIR = path.join(ROOT, "profile", "cards");
const FONT_REG_PATH = path.join(
  ROOT,
  "node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2"
);
const FONT_BOLD_PATH = path.join(
  ROOT,
  "node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff2"
);

const THEMES = {
  light: {
    bg: "#FAFAFA",
    surface: "#F4F4F5",
    border: "#E4E4E7",
    text: "#09090B",
    muted: "#71717A",
    accent: "#18181B",
    sky: "#0284C7",
    skyBg: "#E0F2FE",
    skyBorder: "#BAE6FD",
    green: "#16A34A",
    tagBg: "#EFEFF1",
    tagBorder: "#D4D4D8",
    monoSquares: ["#F0F0F2", "#D4D4D8", "#A1A1AA", "#52525B", "#18181B"],
    contribSquares: ["#EBEDF0", "#9BE9A8", "#40C463", "#30A14E", "#216E39"],
  },
  dark: {
    bg: "#0D0D0F",
    surface: "#141417",
    border: "#27272A",
    text: "#FAFAFA",
    muted: "#A1A1AA",
    accent: "#F4F4F5",
    sky: "#38BDF8",
    skyBg: "#0C2434",
    skyBorder: "#15405C",
    green: "#39D353",
    tagBg: "#18181B",
    tagBorder: "#2E2E33",
    monoSquares: ["#18181B", "#2A2A30", "#52525B", "#A1A1AA", "#F4F4F5"],
    contribSquares: ["#161B22", "#0E4429", "#006D32", "#26A641", "#39D353"],
  },
};

const LANG_COLORS = {
  JavaScript: "#F1E05A",
  TypeScript: "#3178C6",
  Python: "#3572A5",
  HTML: "#E34C26",
  CSS: "#563D7C",
  PHP: "#4F5D95",
  PowerShell: "#38BDF8",
  Astro: "#FF5D01",
  Markdown: "#083FA1",
  Shell: "#89E051",
  SQL: "#E38C00",
  Java: "#B07219",
  "C#": "#178600",
  Go: "#00ADD8",
  Rust: "#DEA584",
};

const PIXEL_FONT = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01110"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  J: ["00111", "00010", "00010", "00010", "10010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
};

const ICON_BY_SLUG = new Map();
for (const val of Object.values(simpleIcons)) {
  if (val && typeof val === "object" && val.slug && val.path) {
    ICON_BY_SLUG.set(val.slug, { path: val.path, hex: val.hex });
  }
}

const FALLBACK_ICONS = {
  linkedin: {
    path: "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z",
    hex: "0A66C2",
  },
  microsoftazure: {
    path: "M13.05 4.24L6.56 18.05L2 18l5.09-8.76l5.96-5m.7 1.09L10.38 13.7l5.86 4.78L5.32 19.76H22L13.75 5.33z",
    hex: "0078D4",
  },
  playwright: {
    path: "M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-3 8.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm6 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm-7 4h8c-.5 2.2-2.1 3.5-4 3.5s-3.5-1.3-4-3.5z",
    hex: "2EAD33",
  },
  default: {
    path: "M4 4h16v16H4V4zm2 2v12h12V6H6zm3 3h6v2H9V9zm0 4h4v2H9v-2z",
    hex: "71717A",
  },
};

function getIcon(slug, theme) {
  const icon = ICON_BY_SLUG.get(slug) || FALLBACK_ICONS[slug] || FALLBACK_ICONS.default;
  let color = `#${icon.hex}`;
  // Adjust pure black/very dark brand icons so they stay crisp in dark mode
  const darkIcons = new Set(["nextdotjs", "express", "github", "linux"]);
  if (theme === "dark" && (icon.hex === "000000" || icon.hex === "181717" || darkIcons.has(slug))) {
    color = slug === "linux" ? "#FCC624" : "#FAFAFA";
  } else if (theme === "light" && slug === "javascript") {
    color = "#D9A404"; // slightly deeper yellow for contrast on light card
  } else if (theme === "light" && slug === "react") {
    color = "#087EA4";
  }
  return { path: icon.path, color };
}

function getLangColor(name, theme) {
  if (LANG_COLORS[name]) {
    if (theme === "light" && name === "JavaScript") return "#D9A404";
    return LANG_COLORS[name];
  }
  return theme === "dark" ? "#A1A1AA" : "#52525B";
}

function esc(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function shortHash(text) {
  return crypto.createHash("sha1").update(text).digest("hex").slice(0, 7);
}

function wrapLines(text, maxChars, maxLines = 2) {
  const words = text.split(/\s+/);
  const lines = [];
  let cur = "";
  for (const w of words) {
    if ((cur + " " + w).trim().length <= maxChars) {
      cur = (cur + " " + w).trim();
    } else {
      if (cur) lines.push(cur);
      cur = w;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  if (lines.length === maxLines && words.join(" ").length > lines.join(" ").length) {
    lines[maxLines - 1] = lines[maxLines - 1].slice(0, maxChars - 1) + "…";
  }
  return lines;
}

const fontRegBuf = await fs.readFile(FONT_REG_PATH);
const fontBoldBuf = await fs.readFile(FONT_BOLD_PATH);

async function makeFontCss(usedText) {
  const uniqueChars = [...new Set(usedText + "0123456789ABCDEFabcdef.-_:/>%()[]• ")].join("");
  const regSub = await subsetFont(fontRegBuf, uniqueChars, { targetFormat: "woff2" });
  const boldSub = await subsetFont(fontBoldBuf, uniqueChars, { targetFormat: "woff2" });
  return `
@font-face {
  font-family: 'JetBrains Mono';
  font-style: normal;
  font-weight: 400;
  src: url(data:font/woff2;base64,${regSub.toString("base64")}) format('woff2');
}
@font-face {
  font-family: 'JetBrains Mono';
  font-style: normal;
  font-weight: 700;
  src: url(data:font/woff2;base64,${boldSub.toString("base64")}) format('woff2');
}`;
}

async function svgShell({ width, height, theme, usedText, defsExtra = "", body }) {
  const t = THEMES[theme];
  const fontCss = await makeFontCss(usedText);
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img">
  <defs>
    <style><![CDATA[
      ${fontCss}
      * { box-sizing: border-box; }
      text { font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace; }
      .card-bg { fill: ${t.bg}; stroke: ${t.border}; stroke-width: 1.5; }
      .title { fill: ${t.text}; font-weight: 700; }
      .muted { fill: ${t.muted}; font-weight: 400; }
    ]]></style>
    ${defsExtra}
  </defs>
  <rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="16" class="card-bg"/>
  ${body}
</svg>`;
}

async function loadBannerDataUri(bannerPath) {
  const buf = await sharp(bannerPath)
    .resize(1280, 410, { fit: "cover", position: "south" })
    .jpeg({ quality: 92 })
    .toBuffer();
  return `data:image/jpeg;base64,${buf.toString("base64")}`;
}

function buildSampleData() {
  const days = [];
  const today = new Date();
  for (let i = 363; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const seed = (i * 37 + 13) % 17;
    const count = seed < 5 ? 0 : seed < 10 ? 2 : seed < 14 ? 5 : 9;
    const level =
      count === 0 ? "NONE" : count <= 2 ? "FIRST_QUARTILE" : count <= 5 ? "SECOND_QUARTILE" : "FOURTH_QUARTILE";
    days.push({ date: d.toISOString().slice(0, 10), contributionCount: count, contributionLevel: level });
  }
  const weeks = [];
  for (let i = 0; i < days.length; i += 7) {
    weeks.push({ contributionDays: days.slice(i, i + 7) });
  }
  return {
    sample: true,
    stats: { commits: 248, prs: 24, issues: 15, stars: 12, repos: 14, followers: 18 },
    languages: [
      { name: "TypeScript", size: 42000 },
      { name: "Python", size: 28000 },
      { name: "JavaScript", size: 18000 },
      { name: "PHP", size: 8000 },
      { name: "CSS", size: 4000 },
    ],
    calendar: { totalContributions: 312, weeks },
  };
}

function computeStreaks(calendar) {
  const allDays = (calendar?.weeks || []).flatMap((w) => w.contributionDays || []);
  let longest = 0;
  let longestRange = ["", ""];
  let cur = 0;
  let curStart = "";
  const longestDates = new Set();

  for (const d of allDays) {
    if (d.contributionCount > 0) {
      if (cur === 0) curStart = d.date;
      cur++;
      if (cur > longest) {
        longest = cur;
        longestRange = [curStart, d.date];
      }
    } else {
      cur = 0;
    }
  }

  if (longest > 0) {
    let inside = false;
    for (const d of allDays) {
      if (d.date === longestRange[0]) inside = true;
      if (inside) longestDates.add(d.date);
      if (d.date === longestRange[1]) break;
    }
  }

  let current = 0;
  let idx = allDays.length - 1;
  if (idx >= 0 && allDays[idx].contributionCount === 0) idx--;
  while (idx >= 0 && allDays[idx].contributionCount > 0) {
    current++;
    idx--;
  }

  return {
    total: calendar?.totalContributions ?? allDays.reduce((s, d) => s + d.contributionCount, 0),
    longest,
    longestRange,
    current,
    longestDates,
    weeks: calendar?.weeks || [],
  };
}

function fmtDateBR(iso) {
  if (!iso) return "—";
  const [y, m, d] = iso.split("-");
  const months = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  return `${d} ${months[Number(m) - 1] || m} ${y}`;
}

async function renderHeader(config, bannerUri, theme) {
  const t = THEMES[theme];
  const W = 1280;
  const H = 410;

  const defsExtra = `
    <clipPath id="headerClip">
      <rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="16"/>
    </clipPath>
    <linearGradient id="bannerScrim" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#090B10" stop-opacity="0.78"/>
      <stop offset="52%" stop-color="#090B10" stop-opacity="0.48"/>
      <stop offset="78%" stop-color="#090B10" stop-opacity="0.10"/>
      <stop offset="100%" stop-color="#090B10" stop-opacity="0.00"/>
    </linearGradient>
  `;

  // Left-aligned 5x7 pixel font name over the calm dark sky side of the Japanese landscape
  const name = config.headerName.toUpperCase().slice(0, 8);
  const cols = name.length * 6 - 1;
  const rows = 9;
  const nX = 52;
  const nY = 58;
  const nCell = 15;
  const nGap = 3.2;
  const nStep = nCell + nGap;

  const active = new Set();
  for (let i = 0; i < name.length; i++) {
    const glyph = PIXEL_FONT[name[i]] || PIXEL_FONT[" "];
    for (let gy = 0; gy < 7; gy++) {
      for (let gx = 0; gx < 5; gx++) {
        if (glyph[gy][gx] === "1") {
          active.add(`${i * 6 + gx},${gy + 1}`);
        }
      }
    }
  }

  let nameSvg = "";
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const isOn = active.has(`${c},${r}`);
      const x = (nX + c * nStep).toFixed(1);
      const y = (nY + r * nStep).toFixed(1);
      if (isOn) {
        nameSvg += `<rect x="${x}" y="${y}" width="${nCell}" height="${nCell}" rx="3" fill="#FAFAFA"/>`;
      } else {
        const bgLvl = (c * 7 + r * 13) % 5 === 0 ? 0.14 : 0.06;
        nameSvg += `<rect x="${x}" y="${y}" width="${nCell}" height="${nCell}" rx="3" fill="#FAFAFA" opacity="${bgLvl}"/>`;
      }
    }
  }

  const body = `
    <g clip-path="url(#headerClip)">
      <image href="${bannerUri}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice" style="image-rendering: pixelated;"/>
      <rect x="0" y="0" width="${W}" height="${H}" fill="url(#bannerScrim)"/>
    </g>
    <rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="16" fill="none" stroke="${t.border}" stroke-width="1.5"/>
    <g>${nameSvg}</g>
    <text x="${nX}" y="274" font-size="18.5" font-weight="700" fill="#FAFAFA">${esc(config.role)}</text>
    <rect x="${nX}" y="298" width="12" height="12" rx="2.5" fill="#38BDF8"/>
    <text x="${nX + 22}" y="309" font-size="16" fill="#D4D4D8">${esc(config.location)}</text>
    <text x="${nX}" y="352" font-size="13.5" fill="#A1A1AA">@${esc(config.username)}  •  github.com/${esc(config.username)}</text>
  `;

  const usedText = `${config.role} ${config.location} @${config.username} github.com/`;
  return svgShell({ width: W, height: H, theme, usedText, defsExtra, body });
}

async function renderAbout(config, theme) {
  const t = THEMES[theme];
  const W = 1280;
  const rowH = 52;
  const H = 96 + config.about.length * rowH + 20;

  const lineStartY = 114;
  const lineEndY = lineStartY + (config.about.length - 1) * rowH;

  let rowsSvg = `
    <line x1="60" y1="${lineStartY}" x2="60" y2="${lineEndY}" stroke="${t.sky}" stroke-width="2.5" opacity="0.75"/>
  `;

  let usedText = "sobre git log --graph --oneline (HEAD -> main) ";
  config.about.forEach((item, i) => {
    const y = lineStartY + i * rowH;
    const hash = shortHash(item.message + item.date);
    usedText += `${hash} ${item.message} ${item.date} `;
    const headBadge = item.head
      ? `<rect x="158" y="${y - 16}" width="136" height="22" rx="5" fill="${t.skyBg}" stroke="${t.skyBorder}"/><text x="168" y="${y - 1}" font-size="12" font-weight="700" fill="${t.sky}">(HEAD -&gt; main)</text>`
      : "";
    const msgX = item.head ? 308 : 158;

    rowsSvg += `
      <g>
        <rect x="53" y="${y - 7}" width="14" height="14" rx="3" fill="${item.head ? t.sky : t.monoSquares[3]}" stroke="${t.bg}" stroke-width="2"/>
        <text x="84" y="${y + 4}" font-size="14" class="muted">${hash}</text>
        ${headBadge}
        <text x="${msgX}" y="${y + 4}" font-size="15" class="title">${esc(item.message)}</text>
        <text x="${W - 48}" y="${y + 4}" font-size="13" class="muted" text-anchor="end">${esc(item.date)}</text>
      </g>
    `;
  });

  const body = `
    <rect x="44" y="34" width="12" height="12" rx="2.5" fill="${t.sky}"/>
    <text x="66" y="45" font-size="15" class="title">sobre</text>
    <text x="134" y="45" font-size="13" class="muted">git log --graph --oneline</text>
    <line x1="44" y1="68" x2="${W - 44}" y2="68" stroke="${t.border}" stroke-width="1"/>
    ${rowsSvg}
  `;

  return svgShell({ width: W, height: H, theme, usedText, body });
}

async function renderStack(config, theme) {
  const t = THEMES[theme];
  const W = 1280;
  const cols = 8;
  const rows = Math.ceil(config.stack.length / cols);
  const tileW = 138;
  const tileH = 104;
  const gapX = 12;
  const gapY = 12;
  const startX = 44;
  const startY = 86;
  const H = startY + rows * (tileH + gapY) + 28;

  let tilesSvg = "";
  let usedText = `stack ls ~/stack | wc -l ${config.stack.length} `;

  config.stack.forEach((item, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = startX + col * (tileW + gapX);
    const y = startY + row * (tileH + gapY);
    const icon = getIcon(item.slug, theme);
    usedText += `${item.name} `;

    tilesSvg += `
      <g>
        <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="12" fill="${t.surface}" stroke="${t.border}" stroke-width="1.2"/>
        <g transform="translate(${x + tileW / 2 - 16}, ${y + 20}) scale(1.333)">
          <path d="${icon.path}" fill="${icon.color}"/>
        </g>
        <text x="${x + tileW / 2}" y="${y + 82}" font-size="13" class="title" text-anchor="middle">${esc(item.name)}</text>
      </g>
    `;
  });

  const body = `
    <rect x="44" y="34" width="12" height="12" rx="2.5" fill="${t.sky}"/>
    <text x="66" y="45" font-size="15" class="title">stack</text>
    <text x="134" y="45" font-size="13" class="muted">ls ~/stack | wc -l</text>
    <text x="${W - 44}" y="45" font-size="14" class="title" text-anchor="end">${config.stack.length}</text>
    <line x1="44" y1="66" x2="${W - 44}" y2="66" stroke="${t.border}" stroke-width="1"/>
    ${tilesSvg}
  `;

  return svgShell({ width: W, height: H, theme, usedText, body });
}

async function renderStats(data, theme) {
  const t = THEMES[theme];
  const W = 630;
  const H = 350;

  const metrics = [
    { label: "Commits", value: data.stats.commits },
    { label: "PRs", value: data.stats.prs },
    { label: "Issues", value: data.stats.issues },
    { label: "Estrelas", value: data.stats.stars },
    { label: "Repos", value: data.stats.repos },
  ];

  const maxLog = Math.max(1, ...metrics.map((m) => Math.log10(m.value + 1)));
  const maxBlocks = 10;
  const blockW = 46;
  const blockH = 12;
  const blockGap = 4;
  const baseY = 286;
  const startX = 68;
  const colStep = 112;

  let towersSvg = "";
  let usedText = "estatísticas github.stats Dados de exemplo ";

  metrics.forEach((m, i) => {
    const cx = startX + i * colStep;
    const blocks =
      m.value === 0 ? 1 : Math.max(1, Math.min(maxBlocks, Math.round((Math.log10(m.value + 1) / maxLog) * maxBlocks)));
    usedText += `${m.label} ${m.value} `;

    for (let b = 0; b < blocks; b++) {
      const y = baseY - (b + 1) * (blockH + blockGap);
      const shadeIdx = m.value === 0 ? 0 : Math.min(4, Math.max(1, Math.ceil(((b + 1) / maxBlocks) * 4)));
      towersSvg += `<rect x="${cx - blockW / 2}" y="${y}" width="${blockW}" height="${blockH}" rx="3" fill="${t.contribSquares[shadeIdx]}"/>`;
    }

    const numY = baseY - blocks * (blockH + blockGap) - 10;
    towersSvg += `
      <text x="${cx}" y="${numY}" font-size="16" class="title" text-anchor="middle">${m.value}</text>
      <text x="${cx}" y="314" font-size="13" class="muted" text-anchor="middle">${esc(m.label)}</text>
    `;
  });

  const sampleBadge = data.sample
    ? `<text x="${W - 36}" y="45" font-size="11" class="muted" text-anchor="end">Dados de exemplo</text>`
    : "";

  const body = `
    <rect x="36" y="34" width="12" height="12" rx="2.5" fill="${t.green}"/>
    <text x="58" y="45" font-size="15" class="title">estatísticas</text>
    <text x="188" y="45" font-size="13" class="muted">github.stats</text>
    ${sampleBadge}
    <line x1="36" y1="66" x2="${W - 36}" y2="66" stroke="${t.border}" stroke-width="1"/>
    ${towersSvg}
  `;

  return svgShell({ width: W, height: H, theme, usedText, body });
}

async function renderLanguages(data, theme) {
  const t = THEMES[theme];
  const W = 630;
  const H = 350;

  const top = (data.languages || []).slice(0, 5);
  const totalSize = top.reduce((s, l) => s + l.size, 0) || 1;
  const items = top.map((l) => ({
    name: l.name,
    pct: Math.round((l.size / totalSize) * 100),
    color: getLangColor(l.name, theme),
  }));

  let sum = items.reduce((s, x) => s + x.pct, 0);
  if (items.length > 0 && sum !== 100) {
    items[0].pct = Math.max(1, items[0].pct + (100 - sum));
  }

  const cells = [];
  for (const it of items) {
    for (let k = 0; k < it.pct; k++) cells.push(it.color);
  }
  while (cells.length < 100) cells.push(t.monoSquares[0]);

  const gX = 40;
  const gY = 92;
  const cell = 18;
  const gap = 4;
  let gridSvg = "";
  for (let i = 0; i < 100; i++) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const x = gX + c * (cell + gap);
    const y = gY + r * (cell + gap);
    gridSvg += `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="3.5" fill="${cells[i]}"/>`;
  }

  let legendSvg = "";
  let usedText = "linguagens 10x10 = 100% Dados de exemplo ";
  items.forEach((it, idx) => {
    const ly = 112 + idx * 42;
    usedText += `${it.name} ${it.pct}% `;
    legendSvg += `
      <rect x="296" y="${ly - 12}" width="14" height="14" rx="3" fill="${it.color}"/>
      <text x="322" y="${ly}" font-size="14" class="title">${esc(it.name)}</text>
      <text x="${W - 40}" y="${ly}" font-size="14" class="muted" text-anchor="end">${it.pct}%</text>
    `;
  });

  const sampleBadge = data.sample
    ? `<text x="${W - 36}" y="45" font-size="11" class="muted" text-anchor="end">Dados de exemplo</text>`
    : "";

  const body = `
    <rect x="36" y="34" width="12" height="12" rx="2.5" fill="${t.sky}"/>
    <text x="58" y="45" font-size="15" class="title">linguagens</text>
    <text x="172" y="45" font-size="13" class="muted">10x10 = 100%</text>
    ${sampleBadge}
    <line x1="36" y1="66" x2="${W - 36}" y2="66" stroke="${t.border}" stroke-width="1"/>
    <g>${gridSvg}</g>
    <g>${legendSvg}</g>
  `;

  return svgShell({ width: W, height: H, theme, usedText, body });
}

async function renderStreak(data, theme) {
  const t = THEMES[theme];
  const W = 1280;
  const H = 310;
  const info = computeStreaks(data.calendar);

  const levelMap = {
    NONE: 0,
    FIRST_QUARTILE: 1,
    SECOND_QUARTILE: 2,
    THIRD_QUARTILE: 3,
    FOURTH_QUARTILE: 4,
  };

  const gX = 44;
  const gY = 104;
  const cell = 13;
  const gap = 3.2;
  const step = cell + gap;

  let calSvg = "";
  const weeks = info.weeks.slice(-53);
  weeks.forEach((w, wi) => {
    (w.contributionDays || []).forEach((d, di) => {
      const x = (gX + wi * step).toFixed(1);
      const y = (gY + di * step).toFixed(1);
      const lvl = levelMap[d.contributionLevel] ?? 0;
      const isStreak = info.longestDates.has(d.date);
      const fill = isStreak ? t.contribSquares[4] : t.contribSquares[lvl];
      calSvg += `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="2.8" fill="${fill}" opacity="${lvl === 0 ? 0.75 : 1}"/>`;
    });
  });

  const statX = 950;
  const rangeStr =
    info.longest > 0 ? `${fmtDateBR(info.longestRange[0])} — ${fmtDateBR(info.longestRange[1])}` : "—";
  const curLabel = info.current === 1 ? "dia" : "dias";
  const longLabel = info.longest === 1 ? "dia" : "dias";
  const usedText = `sequência contribution.calendar Total no ano Sequência atual Maior sequência dia dias ${info.total} ${info.current} ${info.longest} ${rangeStr} Dados de exemplo`;

  const sampleBadge = data.sample
    ? `<text x="${W - 44}" y="45" font-size="11" class="muted" text-anchor="end">Dados de exemplo</text>`
    : "";

  const body = `
    <rect x="44" y="34" width="12" height="12" rx="2.5" fill="${t.green}"/>
    <text x="66" y="45" font-size="15" class="title">sequência</text>
    <text x="176" y="45" font-size="13" class="muted">contribution.calendar</text>
    ${sampleBadge}
    <line x1="44" y1="66" x2="${W - 44}" y2="66" stroke="${t.border}" stroke-width="1"/>
    <g>${calSvg}</g>
    <line x1="924" y1="88" x2="924" y2="276" stroke="${t.border}" stroke-width="1"/>
    <text x="${statX}" y="114" font-size="12" class="muted">TOTAL NO ANO</text>
    <text x="${statX}" y="144" font-size="26" class="title">${info.total}</text>

    <text x="${statX}" y="184" font-size="12" class="muted">SEQUÊNCIA ATUAL</text>
    <text x="${statX}" y="212" font-size="22" class="title">${info.current} ${curLabel}</text>

    <text x="${statX}" y="250" font-size="12" class="muted">MAIOR SEQUÊNCIA</text>
    <text x="${statX}" y="276" font-size="20" font-weight="700" fill="${t.green}">${info.longest} ${longLabel}</text>
    <text x="${statX + 108}" y="276" font-size="11" class="muted">${esc(rangeStr)}</text>
  `;

  return svgShell({ width: W, height: H, theme, usedText, body });
}

async function renderProjectsHeading(theme) {
  const t = THEMES[theme];
  const W = 1280;
  const H = 68;
  const usedText = "projetos ls ~/repos --featured";
  const body = `
    <rect x="44" y="28" width="12" height="12" rx="2.5" fill="${t.sky}"/>
    <text x="66" y="39" font-size="15" class="title">projetos</text>
    <text x="164" y="39" font-size="13" class="muted">ls ~/repos --featured</text>
  `;
  return svgShell({ width: W, height: H, theme, usedText, body });
}

async function renderProjectCard(proj, theme) {
  const t = THEMES[theme];
  const W = 630;
  const H = 196;
  const lines = wrapLines(proj.description, 56, 2);
  const langColor = getLangColor(proj.language, theme);

  let tagsSvg = "";
  let tx = 36;
  for (const tag of (proj.tags || []).slice(0, 3)) {
    const tw = tag.length * 8.4 + 22;
    tagsSvg += `
      <rect x="${tx}" y="142" width="${tw.toFixed(0)}" height="26" rx="6" fill="${t.tagBg}" stroke="${t.tagBorder}"/>
      <text x="${(tx + tw / 2).toFixed(0)}" y="159" font-size="12" class="muted" text-anchor="middle">${esc(tag)}</text>
    `;
    tx += tw + 10;
  }

  const usedText = `${proj.name} ${proj.description} ${proj.language} ${(proj.tags || []).join(" ")} ↗`;
  const body = `
    <g>
      <circle cx="41" cy="39" r="5" fill="${langColor}"/>
      <text x="56" y="44" font-size="17" class="title">${esc(proj.name)}</text>
      <text x="${W - 36}" y="44" font-size="13" class="muted" text-anchor="end">${esc(proj.language)}  ↗</text>
      <text x="36" y="84" font-size="14" class="muted">${esc(lines[0] || "")}</text>
      <text x="36" y="108" font-size="14" class="muted">${esc(lines[1] || "")}</text>
      ${tagsSvg}
    </g>
  `;

  return svgShell({ width: W, height: H, theme, usedText, body });
}

async function renderLinkCard(link, theme) {
  const t = THEMES[theme];
  const W = 305;
  const H = 88;
  const icon = getIcon(link.slug, theme);
  const usedText = `${link.name} ${link.handle}`;

  const body = `
    <g>
      <rect x="22" y="22" width="44" height="44" rx="10" fill="${t.surface}" stroke="${t.border}"/>
      <g transform="translate(32, 32) scale(1)">
        <path d="${icon.path}" fill="${icon.color}"/>
      </g>
      <text x="82" y="41" font-size="15" class="title">${esc(link.name)}</text>
      <text x="82" y="61" font-size="12" class="muted">${esc(link.handle)}</text>
    </g>
  `;

  return svgShell({ width: W, height: H, theme, usedText, body });
}

async function renderFooter(theme) {
  const t = THEMES[theme];
  const W = 1280;
  const H = 92;

  const blocks = 24;
  let barSvg = "";
  const startX = 330;
  for (let i = 0; i < blocks; i++) {
    const x = startX + i * 24;
    const shade = t.contribSquares[i > 18 ? 4 : i > 11 ? 3 : i > 5 ? 2 : 1];
    barSvg += `<rect x="${x}" y="38" width="16" height="16" rx="3" fill="${shade}"/>`;
  }

  const usedText = "$ git push origin main Everything up-to-date";
  const body = `
    <text x="44" y="51" font-size="15" class="title">$ git push origin main</text>
    <g>${barSvg}</g>
    <text x="${W - 44}" y="51" font-size="14" font-weight="700" fill="${t.green}" text-anchor="end">Everything up-to-date</text>
  `;

  return svgShell({ width: W, height: H, theme, usedText, body });
}

function pic(name, alt, width = "100%") {
  return `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg"><source media="(prefers-color-scheme: light)" srcset="profile/cards/${name}-light.svg"><img alt="${alt}" src="profile/cards/${name}-light.svg" width="${width}"></picture>`;
}

async function main() {
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, "utf8"));
  let data;
  try {
    data = JSON.parse(await fs.readFile(DATA_PATH, "utf8"));
  } catch {
    data = buildSampleData();
  }

  const bannerUri = await loadBannerDataUri(path.join(ROOT, config.banner));
  await fs.mkdir(CARDS_DIR, { recursive: true });

  for (const theme of ["light", "dark"]) {
    await fs.writeFile(path.join(CARDS_DIR, `header-${theme}.svg`), await renderHeader(config, bannerUri, theme));
    await fs.writeFile(path.join(CARDS_DIR, `about-${theme}.svg`), await renderAbout(config, theme));
    await fs.writeFile(path.join(CARDS_DIR, `stack-${theme}.svg`), await renderStack(config, theme));
    await fs.writeFile(path.join(CARDS_DIR, `stats-${theme}.svg`), await renderStats(data, theme));
    await fs.writeFile(path.join(CARDS_DIR, `languages-${theme}.svg`), await renderLanguages(data, theme));
    await fs.writeFile(path.join(CARDS_DIR, `streak-${theme}.svg`), await renderStreak(data, theme));
    await fs.writeFile(path.join(CARDS_DIR, `projects-heading-${theme}.svg`), await renderProjectsHeading(theme));

    for (let i = 0; i < config.projects.length; i++) {
      await fs.writeFile(
        path.join(CARDS_DIR, `project-${i + 1}-${theme}.svg`),
        await renderProjectCard(config.projects[i], theme)
      );
    }
    for (let i = 0; i < config.links.length; i++) {
      await fs.writeFile(
        path.join(CARDS_DIR, `link-${i + 1}-${theme}.svg`),
        await renderLinkCard(config.links[i], theme)
      );
    }
    await fs.writeFile(path.join(CARDS_DIR, `footer-${theme}.svg`), await renderFooter(theme));
  }

  const projLinks = config.projects.map(
    (p, i) => `<a href="${p.url}">${pic(`project-${i + 1}`, p.name, "49%")}</a>`
  );
  const socialLinks = config.links.map(
    (l, i) => `<a href="${l.url}">${pic(`link-${i + 1}`, l.name, "23.5%")}</a>`
  );

  // Links right below Header as requested!
  const readme = `<div align="center">

${pic("header", `${config.headerName} — ${config.role}`, "100%")}

<p>
${socialLinks.join("\n")}
</p>

${pic("about", "Sobre mim — git log", "100%")}

${pic("stack", "Stack de tecnologias", "100%")}

<p>
${pic("stats", "Estatísticas do GitHub", "49%")}
${pic("languages", "Linguagens mais usadas", "49%")}
</p>

${pic("streak", "Sequência de contribuições no GitHub", "100%")}

${pic("projects-heading", "Projetos em destaque", "100%")}

<p>
${projLinks[0]}
${projLinks[1]}
</p>
<p>
${projLinks[2]}
${projLinks[3]}
</p>

${pic("footer", "git push origin main — Everything up-to-date", "100%")}

</div>
`;

  await fs.writeFile(path.join(ROOT, "README.md"), readme, "utf8");

  const renderPreviewCol = (theme) => `
    <div class="col ${theme}">
      <h2>${theme.toUpperCase()} MODE</h2>
      <img src="profile/cards/header-${theme}.svg" class="full"/>
      <div class="row4">
        <img src="profile/cards/link-1-${theme}.svg"/>
        <img src="profile/cards/link-2-${theme}.svg"/>
        <img src="profile/cards/link-3-${theme}.svg"/>
        <img src="profile/cards/link-4-${theme}.svg"/>
      </div>
      <img src="profile/cards/about-${theme}.svg" class="full"/>
      <img src="profile/cards/stack-${theme}.svg" class="full"/>
      <div class="row2">
        <img src="profile/cards/stats-${theme}.svg"/>
        <img src="profile/cards/languages-${theme}.svg"/>
      </div>
      <img src="profile/cards/streak-${theme}.svg" class="full"/>
      <img src="profile/cards/projects-heading-${theme}.svg" class="full"/>
      <div class="row2">
        <img src="profile/cards/project-1-${theme}.svg"/>
        <img src="profile/cards/project-2-${theme}.svg"/>
      </div>
      <div class="row2">
        <img src="profile/cards/project-3-${theme}.svg"/>
        <img src="profile/cards/project-4-${theme}.svg"/>
      </div>
      <img src="profile/cards/footer-${theme}.svg" class="full"/>
    </div>
  `;

  const previewHtml = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8"/>
<title>Preview — ${config.username} GitHub Profile</title>
<style>
  body { margin: 0; font-family: system-ui, sans-serif; background: #111; color: #eee; }
  .wrap { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; padding: 24px; max-width: 1920px; margin: 0 auto; }
  .col { padding: 24px; border-radius: 14px; display: flex; flex-direction: column; gap: 10px; }
  .col.dark { background: #0d1117; color: #f0f6fc; border: 1px solid #30363d; }
  .col.light { background: #ffffff; color: #1f2328; border: 1px solid #d0d7de; }
  h2 { margin: 0 0 8px; font-size: 13px; letter-spacing: 0.1em; opacity: 0.7; }
  .full { width: 100%; display: block; }
  .row2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .row4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
  .row2 img, .row4 img { width: 100%; display: block; }
  @media (max-width: 1100px) { .wrap { grid-template-columns: 1fr; } }
</style>
</head>
<body>
  <div class="wrap">
    ${renderPreviewCol("dark")}
    ${renderPreviewCol("light")}
  </div>
</body>
</html>`;

  await fs.writeFile(path.join(ROOT, "preview.html"), previewHtml, "utf8");
  console.log("Todos os 32 SVGs atualizados (estáticos, foto nítida, cores oficiais, redes abaixo do header)!");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
