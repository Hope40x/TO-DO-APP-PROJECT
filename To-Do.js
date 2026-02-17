const AppState = {
   tasks: [],
   currentFilter: 'all',
   editingTaskId: null,
   draggedElement: null
};

const DOM = {
   taskInput: document.getElementById('taskInput'),
   addTaskBtn: document.getElementById('addTaskBtn'),

   tasksList: document.getElementById('tasksList'),
   emptyState: document.getElementById('emptyState'),

   filterBtns: document.querySelectorAll('.filter-btn'),

   itemsLeftCount: document.getElementById('itemsLeftCount'),
   clearCompleted: document.getElementById('clearCompleted'),

   themeToggle: document.getElementById('themeToggle'),
   liveDateTime: document.getElementById('liveDateTime'),

   editModal: document.getElementById('editModal'),
   editInput: document.getElementById('editInput'),
   closeModal: document.getElementById('closeModal'),
   cancelEdit: document.getElementById('cancelEdit'),
   saveEdit: document.getElementById('saveEdit')
};

function init() {
   loadFromLocalStorage();
   loadThemePreference();
   startLiveClock();
   renderTasks();
   updateStats();
   attachEventListeners();
}

function attachEventListeners() {
   DOM.addTaskBtn.addEventListener('click', handleAddTask);
   DOM.taskInput.addEventListener('keypress', (e) => {
       if (e.key === 'Enter') handleAddTask();
   });

   DOM.filterBtns.forEach(btn => {
       btn.addEventListener('click', () => handleFilterChange(btn.dataset.filter));
   });

   DOM.clearCompleted.addEventListener('click', handleClearCompleted);

   DOM.themeToggle.addEventListener('click', handleThemeToggle);

   DOM.closeModal.addEventListener('click', closeEditModal);
   DOM.cancelEdit.addEventListener('click', closeEditModal);
   DOM.saveEdit.addEventListener('click', handleSaveEdit);

   DOM.editModal.addEventListener('click', (e) => {
       if (e.target === DOM.editModal) closeEditModal();
   });

   document.addEventListener('keydown', (e) => {
       if (e.key === 'Escape' && DOM.editModal.classList.contains('active')) {
           closeEditModal();
       }
   });

   DOM.editInput.addEventListener('keypress', (e) => {
       if (e.key === 'Enter') handleSaveEdit();
   });
}

function startLiveClock() {
   updateDateTime();
   setInterval(updateDateTime, 1000);
}

function updateDateTime() {
   const now = new Date();
   const options = {
       weekday: 'short',
       month: 'short',
       day: 'numeric',
       year: 'numeric',
       hour: '2-digit',
       minute: '2-digit'
   };
   DOM.liveDateTime.textContent = now.toLocaleDateString('en-US', options);
}


function handleAddTask() {
   const text = DOM.taskInput.value.trim();

   if (!text) {
       shakeElement(DOM.taskInput);
       DOM.taskInput.focus();
       return;
   }

   const newTask = {
       id: generateId(),
       text: text,
       completed: false,
       createdAt: Date.now(),
       order: AppState.tasks.length
   };

   AppState.tasks.unshift(newTask);
   reorderTasks();

   DOM.taskInput.value = '';
   DOM.taskInput.focus();

   saveToLocalStorage();
   renderTasks();
   updateStats();
}

function handleToggleTask(id) {
   const task = AppState.tasks.find(t => t.id === id);
   if (task) {
       task.completed = !task.completed;
       saveToLocalStorage();
       renderTasks();
       updateStats();
   }
}

function handleDeleteTask(id) {
   const taskElement = document.querySelector(`[data-task-id="${id}"]`);

   if (taskElement) {
       taskElement.classList.add('deleting');

       setTimeout(() => {
           AppState.tasks = AppState.tasks.filter(t => t.id !== id);
           saveToLocalStorage();
           renderTasks();
           updateStats();
       }, 300);
   }
}

function handleEditTask(id) {
   const task = AppState.tasks.find(t => t.id === id);
   if (!task) return;

   AppState.editingTaskId = id;
   DOM.editInput.value = task.text;
   DOM.editModal.classList.add('active');
   DOM.editInput.focus();
   DOM.editInput.select();
}

function handleSaveEdit() {
   const newText = DOM.editInput.value.trim();

   if (!newText) {
       shakeElement(DOM.editInput);
       DOM.editInput.focus();
       return;
   }

   const task = AppState.tasks.find(t => t.id === AppState.editingTaskId);
   if (task) {
       task.text = newText;
       saveToLocalStorage();
       renderTasks();
       closeEditModal();
   }
}

function closeEditModal() {
   DOM.editModal.classList.remove('active');
   AppState.editingTaskId = null;
   DOM.editInput.value = '';
}

function handleClearCompleted() {
   const completedTasks = AppState.tasks.filter(t => t.completed);

   if (completedTasks.length === 0) return;

   completedTasks.forEach(task => {
       const element = document.querySelector(`[data-task-id="${task.id}"]`);
       if (element) element.classList.add('deleting');
   });

   setTimeout(() => {
       AppState.tasks = AppState.tasks.filter(t => !t.completed);
       saveToLocalStorage();
       renderTasks();
       updateStats();
   }, 300);
}

function handleFilterChange(filter) {
   AppState.currentFilter = filter;

   DOM.filterBtns.forEach(btn => {
       btn.classList.toggle('active', btn.dataset.filter === filter);
   });

   renderTasks();
}


function setupDragAndDrop() {
   const taskItems = document.querySelectorAll('.task-item');

   taskItems.forEach(item => {
       item.setAttribute('draggable', 'true');

       item.addEventListener('dragstart', handleDragStart);
       item.addEventListener('dragover', handleDragOver);
       item.addEventListener('drop', handleDrop);
       item.addEventListener('dragend', handleDragEnd);
       item.addEventListener('dragenter', handleDragEnter);
       item.addEventListener('dragleave', handleDragLeave);

       const taskText = item.querySelector('.task-text');
       if (taskText) {
           taskText.addEventListener('dblclick', () => {
               handleEditTask(item.dataset.taskId);
           });
           taskText.title = 'Double-click to edit';
       }
   });
}

function handleDragStart(e) {
   AppState.draggedElement = this;
   this.classList.add('dragging');
   e.dataTransfer.effectAllowed = 'move';
}

function handleDragOver(e) {
   if (e.preventDefault) e.preventDefault();
   e.dataTransfer.dropEffect = 'move';
   return false;
}

function handleDragEnter(e) {
   if (this !== AppState.draggedElement) {
       this.style.borderTop = '3px solid var(--accent-color)';
   }
}

function handleDragLeave(e) {
   this.style.borderTop = '';
}

function handleDrop(e) {
   if (e.stopPropagation) e.stopPropagation();

   this.style.borderTop = '';

   if (AppState.draggedElement !== this) {
       const draggedId = AppState.draggedElement.dataset.taskId;
       const droppedId = this.dataset.taskId;

       const draggedIndex = AppState.tasks.findIndex(t => t.id === draggedId);
       const droppedIndex = AppState.tasks.findIndex(t => t.id === droppedId);

       const [draggedTask] = AppState.tasks.splice(draggedIndex, 1);
       AppState.tasks.splice(droppedIndex, 0, draggedTask);

       reorderTasks();
       saveToLocalStorage();
       renderTasks();
   }

   return false;
}

function handleDragEnd(e) {
   this.classList.remove('dragging');
   document.querySelectorAll('.task-item').forEach(item => {
       item.style.borderTop = '';
   });
}


function renderTasks() {
   const filteredTasks = getFilteredTasks();

   if (filteredTasks.length === 0) {
       DOM.emptyState.classList.remove('hidden');
       DOM.tasksList.innerHTML = '';
       updateEmptyMessage();
   } else {
       DOM.emptyState.classList.add('hidden');
       DOM.tasksList.innerHTML = filteredTasks.map(createTaskHTML).join('');
       setupDragAndDrop();
   }
}

function createTaskHTML(task) {
   return `
       <div class="task-item ${task.completed ? 'completed' : ''}" data-task-id="${task.id}">
           <div class="task-checkbox" onclick="handleToggleTask('${task.id}')"></div>
           <div class="task-text">${escapeHTML(task.text)}</div>
           <div class="task-actions">
               <button class="action-btn delete" onclick="handleDeleteTask('${task.id}')" title="Delete task" aria-label="Delete task">
                   <i class="fas fa-times"></i>
               </button>
           </div>
       </div>
   `;
}

function updateEmptyMessage() {
   const messages = {
       all: {
           icon: 'fa-clipboard-list',
           title: 'No tasks yet',
           text: 'Create a new todo to get started!'
       },
       active: {
           icon: 'fa-check-circle',
           title: 'All done!',
           text: 'You have completed all your tasks! 🎉'
       },
       completed: {
           icon: 'fa-tasks',
           title: 'No completed tasks',
           text: 'Complete some tasks to see them here.'
       }
   };

   const message = messages[AppState.currentFilter];

   DOM.emptyState.innerHTML = `
       <div class="empty-icon">
           <i class="fas ${message.icon}"></i>
       </div>
       <h3>${message.title}</h3>
       <p>${message.text}</p>
   `;
}


function getFilteredTasks() {
   let filtered;

   switch (AppState.currentFilter) {
       case 'completed':
           filtered = AppState.tasks.filter(t => t.completed);
           break;
       case 'active':
           filtered = AppState.tasks.filter(t => !t.completed);
           break;
       default:
           filtered = AppState.tasks;
   }

   return filtered.sort((a, b) => a.order - b.order);
}

function updateStats() {
   const activeCount = AppState.tasks.filter(t => !t.completed).length;
   DOM.itemsLeftCount.textContent = `${activeCount} item${activeCount !== 1 ? 's' : ''} left`;
}

function reorderTasks() {
   AppState.tasks.forEach((task, index) => {
       task.order = index;
   });
}


function handleThemeToggle() {
   document.body.classList.toggle('dark-mode');
   const isDark = document.body.classList.contains('dark-mode');

   const icon = DOM.themeToggle.querySelector('i');
   icon.className = isDark ? 'fas fa-moon' : 'fas fa-sun';

   localStorage.setItem('theme', isDark ? 'dark' : 'light');
}

function loadThemePreference() {
   const savedTheme = localStorage.getItem('theme');

   if (savedTheme === 'dark') {
       document.body.classList.add('dark-mode');
       DOM.themeToggle.querySelector('i').className = 'fas fa-moon';
   }
}


function saveToLocalStorage() {
   try {
       localStorage.setItem('tasks', JSON.stringify(AppState.tasks));
   } catch (error) {
       console.error('Failed to save tasks:', error);
   }
}

function loadFromLocalStorage() {
   try {
       const savedTasks = localStorage.getItem('tasks');
       if (savedTasks) {
           AppState.tasks = JSON.parse(savedTasks);

           // Ensure all tasks have order property
           AppState.tasks.forEach((task, index) => {
               if (task.order === undefined) task.order = index;
           });
       }
   } catch (error) {
       console.error('Failed to load tasks:', error);
       AppState.tasks = [];
   }
}


function generateId() {
   return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

function escapeHTML(text) {
   const div = document.createElement('div');
   div.textContent = text;
   return div.innerHTML;
}

function shakeElement(element) {
   element.style.animation = 'shake 0.3s ease';
   setTimeout(() => {
       element.style.animation = '';
   }, 300);
}

const styleSheet = document.createElement('style');
styleSheet.textContent = `
   @keyframes shake {
       0%, 100% { transform: translateX(0); }
       25% { transform: translateX(-8px); }
       75% { transform: translateX(8px); }
   }
`;
document.head.appendChild(styleSheet);


window.handleToggleTask = handleToggleTask;
window.handleEditTask = handleEditTask;
window.handleDeleteTask = handleDeleteTask;

document.addEventListener('DOMContentLoaded', init);
