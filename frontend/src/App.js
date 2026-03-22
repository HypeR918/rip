import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import './App.css';

const API_URL = 'http://localhost:8000';

function Auth({ setAuth }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLogin, setIsLogin] = useState(true);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const url = isLogin 
      ? `${API_URL}/login` 
      : `${API_URL}/register?email=${encodeURIComponent(email)}&password=${encodeURIComponent(password)}`;
    const body = isLogin ? new URLSearchParams({ username: email, password }) : null;
    
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: isLogin ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {},
        body: body
      });
      const data = await res.json();
      
      if (res.ok && isLogin) {
        localStorage.setItem('token', data.access_token);
        setAuth(true);
      } else if (res.ok && !isLogin) {
        alert(' Регистрация успешна! Теперь войдите.');
        setIsLogin(true);
      } else {
        alert(` Ошибка: ${data.detail || 'Что-то пошло не так'}`);
      }
    } catch (error) { console.error("Ошибка:", error); }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <h2>{isLogin ? ' С возвращением!' : ' Создать аккаунт'}</h2>
        <form onSubmit={handleSubmit}>
          <input className="input-field" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} required />
          <input className="input-field" type="password" placeholder="Пароль" value={password} onChange={e => setPassword(e.target.value)} required />
          <button className="btn" style={{ width: '100%', marginBottom: '15px' }} type="submit">
            {isLogin ? 'Войти в систему' : 'Зарегистрироваться'}
          </button>
        </form>
        <button className="btn btn-secondary" style={{ width: '100%' }} onClick={() => setIsLogin(!isLogin)}>
          {isLogin ? 'Нет аккаунта? Регистрация' : 'Уже есть аккаунт? Войти'}
        </button>
      </div>
    </div>
  );
}

function Notes() {
  const [notes, setNotes] = useState([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [editId, setEditId] = useState(null);
  const token = localStorage.getItem('token');

  const fetchNotes = async () => {
    const res = await fetch(`${API_URL}/notes/`, { headers: { 'Authorization': `Bearer ${token}` } });
    if (res.ok) setNotes(await res.json());
  };

  useEffect(() => { fetchNotes(); }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    const method = editId ? 'PUT' : 'POST';
    const url = editId 
      ? `${API_URL}/notes/${editId}?title=${title}&content=${content}` 
      : `${API_URL}/notes/?title=${title}&content=${content}`;
    await fetch(url, { method, headers: { 'Authorization': `Bearer ${token}` } });
    setTitle(''); setContent(''); setEditId(null);
    fetchNotes();
  };

  const handleDelete = async (id) => {
    await fetch(`${API_URL}/notes/${id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` } });
    fetchNotes();
  };

  const handleEdit = (note) => { setTitle(note.title); setContent(note.content); setEditId(note.id); };

  return (
    <div>
      <h2 style={{ marginBottom: '20px' }}> Мои заметки</h2>
      
      <form className="note-form" onSubmit={handleSave}>
        <input className="input-field" placeholder="Название заметки..." value={title} onChange={e => setTitle(e.target.value)} required />
        <textarea className="input-field" placeholder="О чем хотите не забыть?..." value={content} onChange={e => setContent(e.target.value)} rows="3" required />
        <div className="note-form-actions">
          <button className="btn" type="submit">{editId ? ' Сохранить изменения' : ' Добавить заметку'}</button>
          {editId && <button type="button" className="btn btn-secondary" onClick={() => {setEditId(null); setTitle(''); setContent('');}}>Отмена</button>}
        </div>
      </form>

      <div className="notes-grid">
        {notes.map(note => (
          <div className="note-card" key={note.id}>
            <h3>{note.title}</h3>
            <p>{note.content}</p>
            <div className="note-actions">
              <button className="btn btn-secondary" onClick={() => handleEdit(note)}>✏️</button>
              <button className="btn btn-danger" onClick={() => handleDelete(note.id)}>🗑️</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Chat() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [ws, setWs] = useState(null);

  useEffect(() => {
    const socket = new WebSocket('ws://localhost:8000/ws');
    socket.onopen = () => console.log("WebSocket подключен");
    
    socket.onmessage = (event) => {
      setMessages(prev => [...prev, { text: event.data, isMe: false }]);
    };
    
    setWs(socket);
    return () => socket.close();
  }, []);

  const sendMessage = () => {
    if (ws && input.trim()) {
      ws.send(input);
      setMessages(prev => [...prev, { text: input, isMe: true }]);
      setInput('');
    }
  };

  return (
    <div>
      <h2 style={{ marginBottom: '20px' }}> Общий чат</h2>
      <div className="chat-container">
        <div className="chat-messages">
          {messages.length === 0 && <div style={{textAlign: 'center', color: '#9ca3af', marginTop: '50px'}}>Сообщений пока нет. Напишите первым!</div>}
          
          {messages.map((msg, i) => (
            <div key={i} className={`message ${msg.isMe ? 'me' : 'other'}`}>
              {msg.text}
            </div>
          ))}
        </div>
        <div className="chat-input-area">
          <input 
            className="input-field" 
            placeholder="Введите сообщение..." 
            value={input} 
            onChange={e => setInput(e.target.value)} 
            onKeyPress={e => e.key === 'Enter' && sendMessage()} 
          />
          <button className="btn" onClick={sendMessage}>Отправить</button>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [isAuth, setAuth] = useState(!!localStorage.getItem('token'));

  const logout = () => {
    localStorage.removeItem('token');
    setAuth(false);
  };

  if (!isAuth) return <Auth setAuth={setAuth} />;

  return (
    <BrowserRouter>
      <div className="app-container">
        <nav className="nav-bar">
          <div className="nav-links">
            <Link to="/"> Заметки</Link>
            <Link to="/chat"> Чат</Link>
          </div>
          <button className="btn btn-secondary" onClick={logout}>Выйти 🚪</button>
        </nav>
        
        <Routes>
          <Route path="/" element={<Notes />} />
          <Route path="/chat" element={<Chat />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}