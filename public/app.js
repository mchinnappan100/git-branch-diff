/* ══════════════════════════════════════════════════
   Git Branch Diff Studio — app.js
   ══════════════════════════════════════════════════ */

let diffEditor = null;
let selectedFile = '';
let allFiles = [];
let treeState = {};   // path → boolean (open/closed)
let diffSet = new Set();
let showChangedOnly = false;
let searchQuery = '';
let monacoReady = false;

/* ─── DOM helpers ─────────────────────────────── */
const $ = (id) => document.getElementById(id);

/* ─── Toast ──────────────────────────────────── */
let toastTimer = null;
function showToast(msg, duration = 2800) {
  let el = $('toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast';
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), duration);
}

/* ─── Language detection ─────────────────────── */
function detectLanguage(file) {
  const ext = file.split('.').pop()?.toLowerCase();
  return {
    js: 'javascript', mjs: 'javascript', cjs: 'javascript',
    ts: 'typescript', tsx: 'typescript',
    jsx: 'javascript',
    json: 'json', jsonc: 'json',
    html: 'html', htm: 'html',
    css: 'css', scss: 'css', less: 'css',
    xml: 'xml',
    yml: 'yaml', yaml: 'yaml',
    md: 'markdown', mdx: 'markdown',
    cls: 'apex', trigger: 'apex',
    page: 'html', component: 'html',
    java: 'java',
    sql: 'sql',
    py: 'python',
    sh: 'shell', bash: 'shell', zsh: 'shell',
    go: 'go',
    rs: 'rust',
    rb: 'ruby',
    php: 'php',
    c: 'c', h: 'c', cpp: 'cpp', cc: 'cpp',
    cs: 'csharp',
    swift: 'swift',
    kt: 'kotlin',
    tf: 'hcl',
    toml: 'ini', ini: 'ini',
    dockerfile: 'dockerfile',
  }[ext] || 'plaintext';
}

/* ─── Sidebar stats ──────────────────────────── */
function updateStats(visible, total) {
  const el = $('sidebarStats');
  if (!el) return;
  const changed = visible.filter(f => diffSet.has(f)).length;
  el.textContent = `${visible.length} / ${total} files · ${changed} changed`;
}

/* ─── Fetch helper with error ────────────────── */
async function fetchJSON(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} ${r.statusText}`);
  return r.json();
}
async function fetchText(url) {
  const r = await fetch(url);
  if (!r.ok) return '';
  return r.text();
}

/* ─── Diff refresh ───────────────────────────── */
async function refreshDiffs() {
  const left = $('leftBranch').value;
  const right = $('rightBranch').value;
  try {
    const files = await fetchJSON(
      `/api/diffs?left=${encodeURIComponent(left)}&right=${encodeURIComponent(right)}`
    );
    diffSet = new Set(files);
    const badge = $('diffBadge');
    const count = files.length;
    badge.textContent = `${count} File${count !== 1 ? 's' : ''} Changed`;
    badge.className = count === 0 ? 'diff-count zero' : 'diff-count';
  } catch (err) {
    console.error('refreshDiffs failed:', err);
    showToast('⚠ Could not load diff list');
  }
}

/* ─── MONACO INIT ────────────────────────────── */
require.config({
  paths: { vs: 'https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.52.2/min/vs' },
});

require(['vs/editor/editor.main'], async function () {
  monacoReady = true;

  diffEditor = monaco.editor.createDiffEditor($('editor'), {
    theme: 'vs-dark',
    automaticLayout: true,
    renderSideBySide: true,
    minimap: { enabled: true },
    fontSize: 13,
    fontFamily: "'JetBrains Mono', monospace",
    lineHeight: 20,
    scrollBeyondLastLine: false,
  });

  /* Show initial empty state INSIDE the editor container */
  showEmptyState('Select a file to compare',
    'Choose two branches above and click any file in the sidebar to view its diff.');

  /* Changed-only toggle */
  $('changedOnly').addEventListener('change', (e) => {
    showChangedOnly = e.target.checked;
    renderTree();
  });

  /* Diff mode */
  $('diffMode').addEventListener('change', (e) => {
    diffEditor.updateOptions({ renderSideBySide: e.target.value === 'split' });
  });

  /* Search */
  $('search').addEventListener('input', (e) => {
    searchQuery = e.target.value.trim().toLowerCase();
    renderTree();
  });

  /* Load data */
  try {
    const [branches, files] = await Promise.all([
      fetchJSON('/api/branches'),
      fetchJSON('/api/files'),
    ]);
    allFiles = files.map(f => f.replace(/\\/g, '/')); // normalise Windows paths
    initBranches(branches);
    await refreshDiffs();
    renderTree();
  } catch (err) {
    console.error('Init failed:', err);
    showToast('⚠ Failed to load repository data');
  }
});

/* ─── Empty / same-branch state ─────────────── */
function showEmptyState(title, subtitle) {
  /* Remove monaco editor from DOM temporarily */
  const editorEl = $('editor');
  editorEl.innerHTML = `
    <div class="empty-state">
      <div class="empty-icon">⑂</div>
      <div class="empty-title">${title}</div>
      <div class="empty-subtitle">${subtitle}</div>
    </div>`;
}

function ensureMonacoMounted() {
  const editorEl = $('editor');
  if (!editorEl.querySelector('.monaco-diff-editor')) {
    editorEl.innerHTML = '';
    diffEditor = monaco.editor.createDiffEditor(editorEl, {
      theme: 'vs-dark',
      automaticLayout: true,
      renderSideBySide: $('diffMode').value === 'split',
      minimap: { enabled: true },
      fontSize: 13,
      fontFamily: "'JetBrains Mono', monospace",
      lineHeight: 20,
      scrollBeyondLastLine: false,
    });
  }
}

/* ─── BRANCHES ───────────────────────────────── */
function initBranches(branches) {
  const left = $('leftBranch');
  const right = $('rightBranch');

  branches.forEach(b => {
    left.add(new Option(b, b));
    right.add(new Option(b, b));
  });

  /* Smart defaults */
  const preferred = ['main', 'master', 'develop', 'dev', 'trunk'];
  const defaultLeft = preferred.find(p => branches.includes(p)) || branches[0];
  left.value = defaultLeft;

  const uatCandidates = ['uat', 'staging', 'release', 'test'];
  const defaultRight = uatCandidates.find(p => branches.includes(p) && p !== defaultLeft)
    || branches.find(b => b !== defaultLeft)
    || branches[0];
  right.value = defaultRight;

  async function handleBranchChange() {
    await refreshDiffs();
    renderTree();
    if (selectedFile) {
      await loadFile(selectedFile);
    }
  }

  left.onchange = handleBranchChange;
  right.onchange = handleBranchChange;
}

/* ─── TREE BUILD ─────────────────────────────── */
function buildTree(files) {
  const root = {};
  files.forEach(file => {
    const parts = file.split('/');
    let node = root;
    parts.forEach((part, i) => {
      if (i === parts.length - 1) {
        node[part] = null; // leaf
      } else {
        if (node[part] === null || node[part] === undefined) {
          node[part] = {};
        }
        node = node[part];
      }
    });
  });
  return root;
}

/* ─── TREE RENDER ────────────────────────────── */
function getVisibleFiles() {
  let visible = allFiles;
  if (searchQuery) {
    visible = visible.filter(f => f.toLowerCase().includes(searchQuery));
  }
  if (showChangedOnly) {
    visible = visible.filter(f => diffSet.has(f));
  }
  return visible;
}

function renderTree() {
  const visible = getVisibleFiles();
  updateStats(visible, allFiles.length);

  const container = $('files');
  container.innerHTML = '';

  if (visible.length === 0) {
    container.innerHTML = `<div class="no-results">No files match your filter.</div>`;
    return;
  }

  const root = buildTree(visible);
  renderNode(root, container, '', 0);
}

function renderNode(node, parent, path, depth) {
  const sortedKeys = Object.keys(node).sort((a, b) => {
    // folders before files
    const aIsFolder = node[a] !== null;
    const bIsFolder = node[b] !== null;
    if (aIsFolder !== bIsFolder) return aIsFolder ? -1 : 1;
    return a.localeCompare(b);
  });

  sortedKeys.forEach(name => {
    const full = path ? `${path}/${name}` : name;
    const isFile = node[name] === null;
    const div = document.createElement('div');

    if (isFile) {
      div.className = 'file-node' + (full === selectedFile ? ' selected' : '');
      div.style.paddingLeft = `${depth * 16 + 12}px`;

      const changed = diffSet.has(full);

      div.innerHTML = `
        <span class="file-node-name">
          <span style="opacity:.55;flex-shrink:0;">📄</span>
          <span style="overflow:hidden;text-overflow:ellipsis;">${name}</span>
        </span>
        <span class="diff-pill ${changed ? 'changed' : 'same'}">${changed ? '± diff' : '= same'}</span>`;

      div.onclick = () => loadFile(full);
      parent.appendChild(div);
    } else {
      // Folder
      const open = treeState[full] !== false; // default open
      div.className = 'folder-node';
      div.style.paddingLeft = `${depth * 16 + 12}px`;
      div.textContent = `${open ? '▾' : '▸'} 📁 ${name}`;

      div.onclick = () => {
        treeState[full] = !open;
        renderTree();
      };

      parent.appendChild(div);

      if (open) {
        renderNode(node[name], parent, full, depth + 1);
      }
    }
  });
}

/* ─── FILE LOAD ──────────────────────────────── */
async function loadFile(file) {
  if (!file) return;
  if (!monacoReady) return;

  const left = $('leftBranch').value;
  const right = $('rightBranch').value;

  selectedFile = file;
  renderTree(); // update selection highlight

  /* Same branch guard */
  if (left === right) {
    showEmptyState(
      'Same Branch Selected',
      `Both sides show <strong>${left}</strong>. Select different branches to see a diff.`
    );
    return;
  }

  ensureMonacoMounted();

  try {
    const [original, modified] = await Promise.all([
      fetchText(`/api/content?branch=${encodeURIComponent(left)}&file=${encodeURIComponent(file)}`),
      fetchText(`/api/content?branch=${encodeURIComponent(right)}&file=${encodeURIComponent(file)}`),
    ]);

    const lang = detectLanguage(file);

    /* Dispose old models */
    const oldModel = diffEditor.getModel();
    if (oldModel) {
      diffEditor.setModel(null);
      oldModel.original?.dispose();
      oldModel.modified?.dispose();
    }

    diffEditor.setModel({
      original: monaco.editor.createModel(original, lang),
      modified: monaco.editor.createModel(modified, lang),
    });

    /* Update diff mode from select */
    diffEditor.updateOptions({
      renderSideBySide: $('diffMode').value === 'split',
    });
  } catch (err) {
    console.error('loadFile failed:', err);
    showToast(`⚠ Could not load "${file}"`);
  }
}

/* ─── SPLITTER ───────────────────────────────── */
const sidebar = $('sidebar');
const splitter = $('splitter');
let resizing = false;

splitter.addEventListener('mousedown', (e) => {
  resizing = true;
  splitter.classList.add('active');
  document.body.style.cursor = 'col-resize';
  document.body.style.userSelect = 'none';
  e.preventDefault();
});

document.addEventListener('mousemove', (e) => {
  if (!resizing) return;
  const width = Math.max(200, Math.min(640, e.clientX));
  sidebar.style.width = `${width}px`;
  if (diffEditor) diffEditor.layout();
});

document.addEventListener('mouseup', () => {
  if (!resizing) return;
  resizing = false;
  splitter.classList.remove('active');
  document.body.style.cursor = 'default';
  document.body.style.userSelect = '';
});

/* ─── HELP PANEL ─────────────────────────────── */
function openHelp() {
  $('helpPanel').classList.add('open');
  $('helpOverlay').classList.add('visible');
}
function closeHelp() {
  $('helpPanel').classList.remove('open');
  $('helpOverlay').classList.remove('visible');
}

$('helpBtn').addEventListener('click', openHelp);
$('helpClose').addEventListener('click', closeHelp);
$('helpOverlay').addEventListener('click', closeHelp);

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeHelp();
  if (e.key === 'F1') { e.preventDefault(); openHelp(); }
});
