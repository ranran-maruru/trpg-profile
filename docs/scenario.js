
// グローバル変数
let scenarios = [];
let wantToGoScenarios = [];
let editingId = null;
let systemInfo = [];

// タブごとの一覧表示の設定
const listViews = [
  {
    // 通過済みリスト
    tabId: 'tab-1',
    gridId: 'scenariosGrid',
    searchInputId: 'searchInput',
    emptyIcon: '📚',
    emptyMessage: '該当するシナリオがありません。',
    baseFilter: null, // 全シナリオが対象
    activeSystemFilter: 'all',
  },
  {
    // GMできるシナリオ（GMラベルが付いているものだけ）
    tabId: 'tab-2',
    gridId: 'gmScenariosGrid',
    searchInputId: 'gmSearchInput',
    emptyIcon: '🎲',
    emptyMessage: '該当するGMシナリオがありません。',
    baseFilter: s => Array.isArray(s.role) && s.role.includes('GM'),
    activeSystemFilter: 'all',
  },
];

// 初期化
document.addEventListener('DOMContentLoaded', async () => {
  // 一覧ごとの検索・フィルタのハンドラを設定
  listViews.forEach(view => {
    const searchInput = document.getElementById(view.searchInputId);
    if (searchInput) {
      searchInput.addEventListener('input', () => filterScenarios(view));
    }

    // フィルタータグのクリックハンドラ（タブ内に限定）
    const filterTags = document.querySelectorAll(`#${view.tabId} .filter-tag`);
    filterTags.forEach(tag => {
      tag.addEventListener('click', () => {
        // 選択状態を更新
        filterTags.forEach(t => t.classList.remove('selected'));
        tag.classList.add('selected');

        // アクティブなフィルタを更新
        view.activeSystemFilter = tag.dataset.filter;
        filterScenarios(view);
      });
    });
  });

  await loadScenarios();

  // タブ切り替えの処理
  const tabContainer = document.querySelector('.tabs');
  const tabMenuItems = tabContainer.querySelectorAll('ul li');
  const slideIndicator = tabContainer.querySelector('.slide-indicator');

  tabMenuItems.forEach((tabMenuItem, index) => {
    tabMenuItem.addEventListener('click', () => {
      // クリック時に毎回タブコンテンツを取得
      const tabContents = document.querySelector('.tab-container').querySelectorAll('.tab-content');

      tabMenuItems.forEach(item => {
        item.classList.remove('selected');
      });
      tabMenuItem.classList.add('selected');

      tabContents.forEach(tabContent => {
        tabContent.classList.remove('selected');
      });
      activeTabId = tabMenuItem.dataset.id;
      document.getElementById(activeTabId).classList.add('selected');

      // スライドインジケーターの位置を更新
      slideIndicator.style.transform = `translateX(${index * 100}%)`;
      bindActiveSearchInput();
      updateTabUI();
      filterScenarios();
    });
  });
});

function compareScenarioNames(a, b) {
  const nameA = (a?.name ?? '').toString().trim();
  const nameB = (b?.name ?? '').toString().trim();

  return nameA.localeCompare(nameB, 'ja', {
    sensitivity: 'base',
    numeric: true,
    usage: 'sort'
  });
}

// 表示データ読み込み
async function loadScenarios() {
  try {
    // システムカラーのデータを読み込む
    systemInfo = await fetch('./data/system_info.json').then(res => res.json());

    // 6版のシナリオデータを読み込む
    const coc6th_response = await fetch('./data/coc6th.json');
    const coc6th_data = await coc6th_response.json();
    coc6th_data.sort(compareScenarioNames);
    coc6th_data.forEach(scenario => {
      scenario.system = 'coc6th';
    });

    // 7版のシナリオデータを読み込む
    const coc7th_response = await fetch('./data/coc7th.json');
    const coc7th_data = await coc7th_response.json();
    coc7th_data.sort(compareScenarioNames);
    coc7th_data.forEach(scenario => {
      scenario.system = 'coc7th';
    });

    // エモクロアのシナリオデータを読み込む
    const emoklore_response = await fetch('./data/emoklore.json');
    const emoklore_data = await emoklore_response.json();
    emoklore_data.sort(compareScenarioNames);
    emoklore_data.forEach(scenario => {
      scenario.system = 'emoklore';
    });

    // マダミスのシナリオデータを読み込む
    console.log('システム情報:', systemInfo);
    const madamis_response = await fetch('./data/madamis.json');
    const madamis_data = await madamis_response.json();
    madamis_data.sort(compareScenarioNames);
    madamis_data.forEach(scenario => {
      scenario.system = 'madamis';
    });

    // DX3rdのシナリオデータを読み込む
    const dx3rd_response = await fetch('./data/dx3rd.json');
    const dx3rd_data = await dx3rd_response.json();
    dx3rd_data.sort(compareScenarioNames);
    dx3rd_data.forEach(scenario => {
      scenario.system = 'dx3rd';
    });

    // インセインのシナリオデータを読み込む
    const insane_response = await fetch('./data/insane.json');
    const insane_data = await insane_response.json();
    insane_data.sort(compareScenarioNames);
    insane_data.forEach(scenario => {
      scenario.system = 'insane';
    });

    // フタリソウサのシナリオデータを読み込む
    const futarisousa_response = await fetch('./data/futarisousa.json');
    const futarisousa_data = await futarisousa_response.json();
    futarisousa_data.sort(compareScenarioNames);
    futarisousa_data.forEach(scenario => {
      scenario.system = 'futarisousa';
    });

    // その他のシナリオデータも同様に読み込む...
    const other_response = await fetch('./data/other.json');
    const other_data = await other_response.json();
    other_data.sort(compareScenarioNames);
    other_data.forEach(scenario => {
      scenario.systemLabel = scenario.system;
      scenario.system = 'other';
    });

    // 行きたいシナリオ用データを読み込む
    const wantToGo_response = await fetch('./data/want_to_go.json');
    wantToGoScenarios = await wantToGo_response.json();
    wantToGoScenarios.sort(compareScenarioNames);
    wantToGoScenarios.forEach(scenario => {
      if (!scenario.system) {
        scenario.system = 'other';
      }
    });

    // シナリオデータを統合して表示
    scenarios = [...coc6th_data, ...coc7th_data, ...emoklore_data, ...madamis_data, ...dx3rd_data, ...insane_data, ...futarisousa_data, ...other_data];
    renderScenarios();
  } catch (error) {
    console.error('エラー:', error);
    alert('シナリオ一覧の読み込みに失敗しました');
  }
}

// 名前順の比較用キー（全角英数字を半角に揃え、前後の空白を落とす）
// reading（よみがな）があればそちらを使う。漢字は文字コード順に並んでしまうため
function nameKey(scenario) {
  const key = scenario.reading || scenario.name || '';
  return String(key).normalize('NFKC').trim();
}

// 名前で比較（数字は数値として扱うので「31」で始まるシリーズがまとまる）
// 同名（HO違いなど）はデータの記載順を保つ（Array#sort は安定ソート）
function compareByName(a, b) {
  return nameKey(a).localeCompare(nameKey(b), 'ja', { numeric: true });
}

// フィルタリングと表示
function filterScenarios() {
  const activeTab = document.querySelector('.tab-content.selected');
  const searchInput = activeTab?.querySelector('.search-box input');
  const searchValue = searchInput ? searchInput.value : '';

  const dataSource = activeTabId === 'tab-3' ? wantToGoScenarios : scenarios;
  let filtered = [...dataSource];

  // 一覧ごとの絞り込み（GMできるシナリオなど）
  if (view.baseFilter) {
    filtered = filtered.filter(view.baseFilter);
  }

  // システムフィルタ
  if (view.activeSystemFilter !== 'all') {
    filtered = filtered.filter(s => s.system === view.activeSystemFilter);
  }

  // タブフィルタ
  if (activeTabId === 'tab-2') {
    console.log('GMタブが選択されました', filtered);
    filtered = filtered.filter(s => s.role && s.role.includes('GM') || (s.role && s.role.some(r => r.startsWith('GM：'))));
  }

  // 検索フィルタ
  const searchText = searchValue.toLowerCase();
  if (searchText) {
    filtered = filtered.filter(s =>
      s.name.toLowerCase().includes(searchText) ||
      (s.reading || '').toLowerCase().includes(searchText)
    );
  }

  // ソート（デフォルト：名前順）
  const sortByElement = document.getElementById('sortBy');
  const sortBy = sortByElement ? sortByElement.value : 'name';
  switch (sortBy) {
    case 'date-desc':
      filtered.sort((a, b) => new Date(b.date) - new Date(a.date));
      break;
    case 'date-asc':
      filtered.sort((a, b) => new Date(a.date) - new Date(b.date));
      break;
    case 'name':
      filtered.sort((a, b) => a.name.localeCompare(b.name, 'ja'));
      break;
  }
  // 並び順は名前順で固定
  filtered.sort(compareByName);

  renderFilteredScenarios(filtered, view);
}

// シナリオを表示
function renderScenarios() {
  updateTabUI();
  filterScenarios();
  listViews.forEach(view => filterScenarios(view));
  // updateStats();
}

function bindActiveSearchInput() {
  const activeTab = document.querySelector('.tab-content.selected');
  const searchInput = activeTab?.querySelector('.search-box input');
  if (!searchInput) return;

  const currentInput = document.querySelector('.search-box input[data-bound="true"]');
  if (currentInput && currentInput !== searchInput) {
    currentInput.removeAttribute('data-bound');
  }

  searchInput.setAttribute('data-bound', 'true');
  searchInput.removeEventListener('input', filterScenarios);
  searchInput.addEventListener('input', filterScenarios);
}

function bindFilterTagInteractions() {
  const tabContainer = document.querySelector('.tab-container');
  if (!tabContainer) return;

  tabContainer.onclick = (event) => {
    const filterTag = event.target.closest('.filter-tag');
    if (!filterTag) return;

    const activeTab = document.querySelector('.tab-content.selected');
    const filterTags = activeTab?.querySelectorAll('.filter-tag');
    if (!filterTags) return;

    filterTags.forEach(tag => tag.classList.remove('selected'));
    filterTag.classList.add('selected');
    activeSystemFilter = filterTag.dataset.filter || 'all';
    filterScenarios();
  };
}

function updateTabUI() {
  const activeTab = document.querySelector('.tab-content.selected');
  const searchInput = activeTab?.querySelector('.search-box input');
  if (!searchInput) return;

  const emptyState = activeTab?.querySelector('.empty-state');
  const emptyStateMessage = emptyState?.querySelector('p');
  const emptyStateIcon = emptyState?.querySelector('.empty-state-icon');

  if (activeTabId === 'tab-2') {
    searchInput.placeholder = 'GMできるシナリオ名で検索';
    if (emptyStateMessage) emptyStateMessage.textContent = 'GMできるシナリオがまだありません。';
    if (emptyStateIcon) emptyStateIcon.textContent = '🎭';
  } else if (activeTabId === 'tab-3') {
    searchInput.placeholder = '行きたいシナリオ名で検索';
    if (emptyStateMessage) emptyStateMessage.textContent = '行きたいシナリオはまだありません。';
    if (emptyStateIcon) emptyStateIcon.textContent = '🗺️';
  } else {
    searchInput.placeholder = 'シナリオ名で検索';
    if (emptyStateMessage) emptyStateMessage.textContent = '通過済みシナリオがまだありません。';
    if (emptyStateIcon) emptyStateIcon.textContent = '📚';
  }

  const filterTags = activeTab?.querySelectorAll('.filter-tag');
  filterTags?.forEach(tag => {
    const isSelected = (tag.dataset.filter || 'all') === activeSystemFilter;
    tag.classList.toggle('selected', isSelected);
  });
}

// フィルタされたシナリオを表示
function renderFilteredScenarios(filtered, view) {
  const grid = document.getElementById(view.gridId);
  if (!grid) return;

  if (filtered.length === 0) {
    const emptyStateIcon = activeTabId === 'tab-2' ? '🎭' : activeTabId === 'tab-3' ? '🗺️' : '📚';
    const emptyStateMessage = activeTabId === 'tab-2'
      ? 'GMできるシナリオがまだありません。'
      : activeTabId === 'tab-3'
        ? '行きたいシナリオはまだありません。'
        : '通過済みシナリオがまだありません。';

    grid.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">${emptyStateIcon}</div>
                <p>${emptyStateMessage}</p>
            </div>
        `;
    return;
  }
  // システムごとに分けて表示
  grid.innerHTML = '';
  const systems = ["coc6th", "coc7th", "emoklore", "madamis", "dx3rd", "insane", "futarisousa", "other"];
  systems.forEach(systems => {
    const systemScenarios = filtered.filter(s => s.system === systems);
    if (systemScenarios.length === 0) return;

    systemScenarios.forEach(scenario => {
      const scenarioSystemInfo = scenario.systemLabel
        ? Object.values(systemInfo).find(info => info.name === scenario.systemLabel) || systemInfo[systems]
        : systemInfo[systems];
      const systemColor = scenarioSystemInfo.color || '#ccc';
      const systemBackgroundColor = scenarioSystemInfo.backgroundColor || '#f0f0f0';
      const systemName = scenario.systemLabel || scenarioSystemInfo.name || '';
      const systemIcon = scenarioSystemInfo.icon ? `<i class="fas ${scenarioSystemInfo.icon}"></i>` : '';

      const card = document.createElement('div');
      card.className = 'scenario-card';

      // 役割ごとのバッジを生成
      let roleHtml = '';
      let hoDisplayed = false;
      if (scenario.role && scenario.role.length > 0) {
        roleHtml = scenario.role.map(role => {
          let roleClass = 'badge role-badge';
          let roleText = escapeHtml(role);

          if (role.startsWith('GM')) {
            roleClass += ' role-gm';
          } else if (role === 'PL') {
            roleClass += ' role-pl';
            // PL役の場合、HO情報を含める
            if (scenario.HO) {
              roleText = `PL： ${escapeHtml(scenario.HO)}`;
              hoDisplayed = true;
            }
          } else if (role === '視聴済み') {
            roleClass += ' role-viewed';
          }

          return `<span class="${roleClass}">${roleText}</span>`;
        }).join('');
      }

      card.innerHTML = `
                <div class="scenario-name">
                    <span>${escapeHtml(scenario.name)} ${!hoDisplayed && scenario.HO ? ` / <span class="scenario-ho">HO: ${escapeHtml(scenario.HO)}</span>` : ''}</span>
                </div>
                <div class="scenario-meta-badges">
                    <span class="badge system-badge" style="color: ${systemColor}; background-color: ${systemBackgroundColor}; ">${systemIcon} ${escapeHtml(systemName)}</span>
                    ${roleHtml ? `<div class="scenario-role">${roleHtml}</div>` : ''}
                    ${scenario.date === '準備中' ? `<span class="badge status-badge">準備中</span>` : ''}
                </div>
            `;
      grid.appendChild(card);
    });
  });
}

// 統計情報を更新
function updateStats() {
  const coc6thCount = scenarios.filter(s => s.system === 'coc6th').length;
  document.getElementById('stats').innerHTML = `\
        <span class="stat-value">CoC6版: ${coc6thCount}</span>
        <span class="stat-value">フタリソウサ: 0</span>
      `;
}



// ユーティリティ関数
function escapeHtml(text) {
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return text.replace(/[&<>"']/g, m => map[m]);
}
