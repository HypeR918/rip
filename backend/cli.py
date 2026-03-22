from database import SessionLocal
from models import User

db = SessionLocal()

print("Управление пользователями")
action = input("Выберите действие (1 - Список, 2 - Удалить): ")

if action == "1":
    users = db.query(User).all()
    for u in users:
        print(f"ID: {u.id} | Email: {u.email}")
elif action == "2":
    uid = int(input("Введите ID для удаления: "))
    user = db.query(User).filter(User.id == uid).first()
    if user:
        db.delete(user)
        db.commit()
        print("Удалено!")
    else:
        print("Не найдено.")