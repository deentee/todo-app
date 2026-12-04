// ---------- Элементы ----------
const avatar = document.getElementById('avatar-preview');
const avatarInput = document.getElementById('avatar-input');
const form = document.getElementById('form');
const list = document.getElementById('list');
const formUsername = document.getElementById('form-username');
const nameImport = document.getElementById('name');
const filters = document.querySelector('.filter-container');
const modalOpenBtn = document.getElementById('modal-open');
const modalCloseBtn = document.getElementById('modal-close');
const bgShadow = document.querySelector('.bgshadow');
const modalMenu = document.querySelector('.modal-menu');
const modalNav = document.querySelector('.modal__nav');
const modalList = document.getElementById('modal-list');
const modalGrid = document.getElementById('modal-grid');
const edit = document.getElementById('edit');
const editForm = document.getElementById('editing-form');
const editCloseBtn = document.getElementById('edit-close');

// ---------- Картинки по умолчанию ----------
const DEFAULT_TASK_PHOTO = './img/default-task.png';
const DEFAULT_AVATAR = './img/default-avatar.png';

// ---------- Состояние ----------
let listMass = JSON.parse(localStorage.getItem('list-task') || '[]');
let currentFilter = 'all';
let currentFilterModal = 'list';
let editingId = null;

avatar.src = localStorage.getItem('user-avatar') || DEFAULT_AVATAR;

// ---------- Сохранение ----------
function save() {
    try {
        localStorage.setItem('list-task', JSON.stringify(listMass));
    } catch (err) {
        // Лимит localStorage (~5 МБ)
        alert('Не удалось сохранить: слишком много данных. Попробуйте фото меньшего размера.');
    }
}

function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result);
        reader.onerror = (error) => reject(error);
    });
}

// ---------- Создание карточки задачи  ----------
function createTaskElement(task, withEdit = false) {
    const li = document.createElement('li');
    li.className = 'list__task';
    li.dataset.id = task.id;

    const photoDiv = document.createElement('div');
    photoDiv.className = 'task_photo';
    const img = document.createElement('img');
    img.src = task.taskPhoto || DEFAULT_TASK_PHOTO;
    img.alt = 'Фото задачи';
    photoDiv.append(img);

    const contentDiv = document.createElement('div');
    contentDiv.className = 'task__content';
    const nameDiv = document.createElement('div');
    nameDiv.className = 'task__name';
    nameDiv.textContent = task.title;
    const dateDiv = document.createElement('div');
    dateDiv.className = 'task__date';
    dateDiv.textContent = task.date;
    contentDiv.append(nameDiv, dateDiv);

    const actionsDiv = document.createElement('div');
    actionsDiv.className = 'task__actions';
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'task__check';
    checkbox.checked = task.completed;
    checkbox.setAttribute('aria-label', 'Отметить задачу выполненной');
    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'task__delete';
    delBtn.textContent = 'Удалить';
    actionsDiv.append(checkbox, delBtn);

    if (withEdit) {
        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'task__edit';
        editBtn.textContent = 'Изменить';
        actionsDiv.append(editBtn);
    }

    li.append(photoDiv, contentDiv, actionsDiv);
    return li;
}

// ---------- Отрисовка ----------
function render() {
    list.innerHTML = '';
    let filteredMass = listMass;
    if (currentFilter === 'running') {
        filteredMass = listMass.filter((item) => !item.completed);
    } else if (currentFilter === 'finished') {
        filteredMass = listMass.filter((item) => item.completed);
    }
    filteredMass.forEach((task) => list.append(createTaskElement(task)));
    renderCounter();
}

function renderModal() {
    modalList.innerHTML = '';
    modalGrid.innerHTML = '';
    const target = currentFilterModal === 'grid' ? modalGrid : modalList;
    listMass.forEach((task) => target.append(createTaskElement(task, true)));
}

function renderCounter() {
    const done = listMass.filter((item) => item.completed).length;
    document.getElementById('count').textContent = done;
    document.getElementById('total').textContent = listMass.length;
}

function renderName() {
    nameImport.textContent = localStorage.getItem('username') || 'Гость';
}

function renderAll() {
    render();
    renderModal();
}

// ---------- Действия с задачами ----------
function addToMass(title, date, taskPhoto, completed = false) {
    listMass.push({
        id: Date.now(),
        title,
        date,
        taskPhoto,
        completed: Boolean(completed),
    });
    save();
    renderAll();
}

function toggleTask(id, isChecked) {
    const task = listMass.find((item) => item.id === Number(id));
    if (!task) return;
    task.completed = isChecked;
    save();
    renderAll();
}

function deleteTask(id) {
    listMass = listMass.filter((task) => task.id !== Number(id));
    save();
    renderAll();
}

// Общие обработчики для основного списка и обоих списков в модальном окне
function handleTaskChange(e) {
    if (!e.target.closest('.task__check')) return;
    const taskItem = e.target.closest('.list__task');
    toggleTask(taskItem.dataset.id, e.target.checked);
}

function handleTaskClick(e) {
    const btnDel = e.target.closest('.task__delete');
    if (!btnDel) return;
    const taskItem = btnDel.closest('.list__task');
    if (taskItem) deleteTask(taskItem.dataset.id);
}

[list, modalList, modalGrid].forEach((el) => {
    el.addEventListener('change', handleTaskChange);
    el.addEventListener('click', handleTaskClick);
});

// ---------- Создание задачи ----------
form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const title = document.getElementById('task').value.trim();
    const date = document.getElementById('date').value;
    const imgFile = document.getElementById('file').files[0];

    if (!title || !date) return;

    let taskPhoto = DEFAULT_TASK_PHOTO;
    if (imgFile && imgFile.type.startsWith('image/')) {
        taskPhoto = await fileToBase64(imgFile);
    }

    addToMass(title, date, taskPhoto, false);
    form.reset();
});

// ---------- Редактирование задачи ----------
function openEdit(id) {
    const task = listMass.find((item) => String(item.id) === String(id));
    if (!task) return;
    editingId = task.id;
    document.getElementById('editing-title').value = task.title;
    document.getElementById('editing-date').value = task.date;
    document.getElementById('editing-file').value = '';
    edit.classList.remove('hidden');
    edit.classList.add('form-modal-active');
}

function closeEdit() {
    editingId = null;
    edit.classList.remove('form-modal-active');
    edit.classList.add('hidden');
}

modalMenu.addEventListener('click', (e) => {
    const editBtn = e.target.closest('.task__edit');
    if (!editBtn) return;
    openEdit(editBtn.closest('.list__task').dataset.id);
});

editCloseBtn.addEventListener('click', closeEdit);

editForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const task = listMass.find((item) => item.id === editingId);
    if (!task) return closeEdit();

    const title = document.getElementById('editing-title').value.trim();
    const date = document.getElementById('editing-date').value;
    const imgFile = document.getElementById('editing-file').files[0];

    if (!title || !date) return;

    task.title = title;
    task.date = date;
    if (imgFile && imgFile.type.startsWith('image/')) {
        task.taskPhoto = await fileToBase64(imgFile);
    }

    save();
    renderAll();
    closeEdit();
});

// ---------- Аватар и имя ----------
avatarInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file || !file.type.startsWith('image/')) return;

    const previewUrl = await fileToBase64(file);
    avatar.src = previewUrl;
    try {
        localStorage.setItem('user-avatar', previewUrl);
    } catch (err) {
        alert('Фото слишком большое для сохранения.');
    }
});

formUsername.addEventListener('submit', (e) => {
    e.preventDefault();

    const name = document.getElementById('username').value.trim();
    if (!name) return;

    localStorage.setItem('username', name);
    renderName();
    e.target.reset();
});

// ---------- Фильтры ----------
filters.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn || !btn.dataset.set) return;

    const currentActive = filters.querySelector('.checked');
    if (currentActive) currentActive.classList.remove('checked');
    btn.classList.add('checked');

    currentFilter = btn.dataset.set;
    render();
});

// ---------- Модальное окно ----------
function openModal() {
    modalMenu.classList.remove('hidden');
    bgShadow.classList.remove('hidden');
    modalMenu.classList.add('active');
    bgShadow.classList.add('active');
}

function closeModal() {
    closeEdit();
    modalMenu.classList.add('hidden');
    bgShadow.classList.add('hidden');
    modalMenu.classList.remove('active');
    bgShadow.classList.remove('active');
}

modalOpenBtn.addEventListener('click', openModal);
modalCloseBtn.addEventListener('click', closeModal);
bgShadow.addEventListener('click', closeModal);

modalNav.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn || !btn.dataset.set) return;

    const currentActive = modalMenu.querySelector('.modal-active');
    if (currentActive) currentActive.classList.remove('modal-active');
    btn.classList.add('modal-active');

    currentFilterModal = btn.dataset.set;
    const isGrid = currentFilterModal === 'grid';

    modalGrid.classList.toggle('active', isGrid);
    modalGrid.classList.toggle('hidden', !isGrid);
    modalList.classList.toggle('active', !isGrid);
    modalList.classList.toggle('hidden', isGrid);

    renderModal();
});

// ---------- Старт ----------
renderName();
renderAll();
