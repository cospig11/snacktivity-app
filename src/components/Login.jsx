import React, { useState } from 'react'

function Login({ onLogin, onRegister }) {
  const [isRegister, setIsRegister] = useState(false)
  const [formData, setFormData] = useState({
    userId: '',
    password: '',
    name: '',
    studentId: '',
    college: '',
    major: ''
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    
    console.log('表单提交:', isRegister ? '注册' : '登录', formData)
    
    try {
      if (isRegister) {
        // 表单验证
        if (!formData.name || !formData.studentId || !formData.college || !formData.major) {
          setError('请填写所有必填信息')
          setLoading(false)
          return
        }
        
        // 注册逻辑
        console.log('开始注册...')
        const result = await onRegister(formData)
        console.log('注册结果:', result)
        setLoading(false)
        if (!result.success) {
          setError(result.error)
        } else {
          setIsRegister(false)
          setError('')
          setFormData({
            userId: '',
            password: '',
            name: '',
            studentId: '',
            college: '',
            major: ''
          })
          alert('注册成功！请登录')
        }
      } else {
        // 登录逻辑
        console.log('开始登录...')
        const result = await onLogin(formData.userId.trim(), formData.password)
        console.log('登录结果:', result)
        setLoading(false)
        if (!result.success) {
          setError(result.error)
        }
      }
    } catch (err) {
      setLoading(false)
      setError('操作失败: ' + (err.message || '未知错误'))
      console.error('Login/Register error:', err)
    }
  }

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.header}>
          <img src="/logo.svg" alt="大连理工大学" style={styles.logo} />
          <h1 style={styles.title}>大连理工大学</h1>
          <p style={styles.subtitle}>碎片化运动干预研究</p>
          <p style={styles.tag}>久坐人群健康促进实验</p>
        </div>

        <form onSubmit={handleSubmit} style={styles.form}>
          {isRegister && (
            <>
              <div style={styles.inputGroup}>
                <label style={styles.label}>姓名 *</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="请输入真实姓名"
                  style={styles.input}
                  required
                />
              </div>
              <div style={styles.inputGroup}>
                <label style={styles.label}>学号 *</label>
                <input
                  type="text"
                  name="studentId"
                  value={formData.studentId}
                  onChange={handleChange}
                  placeholder="请输入学号"
                  style={styles.input}
                  required
                />
              </div>
              <div style={styles.inputGroup}>
                <label style={styles.label}>学院 *</label>
                <select
                  name="college"
                  value={formData.college}
                  onChange={handleChange}
                  style={styles.input}
                  required
                >
                  <option value="">请选择学院</option>
                  <option value="软件学院">软件学院</option>
                  <option value="计算机学院">计算机学院</option>
                  <option value="机械工程学院">机械工程学院</option>
                  <option value="电子信息学院">电子信息学院</option>
                  <option value="经济管理学院">经济管理学院</option>
                  <option value="人文学院">人文学院</option>
                  <option value="理学院">理学院</option>
                  <option value="其他">其他</option>
                </select>
              </div>
              <div style={styles.inputGroup}>
                <label style={styles.label}>专业 *</label>
                <input
                  type="text"
                  name="major"
                  value={formData.major}
                  onChange={handleChange}
                  placeholder="请输入专业名称"
                  style={styles.input}
                  required
                />
              </div>
            </>
          )}

          <div style={styles.inputGroup}>
            <label style={styles.label}>用户ID {isRegister && '(用于登录)'}</label>
            <input
              type="text"
              name="userId"
              value={formData.userId}
              onChange={handleChange}
              placeholder="请输入用户ID"
              style={styles.input}
              required
            />
          </div>

          <div style={styles.inputGroup}>
            <label style={styles.label}>密码</label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="请输入密码"
              style={styles.input}
              required
            />
          </div>

          {error && (
            <div style={styles.error}>{error}</div>
          )}

          <button type="submit" style={styles.button} disabled={loading}>
            {loading ? (isRegister ? '注册中...' : '登录中...') : (isRegister ? '注册' : '登录')}
          </button>
        </form>

        <div style={styles.switchMode}>
          <button 
            style={styles.switchBtn}
            onClick={() => {
              setIsRegister(!isRegister)
              setError('')
            }}
          >
            {isRegister ? '已有账号？去登录' : '没有账号？去注册'}
          </button>
        </div>
      </div>
    </div>
  )
}

const styles = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'linear-gradient(135deg, #0066CC 0%, #004499 100%)',
    padding: '20px'
  },
  card: {
    background: 'white',
    borderRadius: '16px',
    padding: '32px',
    width: '100%',
    maxWidth: '380px',
    boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
    maxHeight: '90vh',
    overflowY: 'auto'
  },
  header: {
    textAlign: 'center',
    marginBottom: '28px'
  },
  logo: {
    width: '70px',
    height: '70px',
    margin: '0 auto 16px'
  },
  title: {
    fontSize: '22px',
    fontWeight: 'bold',
    color: '#0066CC',
    marginBottom: '4px'
  },
  subtitle: {
    fontSize: '16px',
    color: '#333',
    marginBottom: '4px'
  },
  tag: {
    fontSize: '12px',
    color: '#666'
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px'
  },
  inputGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px'
  },
  label: {
    fontSize: '14px',
    fontWeight: '500',
    color: '#333'
  },
  input: {
    padding: '12px 16px',
    border: '1px solid #ddd',
    borderRadius: '8px',
    fontSize: '15px',
    outline: 'none',
    transition: 'border-color 0.2s'
  },
  button: {
    padding: '14px',
    background: '#0066CC',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer',
    marginTop: '8px'
  },
  error: {
    padding: '10px',
    background: '#fee',
    color: '#c00',
    borderRadius: '6px',
    fontSize: '14px',
    textAlign: 'center'
  },
  switchMode: {
    marginTop: '16px',
    textAlign: 'center'
  },
  switchBtn: {
    background: 'none',
    border: 'none',
    color: '#0066CC',
    fontSize: '14px',
    cursor: 'pointer',
    textDecoration: 'underline'
  },
  footer: {
    marginTop: '20px',
    paddingTop: '16px',
    borderTop: '1px solid #eee',
    textAlign: 'center',
    fontSize: '12px',
    color: '#999'
  }
}

export default Login
