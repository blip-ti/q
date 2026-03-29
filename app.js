const balance = document.getElementById('balance');
const totalIncome = document.getElementById('total-income');
const totalExpense = document.getElementById('total-expense');
const list = document.getElementById('transaction-list');
const form = document.getElementById('transaction-form');
const text = document.getElementById('text');
const amount = document.getElementById('amount');
const category = document.getElementById('category');
const editIdInput = document.getElementById('edit-id');

const modalOverlay = document.getElementById('modal');
const modalTitle = document.getElementById('modal-title');
const centralAddBtn = document.getElementById('central-add-btn');
const cancelBtn = document.getElementById('cancel-btn');
const toast = document.getElementById('toast');
const toastMsg = document.getElementById('toast-msg');
const categoryGrid = document.getElementById('category-grid');
const typeExpense = document.getElementById('type-expense');
const typeIncome = document.getElementById('type-income');
const dateInput = document.getElementById('date-input');

// Initialize date with today
if (dateInput) dateInput.valueAsDate = new Date();

// Card Background Persistence
const cardBgInput = document.getElementById('card-bg-input');
const cardBgLayer = document.getElementById('card-bg-layer');

function loadCardBg() {
    const savedBg = localStorage.getItem('cardBackground');
    if (savedBg) {
        cardBgLayer.style.backgroundImage = `url(${savedBg})`;
    } else {
        // Set default Scrooge background
        cardBgLayer.style.backgroundImage = `url('scrooge.png')`;
    }
}

if (cardBgInput) {
    cardBgInput.addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function(event) {
                const base64Image = event.target.result;
                localStorage.setItem('cardBackground', base64Image);
                cardBgLayer.style.backgroundImage = `url(${base64Image})`;
                showToast('Фон карточки обновлен');
            };
            reader.readAsDataURL(file);
        }
    });
}


// Category Grid Logic
categoryGrid.addEventListener('click', (e) => {
    const item = e.target.closest('.category-item');
    if (!item) return;

    document.querySelectorAll('.category-item').forEach(el => el.classList.remove('active'));
    item.classList.add('active');
    category.value = item.dataset.category;
});

// Mode Switching Logic
function updateModalMode() {
    if (typeExpense.checked) {
        modalOverlay.classList.add('expense-mode');
        modalOverlay.classList.remove('income-mode');
    } else {
        modalOverlay.classList.add('income-mode');
        modalOverlay.classList.remove('expense-mode');
    }
}

typeExpense.addEventListener('change', updateModalMode);
typeIncome.addEventListener('change', updateModalMode);

// Amount Formatting Logic
amount.addEventListener('input', (e) => {
    let value = e.target.value.replace(/\s/g, '').replace(',', '.');
    if (value === '') return;
    
    // Only allow numbers and one decimal point
    value = value.replace(/[^0-9.]/g, '');
    const parts = value.split('.');
    if (parts.length > 2) value = parts[0] + '.' + parts.slice(1).join('');
    
    // Format thousands
    let formatted = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    if (parts.length > 1) {
        formatted += ',' + parts[1].substring(0, 2);
    }
    
    e.target.value = formatted;
});

const categoriesMap = {
// ... (rest is same)

    shopping: { icon: 'fa-cart-shopping', label: 'Покупки' },
    food: { icon: 'fa-utensils', label: 'Еда' },
    transport: { icon: 'fa-bus', label: 'Транспорт' },
    work: { icon: 'fa-briefcase', label: 'Работа' },
    entertainment: { icon: 'fa-clapperboard', label: 'Досуг' },
    other: { icon: 'fa-ellipsis', label: 'Другое' }
};

// Robust data loading
let transactions = [];
try {
    const saved = localStorage.getItem('transactions');
    transactions = saved ? JSON.parse(saved) : [];
} catch (e) {
    console.error('Error loading transactions:', e);
    transactions = [];
}

function showToast(message, isError = false) {
    toastMsg.innerText = message;
    toast.classList.add('active');
    setTimeout(() => toast.classList.remove('active'), 3000);
}

function pulse(el) {
    el.style.transform = 'scale(1.05)';
    setTimeout(() => el.style.transform = 'scale(1)', 200);
}

function addTransaction(e) {
// ... (unchanged)

    e.preventDefault();

    if (text.value.trim() === '' || amount.value.trim() === '') {
        showToast('Введите название и сумму', true);
        return;
    }

    const isEdit = editIdInput.value !== '';
    const type = document.querySelector('input[name="type"]:checked').value;
    
    // Parse formatted amount
    const cleanAmount = amount.value.replace(/\s/g, '').replace(',', '.');
    const rawAmount = Math.abs(parseFloat(cleanAmount)) || 0;
    const finalAmount = type === 'expense' ? -rawAmount : rawAmount;

    if (isEdit) {
        const idToUpdate = parseInt(editIdInput.value);
        transactions = transactions.map(t => {
            if (t.id === idToUpdate) {
                return {
                    ...t,
                    text: text.value.trim(),
                    amount: finalAmount,
                    category: category.value,
                    date: dateInput.value.split('-').reverse().join('.')
                };
            }
            return t;
        });
        editIdInput.value = '';
        showToast('Изменения сохранены');
    } else {
        const transaction = {
            id: Date.now() + Math.floor(Math.random() * 1000), // More unique ID
            text: text.value.trim(),
            amount: finalAmount,
            category: category.value,
            date: dateInput.value.split('-').reverse().join('.')
        };
        transactions.push(transaction);
        showToast('Запись добавлена');
    }

    saveAndUpdate();
    closeModal();
}

function saveAndUpdate() {
    updateDOM();
    updateValues();
    updateLocalStorage();
}

function addTransactionDOM(transaction, index = 0) {
    const sign = transaction.amount < 0 ? '-' : '+';
    const item = document.createElement('li');
    item.classList.add(transaction.amount < 0 ? 'minus' : 'plus');
    
    // Add staggered animation delay, cap at 10 items (1s)
    item.style.animationDelay = `${Math.min(index, 10) * 0.1}s`;

    const cat = categoriesMap[transaction.category] || categoriesMap.other;

    item.innerHTML = `
        <div class="tx-main">
            <div class="tx-icon">
                <i class="fa-solid ${cat.icon}"></i>
            </div>
            <div class="tx-info">
                <h4>${transaction.text}</h4>
                <p>${cat.label}  ${transaction.date || 'Сегодня'}</p>
            </div>
        </div>
        <div class="tx-right">
            <span class="tx-amount ${transaction.amount < 0 ? 'minus' : 'plus'}">
                ${sign}${Math.abs(transaction.amount).toLocaleString('ru-RU', { maximumFractionDigits: 2 })} ₽
            </span>
            <div class="tx-actions">
                <button onclick="editTransaction(${transaction.id})" aria-label="Edit"><i class="fa-solid fa-pen"></i></button>
                <button class="delete-btn" onclick="removeTransaction(${transaction.id})" aria-label="Delete"><i class="fa-solid fa-trash"></i></button>
            </div>
        </div>
    `;

    list.appendChild(item);
}

function updateValues() {
    const amounts = transactions.map(transaction => transaction.amount);

    const total = amounts.reduce((acc, item) => (acc += item), 0).toFixed(2);
    const income = amounts
        .filter(item => item > 0)
        .reduce((acc, item) => (acc += item), 0)
        .toFixed(2);

    const expense = (
        amounts.filter(item => item < 0).reduce((acc, item) => (acc += item), 0) * -1
    ).toFixed(2);

    balance.innerText = `${(Number(total) || 0).toLocaleString('ru-RU', { maximumFractionDigits: 2 })} ₽`;
    totalIncome.innerText = `${(Number(income) || 0).toLocaleString('ru-RU', { maximumFractionDigits: 2 })} ₽`;
    totalExpense.innerText = `${(Number(expense) || 0).toLocaleString('ru-RU', { maximumFractionDigits: 2 })} ₽`;

    // Trigger pulse effects
    pulse(balance);
    pulse(totalIncome);
    pulse(totalExpense);
}

window.removeTransaction = function (id) {
    if (confirm('Удалить эту запись?')) {
        transactions = transactions.filter(transaction => transaction.id !== id);
        saveAndUpdate();
        showToast('Запись удалена');
    }
}

window.clearAllTransactions = function () {
    if (confirm('Вы уверены, что хотите удалить ВСЕ записи? Это действие нельзя отменить.')) {
        transactions = [];
        saveAndUpdate();
        showToast('Все данные очищены');
    }
}

window.editTransaction = function (id) {
    const transaction = transactions.find(t => t.id === id);
    if (!transaction) return;

    text.value = transaction.text;
    
    // Format amount for edit
    const absAmount = Math.abs(transaction.amount);
    amount.value = absAmount.toLocaleString('ru-RU', { maximumFractionDigits: 2 }).replace(/\./g, ',');
    
    category.value = transaction.category || 'other';
    
    // Set date input value
    if (transaction.date) {
        const parts = transaction.date.split('.');
        if (parts.length === 3) {
            dateInput.value = `${parts[2]}-${parts[1]}-${parts[0]}`;
        }
    }
    
    if (transaction.amount < 0) {
        document.getElementById('type-expense').checked = true;
    } else {
        document.getElementById('type-income').checked = true;
    }
    editIdInput.value = transaction.id;
    modalTitle.innerText = 'Редактировать';
    
    // Update grid selection
    document.querySelectorAll('.category-item').forEach(el => {
        el.classList.toggle('active', el.dataset.category === transaction.category);
    });
    
    updateModalMode();
    openModal();
}


function updateLocalStorage() {
    try {
        localStorage.setItem('transactions', JSON.stringify(transactions));
    } catch (e) {
        console.error('Error saving to localStorage:', e);
        showToast('Ошибка сохранения!', true);
    }
}

function updateDOM() {
    list.innerHTML = '';
    if (transactions.length === 0) {
        list.innerHTML = `
            <div class="empty-state">
                <i class="fa-solid fa-receipt"></i>
                <p>Пока нет транзакций</p>
            </div>
        `;
    } else {
        [...transactions].reverse().forEach((t, i) => addTransactionDOM(t, i));
    }
}

function openModal() {
    updateModalMode();
    modalOverlay.classList.add('active');
}


function closeModal() {
    modalOverlay.classList.remove('active');
    setTimeout(() => {
        text.value = '';
        amount.value = '';
        category.value = 'shopping';
        editIdInput.value = '';
        const defaultRadio = document.getElementById('type-expense');
        if (defaultRadio) defaultRadio.checked = true;
        
        dateInput.valueAsDate = new Date();
        
        // Reset grid
        document.querySelectorAll('.category-item').forEach(el => {
            el.classList.toggle('active', el.dataset.category === 'shopping');
        });
        
        modalTitle.innerText = 'Новая транзакция';
        updateModalMode();
    }, 400);
}



// centralAddBtn.addEventListener('click', openModal); // Replaced by handleCentralAction
cancelBtn.addEventListener('click', closeModal);
form.addEventListener('submit', addTransaction);

let currentSection = 'finances-section';

// Tab Switching Logic
function switchSection(sectionId, navItem) {
    currentSection = sectionId;
    document.querySelectorAll('.app-section').forEach(section => {
        section.classList.remove('active');
    });
    document.getElementById(sectionId).classList.add('active');

    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });
    navItem.classList.add('active');

    // Load data for specific sections if needed
    if (sectionId === 'notes-section') loadNotes();
    if (sectionId === 'planner-section') loadPlans();
}

function handleCentralAction() {
    if (currentSection === 'calculator-section') {
        showToast('Функция добавления недоступна в калькуляторе');
        return;
    }
    
    if (currentSection === 'finances-section') {
        openModal();
    } else if (currentSection === 'notes-section') {
        openNoteModal();
    } else if (currentSection === 'planner-section') {
        openPlanModal();
    }
}

// --- Calculator Logic ---
let calcExpression = '';
let calcHistoryData = JSON.parse(localStorage.getItem('calcHistory')) || [];
const calcResult = document.getElementById('calc-result');
const calcHistory = document.getElementById('calc-history');
const calcHistoryPanel = document.getElementById('calc-history-panel');
const calcHistoryList = document.getElementById('calc-history-list');

function appendNum(num) {
    if (calcExpression === '0' && num !== '.') calcExpression = '';
    calcExpression += num;
    updateCalcDisplay();
}

function appendOp(op) {
    const lastChar = calcExpression.slice(-1);
    if (['+', '-', '*', '/'].includes(lastChar)) {
        calcExpression = calcExpression.slice(0, -1) + op;
    } else if (calcExpression !== '') {
        calcExpression += op;
    }
    updateCalcDisplay();
}

function clearCalc() {
    calcExpression = '';
    calcHistory.innerText = '';
    updateCalcDisplay();
}

function backspace() {
    calcExpression = calcExpression.slice(0, -1);
    updateCalcDisplay();
}

function calculate() {
    if (!calcExpression) return;
    try {
        const expression = calcExpression.replace('×', '*').replace('÷', '/');
        const result = eval(expression);
        
        // Save to history
        const historyItem = {
            id: Date.now(),
            expression: calcExpression,
            result: result
        };
        calcHistoryData.unshift(historyItem);
        if (calcHistoryData.length > 50) calcHistoryData.pop();
        localStorage.setItem('calcHistory', JSON.stringify(calcHistoryData));
        
        calcHistory.innerText = calcExpression + ' =';
        calcExpression = result.toString();
        updateCalcDisplay();
        renderCalcHistory();
    } catch (e) {
        showToast('Ошибка в расчетах', true);
    }
}

function updateCalcDisplay() {
    calcResult.innerText = calcExpression || '0';
}

function toggleCalcHistory() {
    calcHistoryPanel.classList.toggle('active');
    if (calcHistoryPanel.classList.contains('active')) {
        renderCalcHistory();
    }
}

function renderCalcHistory() {
    calcHistoryList.innerHTML = '';
    if (calcHistoryData.length === 0) {
        calcHistoryList.innerHTML = '<p style="text-align: center; opacity: 0.5; padding: 20px;">История пуста</p>';
        return;
    }
    
    calcHistoryData.forEach(item => {
        const div = document.createElement('div');
        div.className = 'history-item';
        div.onclick = () => resumeCalc(item.expression);
        div.innerHTML = `
            <div class="history-exp">${item.expression} =</div>
            <div class="history-res">${item.result}</div>
        `;
        calcHistoryList.appendChild(div);
    });
}

function resumeCalc(exp) {
    calcExpression = exp;
    calcHistory.innerText = 'Продолжение...';
    updateCalcDisplay();
    toggleCalcHistory();
    showToast('Выражение восстановлено');
}

function clearCalcHistory() {
    if (confirm('Очистить всю историю вычислений?')) {
        calcHistoryData = [];
        localStorage.removeItem('calcHistory');
        renderCalcHistory();
        showToast('История очищена');
    }
}

// --- Notes Logic ---
let notes = JSON.parse(localStorage.getItem('notes')) || [];
const notesList = document.getElementById('notes-list');
const noteModal = document.getElementById('note-modal');
const noteForm = document.getElementById('note-form');
const noteTitle = document.getElementById('note-title');
const noteText = document.getElementById('note-text');
const noteEditId = document.getElementById('note-edit-id');

function loadNotes() {
    notesList.innerHTML = '';
    if (notes.length === 0) {
        notesList.innerHTML = '<p style="grid-column: 1/-1; text-align: center; opacity: 0.5; padding: 40px;">Нет заметок</p>';
        return;
    }
    notes.forEach(note => {
        const card = document.createElement('div');
        card.className = 'note-card';
        card.innerHTML = `
            <h4>${note.title}</h4>
            <p>${note.text}</p>
            <div class="note-actions">
                <button onclick="editNote(${note.id})"><i class="fa-solid fa-pen"></i></button>
                <button onclick="deleteNote(${note.id})"><i class="fa-solid fa-trash"></i></button>
            </div>
        `;
        notesList.appendChild(card);
    });
}

function openNoteModal() { noteModal.classList.add('active'); }
function closeNoteModal() { 
    noteModal.classList.remove('active');
    noteForm.reset();
    noteEditId.value = '';
}

noteForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (noteEditId.value) {
        notes = notes.map(n => n.id == noteEditId.value ? { ...n, title: noteTitle.value, text: noteText.value } : n);
    } else {
        notes.push({ id: Date.now(), title: noteTitle.value, text: noteText.value });
    }
    localStorage.setItem('notes', JSON.stringify(notes));
    closeNoteModal();
    loadNotes();
    showToast('Заметка сохранена');
});

window.editNote = function(id) {
    const note = notes.find(n => n.id === id);
    noteTitle.value = note.title;
    noteText.value = note.text;
    noteEditId.value = note.id;
    document.getElementById('note-modal-title').innerText = 'Редактировать заметку';
    openNoteModal();
}

window.deleteNote = function(id) {
    if (confirm('Удалить заметку?')) {
        notes = notes.filter(n => n.id !== id);
        localStorage.setItem('notes', JSON.stringify(notes));
        loadNotes();
    }
}

// --- Planner Logic ---
let plans = JSON.parse(localStorage.getItem('plans')) || [];
const plannerList = document.getElementById('planner-list');
const planModal = document.getElementById('plan-modal');
const planForm = document.getElementById('plan-form');
const planText = document.getElementById('plan-text');
const planDate = document.getElementById('plan-date');
const planEditId = document.getElementById('plan-edit-id');

function loadPlans() {
    plannerList.innerHTML = '';
    plans.sort((a, b) => new Date(a.date) - new Date(b.date));
    
    if (plans.length === 0) {
        plannerList.innerHTML = '<p style="text-align: center; opacity: 0.5; padding: 40px;">Планы отсутствуют</p>';
        return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    plans.forEach(plan => {
        const pDate = new Date(plan.date);
        const diffDays = Math.ceil((pDate - today) / (1000 * 60 * 60 * 24));
        const isNear = diffDays <= 3 && diffDays >= 0;

        const item = document.createElement('div');
        item.className = 'plan-item';
        item.innerHTML = `
            <div class="plan-info ${isNear ? 'due' : ''}">
                <h4>${plan.text}</h4>
                <p><i class="fa-solid fa-calendar"></i> ${plan.date.split('-').reverse().join('.')} ${isNear ? '(Скоро!)' : ''}</p>
            </div>
            <div class="plan-actions">
                <button onclick="editPlan(${plan.id})"><i class="fa-solid fa-pen"></i></button>
                <button onclick="deletePlan(${plan.id})"><i class="fa-solid fa-trash"></i></button>
            </div>
        `;
        plannerList.appendChild(item);
    });
    
    checkNotifications();
}

function openPlanModal() { planModal.classList.add('active'); }
function closePlanModal() { 
    planModal.classList.remove('active');
    planForm.reset();
    planEditId.value = '';
}

planForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (planEditId.value) {
        plans = plans.map(p => p.id == planEditId.value ? { ...p, text: planText.value, date: planDate.value } : p);
    } else {
        plans.push({ id: Date.now(), text: planText.value, date: planDate.value, lastNotified: null });
    }
    localStorage.setItem('plans', JSON.stringify(plans));
    closePlanModal();
    loadPlans();
    showToast('План сохранен');
});

window.editPlan = function(id) {
    const plan = plans.find(p => p.id === id);
    planText.value = plan.text;
    planDate.value = plan.date;
    planEditId.value = plan.id;
    document.getElementById('plan-modal-title').innerText = 'Редактировать план';
    openPlanModal();
}

window.deletePlan = function(id) {
    if (confirm('Удалить план?')) {
        plans = plans.filter(p => p.id !== id);
        localStorage.setItem('plans', JSON.stringify(plans));
        loadPlans();
    }
}

// --- Notification Logic ---
function checkNotifications() {
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    
    plans.forEach(plan => {
        const pDate = new Date(plan.date);
        const diffDays = Math.ceil((pDate - today) / (1000 * 60 * 60 * 24));
        
        // Notify if it's within 3 days and hasn't been notified today
        if (diffDays <= 3 && diffDays >= 0 && plan.lastNotified !== todayStr) {
            sendNotification(`Напоминание: ${plan.text}`, `До события осталось ${diffDays} дн.`);
            plan.lastNotified = todayStr;
        }
    });
    localStorage.setItem('plans', JSON.stringify(plans));
}

function sendNotification(title, body) {
    if (Notification.permission === 'granted') {
        navigator.serviceWorker.ready.then(reg => {
            reg.showNotification(title, { body, icon: 'icon.png' });
        });
    } else if (Notification.permission !== 'denied') {
        Notification.requestPermission();
    }
    // Also show toast as fallback or complement
    showToast(`${title}: ${body}`);
}

// Initial Calls
function init() {
    updateDOM();
    updateValues();
    checkNotifications();
    loadCardBg();
}

init();

window.addEventListener('load', () => {
    setTimeout(() => {
        const splash = document.getElementById('splash-screen');
        if (splash) splash.classList.add('fade-out');
    }, 1500);

    // Initial load animations
    setTimeout(() => {
        const nav = document.querySelector('.bottom-nav');
        if (nav) nav.classList.add('visible');
    }, 2000);
    
    // Request notification permission on load
    if ('Notification' in window) {
        Notification.requestPermission();
    }
});

// Helper for Global availability
window.switchSection = switchSection;
window.clearCalc = clearCalc;
window.backspace = backspace;
window.appendOp = appendOp;
window.appendNum = appendNum;
window.calculate = calculate;
window.openNoteModal = openNoteModal;
window.closeNoteModal = closeNoteModal;
window.openPlanModal = openPlanModal;
window.closePlanModal = closePlanModal;
window.toggleCalcHistory = toggleCalcHistory;
window.resumeCalc = resumeCalc;
window.clearCalcHistory = clearCalcHistory;
window.handleCentralAction = handleCentralAction;

// PWA Registration with update handling
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js')
            .then((reg) => {
                console.log('SW registered');
                reg.onupdatefound = () => {
                    const installingWorker = reg.installing;
                    installingWorker.onstatechange = () => {
                        if (installingWorker.state === 'installed' && navigator.serviceWorker.controller) {
                            showToast('Доступно обновление, перезагрузите страницу');
                        }
                    };
                };
            })
            .catch((err) => console.log('SW error', err));
    });
}

