import React, { useState, useEffect } from 'react'
import Login from './components/Login'
import Dashboard from './components/Dashboard'
import AdminPanel from './components/AdminPanel'
import { db, initDatabase } from './lib/supabase'

function App() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    // 初始化数据库
    initDatabase()
    
    // 检查本地登录状态
    const saved = localStorage.getItem('dlut_snacktivity_user')
    if (saved) {
      setUser(JSON.parse(saved))
    }
    setLoading(false)
  }, [])

  const handleLogin = async (userId, password) => {
    try {
      // 管理员账号本地验证
      if (userId === 'admin' && password === 'admin123') {
        const adminData = { 
          id: 'admin', 
          password: 'admin123', 
          group: 'admin', 
          name: '管理员',
          studentId: 'ADMIN',
          college: '管理',
          major: '管理'
        }
        setUser(adminData)
        localStorage.setItem('dlut_snacktivity_user', JSON.stringify(adminData))
        return { success: true }
      }

      // 普通用户从数据库验证
      const userData = await db.getUser(userId)
      
      if (userData && userData.password === password) {
        const userObj = { 
          id: userId, 
          password: userData.password,
          group: userData.group,
          name: userData.name,
          studentId: userData.student_id,
          college: userData.college,
          major: userData.major
        }
        setUser(userObj)
        localStorage.setItem('dlut_snacktivity_user', JSON.stringify(userObj))
        return { success: true }
      }
      
      return { success: false, error: '账号或密码错误' }
    } catch (err) {
      console.error('登录错误:', err)
      return { success: false, error: '登录失败，请重试' }
    }
  }

  const handleRegister = async (formData) => {
    try {
      console.log('handleRegister 被调用:', formData)
      
      // 检查用户是否已存在
      const exists = await db.userExists(formData.userId)
      console.log('用户是否存在:', exists)
      
      if (exists) {
        return { success: false, error: '该用户ID已存在' }
      }

      // 随机分配实验组
      const groups = ['fragmented', 'continuous']
      const assignedGroup = groups[Math.floor(Math.random() * groups.length)]
      console.log('分配组:', assignedGroup)

      // 创建新用户
      const userData = {
        password: formData.password,
        group: assignedGroup,
        name: formData.name,
        studentId: formData.studentId,
        college: formData.college,
        major: formData.major
      }
      console.log('准备创建用户:', formData.userId, userData)
      
      const result = await db.createUser(formData.userId, userData)
      console.log('创建用户成功:', result)

      return { success: true }
    } catch (err) {
      console.error('注册错误详情:', err)
      const errorMsg = err.message || '请检查网络连接'
      // 手机上用 alert 显示错误
      alert('注册失败: ' + errorMsg)
      return { success: false, error: '注册失败: ' + errorMsg }
    }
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
