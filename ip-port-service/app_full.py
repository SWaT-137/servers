from flask import Flask, render_template, request, redirect, url_for, flash
from flask_login import LoginManager, login_user, login_required, logout_user, current_user
from werkzeug.security import generate_password_hash, check_password_hash
import secrets
from datetime import datetime

from database import db
from models import User, PortPool

app = Flask(__name__)
app.config['SECRET_KEY'] = secrets.token_hex(16)
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///site.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db.init_app(app)

login_manager = LoginManager()
login_manager.init_app(app)
login_manager.login_view = 'login'

@login_manager.user_loader
def load_user(user_id):
    return User.query.get(int(user_id))

def init_port_pool():
    """Инициализация пула портов (9000-9999)"""
    with app.app_context():
        for port in range(9000, 10000):
            existing_port = PortPool.query.filter_by(port=port).first()
            if not existing_port:
                new_port = PortPool(port=port, is_assigned=False)
                db.session.add(new_port)
        db.session.commit()

def get_next_available_port():
    """Получение следующего доступного порта"""
    port = PortPool.query.filter_by(is_assigned=False).first()
    if port:
        port.is_assigned = True
        port.assigned_date = datetime.utcnow()
        db.session.commit()
        return port.port
    return None

@app.route('/')
def index():
    if current_user.is_authenticated:
        return redirect(url_for('dashboard'))
    return render_template('index.html')

@app.route('/register', methods=['GET', 'POST'])
def register():
    if current_user.is_authenticated:
        return redirect(url_for('dashboard'))
    
    if request.method == 'POST':
        email = request.form.get('email')
        password = request.form.get('password')
        external_ip = request.form.get('external_ip')
        
        # Проверка существования пользователя
        existing_user = User.query.filter_by(email=email).first()
        if existing_user:
            flash('Пользователь с такой почтой уже существует!', 'danger')
            return redirect(url_for('register'))
        
        # Создание нового пользователя
        hashed_password = generate_password_hash(password)
        
        # Получение порта
        assigned_port = get_next_available_port()
        if not assigned_port:
            flash('Нет доступных портов. Обратитесь к администратору.', 'danger')
            return redirect(url_for('register'))
        
        new_user = User(
            email=email,
            password=hashed_password,
            external_ip=external_ip,
            assigned_port=assigned_port,
            assigned_ip='192.168.1.100',
            is_admin=(email == 'admin@example.com')
        )
        
        # Связываем порт с пользователем
        port_record = PortPool.query.filter_by(port=assigned_port).first()
        if port_record:
            port_record.assigned_to = new_user.id
        
        db.session.add(new_user)
        db.session.commit()
        
        flash('Регистрация успешна! Теперь вы можете войти.', 'success')
        return redirect(url_for('login'))
    
    return render_template('register.html')

@app.route('/login', methods=['GET', 'POST'])
def login():
    if current_user.is_authenticated:
        return redirect(url_for('dashboard'))
    
    if request.method == 'POST':
        email = request.form.get('email')
        password = request.form.get('password')
        
        user = User.query.filter_by(email=email).first()
        
        if user and check_password_hash(user.password, password):
            if user.is_active:
                login_user(user)
                flash('Вход выполнен успешно!', 'success')
                return redirect(url_for('dashboard'))
            else:
                flash('Аккаунт деактивирован!', 'danger')
        else:
            flash('Неверный email или пароль!', 'danger')
    
    return render_template('login.html')

@app.route('/dashboard')
@login_required
def dashboard():
    return render_template('dashboard.html', user=current_user)

@app.route('/admin')
@login_required
def admin():
    if not current_user.is_admin:
        flash('Доступ запрещен!', 'danger')
        return redirect(url_for('dashboard'))
    
    users = User.query.all()
    ports = PortPool.query.all()
    return render_template('admin.html', users=users, ports=ports)

@app.route('/deactivate_user/<int:user_id>')
@login_required
def deactivate_user(user_id):
    if not current_user.is_admin:
        flash('Доступ запрещен!', 'danger')
        return redirect(url_for('dashboard'))
    
    user = User.query.get(user_id)
    if user:
        user.is_active = False
        db.session.commit()
        flash(f'Пользователь {user.email} деактивирован.', 'success')
    
    return redirect(url_for('admin'))

@app.route('/activate_user/<int:user_id>')
@login_required
def activate_user(user_id):
    if not current_user.is_admin:
        flash('Доступ запрещен!', 'danger')
        return redirect(url_for('dashboard'))
    
    user = User.query.get(user_id)
    if user:
        user.is_active = True
        db.session.commit()
        flash(f'Пользователь {user.email} активирован.', 'success')
    
    return redirect(url_for('admin'))

@app.route('/logout')
@login_required
def logout():
    logout_user()
    flash('Вы вышли из системы.', 'info')
    return redirect(url_for('index'))

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
        init_port_pool()
    
    app.run(debug=True, host='0.0.0.0', port=5000)
