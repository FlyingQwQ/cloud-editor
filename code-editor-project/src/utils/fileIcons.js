/**
 * 文件图标配置
 * 为不同文件类型提供独特的SVG图标
 */

// 文件基础轮廓 - 圆角矩形 + 右上角折角
const FILE_BASE_PATH = 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z';
const FILE_FOLD_PATH = 'M14 2v6h6';

// 图标定义 - 每个图标包含完整的SVG路径
const ICONS = {
  // JavaScript - 黄色JS标识
  js: {
    color: '#f7df1e',
    svg: `<path d="${FILE_BASE_PATH}" fill="#4a4a4a"/>
          <path d="${FILE_FOLD_PATH}" fill="none" stroke="#3d3d3d" stroke-width="2"/>
          <text x="12" y="17" font-size="8" font-weight="bold" fill="#f7df1e" text-anchor="middle" font-family="monospace">JS</text>`
  },

  // TypeScript - 蓝色TS标识
  ts: {
    color: '#3178c6',
    svg: `<path d="${FILE_BASE_PATH}" fill="#3178c6"/>
          <path d="${FILE_FOLD_PATH}" fill="none" stroke="#235a9e" stroke-width="2"/>
          <text x="12" y="17" font-size="8" font-weight="bold" fill="#fff" text-anchor="middle" font-family="monospace">TS</text>`
  },

  // TypeScript React - 蓝色TSX标识
  tsx: {
    color: '#3178c6',
    svg: `<path d="${FILE_BASE_PATH}" fill="#3178c6"/>
          <path d="${FILE_FOLD_PATH}" fill="none" stroke="#235a9e" stroke-width="2"/>
          <text x="12" y="17" font-size="7" font-weight="bold" fill="#fff" text-anchor="middle" font-family="monospace">TSX</text>`
  },

  // Vue - 绿色Vue logo
  vue: {
    color: '#41B883',
    viewBox: '0 0 1024 1024',
    svg: `<path d="M615.6 123.6h165.5L512 589.7 242.9 123.6H63.5L512 900.4l448.5-776.9z" fill="#41B883"/>
          <path d="M781.1 123.6H615.6L512 303 408.4 123.6H242.9L512 589.7z" fill="#34495E"/>`
  },

  // React JSX - 青色React原子图标
  jsx: {
    color: '#61dafb',
    svg: `<path d="${FILE_BASE_PATH}" fill="#222"/>
          <path d="${FILE_FOLD_PATH}" fill="none" stroke="#333" stroke-width="2"/>
          <circle cx="12" cy="12" r="2" fill="#61dafb"/>
          <ellipse cx="12" cy="12" rx="5" ry="2" fill="none" stroke="#61dafb" stroke-width="1"/>
          <ellipse cx="12" cy="12" rx="5" ry="2" fill="none" stroke="#61dafb" stroke-width="1" transform="rotate(60 12 12)"/>
          <ellipse cx="12" cy="12" rx="5" ry="2" fill="none" stroke="#61dafb" stroke-width="1" transform="rotate(120 12 12)"/>`
  },

  // HTML - 橙色HTML5标识
  html: {
    color: '#e34c26',
    svg: `<path d="${FILE_BASE_PATH}" fill="#e34c26"/>
          <path d="${FILE_FOLD_PATH}" fill="none" stroke="#c73e1d" stroke-width="2"/>
          <text x="12" y="16" font-size="7" font-weight="bold" fill="#fff" text-anchor="middle" font-family="monospace">&lt;/&gt;</text>`
  },

  // CSS - 蓝色CSS标识
  css: {
    color: '#264de4',
    svg: `<path d="${FILE_BASE_PATH}" fill="#264de4"/>
          <path d="${FILE_FOLD_PATH}" fill="none" stroke="#1a3ca8" stroke-width="2"/>
          <text x="12" y="16" font-size="7" font-weight="bold" fill="#fff" text-anchor="middle" font-family="monospace">CSS</text>`
  },

  // Sass - 粉色Sass标识
  sass: {
    color: '#cd6799',
    svg: `<path d="${FILE_BASE_PATH}" fill="#cd6799"/>
          <path d="${FILE_FOLD_PATH}" fill="none" stroke="#a8537a" stroke-width="2"/>
          <text x="12" y="16" font-size="6" font-weight="bold" fill="#fff" text-anchor="middle" font-family="monospace">SASS</text>`
  },

  // JSON - 黄色花括号
  json: {
    color: '#cbcb41',
    svg: `<path d="${FILE_BASE_PATH}" fill="#333"/>
          <path d="${FILE_FOLD_PATH}" fill="none" stroke="#444" stroke-width="2"/>
          <text x="12" y="16" font-size="9" font-weight="bold" fill="#cbcb41" text-anchor="middle" font-family="monospace">{}</text>`
  },

  // Markdown - 蓝色MD标识
  md: {
    color: '#083fa1',
    svg: `<path d="${FILE_BASE_PATH}" fill="#083fa1"/>
          <path d="${FILE_FOLD_PATH}" fill="none" stroke="#062a6e" stroke-width="2"/>
          <text x="12" y="16" font-size="7" font-weight="bold" fill="#fff" text-anchor="middle" font-family="monospace">MD</text>`
  },

  // Python - 蓝绿色Python logo
  py: {
    color: '#3776ab',
    svg: `<path d="${FILE_BASE_PATH}" fill="#3776ab"/>
          <path d="${FILE_FOLD_PATH}" fill="none" stroke="#2a5a82" stroke-width="2"/>
          <text x="12" y="16" font-size="8" font-weight="bold" fill="#ffd43b" text-anchor="middle" font-family="monospace">Py</text>`
  },

  // Java - 橙红色Java图标
  java: {
    color: '#b07219',
    svg: `<path d="${FILE_BASE_PATH}" fill="#b07219"/>
          <path d="${FILE_FOLD_PATH}" fill="none" stroke="#8a5814" stroke-width="2"/>
          <path d="M9 14c0-1 1-2 3-2s3 1 3 2-1 1-3 1-3 0-3-1z" fill="#fff"/>
          <path d="M12 8v3" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/>`
  },

  // Go - 青色Go标识
  go: {
    color: '#00add8',
    svg: `<path d="${FILE_BASE_PATH}" fill="#00add8"/>
          <path d="${FILE_FOLD_PATH}" fill="none" stroke="#008aa8" stroke-width="2"/>
          <text x="12" y="16" font-size="8" font-weight="bold" fill="#fff" text-anchor="middle" font-family="monospace">Go</text>`
  },

  // Rust - 橙色Rust齿轮
  rs: {
    color: '#dea584',
    svg: `<path d="${FILE_BASE_PATH}" fill="#7a431b"/>
          <path d="${FILE_FOLD_PATH}" fill="none" stroke="#5a3015" stroke-width="2"/>
          <circle cx="12" cy="13" r="3" fill="none" stroke="#dea584" stroke-width="1.5"/>
          <circle cx="12" cy="13" r="1" fill="#dea584"/>`
  },

  // C - 蓝色C标识
  c: {
    color: '#555555',
    svg: `<path d="${FILE_BASE_PATH}" fill="#3965a4"/>
          <path d="${FILE_FOLD_PATH}" fill="none" stroke="#2a4a7a" stroke-width="2"/>
          <text x="12" y="16" font-size="10" font-weight="bold" fill="#fff" text-anchor="middle" font-family="monospace">C</text>`
  },

  // C++ - 紫色C++标识
  cpp: {
    color: '#f34b7d',
    svg: `<path d="${FILE_BASE_PATH}" fill="#00599c"/>
          <path d="${FILE_FOLD_PATH}" fill="none" stroke="#004070" stroke-width="2"/>
          <text x="11" y="16" font-size="8" font-weight="bold" fill="#fff" text-anchor="middle" font-family="monospace">C++</text>`
  },

  // Header file - 灰色H标识
  h: {
    color: '#555555',
    svg: `<path d="${FILE_BASE_PATH}" fill="#555"/>
          <path d="${FILE_FOLD_PATH}" fill="none" stroke="#333" stroke-width="2"/>
          <text x="12" y="16" font-size="10" font-weight="bold" fill="#fff" text-anchor="middle" font-family="monospace">H</text>`
  },

  // Shell - 绿色终端图标
  shell: {
    color: '#89e051',
    svg: `<path d="${FILE_BASE_PATH}" fill="#222"/>
          <path d="${FILE_FOLD_PATH}" fill="none" stroke="#333" stroke-width="2"/>
          <path d="M8 10l3 2-3 2" stroke="#89e051" stroke-width="1.5" stroke-linecap="round" fill="none"/>
          <path d="M12 14h4" stroke="#89e051" stroke-width="1.5" stroke-linecap="round"/>`
  },

  // YAML - 红色YAML标识
  yaml: {
    color: '#cb171e',
    svg: `<path d="${FILE_BASE_PATH}" fill="#cb171e"/>
          <path d="${FILE_FOLD_PATH}" fill="none" stroke="#9a1116" stroke-width="2"/>
          <text x="12" y="16" font-size="6" font-weight="bold" fill="#fff" text-anchor="middle" font-family="monospace">YAML</text>`
  },

  // SQL - 蓝绿色数据库图标
  sql: {
    color: '#00758f',
    svg: `<path d="${FILE_BASE_PATH}" fill="#00758f"/>
          <path d="${FILE_FOLD_PATH}" fill="none" stroke="#005a6e" stroke-width="2"/>
          <ellipse cx="12" cy="10" rx="4" ry="1.5" fill="none" stroke="#fff" stroke-width="1"/>
          <path d="M8 10v4c0 1 1.8 2 4 2s4-1 4-2v-4" fill="none" stroke="#fff" stroke-width="1"/>`
  },

  // 图片 - 紫色图片图标
  image: {
    color: '#a074c4',
    svg: `<path d="${FILE_BASE_PATH}" fill="#a074c4"/>
          <path d="${FILE_FOLD_PATH}" fill="none" stroke="#7a5a9a" stroke-width="2"/>
          <circle cx="10" cy="11" r="2" fill="#fff"/>
          <path d="M7 16l3-3 2 2 3-3 2 2" fill="none" stroke="#fff" stroke-width="1" stroke-linecap="round"/>`
  },

  // SVG - 橙色SVG图标
  svg: {
    color: '#ffb13b',
    svg: `<path d="${FILE_BASE_PATH}" fill="#ffb13b"/>
          <path d="${FILE_FOLD_PATH}" fill="none" stroke="#cc8a20" stroke-width="2"/>
          <text x="12" y="16" font-size="7" font-weight="bold" fill="#333" text-anchor="middle" font-family="monospace">SVG</text>`
  },

  // 配置文件 - 灰色齿轮图标
  config: {
    color: '#6d6d6d',
    svg: `<path d="${FILE_BASE_PATH}" fill="#444"/>
          <path d="${FILE_FOLD_PATH}" fill="none" stroke="#333" stroke-width="2"/>
          <circle cx="12" cy="13" r="2" fill="none" stroke="#6d6d6d" stroke-width="1.5"/>
          <path d="M12 9v1M12 16v1M9 12h1M14 12h1M9.5 9.5l.7.7M13.8 13.8l.7.7M9.5 14.5l.7-.7M13.8 10.2l.7-.7" stroke="#6d6d6d" stroke-width="1" stroke-linecap="round"/>`
  },

  // 默认文件图标
  default: {
    color: '#abb2bf',
    svg: `<path d="${FILE_BASE_PATH}" fill="#555"/>
          <path d="${FILE_FOLD_PATH}" fill="none" stroke="#444" stroke-width="2"/>`
  },

  // 文件夹图标
  folder: {
    color: '#e5c07b',
    svg: `<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" fill="#e5c07b"/>
          <path d="M2 10h20" stroke="#c9a85f" stroke-width="0.5"/>`
  },

  // 文件夹打开图标
  folderOpen: {
    color: '#e5c07b',
    svg: `<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2v1l-9 8H4" fill="#e5c07b" stroke="#c9a85f" stroke-width="0.5"/>
          <path d="M6 12h10l6-5" fill="none" stroke="#c9a85f" stroke-width="1"/>`
  }
};

// 扩展名到图标类型的映射
const EXTENSION_MAP = {
  'js': 'js',
  'mjs': 'js',
  'cjs': 'js',
  'ts': 'ts',
  'tsx': 'tsx',
  'vue': 'vue',
  'jsx': 'jsx',
  'html': 'html',
  'htm': 'html',
  'css': 'css',
  'scss': 'sass',
  'sass': 'sass',
  'less': 'css',
  'json': 'json',
  'md': 'md',
  'mdx': 'md',
  'py': 'py',
  'pyw': 'py',
  'java': 'java',
  'go': 'go',
  'rs': 'rs',
  'c': 'c',
  'cpp': 'cpp',
  'cc': 'cpp',
  'cxx': 'cpp',
  'h': 'h',
  'hpp': 'h',
  'sh': 'shell',
  'bash': 'shell',
  'zsh': 'shell',
  'yml': 'yaml',
  'yaml': 'yaml',
  'sql': 'sql',
  'png': 'image',
  'jpg': 'image',
  'jpeg': 'image',
  'gif': 'image',
  'ico': 'image',
  'webp': 'image',
  'svg': 'svg',
  'xml': 'config',
  'toml': 'config',
  'ini': 'config',
  'env': 'config',
  'gitignore': 'config',
  'dockerignore': 'config',
  'lock': 'config',
  'txt': 'default'
};

/**
 * 根据文件名获取对应的图标类型
 * @param {string} filename - 文件名
 * @returns {string} 图标类型
 */
function getIconType(filename) {
  const name = filename.toLowerCase();

  // 检查特殊文件名
  if (name === 'package.json') return 'json';
  if (name === 'tsconfig.json') return 'json';
  if (name === '.gitignore') return 'config';
  if (name === '.env' || name.startsWith('.env.')) return 'config';
  if (name === 'dockerfile') return 'config';
  if (name === 'makefile') return 'shell';
  if (name === 'readme.md') return 'md';
  if (name === 'license' || name.startsWith('license.')) return 'default';

  // 获取扩展名
  const ext = name.split('.').pop();

  return EXTENSION_MAP[ext] || 'default';
}

/**
 * 获取文件图标的SVG字符串
 * @param {string} filename - 文件名
 * @param {number} size - 图标尺寸 (默认16)
 * @returns {string} SVG字符串
 */
export function getFileIcon(filename, size = 16) {
  const iconType = getIconType(filename);
  const icon = ICONS[iconType] || ICONS.default;

  const viewBox = icon.viewBox || '0 0 24 24';
  return `<svg width="${size}" height="${size}" viewBox="${viewBox}" xmlns="http://www.w3.org/2000/svg">${icon.svg}</svg>`;
}

/**
 * 获取文件图标的颜色
 * @param {string} filename - 文件名
 * @returns {string} 颜色值
 */
export function getFileColor(filename) {
  const iconType = getIconType(filename);
  const icon = ICONS[iconType] || ICONS.default;
  return icon.color;
}

/**
 * 获取文件夹图标的SVG字符串
 * @param {boolean} isOpen - 文件夹是否打开
 * @param {number} size - 图标尺寸 (默认16)
 * @returns {string} SVG字符串
 */
export function getFolderIcon(isOpen = false, size = 16) {
  const icon = isOpen ? ICONS.folderOpen : ICONS.folder;
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">${icon.svg}</svg>`;
}

/**
 * 获取图标类型（供组件使用）
 * @param {string} filename - 文件名
 * @returns {string} 图标类型
 */
export { getIconType };