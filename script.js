// --- Global Elements and State Variables ---
const taskInput = document.getElementById('task-input');
const addTaskBtn = document.getElementById('add-task-btn');
const taskList = document.getElementById('task-list');
const filterBtns = document.querySelectorAll('.filter-btn');
const searchInput = document.getElementById('search-input');
const themeToggleBtn = document.getElementById('theme-toggle');
const completedCountSpan = document.getElementById('completed-count');
const totalCountSpan = document.getElementById('total-count');
const completionRateSpan = document.getElementById('completion-rate');

let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
let currentFilter = 'all';

// --- Core Functionality ---

// Load tasks from localStorage on app start
document.addEventListener('DOMContentLoaded', () => {
    loadTasks();
    setInitialTheme();
    setInterval(checkOverdueTasks, 60000); // Check for overdue tasks every minute
});

// Save tasks to localStorage
function saveTasks() {
    localStorage.setItem('tasks', JSON.stringify(tasks));
    updateTaskStatistics();
}

// Load tasks from localStorage
function loadTasks() {
    renderTasks();
    updateTaskStatistics();
}

// Render tasks to the DOM based on current state
function renderTasks() {
    taskList.innerHTML = '';
    
    // Apply filtering and searching
    let filteredTasks = tasks.filter(task => {
        const matchesFilter = (currentFilter === 'all') ||
                              (currentFilter === 'completed' && task.completed) ||
                              (currentFilter === 'active' && !task.completed);
        const matchesSearch = task.text.toLowerCase().includes(searchInput.value.toLowerCase());
        return matchesFilter && matchesSearch;
    });

    // Sort by status (completed to the bottom) and then by due date
    filteredTasks.sort((a, b) => {
        if (a.completed !== b.completed) {
            return a.completed ? 1 : -1;
        }
        return new Date(a.dueDate) - new Date(b.dueDate);
    });

    // Create and append task items
    if (filteredTasks.length === 0) {
        taskList.innerHTML = `<p class="no-tasks">No tasks to display.</p>`;
    } else {
        filteredTasks.forEach(task => {
            const li = document.createElement('li');
            li.classList.add('task-card');
            li.dataset.id = task.id; // Store ID for easy reference

            let dueStatusClass = '';
            const now = new Date();
            const dueDate = new Date(task.dueDate);
            
            if (task.dueDate && !task.completed) {
                if (dueDate < now) {
                    dueStatusClass = 'overdue';
                    li.classList.add('overdue');
                } else if (dueDate - now < 86400000 * 2) { // Within 2 days
                    dueStatusClass = 'due-soon';
                    li.classList.add('due-soon');
                }
            }

            li.innerHTML = `
                <div class="task-content">
                    <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''}>
                    <span class="task-text">${task.text}</span>
                </div>
                <div class="task-details">
                    ${task.dueDate ? `<span class="due-date ${dueStatusClass}"><i class="material-icons">event</i> ${new Date(task.dueDate).toLocaleDateString()}</span>` : ''}
                    <span class="tags">${task.tags.map(tag => `<span class="tag" style="background-color: ${tag.color};">${tag.name}</span>`).join('')}</span>
                </div>
                <div class="task-actions">
                    <button class="edit-btn material-icons">edit</button>
                    <button class="delete-btn material-icons">delete</button>
                </div>
            `;
            taskList.appendChild(li);
        });
    }
}

// --- Event Listeners for User Interaction ---

// Add a new task
addTaskBtn.addEventListener('click', () => {
    const text = taskInput.value.trim();
    if (text) {
        // Simple prompt for now, can be replaced with a modal later
        const dueDate = prompt('Enter due date (YYYY-MM-DD), leave blank if none:');
        const tagsInput = prompt('Enter tags (comma-separated, e.g., work, personal):');
        const tags = tagsInput ? tagsInput.split(',').map(tag => ({
            name: tag.trim(),
            color: getRandomColor()
        })) : [];

        const newTask = {
            id: Date.now(),
            text,
            completed: false,
            dueDate,
            tags
        };
        tasks.push(newTask);
        saveTasks();
        renderTasks();
        taskInput.value = ''; // Clear the input field
    }
});

// Handle click events on the task list
taskList.addEventListener('click', (e) => {
    const li = e.target.closest('.task-card');
    if (!li) return;
    
    const taskId = parseInt(li.dataset.id);
    const taskIndex = tasks.findIndex(task => task.id === taskId);
    
    if (e.target.classList.contains('task-checkbox')) {
        tasks[taskIndex].completed = e.target.checked;
        saveTasks();
        renderTasks();
    }
    
    if (e.target.classList.contains('delete-btn')) {
        if (confirm('Are you sure you want to delete this task?')) {
            tasks.splice(taskIndex, 1);
            saveTasks();
            renderTasks();
        }
    }

    if (e.target.classList.contains('edit-btn')) {
        const newText = prompt('Edit task description:', tasks[taskIndex].text);
        if (newText) {
            tasks[taskIndex].text = newText;
            saveTasks();
            renderTasks();
        }
    }
});

// Filtering and searching
filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.dataset.filter;
        renderTasks();
    });
});

searchInput.addEventListener('input', renderTasks);

// Dark/Light mode toggle
themeToggleBtn.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    localStorage.setItem('theme', document.body.classList.contains('dark-mode') ? 'dark' : 'light');
});

// --- Utility Functions ---

function setInitialTheme() {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark' || (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
        document.body.classList.add('dark-mode');
    }
}

function updateTaskStatistics() {
    const totalCount = tasks.length;
    const completedCount = tasks.filter(task => task.completed).length;
    const completionRate = totalCount > 0 ? ((completedCount / totalCount) * 100).toFixed(0) : 0;
    
    completedCountSpan.textContent = completedCount;
    totalCountSpan.textContent = totalCount;
    completionRateSpan.textContent = `${completionRate}%`;
}

function getRandomColor() {
    const colors = ['#4a90e2', '#d9534f', '#5cb85c', '#f0ad4e', '#6c757d', '#17a2b8'];
    return colors[Math.floor(Math.random() * colors.length)];
}

function checkOverdueTasks() {
    const now = new Date();
    tasks.forEach(task => {
        if (!task.completed && task.dueDate && new Date(task.dueDate) < now) {
            if (Notification.permission === 'granted') {
                new Notification('Overdue Task!', {
                    body: `Your task "${task.text}" is overdue.`,
                    icon: 'path/to/icon.png' // Optional: provide a real path
                });
            } else if (Notification.permission !== 'denied') {
                Notification.requestPermission();
            }
        }
    });
}