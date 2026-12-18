(() => {
  'use strict';

  const state = {
    data: null,
    selectedParticipant: null,
    isDrawing: false,
    drawStep: 'confirm', // 'confirm' | 'gift' | 'reveal'
    adminPin: null,
    searchQuery: '',
    pollTimer: null,
  };

  // DOM Elements
  const el = {
    syncPill: document.getElementById('syncPill'),
    syncText: document.getElementById('syncText'),
    eventTitle: document.getElementById('eventTitle'),
    eventSubtitle: document.getElementById('eventSubtitle'),
    drawnCount: document.getElementById('drawnCount'),
    totalCount: document.getElementById('totalCount'),
    progressFill: document.getElementById('progressFill'),
    allDoneBanner: document.getElementById('allDoneBanner'),
    searchWrap: document.getElementById('searchWrap'),
    searchInput: document.getElementById('searchInput'),
    participantsGrid: document.getElementById('participantsGrid'),

    btnCopyLink: document.getElementById('btnCopyLink'),
    btnOpenAdmin: document.getElementById('btnOpenAdmin'),

    // Draw Modal
    drawModal: document.getElementById('drawModal'),
    btnCloseDrawModal: document.getElementById('btnCloseDrawModal'),
    stepConfirm: document.getElementById('stepConfirm'),
    stepGift: document.getElementById('stepGift'),
    stepReveal: document.getElementById('stepReveal'),
    confirmNameDisplay: document.getElementById('confirmNameDisplay'),
    btnCancelConfirm: document.getElementById('btnCancelConfirm'),
    btnProceedGift: document.getElementById('btnProceedGift'),
    giftGiverName: document.getElementById('giftGiverName'),
    btnOpenGift: document.getElementById('btnOpenGift'),
    giftBoxEl: document.getElementById('giftBoxEl'),
    giftCtaLabel: document.getElementById('giftCtaLabel'),
    drawErrorText: document.getElementById('drawErrorText'),
    revealGiverName: document.getElementById('revealGiverName'),
    revealTargetName: document.getElementById('revealTargetName'),
    btnFinishReveal: document.getElementById('btnFinishReveal'),

    // Admin Modal
    adminModal: document.getElementById('adminModal'),
    btnCloseAdminModal: document.getElementById('btnCloseAdminModal'),
    adminAuthView: document.getElementById('adminAuthView'),
    adminDashboardView: document.getElementById('adminDashboardView'),
    adminLoginForm: document.getElementById('adminLoginForm'),
    adminPinInput: document.getElementById('adminPinInput'),
    adminAuthError: document.getElementById('adminAuthError'),
    adminTabCount: document.getElementById('adminTabCount'),
    adminStatusList: document.getElementById('adminStatusList'),
    adminNamesForm: document.getElementById('adminNamesForm'),
    editEventTitle: document.getElementById('editEventTitle'),
    editNamesArea: document.getElementById('editNamesArea'),
    editNewPin: document.getElementById('editNewPin'),
    nameCounter: document.getElementById('nameCounter'),
    adminSaveError: document.getElementById('adminSaveError'),
    adminSaveSuccess: document.getElementById('adminSaveSuccess'),
    btnResetGame: document.getElementById('btnResetGame'),
    btnRevealPairs: document.getElementById('btnRevealPairs'),
    revealPairsBox: document.getElementById('revealPairsBox'),

    toast: document.getElementById('toast'),
  };

  // --- Toast Helper ---
  let toastTimer = null;
  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.add('hidden'), 3000);
  }

  // --- Festive Web Audio Chime (no external audio file needed) ---
  function playFestiveChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        const start = ctx.currentTime + i * 0.085;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.14, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.55);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.58);
      });
    } catch {
      // Ignore if audio context is blocked
    }
  }

  // --- Static Fallback (GitHub Pages) ---
  const STATIC_STORAGE_KEY = 'dxp_secret_santa_static_v9';
  const _ENC = 'ASF4LjsoPT8uEz54YHgqaHh2eDQ7Nz94YHgKMrvg+zd6DjK74dF6Fjs0eHZ4Mz54YHgqa3gndiF4LjsoPT8uEz54YHgqa2t4dng0Ozc/eGB4FD0vI7vh3zR6DJ7ZNHoSM7vg5S94dngzPnhgeCpoeCd2IXguOyg9Py4TPnhgeCpseHZ4NDs3P3hgeBQ9LyO74d80eg4yu+HRehK74ck0PXoOMrvh/SN4dngzPnhgeCppeCd2IXguOyg9Py4TPnhgeCpteHZ4NDs3P3hgeAoyu+D7N3oLL7vhyzl6Ei8jeHZ4Mz54YHgqbngndiF4LjsoPT8uEz54YHgqa254dng0Ozc/eGB4DJnvehczNDJ6Diic6rvhxzQ9eHZ4Mz54YHgqb3gndiF4LjsoPT8uEz54YHgqb3h2eDQ7Nz94YHgOKJzqnPs0PXqeypn2NDJ6CjKZ4Dl4dngzPnhgeCpseCd2IXguOyg9Py4TPnhgeCpueHZ4NDs3P3hgeBiZ+3qeypn2NDJ6Ei+74ek0Mnh2eDM+eGB4Km14J3YheC47KD0/LhM+eGB4Kmt4dng0Ozc/eGB4FD0vI7vh3zR6FD274dc5ehK74PkzehKZ+nh2eDM+eGB4KmJ4J3YheC47KD0/LhM+eGB4KmtqeHZ4NDs3P3hgeAyZ73oOMrvh0XoXMzQyehIvI7vh2zR4dngzPnhgeCpjeCd2IXguOyg9Py4TPnhgeCpraHh2eDQ7Nz94YHgWmfB6Cy+74cs5ep7Ku+HRNDJ4dngzPnhgeCprangndiF4LjsoPT8uEz54YHgqa294dng0Ozc/eGB4Diic6pz7ND16DjI7NDJ6EjO74ds0eHZ4Mz54YHgqa2t4J3YheC47KD0/LhM+eGB4KmtpeHZ4NDs3P3hgeA4ou+HRNDJ6DjK74dF6Di8ju+DlLnoSmfp4dngzPnhgeCpraHgndiF4LjsoPT8uEz54YHgqaXh2eDQ7Nz94YHgWmfB6DJ7ZNHoOMpn6NDJ4dngzPnhgeCpraXgndiF4LjsoPT8uEz54YHgqY3h2eDQ7Nz94YHgKMrvg+zd6DjI7NDJ6Epn6eHZ4Mz54YHgqa254J3YheC47KD0/LhM+eGB4KmJ4dng0Ozc/eGB4Epn6egsvOzQ9eg4yM7vh2y94dngzPnhgeCprb3gnBw==';
  const FIXED_PAIRINGS = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(_ENC), (ch) => ch.charCodeAt(0) ^ 0x5A)));

  function getStaticStore() {
    try {
      const raw = localStorage.getItem(STATIC_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.participants) && parsed.participants.length === FIXED_PAIRINGS.length) {
          return parsed;
        }
      }
    } catch {}
    const participants = FIXED_PAIRINGS.map((p) => ({
      id: p.id,
      name: p.name,
      targetId: p.targetId,
      drawn: false,
      drawnAt: null,
    }));
    const store = {
      eventTitle: 'DXP Secret Santa',
      subtitle: 'Bốc Thăm Trao Quà Giáng Sinh',
      participants,
    };
    localStorage.setItem(STATIC_STORAGE_KEY, JSON.stringify(store));
    return store;
  }

  function toPublicState(store) {
    const drawnCount = store.participants.filter((p) => p.drawn).length;
    return {
      eventTitle: store.eventTitle,
      subtitle: store.subtitle,
      totalCount: store.participants.length,
      drawnCount,
      participants: store.participants.map((p) => ({
        id: p.id,
        name: p.name,
        drawn: !!p.drawn,
        drawnAt: p.drawnAt || null,
      })),
    };
  }

  // --- API Helpers ---
  async function apiGet(path) {
    try {
      const res = await fetch(path, { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Lỗi kết nối máy chủ.');
      return data;
    } catch (err) {
      if (path === '/api/state') {
        return toPublicState(getStaticStore());
      }
      throw err;
    }
  }

  async function apiPost(path, payload) {
    try {
      const res = await fetch(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const err = new Error(data.error || 'Yêu cầu thất bại.');
        err.status = res.status;
        err.data = data;
        throw err;
      }
      return data;
    } catch (err) {
      if (path === '/api/draw') {
        const store = getStaticStore();
        const giver = store.participants.find((p) => p.id === payload.id);
        if (!giver) throw new Error('Không tìm thấy thành viên.');
        if (giver.drawn) throw new Error('Thành viên này đã bốc thăm rồi.');
        const target = store.participants.find((p) => p.id === giver.targetId);
        giver.drawn = true;
        giver.drawnAt = new Date().toISOString();
        localStorage.setItem(STATIC_STORAGE_KEY, JSON.stringify(store));
        return {
          ok: true,
          giverName: giver.name,
          targetName: target ? target.name : '',
          state: toPublicState(store),
        };
      }
      throw err;
    }
  }

  // --- Fetch & Render Board ---
  async function fetchState(silent = false) {
    try {
      const data = await apiGet('/api/state');
      state.data = data;
      el.syncPill.classList.remove('offline');
      el.syncText.textContent = 'Đồng bộ thời gian thực';
      renderBoard();
      if (!el.adminModal.classList.contains('hidden') && state.adminPin) {
        renderAdminStatus();
      }
    } catch (err) {
      el.syncPill.classList.add('offline');
      el.syncText.textContent = 'Mất kết nối máy chủ';
      if (!silent) showToast('Không thể kết nối máy chủ Secret Santa.');
    }
  }

  function renderBoard() {
    const d = state.data;
    if (!d) return;

    el.eventTitle.textContent = (d.eventTitle || 'DXP SECRET SANTA').toUpperCase();
    el.eventSubtitle.textContent = d.subtitle || 'Bốc Thăm Trao Quà Giáng Sinh';
    el.drawnCount.textContent = d.drawnCount;
    el.totalCount.textContent = d.total;

    const pct = d.total > 0 ? Math.round((d.drawnCount / d.total) * 100) : 0;
    el.progressFill.style.width = `${pct}%`;

    if (d.total > 0 && d.drawnCount >= d.total) {
      el.allDoneBanner.classList.remove('hidden');
    } else {
      el.allDoneBanner.classList.add('hidden');
    }

    if (d.participants.length > 20) {
      el.searchWrap.classList.remove('hidden');
    } else {
      el.searchWrap.classList.add('hidden');
      state.searchQuery = '';
    }

    const q = state.searchQuery.trim().toLowerCase();
    const list = q
      ? d.participants.filter((p) => p.name.toLowerCase().includes(q))
      : d.participants;

    const fragment = document.createDocumentFragment();
    list.forEach((p, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'member-card' + (p.drawn ? ' is-locked' : '');
      btn.disabled = p.drawn;
      btn.setAttribute('aria-label', p.drawn ? `${p.name} - Đã bốc thăm` : `Chọn tên ${p.name}`);

      const ornament = document.createElement('div');
      ornament.className = 'card-ornament';
      ornament.textContent = p.drawn ? '🔒' : '🎁';

      const nameEl = document.createElement('div');
      let sizeClass = 'medium-name';
      if (p.name.length <= 3) sizeClass = 'short-name';
      else if (p.name.length > 16) sizeClass = 'long-name';
      nameEl.className = `card-name ${sizeClass}`;
      nameEl.textContent = p.name;

      const pill = document.createElement('span');
      pill.className = 'card-action-pill';
      pill.textContent = p.drawn ? '✓ Đã bốc thăm' : 'Người tôi cần tặng quà';

      btn.appendChild(ornament);
      btn.appendChild(nameEl);
      btn.appendChild(pill);

      if (!p.drawn) {
        btn.addEventListener('click', () => openDrawModal(p));
      }

      fragment.appendChild(btn);
    });

    el.participantsGrid.innerHTML = '';
    el.participantsGrid.appendChild(fragment);
  }

  // --- Draw Flow Modal ---
  function openDrawModal(participant) {
    state.selectedParticipant = participant;
    state.isDrawing = false;
    state.drawStep = 'confirm';

    el.confirmNameDisplay.textContent = participant.name;
    el.giftGiverName.textContent = participant.name;
    el.revealGiverName.textContent = participant.name;
    el.drawErrorText.classList.add('hidden');
    el.giftBoxEl.classList.remove('shaking', 'opened');
    el.btnOpenGift.disabled = false;
    el.giftCtaLabel.textContent = '👆 Chạm để xem "Người ấy" là ai!';

    el.stepConfirm.classList.remove('hidden');
    el.stepGift.classList.add('hidden');
    el.stepReveal.classList.add('hidden');
    el.btnCloseDrawModal.classList.remove('hidden');
    el.drawModal.classList.remove('hidden');
  }

  function closeDrawModal() {
    if (state.isDrawing) return;
    el.drawModal.classList.add('hidden');
    state.selectedParticipant = null;
    fetchState(true);
  }

  function goToGiftStep() {
    state.drawStep = 'gift';
    el.stepConfirm.classList.add('hidden');
    el.stepGift.classList.remove('hidden');
    el.drawErrorText.classList.add('hidden');
  }

  async function handleOpenGift() {
    if (state.isDrawing || !state.selectedParticipant) return;
    state.isDrawing = true;
    el.btnOpenGift.disabled = true;
    el.btnCloseDrawModal.classList.add('hidden');
    el.drawErrorText.classList.add('hidden');
    el.giftBoxEl.classList.add('shaking');
    el.giftCtaLabel.textContent = '✨ Đang bốc thăm ngẫu nhiên...';

    const minAnimDelay = new Promise((r) => setTimeout(r, 1150));

    try {
      const [res] = await Promise.all([
        apiPost('/api/draw', { id: state.selectedParticipant.id }),
        minAnimDelay,
      ]);

      el.giftBoxEl.classList.remove('shaking');
      el.giftBoxEl.classList.add('opened');
      el.giftCtaLabel.textContent = '🎉 Đã mở!';
      playFestiveChime();
      burstConfetti();

      await new Promise((r) => setTimeout(r, 420));

      state.drawStep = 'reveal';
      el.revealTargetName.textContent = res.targetName;
      el.stepGift.classList.add('hidden');
      el.stepReveal.classList.remove('hidden');
      el.btnCloseDrawModal.classList.remove('hidden');
      state.isDrawing = false;

      // Immediately refresh board behind modal so card is already locked
      fetchState(true);
    } catch (err) {
      el.giftBoxEl.classList.remove('shaking');
      el.btnOpenGift.disabled = false;
      el.btnCloseDrawModal.classList.remove('hidden');
      el.giftCtaLabel.textContent = '👆 Chạm để thử lại';
      el.drawErrorText.textContent = err.message || 'Không thể bốc thăm. Vui lòng thử lại.';
      el.drawErrorText.classList.remove('hidden');
      state.isDrawing = false;
      if (err.status === 409) {
        fetchState(true);
      }
    }
  }

  // --- Admin Panel ---
  function openAdminModal() {
    el.adminAuthError.classList.add('hidden');
    el.adminSaveError.classList.add('hidden');
    el.adminSaveSuccess.classList.add('hidden');
    el.revealPairsBox.classList.add('hidden');
    el.revealPairsBox.innerHTML = '';

    if (state.adminPin) {
      showAdminDashboard();
    } else {
      el.adminAuthView.classList.remove('hidden');
      el.adminDashboardView.classList.add('hidden');
      el.adminPinInput.value = '';
      setTimeout(() => el.adminPinInput.focus(), 60);
    }
    el.adminModal.classList.remove('hidden');
  }

  function closeAdminModal() {
    el.adminModal.classList.add('hidden');
  }

  function showAdminDashboard() {
    el.adminAuthView.classList.add('hidden');
    el.adminDashboardView.classList.remove('hidden');
    populateAdminFields();
    renderAdminStatus();
  }

  function populateAdminFields() {
    if (!state.data) return;
    el.editEventTitle.value = state.data.eventTitle || 'DXP Secret Santa';
    el.editNamesArea.value = state.data.participants.map((p) => p.name).join('\n');
    el.editNewPin.value = '';
    updateNameCounter();
  }

  function updateNameCounter() {
    const lines = el.editNamesArea.value
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    el.nameCounter.textContent = `${lines.length} người`;
  }

  function renderAdminStatus() {
    const d = state.data;
    if (!d) return;
    el.adminTabCount.textContent = `${d.drawnCount}/${d.total}`;

    const frag = document.createDocumentFragment();
    d.participants.forEach((p) => {
      const row = document.createElement('div');
      row.className = 'admin-status-row';

      const left = document.createElement('div');
      left.className = 'status-row-left';

      const badge = document.createElement('span');
      badge.className = 'status-badge ' + (p.drawn ? 'done' : 'pending');
      badge.textContent = p.drawn ? 'Đã bốc' : 'Chưa bốc';

      const info = document.createElement('div');
      const nameDiv = document.createElement('div');
      nameDiv.className = 'status-row-name';
      nameDiv.textContent = p.name;
      info.appendChild(nameDiv);

      if (p.drawn && p.drawnAt) {
        const timeDiv = document.createElement('div');
        timeDiv.className = 'status-row-time';
        timeDiv.textContent = `Lúc ${p.drawnAt}`;
        info.appendChild(timeDiv);
      }

      left.appendChild(badge);
      left.appendChild(info);
      row.appendChild(left);

      if (p.drawn) {
        const unlockBtn = document.createElement('button');
        unlockBtn.type = 'button';
        unlockBtn.className = 'btn-mini';
        unlockBtn.textContent = '🔓 Cho mở lại';
        unlockBtn.addEventListener('click', () => handleAdminUnlock(p));
        row.appendChild(unlockBtn);
      }

      frag.appendChild(row);
    });

    el.adminStatusList.innerHTML = '';
    el.adminStatusList.appendChild(frag);
  }

  async function handleAdminLogin(e) {
    e.preventDefault();
    const pin = el.adminPinInput.value.trim();
    el.adminAuthError.classList.add('hidden');
    try {
      const res = await apiPost('/api/admin/auth', { pin });
      state.adminPin = pin;
      if (res.state) state.data = res.state;
      renderBoard();
      showAdminDashboard();
    } catch (err) {
      el.adminAuthError.textContent = err.message || 'Mã PIN không đúng.';
      el.adminAuthError.classList.remove('hidden');
    }
  }

  async function handleAdminSaveNames(e) {
    e.preventDefault();
    el.adminSaveError.classList.add('hidden');
    el.adminSaveSuccess.classList.add('hidden');

    const names = el.editNamesArea.value
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (names.length < 3) {
      el.adminSaveError.textContent = 'Cần ít nhất 3 thành viên để chơi Secret Santa!';
      el.adminSaveError.classList.remove('hidden');
      return;
    }

    if (!window.confirm(`Lưu danh sách ${names.length} người và tạo vòng bốc thăm mới? (Trạng thái bốc thăm cũ sẽ được reset)`)) {
      return;
    }

    const newPin = el.editNewPin.value.trim();
    try {
      const res = await apiPost('/api/admin/update', {
        pin: state.adminPin,
        eventTitle: el.editEventTitle.value.trim(),
        names,
        newPin,
      });
      if (newPin) state.adminPin = newPin;
      state.data = res.state;
      renderBoard();
      renderAdminStatus();
      el.editNewPin.value = '';
      el.adminSaveSuccess.textContent = `Đã lưu ${names.length} thành viên và xáo trộn vòng bốc thăm mới thành công!`;
      el.adminSaveSuccess.classList.remove('hidden');
      showToast('🎄 Đã cập nhật danh sách & xáo trộn mới!');
    } catch (err) {
      el.adminSaveError.textContent = err.message || 'Lỗi khi lưu danh sách.';
      el.adminSaveError.classList.remove('hidden');
    }
  }

  async function handleAdminUnlock(person) {
    if (!window.confirm(`Cho phép "${person.name}" mở lại ô tên của mình?\n(Giữ nguyên người nhận cũ, không ảnh hưởng tới người khác)`)) {
      return;
    }
    try {
      const res = await apiPost('/api/admin/unlock', {
        pin: state.adminPin,
        id: person.id,
      });
      state.data = res.state;
      renderBoard();
      renderAdminStatus();
      showToast(`🔓 Đã mở khóa cho "${person.name}".`);
    } catch (err) {
      showToast(err.message || 'Lỗi khi mở khóa.');
    }
  }

  async function handleAdminReset() {
    if (!window.confirm('Bạn có chắc muốn XÁO TRỘN LẠI toàn bộ và mở khóa tất cả thành viên không?')) {
      return;
    }
    try {
      const res = await apiPost('/api/admin/reset', { pin: state.adminPin });
      state.data = res.state;
      el.revealPairsBox.classList.add('hidden');
      el.revealPairsBox.innerHTML = '';
      renderBoard();
      renderAdminStatus();
      showToast('🔄 Đã tạo vòng bốc thăm ngẫu nhiên mới!');
    } catch (err) {
      showToast(err.message || 'Lỗi khi reset.');
    }
  }

  async function handleRevealPairs() {
    if (!el.revealPairsBox.classList.contains('hidden')) {
      el.revealPairsBox.classList.add('hidden');
      el.btnRevealPairs.textContent = 'Xem bảng ghép cặp';
      return;
    }
    if (!window.confirm('CẢNH BÁO: Bạn sẽ nhìn thấy toàn bộ ai tặng quà cho ai (kể cả người tặng cho bạn nếu bạn tham gia). Bạn vẫn muốn xem?')) {
      return;
    }
    try {
      const res = await apiPost('/api/admin/reveal', { pin: state.adminPin });
      const frag = document.createDocumentFragment();
      res.pairs.forEach((pair) => {
        const row = document.createElement('div');
        row.className = 'pair-row';

        const left = document.createElement('span');
        left.innerHTML = '';
        const strongGiver = document.createElement('strong');
        strongGiver.textContent = pair.giverName;
        const arrow = document.createTextNode('  🎁→  ');
        const strongTarget = document.createElement('strong');
        strongTarget.textContent = pair.targetName;
        left.appendChild(strongGiver);
        left.appendChild(arrow);
        left.appendChild(strongTarget);

        const right = document.createElement('span');
        right.textContent = pair.drawn ? '✓ Đã bốc' : '⏳ Chưa bốc';

        row.appendChild(left);
        row.appendChild(right);
        frag.appendChild(row);
      });
      el.revealPairsBox.innerHTML = '';
      el.revealPairsBox.appendChild(frag);
      el.revealPairsBox.classList.remove('hidden');
      el.btnRevealPairs.textContent = 'Ẩn bảng ghép cặp';
    } catch (err) {
      showToast(err.message || 'Không thể tải bảng ghép cặp.');
    }
  }

  // --- Copy Share Link ---
  async function handleCopyLink() {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      showToast('🔗 Đã copy link chia sẻ! Gửi cho anh em ngay thôi!');
    } catch {
      window.prompt('Copy đường dẫn bên dưới để gửi cho mọi người:', url);
    }
  }

  // --- Snowfall Background Animation ---
  function initSnowCanvas() {
    const canvas = document.getElementById('snowCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const flakes = Array.from({ length: 78 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 2.6 + 0.9,
      speedY: Math.random() * 0.75 + 0.25,
      speedX: (Math.random() - 0.5) * 0.4,
      alpha: Math.random() * 0.55 + 0.25,
    }));

    window.addEventListener('resize', () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    });

    function tick() {
      ctx.clearRect(0, 0, width, height);
      for (const f of flakes) {
        f.y += f.speedY;
        f.x += f.speedX + Math.sin(f.y * 0.01) * 0.2;
        if (f.y > height + 5) {
          f.y = -5;
          f.x = Math.random() * width;
        }
        if (f.x > width + 5) f.x = -5;
        if (f.x < -5) f.x = width + 5;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha})`;
        ctx.fill();
      }
      requestAnimationFrame(tick);
    }
    tick();
  }

  // --- Celebration Confetti Canvas ---
  const confettiParticles = [];
  let confettiRunning = false;

  function burstConfetti() {
    const canvas = document.getElementById('confettiCanvas');
    if (!canvas) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const colors = ['#F4C446', '#C61D26', '#3D9A3B', '#FDF7E7', '#FFE07D', '#FF5A5F'];

    for (let i = 0; i < 110; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 9 + 3;
      confettiParticles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 4,
        size: Math.random() * 7 + 4,
        color: colors[i % colors.length],
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.22,
        life: 1,
      });
    }

    if (!confettiRunning) {
      confettiRunning = true;
      runConfettiLoop(canvas);
    }
  }

  function runConfettiLoop(canvas) {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (let i = confettiParticles.length - 1; i >= 0; i--) {
      const p = confettiParticles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.22; // gravity
      p.vx *= 0.99;
      p.rot += p.vRot;
      p.life -= 0.013;

      if (p.life <= 0) {
        confettiParticles.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
      ctx.restore();
    }

    if (confettiParticles.length > 0) {
      requestAnimationFrame(() => runConfettiLoop(canvas));
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      confettiRunning = false;
    }
  }

  // --- Wire Events ---
  function bindEvents() {
    el.btnCopyLink.addEventListener('click', handleCopyLink);
    el.btnOpenAdmin.addEventListener('click', openAdminModal);

    el.searchInput.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      renderBoard();
    });

    // Draw modal events
    el.btnCloseDrawModal.addEventListener('click', closeDrawModal);
    el.btnCancelConfirm.addEventListener('click', closeDrawModal);
    el.btnProceedGift.addEventListener('click', goToGiftStep);
    el.btnOpenGift.addEventListener('click', handleOpenGift);
    el.btnFinishReveal.addEventListener('click', closeDrawModal);

    el.drawModal.addEventListener('click', (e) => {
      // Only allow backdrop-click dismissal during confirm step so users never lose reveal accidentally!
      if (e.target === el.drawModal && state.drawStep === 'confirm' && !state.isDrawing) {
        closeDrawModal();
      }
    });

    // Admin modal events
    el.btnCloseAdminModal.addEventListener('click', closeAdminModal);
    el.adminModal.addEventListener('click', (e) => {
      if (e.target === el.adminModal) closeAdminModal();
    });
    el.adminLoginForm.addEventListener('submit', handleAdminLogin);
    el.adminNamesForm.addEventListener('submit', handleAdminSaveNames);
    el.editNamesArea.addEventListener('input', updateNameCounter);
    el.btnResetGame.addEventListener('click', handleAdminReset);
    el.btnRevealPairs.addEventListener('click', handleRevealPairs);

    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
        document.querySelectorAll('.tab-pane').forEach((pane) => pane.classList.add('hidden'));
        btn.classList.add('active');
        const target = document.getElementById(btn.dataset.tab);
        if (target) target.classList.remove('hidden');
      });
    });

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) fetchState(true);
    });
  }

  // --- Init ---
  initSnowCanvas();
  bindEvents();
  fetchState(false);
  state.pollTimer = setInterval(() => {
    if (!document.hidden) fetchState(true);
  }, 3000);
})();
