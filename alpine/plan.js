(() => {
  'use strict';
  const calculator = document.getElementById('calculator') || document.createElement('div');
  const dialog = document.getElementById('trip');
  const storageKey = 'oblaka.skipass.v1';
  const rates = {adults:3200, children:1600};
  const rubles = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₽';
  const specs = [
    {key:'days', title:'Дни катания', hint:'От 1 до 7 дней подряд', min:1, max:7},
    {key:'adults', title:'Взрослые', hint:'С 14 лет · ' + rubles(rates.adults) + ' в день', min:1, max:10},
    {key:'children', title:'Дети', hint:'До 14 лет · ' + rubles(rates.children) + ' в день', min:0, max:10}
  ];
  let saved = null;
  let temporary = false;
  try {
    const data = JSON.parse(localStorage.getItem(storageKey));
    if (data && specs.every(({key,min,max}) => Number.isInteger(data[key]) && data[key] >= min && data[key] <= max)) {
      saved = {days:data.days, adults:data.adults, children:data.children};
    }
  } catch { /* Хранилище недоступно или старое значение повреждено. */ }
  let draft = saved ? {...saved} : {days:1, adults:2, children:0};
  const unchanged = () => saved && specs.every(({key}) => saved[key] === draft[key]);
  const total = plan => rubles(plan.days * (rates.adults * plan.adults + rates.children * plan.children));
  const summary = ({days, adults, children}) => [
    days + (days === 1 ? ' день' : days <= 4 ? ' дня' : ' дней'),
    adults + (adults === 1 ? ' взрослый' : ' взрослых'),
    children && children + (children === 1 ? ' ребёнок' : children <= 4 ? ' ребёнка' : ' детей')
  ].filter(Boolean).join(' · ');
  calculator.innerHTML = `
    <div class="counters">${specs.map(({title,hint,key}) => `
      <div class="counter" role="group" aria-labelledby="counter-${key}">
        <div><strong id="counter-${key}">${title}</strong><small>${hint}</small></div>
        <div class="stepper">
          <button type="button" aria-label="${title}, уменьшить">−</button>
          <output aria-labelledby="counter-${key}"></output>
          <button type="button" aria-label="${title}, увеличить">+</button>
        </div>
      </div>`).join('')}
    </div>
    <div class="ticket">
      <small class="ticket-label">Облака · Демо</small>
      <h3>Ски-пасс</h3>
      <p class="ticket-summary"></p>
      <div class="ticket-total" aria-live="polite" aria-atomic="true"><span>Итого</span><strong></strong></div>
      <button type="button" class="plan-primary"></button>
      <small class="plan-note" role="status"></small>
    </div>`;
  const action = calculator.querySelector('.plan-primary');
  const note = calculator.querySelector('.plan-note');
  const controls = Array.from(calculator.querySelectorAll('.stepper'), (group, index) => {
    const [minus, plus] = group.querySelectorAll('button');
    const output = group.querySelector('output');
    const {key, min, max} = specs[index];
    function change(amount) {
      draft[key] = Math.max(min, Math.min(max, draft[key] + amount));
      render();
      if (amount > 0 && plus.disabled) minus.focus({preventScroll:true});
      if (amount < 0 && minus.disabled) plus.focus({preventScroll:true});
    }
    minus.onclick = () => change(-1);
    plus.onclick = () => change(1);
    return {minus, plus, output, key, min, max};
  });
  const storageNote = () => temporary
    ? 'Хранилище недоступно. План останется до перезагрузки страницы.'
    : 'План сохранён в этом браузере.';
  function render() {
    controls.forEach(({minus,plus,output,key,min,max}) => {
      minus.disabled = draft[key] <= min;
      plus.disabled = draft[key] >= max;
      output.value = String(draft[key]);
    });
    calculator.querySelector('.ticket-summary').textContent = summary(draft);
    calculator.querySelector('.ticket-total strong').textContent = total(draft);
    action.textContent = unchanged() ? 'Открыть план' : saved ? 'Обновить план' : 'Сохранить план';
    note.textContent = unchanged() ? storageNote() + ' Без оплаты.' : saved
      ? 'Новый расчёт заменит сохранённый план.'
      : 'Только в этом браузере. Без оплаты и бронирования.';
  }
  action.onclick = () => {
    if (unchanged()) return openTrip();
    try {
      localStorage.setItem(storageKey, JSON.stringify(draft));
      temporary = false;
    } catch { temporary = true; }
    saved = {...draft};
    render();
  };
  function edit() { if(!calculator.isConnected){ location.href='passes.html';return }
    if (saved) draft = {...saved};
    render();
    dialog.close();
    const first = controls[0];
    (first.minus.disabled ? first.plus : first.minus).focus({preventScroll:true});
    calculator.scrollIntoView({block:'center'});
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
    render();
    openTrip(true);
  }
  dialog.setAttribute('aria-labelledby', 'trip-title');
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  function openTrip(removed = false) {
    dialog.innerHTML = `<div class="plan-panel">
      <button type="button" class="plan-close" aria-label="Закрыть">×</button>
      <small class="plan-kicker">Облака · Демо</small>
      <h3 id="trip-title" tabindex="-1" autofocus>${removed ? 'План удалён' : 'Моя поездка'}</h3>
      <p class="plan-detail">${saved ? summary(saved) + '<br>Ски-пасс на группу · ' + total(saved) : 'Сохранённых планов пока нет.'}</p>
      <p>${saved ? 'В расчёт входят только подъёмники. Прокат, дорога и проживание оплачиваются отдельно.' : 'Укажите число дней и состав группы, чтобы рассчитать стоимость ски-пассов.'}</p>
      <small class="plan-note" role="status">${saved ? storageNote() + ' ' : ''}Расчёт без оплаты и бронирования.</small>
      <div class="plan-actions">
        <button type="button" class="plan-primary">${saved ? 'Изменить план' : 'Рассчитать ски-пасс'}</button>
        ${saved ? '<button type="button" class="plan-secondary">Удалить план</button>' : ''}
      </div>
    </div>`;
    dialog.querySelector('.plan-close').onclick = () => dialog.close();
    dialog.querySelector('.plan-primary').onclick = edit;
    if (saved) dialog.querySelector('.plan-secondary').onclick = remove;
    if (!dialog.open) dialog.showModal();
    dialog.querySelector('h3').focus({preventScroll:true});
    dialog.scrollTop = 0;
  }
  document.querySelectorAll('[data-trip]').forEach(button => {
    button.setAttribute('aria-haspopup', 'dialog');
    button.addEventListener('click', event => {
      event.preventDefault();
      openTrip();
    });
  });
  render();
})();
