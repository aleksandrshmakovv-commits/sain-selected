(() => {
  'use strict';
  const days = document.getElementById('days')||document.createElement('div');
  const list = document.getElementById('sessions')||document.createElement('div');
  const dialog = document.getElementById('visit');
  const storageKey = 'impuls.visit.v1';
  const week = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'];
  const labels = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
  const classes = [
    ['Сила', 'Силовая тренировка · Зал 1', 'Разберём приседания и тягу. Тренер поможет подобрать вес. Возьмите сменные кроссовки и воду.'],
    ['Бокс', 'Работа на мешках · Зал 2', 'Освоим стойку и простые связки без спарринга. Возьмите сменную обувь и воду. Бинты и перчатки выдадим в зале.'],
    ['Мобильность', 'Суставная гимнастика · Зал 3', 'Поработаем над подвижностью плеч и таза. Нужна свободная форма. Коврик уже в зале.']
  ];
  const rates = new Map([
    ['Базовый', ['4 занятия · 4 900 ₽ в месяц', 'Одна тренировка в неделю. Попробуйте разные направления или ходите в одну группу.']],
    ['Оптимальный', ['8 занятий · 7 900 ₽ в месяц', 'Две тренировки в неделю. Чередуйте силовые занятия с боксом или мобильностью.']],
    ['Безлимитный', ['Без ограничений · 11 900 ₽ в месяц', 'Выбирайте любое количество занятий в месяц и меняйте расписание от недели к неделе.']]
  ]);
  const slots = week.flatMap((name, day) => {
    const starts = day < 5 ? ['07:30', '12:00', '19:00'] : ['10:00', '13:00', '17:00'];
    return starts.map((start, index) => {
      const [hour, minute] = start.split(':');
      const end = String(+hour + 1).padStart(2, '0') + ':' + minute;
      const [title, format, prep] = classes[(day + index) % 3];
      return {day, name, start, time: start + ' – ' + end, title, format, prep};
    });
  });
  let saved = null;
  let temporary = false;
  try {
    const key = JSON.parse(localStorage.getItem(storageKey));
    if (Number.isInteger(key)) saved = slots[key] || null;
  } catch { /* Хранилище недоступно или старое значение повреждено. */ }
  let active = saved?.day ?? 0;
  const rows = new Map();
  const dayButtons = labels.map((text, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = text;
    button.setAttribute('aria-label', week[index]);
    button.setAttribute('aria-controls', 'sessions');
    button.onclick = () => showDay(index);
    days.append(button);
    return button;
  });
  days.setAttribute('role', 'group');
  days.setAttribute('aria-label', 'День недели');
  days.addEventListener('keydown', event => {
    const current = dayButtons.indexOf(event.target);
    if (current < 0 || event.altKey || event.ctrlKey || event.metaKey) return;
    const next = {ArrowRight: (current + 1) % 7, ArrowLeft: (current + 6) % 7, Home: 0, End: 6}[event.key];
    if (!Number.isInteger(next)) return;
    event.preventDefault();
    showDay(next);
    dayButtons[next].focus();
  });
  function markSaved() {
    rows.forEach((button, slot) => {
      const checked = saved === slot;
      button.classList.toggle('is-saved', checked);
      button.querySelector('i').textContent = checked ? '✓' : '+';
      button.setAttribute('aria-label', [slot.time, slot.title, slot.format, checked ? 'Сохранено' : 'Подробнее'].join(', '));
    });
  }
  function showDay(day) {
    active = day;
    dayButtons.forEach((button, index) => button.setAttribute('aria-pressed', String(day === index)));
    rows.clear();
    list.replaceChildren();
    for (const slot of slots.filter(item => item.day === day)) {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'session';
      row.setAttribute('aria-haspopup', 'dialog');
      row.innerHTML = `<time datetime="${slot.start}">${slot.time}</time><strong>${slot.title}</strong><span>${slot.format}</span><i aria-hidden="true"></i>`;
      row.onclick = () => visit(slot);
      list.append(row);
      rows.set(slot, row);
    }
    markSaved();
  }
  const asked=Number(new URLSearchParams(location.search).get('slot')??-1);
  if(days.isConnected && Number.isInteger(asked)&&slots[asked])active=slots[asked].day;
  showDay(active);
  dialog.setAttribute('aria-labelledby', 'visit-title');
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  function panel(kicker, title, detail, copy, note, primary, secondary) {
    dialog.innerHTML = `<div class="plan-panel">
      <button type="button" class="plan-close" aria-label="Закрыть">×</button>
      <small class="plan-kicker">${kicker}</small>
      <h3 id="visit-title" tabindex="-1" autofocus>${title}</h3>
      <p class="plan-detail">${detail}</p>
      <p>${copy}</p>
      <small class="plan-note" role="status">${note}</small>
      <div class="plan-actions"><button type="button" class="plan-primary">${primary[0]}</button>
      ${secondary ? '<button type="button" class="plan-secondary">' + secondary[0] + '</button>' : ''}</div>
    </div>`;
    dialog.querySelector('.plan-close').onclick = () => dialog.close();
    dialog.querySelector('.plan-primary').onclick = primary[1];
    if (secondary) dialog.querySelector('.plan-secondary').onclick = secondary[1];
    if (!dialog.open) dialog.showModal();
    dialog.querySelector('h3').focus({preventScroll:true});
    dialog.scrollTop = 0;
  }
  function schedule() {
    if(!days.isConnected){location.href='schedule.html';return}
    dialog.close();
    if (saved && saved.day !== active) showDay(saved.day);
    dayButtons[active].focus({preventScroll:true});
    days.scrollIntoView({block:'center'});
  }
  function save(slot) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(slots.indexOf(slot)));
      temporary = false;
    } catch { temporary = true; }
    saved = slot;
    markSaved();
    visit(slot);
  }
  function remove() {
    try {
      localStorage.removeItem(storageKey);
    } catch {
      if (!temporary) {
        dialog.querySelector('.plan-note').textContent = 'Браузер запретил удаление. Проверьте доступ к хранилищу сайта.';
        return;
      }
    }
    saved = null;
    markSaved();
    visit(null, 'Занятие удалено');
  }
  function visit(slot, message) {
    if (!slot) {
      panel(message || 'Гостевой визит', 'Первый визит', 'Одно занятие · 900 ₽',
        'Выберите день и тренировку в расписании. Сохраните время и подсказки для первого визита. Приходите за 15 минут до начала.',
        'Демо-клуб. Выбор сохраняется только в браузере, без записи и оплаты.',
        ['Выбрать занятие', schedule]);
      return;
    }
    const selected = saved === slot;
    const note = selected
      ? (temporary ? 'Хранилище недоступно. План останется до перезагрузки страницы.' : 'Сохранено в этом браузере.')
      : (saved ? 'Заменит ваш выбор «' + saved.title + '» (' + labels[saved.day] + ', ' + saved.start + ').' : 'План останется в этом браузере.');
    panel(selected ? 'Мой визит' : 'Гостевой визит', slot.title,
      slot.name + ' · ' + slot.time + '<br>' + slot.format + ' · 900 ₽',
      slot.prep + ' Приходите за 15 минут до начала.', note + ' Без записи и оплаты.',
      selected ? ['Выбрать другое занятие', schedule] : [saved ? 'Заменить занятие' : 'Сохранить занятие', () => save(slot)],
      selected ? ['Удалить из плана', remove] : null);
  }
  if(days.isConnected && Number.isInteger(asked)&&slots[asked])visit(slots[asked]);
  document.querySelectorAll('[data-visit], [data-rate]').forEach(button => {
    button.setAttribute('aria-haspopup', 'dialog');
    button.addEventListener('click', event => {
      event.preventDefault();
      const name = button.dataset.rate;
      const rate = rates.get(name);
      if (rate) panel('Абонемент', name, rate[0], rate[1], 'Все направления включены. Демо-тариф без оплаты.', ['К расписанию', schedule]);
      else visit(saved);
    });
  });
})();
