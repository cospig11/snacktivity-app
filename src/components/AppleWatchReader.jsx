import React, { useState, useEffect } from 'react'

// 苹果手表 HealthKit 数据读取组件
function AppleWatchReader({ onDataReceived, onCancel }) {
  const [isAuthorized, setIsAuthorized] = useState(false)
  const [loading, setLoading] = useState(false)
  const [hrData, setHrData] = useState({
    avgHR: 0,
    maxHR: 0,
    minHR: 0,
    restingHR: 0,
    date: new Date().toISOString().split('T')[0]
  })
  const [manualMode, setManualMode] = useState(false)

  // 检查 HealthKit 授权状态
  useEffect(() => {
    // 在实际 iOS App 中，这里会调用 HealthKit API
    // 在 Web App 中，我们提供手动输入界面
    const checkAuth = async () => {
      // 模拟授权检查
      const authorized = localStorage.getItem('healthkit_authorized')
      setIsAuthorized(authorized === 'true')
    }
    checkAuth()
  }, [])

  const requestAuthorization = () => {
    // 在实际 iOS 应用中，这里会调用 HealthKit 授权请求
    // HKHealthStore.requestAuthorization()
    
    // 模拟授权成功
    localStorage.setItem('healthkit_authorized', 'true')
    setIsAuthorized(true)
    alert('请在 iOS 设备上完成 HealthKit 授权')
  }

  const readHeartRateData = async () => {
    setLoading(true)
    
    // 模拟从 HealthKit 读取数据
    // 实际代码：
    // const query = new HKAnchoredObjectQuery(...)
    // const heartRateSamples = await healthStore.execute(query)
    
    setTimeout(() => {
      // 模拟数据
      const mockData = {
        avgHR: 72 + Math.floor(Math.random() * 20),
        maxHR: 120 + Math.floor(Math.random() * 40),
        minHR: 55 + Math.floor(Math.random() * 15),
        restingHR: 60 + Math.floor(Math.random() * 10),
        date: new Date().toISOString().split('T')[0],
        source: 'Apple Watch'
      }
      
      setHrData(mockData)
      setLoading(false)
    }, 1500)
  }

  const handleManualSubmit = () => {
    if (hrData.avgHR <= 0 || hrData.maxHR <= 0) {
      alert('请输入有效的心率数据')
      return
    }
    
    onDataReceived({
      ...hrData,
      source: manualMode ? '手动输入' : 'Apple Watch'
    })
  }

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        <div style={styles.header}>
          <h3 style={styles.title}>🍎 Apple Watch 心率数据</h3>
          <button style={styles.closeBtn} onClick={onCancel}>✕</button>
        </div>

        {!manualMode ? (
          <div style={styles.content}>
            <div style={styles.watchIcon}>⌚️</div>
            
            {!isAuthorized ? (
              <>
                <p style={styles.desc}>
                  需要授权访问 Apple Health 数据才能自动同步心率信息
                </p>
                <button style={styles.authBtn} onClick={requestAuthorization}>
                  授权 HealthKit 访问
                </button>
              </>
            ) : (
              <>
                <p style={styles.desc}>
                  已授权访问 Apple Health，点击下方按钮读取今日心率数据
                </p>
                <button 
                  style={styles.readBtn} 
                  onClick={readHeartRateData}
                  disabled={loading}
                >
                  {loading ? '读取中...' : '读取心率数据'}
                </button>
              </>
            )}

            <div style={styles.divider}>
              <span>或</span>
            </div>

            <button 
              style={styles.manualBtn}
              onClick={() => setManualMode(true)}
            >
              手动输入心率数据
            </button>
          </div>
        ) : (
          <div style={styles.manualForm}>
            <div style={styles.inputGroup}>
              <label style={styles.label}>平均心率 (bpm) *</label>
              <input
                type="number"
                value={hrData.avgHR || ''}
                onChange={(e) => setHrData({...hrData, avgHR: parseInt(e.target.value) || 0})}
                placeholder="如: 72"
                style={styles.input}
              />
            </div>

            <div style={styles.inputGroup}>
              <label style={styles.label}>最高心率 (bpm) *</label>
              <input
                type="number"
                value={hrData.maxHR || ''}
                onChange={(e) => setHrData({...hrData, maxHR: parseInt(e.target.value) || 0})}
                placeholder="如: 120"
                style={styles.input}
              />
            </div>

            <div style={styles.inputGroup}>
              <label style={styles.label}>静息心率 (bpm)</label>
              <input
                type="number"
                value={hrData.restingHR || ''}
                onChange={(e) => setHrData({...hrData, restingHR: parseInt(e.target.value) || 0})}
                placeholder="如: 65"
                style={styles.input}
              />
            </div>

            <div style={styles.inputGroup}>
              <label style={styles.label}>日期</label>
              <input
                type="date"
                value={hrData.date}
                onChange={(e) => setHrData({...hrData, date: e.target.value})}
                style={styles.input}
              />
            </div>

            <div style={styles.btnGroup}>
              <button 
                style={styles.backBtn}
                onClick={() => setManualMode(false)}
              >
                返回
              </button>
              <button 
                style={styles.submitBtn}
                onClick={handleManualSubmit}
              >
                提交数据
              </button>
            </div>
          </div>
        )}

        <div style={styles.note}>
          <p>💡 提示：在 iOS 设备上使用 Safari 浏览器可调用 HealthKit</p>
        </div>
      </div>
    </div>
  )
}

const styles = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0,0,0,0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '16px',
    zIndex: 1000
  },
  modal: {
    background: 'white',
    borderRadius: '20px',
    width: '100%',
    maxWidth: '380px',
    boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '20px',
    borderBottom: '1px solid #eee'
  },
  title: {
    margin: 0,
    fontSize: '18px',
    color: '#333'
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    fontSize: '20px',
    color: '#999',
    cursor: 'pointer'
  },
  content: {
    padding: '24px',
    textAlign: 'center'
  },
  watchIcon: {
    fontSize: '48px',
    marginBottom: '16px'
  },
  desc: {
    fontSize: '14px',
    color: '#666',
    lineHeight: '1.6',
    marginBottom: '20px'
  },
  authBtn: {
    width: '100%',
    padding: '14px',
    background: '#FF2D55',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer',
    marginBottom: '12px'
  },
  readBtn: {
    width: '100%',
    padding: '14px',
    background: '#34C759',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer',
    marginBottom: '12px'
  },
  divider: {
    margin: '16px 0',
    position: 'relative',
    '&::before': {
      content: '""',
      position: 'absolute',
      top: '50%',
      left: 0,
      right: 0,
      height: '1px',
      background: '#eee'
    },
    span: {
      position: 'relative',
      background: 'white',
      padding: '0 12px',
      color: '#999',
      fontSize: '13px'
    }
  },
  manualBtn: {
    width: '100%',
    padding: '14px',
    background: 'white',
    color: '#0066CC',
    border: '2px solid #0066CC',
    borderRadius: '12px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer'
  },
  manualForm: {
    padding: '20px'
  },
  inputGroup: {
    marginBottom: '16px'
  },
  label: {
    display: 'block',
    fontSize: '14px',
    fontWeight: '500',
    color: '#333',
    marginBottom: '6px'
  },
  input: {
    width: '100%',
    padding: '12px',
    border: '1px solid #ddd',
    borderRadius: '8px',
    fontSize: '15px',
    boxSizing: 'border-box'
  },
  btnGroup: {
    display: 'flex',
    gap: '12px',
    marginTop: '20px'
  },
  backBtn: {
    flex: 1,
    padding: '14px',
    background: '#f5f5f5',
    color: '#666',
    border: 'none',
    borderRadius: '12px',
    fontSize: '16px',
    cursor: 'pointer'
  },
  submitBtn: {
    flex: 1,
    padding: '14px',
    background: '#0066CC',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer'
  },
  note: {
    padding: '16px 20px',
    background: '#f8f9fa',
    borderRadius: '0 0 20px 20px',
    fontSize: '12px',
    color: '#888',
    textAlign: 'center'
  }
}

export default AppleWatchReader
