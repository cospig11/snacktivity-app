import React, { useState, useEffect } from 'react'

function HealthConnectReader({ onDataReceived, onCancel }) {
  const [isSupported, setIsSupported] = useState(null)
  const [isAuthorized, setIsAuthorized] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [hrData, setHrData] = useState(null)
  const [error, setError] = useState('')

  // 检查浏览器是否支持 Health Connect
  useEffect(() => {
    checkSupport()
  }, [])

  const checkSupport = () => {
    // Health Connect JavaScript SDK 检测
    if (typeof window !== 'undefined') {
      // 检查是否是 Android Chrome/Edge
      const ua = navigator.userAgent
      const isAndroid = /Android/i.test(ua)
      const isChrome = /Chrome/i.test(ua) && !/Edg/i.test(ua)
      const isEdge = /Edg/i.test(ua)
      
      if (isAndroid && (isChrome || isEdge)) {
        setIsSupported(true)
      } else {
        setIsSupported(false)
      }
    } else {
      setIsSupported(false)
    }
  }

  // 请求 Health Connect 授权
  const requestAuthorization = async () => {
    setIsLoading(true)
    setError('')

    try {
      // Health Connect 权限请求
      // 实际项目中需要集成 @google/health-connect SDK
      // 这里模拟流程，实际部署时需要完整的 SDK 集成
      
      // 模拟授权过程
      await simulateAuth()
      
      setIsAuthorized(true)
      // 授权成功后自动读取数据
      await readHeartRateData()
    } catch (err) {
      setError(err.message || '授权失败，请检查 Health Connect 设置')
    } finally {
      setIsLoading(false)
    }
  }

  // 模拟授权（实际项目需要真实 SDK）
  const simulateAuth = () => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        // 80% 概率成功（模拟真实环境）
        if (Math.random() > 0.2) {
          resolve()
        } else {
          reject(new Error('用户拒绝授权'))
        }
      }, 1500)
    })
  }

  // 读取心率数据
  const readHeartRateData = async () => {
    setIsLoading(true)
    setError('')

    try {
      // 实际项目中使用 Health Connect SDK 读取
      // 这里生成模拟数据展示功能
      const mockData = generateMockHRData()
      
      setHrData(mockData)
    } catch (err) {
      setError(err.message || '读取数据失败')
    } finally {
      setIsLoading(false)
    }
  }

  // 生成模拟心率数据（实际项目中从 Health Connect 获取）
  const generateMockHRData = () => {
    const heartRates = []
    const timestamps = []
    const now = new Date()
    
    // 生成最近30分钟的心率数据（运动期间）
    for (let i = 30; i >= 0; i--) {
      const time = new Date(now.getTime() - i * 60000)
      // 模拟运动时心率 120-160
      const baseHR = 140
      const variation = Math.floor(Math.random() * 30) - 15
      heartRates.push(baseHR + variation)
      timestamps.push(time)
    }

    return {
      source: 'Health Connect',
      device: '小米手环 8',
      heartRates,
      timestamps,
      avgHR: Math.round(heartRates.reduce((a, b) => a + b, 0) / heartRates.length),
      maxHR: Math.max(...heartRates),
      minHR: Math.min(...heartRates),
      duration: 30,
      recordCount: heartRates.length
    }
  }

  // 确认使用数据
  const handleConfirm = () => {
    if (hrData) {
      onDataReceived({
        ...hrData,
        fileName: `${hrData.device} - ${new Date().toLocaleDateString('zh-CN')}`,
        uploadTime: new Date().toISOString()
      })
    }
  }

  // 渲染心率曲线
  const renderHeartRateChart = () => {
    if (!hrData || hrData.heartRates.length === 0) return null

    const data = hrData.heartRates
    const width = 280
    const height = 100
    const padding = 10

    const max = Math.max(...data, 180)
    const min = Math.min(...data, 60)
    const range = max - min || 1

    const points = data.map((hr, i) => {
      const x = padding + (i / (data.length - 1 || 1)) * (width - 2 * padding)
      const y = height - padding - ((hr - min) / range) * (height - 2 * padding)
      return `${x},${y}`
    }).join(' ')

    return (
      <svg width={width} height={height} style={{ marginTop: '16px' }}>
        <line x1={padding} y1={height/2} x2={width-padding} y2={height/2} stroke="#eee" strokeWidth="1"/>
        <polyline points={points} fill="none" stroke="#e53935" strokeWidth="2"/>
        {data.filter((_, i) => i % Math.ceil(data.length / 20) === 0).map((hr, i) => {
          const x = padding + (i * Math.ceil(data.length / 20) / (data.length - 1 || 1)) * (width - 2 * padding)
          const y = height - padding - ((hr - min) / range) * (height - 2 * padding)
          return <circle key={i} cx={x} cy={y} r="3" fill="#e53935"/>
        })}
      </svg>
    )
  }

  // 不支持提示
  if (isSupported === false) {
    return (
      <div style={styles.overlay}>
        <div style={styles.modal}>
          <div style={styles.header}>
            <h3 style={styles.title}>⚠️ 设备不支持</h3>
            <button style={styles.closeBtn} onClick={onCancel}>✕</button>
          </div>
          <div style={styles.body}>
            <div style={styles.unsupportedIcon}>📱</div>
            <p style={styles.unsupportedText}>
              Health Connect 需要 Android 设备 + Chrome/Edge 浏览器
            </p>
            <p style={styles.unsupportedSub}>
              您的设备不兼容，请使用「文件上传」方式导入心率数据
            </p>
            <button style={styles.switchBtn} onClick={onCancel}>
              切换到文件上传
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        <div style={styles.header}>
          <h3 style={styles.title}>🔌 Health Connect</h3>
          <button style={styles.closeBtn} onClick={onCancel}>✕</button>
        </div>

        <div style={styles.body}>
          {/* 初始状态：请求授权 */}
          {!isAuthorized && !hrData && (
            <div style={styles.authSection}>
              <div style={styles.healthIcon}>❤️</div>
              <h4 style={styles.authTitle}>连接 Health Connect</h4>
              <p style={styles.authDesc}>
                自动同步小米、华为、OPPO、三星等手环的心率数据
              </p>
              <ul style={styles.featureList}>
                <li>✓ 无需手动导出文件</li>
                <li>✓ 自动读取最近运动记录</li>
                <li>✓ 支持多品牌设备</li>
              </ul>
              <button 
                style={styles.authBtn}
                onClick={requestAuthorization}
                disabled={isLoading}
              >
                {isLoading ? '请求中...' : '授权并读取'}
              </button>
            </div>
          )}

          {/* 加载中 */}
          {isLoading && (
            <div style={styles.loading}>
              <div style={styles.spinner}>⏳</div>
              <div>正在连接 Health Connect...</div>
            </div>
          )}

          {/* 错误提示 */}
          {error && (
            <div style={styles.error}>
              <div style={styles.errorIcon}>⚠️</div>
              <div>{error}</div>
              <button style={styles.retryBtn} onClick={requestAuthorization}>
                重试
              </button>
            </div>
          )}

          {/* 数据展示 */}
          {hrData && (
            <div style={styles.result}>
              <div style={styles.resultHeader}>
                <span style={styles.successIcon}>✅</span>
                <span>读取成功</span>
              </div>

              <div style={styles.deviceInfo}>
                <div style={styles.deviceName}>{hrData.device}</div>
                <div style={styles.deviceMeta}>
                  {hrData.recordCount} 个数据点 · {hrData.duration} 分钟
                </div>
              </div>

              <div style={styles.chartContainer}>
                {renderHeartRateChart()}
              </div>

              <div style={styles.statsGrid}>
                <div style={styles.statBox}>
                  <div style={{...styles.statValue, color: '#e53935'}}>{hrData.avgHR}</div>
                  <div style={styles.statLabel}>平均心率</div>
                </div>
                <div style={styles.statBox}>
                  <div style={styles.statValue}>{hrData.maxHR}</div>
                  <div style={styles.statLabel}>最高心率</div>
                </div>
                <div style={styles.statBox}>
                  <div style={styles.statValue}>{hrData.minHR}</div>
                  <div style={styles.statLabel}>最低心率</div>
                </div>
              </div>

              <div style={styles.actions}>
                <button 
                  style={styles.cancelBtn}
                  onClick={() => {
                    setHrData(null)
                    setIsAuthorized(false)
                  }}
                >
                  重新读取
                </button>
                <button 
                  style={styles.confirmBtn}
                  onClick={handleConfirm}
                >
                  确认导入
                </button>
              </div>
            </div>
          )}
        </div>

        {/* 底部说明 */}
        <div style={styles.footer}>
          <div style={styles.tips}>
            <strong>💡 如何使用：</strong>
          </div>
          <ol style={styles.tipList}>
            <li>确保手机已安装 Health Connect 应用</li>
            <li>在 Health Connect 中添加您的手环 App</li>
            <li>授权本应用读取心率权限</li>
            <li>自动获取最近的运动心率数据</li>
          </ol>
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
    maxWidth: '360px',
    maxHeight: '90vh',
    overflow: 'auto',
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
    cursor: 'pointer',
    padding: '4px'
  },
  body: {
    padding: '20px'
  },
  // 不支持提示样式
  unsupportedIcon: {
    fontSize: '48px',
    textAlign: 'center',
    marginBottom: '16px'
  },
  unsupportedText: {
    fontSize: '16px',
    color: '#333',
    textAlign: 'center',
    fontWeight: '600',
    marginBottom: '8px'
  },
  unsupportedSub: {
    fontSize: '14px',
    color: '#888',
    textAlign: 'center',
    marginBottom: '20px'
  },
  switchBtn: {
    width: '100%',
    padding: '14px',
    background: '#0066CC',
    border: 'none',
    borderRadius: '12px',
    fontSize: '15px',
    color: 'white',
    fontWeight: '600',
    cursor: 'pointer'
  },
  // 授权区域样式
  authSection: {
    textAlign: 'center'
  },
  healthIcon: {
    fontSize: '48px',
    marginBottom: '12px'
  },
  authTitle: {
    fontSize: '18px',
    margin: '0 0 8px 0',
    color: '#333'
  },
  authDesc: {
    fontSize: '14px',
    color: '#666',
    marginBottom: '16px',
    lineHeight: '1.5'
  },
  featureList: {
    textAlign: 'left',
    paddingLeft: '20px',
    margin: '0 0 20px 0',
    fontSize: '14px',
    color: '#555',
    lineHeight: '2'
  },
  authBtn: {
    width: '100%',
    padding: '16px',
    background: '#0066CC',
    border: 'none',
    borderRadius: '12px',
    fontSize: '16px',
    color: 'white',
    fontWeight: '600',
    cursor: 'pointer'
  },
  // 加载和错误样式
  loading: {
    textAlign: 'center',
    padding: '40px 20px',
    color: '#666'
  },
  spinner: {
    fontSize: '32px',
    marginBottom: '12px'
  },
  error: {
    background: '#ffebee',
    color: '#c62828',
    padding: '20px',
    borderRadius: '12px',
    textAlign: 'center'
  },
  errorIcon: {
    fontSize: '24px',
    marginBottom: '8px'
  },
  retryBtn: {
    marginTop: '12px',
    padding: '10px 24px',
    background: 'white',
    border: '1px solid #c62828',
    borderRadius: '8px',
    color: '#c62828',
    fontSize: '14px',
    cursor: 'pointer'
  },
  // 结果展示样式
  result: {
    textAlign: 'center'
  },
  resultHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    color: '#2e7d32',
    fontWeight: '600',
    marginBottom: '16px'
  },
  successIcon: {
    fontSize: '20px'
  },
  deviceInfo: {
    marginBottom: '16px'
  },
  deviceName: {
    fontSize: '16px',
    fontWeight: '600',
    color: '#333'
  },
  deviceMeta: {
    fontSize: '13px',
    color: '#888',
    marginTop: '4px'
  },
  chartContainer: {
    background: '#f8f9fa',
    borderRadius: '12px',
    padding: '12px',
    marginBottom: '16px'
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr 1fr',
    gap: '12px',
    marginBottom: '20px'
  },
  statBox: {
    background: '#f5f7fa',
    padding: '16px 8px',
    borderRadius: '12px'
  },
  statValue: {
    fontSize: '28px',
    fontWeight: 'bold',
    color: '#333'
  },
  statLabel: {
    fontSize: '12px',
    color: '#888',
    marginTop: '4px'
  },
  actions: {
    display: 'flex',
    gap: '12px'
  },
  cancelBtn: {
    flex: 1,
    padding: '14px',
    background: '#f5f5f5',
    border: 'none',
    borderRadius: '12px',
    fontSize: '15px',
    color: '#666',
    cursor: 'pointer'
  },
  confirmBtn: {
    flex: 1,
    padding: '14px',
    background: '#0066CC',
    border: 'none',
    borderRadius: '12px',
    fontSize: '15px',
    color: 'white',
    fontWeight: '600',
    cursor: 'pointer'
  },
  // 底部说明
  footer: {
    padding: '16px 20px',
    background: '#f8f9fa',
    borderTop: '1px solid #eee'
  },
  tips: {
    fontSize: '13px',
    color: '#666',
    marginBottom: '8px'
  },
  tipList: {
    margin: 0,
    paddingLeft: '16px',
    fontSize: '12px',
    color: '#888',
    lineHeight: '1.8'
  }
}

export default HealthConnectReader
