@echo off
echo Установка зависимостей...
pip install -r requirements.txt

echo Создание базы данных...
python -c "from app import app, db; app.app_context().push(); db.create_all()"

echo Запуск сервера...
python app.py

pause