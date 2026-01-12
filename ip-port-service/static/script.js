// Общие функции JavaScript для всего сайта

document.addEventListener('DOMContentLoaded', function() {
    // Инициализация tooltips
    const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
    tooltipTriggerList.map(function (tooltipTriggerEl) {
        return new bootstrap.Tooltip(tooltipTriggerEl);
    });

    // Инициализация popovers
    const popoverTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="popover"]'));
    popoverTriggerList.map(function (popoverTriggerEl) {
        return new bootstrap.Popover(popoverTriggerEl);
    });

    // Авто-определение внешнего IP на странице регистрации
    if (document.getElementById('external_ip')) {
        autoDetectIP();
    }

    // Добавление анимации при прокрутке
    initScrollAnimations();
});

// Автоматическое определение IP
function autoDetectIP() {
    const ipField = document.getElementById('external_ip');
    if (ipField && !ipField.value) {
        fetch('https://api.ipify.org?format=json')
            .then(response => response.json())
            .then(data => {
                ipField.value = data.ip;
                showToast('Ваш IP адрес определен автоматически', 'success');
            })
            .catch(error => {
                console.log('Не удалось определить IP автоматически:', error);
            });
    }
}

// Показать уведомление
function showToast(message, type = 'info') {
    // Создаем контейнер для toast если его нет
    let toastContainer = document.querySelector('.toast-container');
    if (!toastContainer) {
        toastContainer = document.createElement('div');
        toastContainer.className = 'toast-container position-fixed bottom-0 end-0 p-3';
        document.body.appendChild(toastContainer);
    }

    // Создаем toast
    const toastId = 'toast-' + Date.now();
    const toastHtml = `
        <div id="${toastId}" class="toast align-items-center text-white bg-${type} border-0" role="alert" aria-live="assertive" aria-atomic="true">
            <div class="d-flex">
                <div class="toast-body">
                    <i class="fas fa-${getIconForType(type)} me-2"></i>
                    ${message}
                </div>
                <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
            </div>
        </div>
    `;

    toastContainer.insertAdjacentHTML('beforeend', toastHtml);
    
    const toastElement = document.getElementById(toastId);
    const toast = new bootstrap.Toast(toastElement, {
        delay: 3000
    });
    
    toast.show();
    
    // Удаляем toast после скрытия
    toastElement.addEventListener('hidden.bs.toast', function () {
        toastElement.remove();
    });
}

function getIconForType(type) {
    switch(type) {
        case 'success': return 'check-circle';
        case 'danger': return 'exclamation-circle';
        case 'warning': return 'exclamation-triangle';
        default: return 'info-circle';
    }
}

// Копирование в буфер обмена
function copyToClipboard(text, showNotification = true) {
    navigator.clipboard.writeText(text).then(function() {
        if (showNotification) {
            showToast('Скопировано в буфер обмена!', 'success');
        }
    }).catch(function(err) {
        console.error('Ошибка копирования: ', err);
        if (showNotification) {
            showToast('Ошибка копирования!', 'danger');
        }
    });
}

// Анимации при прокрутке
function initScrollAnimations() {
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver(function(entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('animate__animated', 'animate__fadeInUp');
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);

    // Наблюдаем за всеми карточками
    document.querySelectorAll('.card').forEach(card => {
        observer.observe(card);
    });
}

// Форматирование даты
function formatDate(dateString) {
    const date = new Date(dateString);
    const options = { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    };
    return date.toLocaleDateString('ru-RU', options);
}

// Проверка силы пароля
function checkPasswordStrength(password) {
    if (password.length < 6) return 'weak';
    if (password.length < 10) return 'medium';
    
    const hasUpperCase = /[A-Z]/.test(password);
    const hasLowerCase = /[a-z]/.test(password);
    const hasNumbers = /\d/.test(password);
    const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(password);
    
    const score = [hasUpperCase, hasLowerCase, hasNumbers, hasSpecial].filter(Boolean).length;
    
    if (score < 2) return 'weak';
    if (score < 4) return 'medium';
    return 'strong';
}

// Отображение индикатора силы пароля
function updatePasswordStrength(password) {
    const strength = checkPasswordStrength(password);
    const indicator = document.getElementById('passwordStrength');
    
    if (!indicator) return;
    
    indicator.className = 'password-strength ' + strength;
    indicator.textContent = {
        weak: 'Слабый',
        medium: 'Средний',
        strong: 'Сильный'
    }[strength];
}

// Валидация IP адреса
function validateIP(ip) {
    const pattern = /^([0-9]{1,3}\.){3}[0-9]{1,3}$/;
    if (!pattern.test(ip)) return false;
    
    const parts = ip.split('.');
    for (let part of parts) {
        const num = parseInt(part);
        if (num > 255 || num < 0) return false;
    }
    
    return true;
}

// Генерация случайного порта (для демо)
function generateRandomPort() {
    return Math.floor(Math.random() * 1000) + 9000;
}

// Создание QR кода для подключения
function generateQRCode(text, elementId) {
    const element = document.getElementById(elementId);
    if (!element) return;
    
    // Очищаем элемент
    element.innerHTML = '';
    
    // Создаем QR код с помощью библиотеки (нужно подключить qrcode.js)
    if (typeof QRCode !== 'undefined') {
        new QRCode(element, {
            text: text,
            width: 128,
            height: 128,
            colorDark: "#000000",
            colorLight: "#ffffff",
            correctLevel: QRCode.CorrectLevel.H
        });
    } else {
        element.innerHTML = `<div class="alert alert-info">Для генерации QR кода подключите библиотеку qrcode.js</div>`;
    }
}

// Экспорт данных в JSON
function exportToJson(data, filename = 'data.json') {
    const jsonStr = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showToast('Файл скачан успешно!', 'success');
}

// Загрузка файла
function loadFile(fileInputId, callback) {
    const fileInput = document.getElementById(fileInputId);
    if (!fileInput || !fileInput.files.length) return;
    
    const file = fileInput.files[0];
    const reader = new FileReader();
    
    reader.onload = function(e) {
        callback(e.target.result);
    };
    
    reader.onerror = function() {
        showToast('Ошибка чтения файла!', 'danger');
    };
    
    if (file.type === 'application/json') {
        reader.readAsText(file);
    } else {
        showToast('Поддерживаются только JSON файлы!', 'warning');
    }
}

// Форматирование размера файла
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Создание счетчика
function createCounter(elementId, target, duration = 2000) {
    const element = document.getElementById(elementId);
    if (!element) return;
    
    let start = 0;
    const increment = target / (duration / 16); // 60fps
    
    const timer = setInterval(() => {
        start += increment;
        if (start >= target) {
            element.textContent = Math.round(target).toLocaleString();
            clearInterval(timer);
        } else {
            element.textContent = Math.round(start).toLocaleString();
        }
    }, 16);
}

// Темная тема
function toggleDarkMode() {
    const body = document.body;
    const isDark = body.classList.toggle('dark-mode');
    
    // Сохраняем предпочтение в localStorage
    localStorage.setItem('darkMode', isDark);
    
    // Показываем уведомление
    showToast(isDark ? 'Темная тема включена' : 'Темная тема выключена', 'info');
}

// Проверка и применение сохраненной темы
function applySavedTheme() {
    const savedTheme = localStorage.getItem('darkMode');
    if (savedTheme === 'true') {
        document.body.classList.add('dark-mode');
    }
}

// Применяем сохраненную тему при загрузке
applySavedTheme();

// Дополнительные стили для темной темы
const darkModeStyles = `
    <style>
        .dark-mode {
            background: #121212;
            color: #ffffff;
        }
        
        .dark-mode .container {
            background-color: #1e1e1e;
            color: #ffffff;
        }
        
        .dark-mode .card {
            background-color: #2d2d2d;
            color: #ffffff;
        }
        
        .dark-mode .table {
            color: #ffffff;
        }
        
        .dark-mode .table th {
            background-color: #3d3d3d;
        }
        
        .dark-mode .form-control {
            background-color: #3d3d3d;
            border-color: #4d4d4d;
            color: #ffffff;
        }
    </style>
`;

// Добавляем стили для темной темы
document.head.insertAdjacentHTML('beforeend', darkModeStyles);