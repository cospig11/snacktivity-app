import React, { useState, useEffect } from 'react'
import Login from './components/Login'
import Dashboard from './components/Dashboard'
import AdminPanel from './components/AdminPanel'

// 初始化 mock 数据
const initMockData = () => {
  if (!localStorage.getItem('dlut_users')) {
    const mockUsers = {
      'user001': { 
        password: '123456', 
        group: 'fragmented', 
        name: '测试用户1',
        studentId: '2022001',
        college: '软件学院',
        major: '软件工程'
      },
      'user002': { 
        password: '123456', 
        group: 'continuous', 
        name: '测试用户2',
        studentId: '2022002',
        college: '计算机学院',
        major: '计算机科学'
      },
      'admin': { 
        password: 'admin123', 
        group: 'admin', 
        name: '管理员',
        studentId: 'ADMIN',
        college: '管理',
        major: '管理'
      },
    }
    localStorage.setItem('dlut_users', JSON.stringify(mockUsers))
  }
}

function App() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    initMockData()
    const saved = localStorage.getItem('dlut_snacktivity_user')
    if (saved) {
      setUser(JSON.parse(saved))
    }
    setLoading(false)
  }, [])

  const handleLogin = (userId, password) => {
    const users = JSON.parse(localStorage.getItem('dlut_users') || '{}')
    const u = users[userId]
    if (u && u.password === password) {
      const userData = { id: userId, ...u }
      setUser(userData)
      localStorage.setItem('dlut_snacktivity_user', JSON.stringify(userData))
      return { success: true }
    }
    return { success: false, error: '账号或密码错误' }
  }

  const handleRegister = (formData) => {
    const users = JSON.parse(localStorage.getItem('dlut_users') || '{}')
    
    // 检查用户ID是否已存在
    if (users[formData.userId]) {
      return { success: false, error: '该用户ID已存在' }
    }
    
    // 随机分配实验组
    const groups = ['fragmented', 'continuous']
    const assignedGroup = groups[Math.floor(Math.random() * groups.length)]
    
    // 创建新用户
    users[formData.userId] = {
      password: formData.password,
      group: assignedGroup,
      name: formData.name,
      studentId: formData.studentId,
      college: formData.college,
      major: formData.major,
      registerDate: new Date().toISOString()
    }
    
    localStorage.setItem('dlut_users', JSON.stringify(users))
    return { success: true }
  }

  const handleLogout = () => {
    setUser(null)
    localStorage.removeItem('dlut_snacktivity_user')
  }

  if (loading) {
    return (
      <div style={styles.loading}>
        <div>加载中...</div>
      </div>
    )
  }

  if (!user) {
    return <Login onLogin={handleLogin} onRegister={handleRegister} />
  }

  if (user.group === 'admin') {
    return <AdminPanel user={user} onLogout={handleLogout} />
  }

  return <Dashboard user={user} onLogout={handleLogout} />
}

const styles = {
  loading: {
    height: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'linear-gradient(135deg, #0066CC 0%, #004499 100%)',
    color: 'white',
    fontSize: '18px'
  }
}

export default App
