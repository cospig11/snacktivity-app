import React, { useState, useEffect } from 'react'

// 久坐检测组件
function SedentaryMonitor({ onSedentaryAlert }) {
  const [sedentaryTime, setSedentaryTime] = useState(0) // 单位：分钟
  const [isSedentary, setIsSedentary] = useState(false)
  const [lastActivity, setLastActivity] = useState(Date.now())
  const [showAlert, setShowAlert] = useState(false)

  const SEDENTARY_THRESHOLD = 6 * 60 // 6小时 = 360分钟
  const CHECK_INTERVAL = 60 * 1000 // 每分钟检查一次

  useEffect(() => {
    // 从本地存储加载历史数据
    const saved = localStorage.getItem('sedentary_data')
    if (saved) {
      const data = JSON.parse(saved)
      const today = new Date().toDateString()
      if (data.date === today) {
        setSedentaryTime(data.minutes)
        setLastActivity(data.lastActivity)
      }
    }

    // 监听用户活动
    const activityEvents = ['mousedown', 'keydown', 'touchstart', 'scroll']
    
    const resetSedentaryTimer = () => {
      if (isSedentary) {
        setIsSedentary(false)
        setSedentaryTime(0)
      }
      setLastActivity(Date.now())
    }

    activityEvents.forEach(event => {
      window.addEventListener(event, resetSedentaryTimer)
    })

    // 定时检查久坐状态
    const interval = setInterval(() => {
      const now = Date.now()
      const inactiveTime = (now - lastActivity) / 1000 / 60 // 转换为分钟
      
      if (inactiveTime >= 5) { // 5分钟无活动视为久坐
        setIsSedentary(true)
        setSedentaryTime(prev => {
          const newTime = prev + 1
          
          // 保存到本地存储
          localStorage.setItem('sedentary_data', JSON.stringify({
            date: new Date().toDateString(),
            minutes: newTime,
            lastActivity: lastActivity
          }))
          
          // 达到6小时触发提醒
          if (newTime >= SEDENTARY_THRESHOLD && !showAlert) {
            setShowAlert(true)
            onSedentaryAlert?.(newTime)
          }
          
          return newTime
        })
      }
    }, CHECK_INTERVAL)

    return () => {
      activityEvents.forEach(event => {
        window.removeEventListener(event, resetSedentaryTimer)
      })
      clearInterval(interval)
    }
  }, [lastActivity, isSedentary, showAlert, onSedentaryAlert])

  // 格式化时间显示
  const formatTime = (minutes) => {
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    return `${hours}小时${mins}分钟`
  }

  // 获取进度条颜色
  const getProgressColor = () => {
    const ratio = sedentaryTime / SEDENTARY_THRESHOLD
    if (ratio < 0.5) return '#4CAF50'
    if (ratio < 0.8) return '#FF9800'
    return '#F44336'
  }

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.header}>
          <span style={styles.icon}>🪑</span>
          <span style={styles.title}>久坐监测</span>
        </div>
        
        <div style={styles.timeDisplay}>
          <div style={styles.timeValue}>{formatTime(sedentaryTime)}</div>
          <div style={styles.timeLabel}>今日累计久坐时长</div>
        </div>

        <div style={styles.progressContainer}>
          <div style={styles.progressBar}>
            <div 
              style={{
                ...styles.progressFill,
                width: `${Math.min((sedentaryTime / SEDENTARY_THRESHOLD) * 100, 100)}%`,
                background: getProgressColor()
              }}
            />
          </div>
          <div style={styles.progressLabels}>
            <span>0h</span>
            <span style={styles.thresholdLabel}>6h 阈值</span>
          </div>
        </div>

        {sedentaryTime >= SEDENTARY_THRESHOLD && (
          <div style={styles.alert}>
            <div style={styles.alertIcon}>⚠️</div>
            <div style={styles.alertText}>
              <div style={styles.alertTitle}>久坐时间超标！</div>
              <div style={styles.alertDesc}>您已达到实验要求的久坐标准（≥6小时）</div>
            </div>
          </div>
        )}

        <div style={styles.status}>
          <div style={{
            ...styles.statusDot,
            background: isSedentary ? '#F44336' : '#4CAF50'
          }} />
          <span>{isSedentary ? '久坐状态 - 请起身活动' : '活跃状态'}</span>
        </div>
      </div>

      {/* 久坐提醒弹窗 */}
      {showAlert && (
        <div style={styles.modalOverlay}>
          <div style={styles.modal}>
            <div style={styles.modalIcon}>🚨</div>
            <h3 style={styles.modalTitle}>久坐提醒</h3>
            <p style={styles.modalText}>
              您今日已连续久坐超过6小时，符合实验入选标准。
              请注意适当活动，保护身体健康！
            </p>
            <button 
              style={styles.modalBtn}
              onClick={() => setShowAlert(false)}
            >
              我知道了
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

const styles = {
  container: {
    marginBottom: '16px'
  },
  card: {
    background: 'white',
    borderRadius: '16px',
    padding: '20px',
    boxShadow: '0 2px 12px rgba(0,0,0,0.06)'
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '16px'
  },
  icon: {
    fontSize: '24px'
  },
  title: {
    fontSize: '16px',
    fontWeight: '600',
    color: '#333'
  },
  timeDisplay: {
    textAlign: 'center',
    marginBottom: '16px'
  },
  timeValue: {
    fontSize: '36px',
    fontWeight: 'bold',
    color: '#0066CC'
  },
  timeLabel: {
    fontSize: '13px',
    color: '#666',
    marginTop: '4px'
  },
  progressContainer: {
    marginBottom: '16px'
  },
  progressBar: {
    height: '12px',
    background: '#e0e0e0',
    borderRadius: '6px',
    overflow: 'hidden',
    marginBottom: '8px'
  },
  progressFill: {
    height: '100%',
    borderRadius: '6px',
    transition: 'all 0.3s ease'
  },
  progressLabels: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '12px',
    color: '#888'
  },
  thresholdLabel: {
    color: '#F44336',
    fontWeight: '500'
  },
  alert: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '16px',
    background: '#ffebee',
    borderRadius: '12px',
    marginBottom: '12px'
  },
  alertIcon: {
    fontSize: '28px'
  },
  alertText: {
    flex: 1
  },
  alertTitle: {
    fontSize: '15px',
    fontWeight: '600',
    color: '#c62828',
    marginBottom: '4px'
  },
  alertDesc: {
    fontSize: '13px',
    color: '#666'
  },
  status: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    padding: '10px',
    background: '#f5f5f5',
    borderRadius: '8px',
    fontSize: '14px',
    color: '#666'
  },
  statusDot: {
    width: '10px',
    height: '10px',
    borderRadius: '50%'
  },
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0,0,0,0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '20px',
    zIndex: 1000
  },
  modal: {
    background: 'white',
    borderRadius: '20px',
    padding: '32px',
    textAlign: 'center',
    maxWidth: '320px',
    width: '100%'
  },
  modalIcon: {
    fontSize: '56px',
    marginBottom: '16px'
  },
  modalTitle: {
    fontSize: '20px',
    fontWeight: 'bold',
    color: '#333',
    marginBottom: '12px'
  },
  modalText: {
    fontSize: '14px',
    color: '#666',
    lineHeight: '1.6',
    marginBottom: '24px'
  },
  modalBtn: {
    padding: '14px 32px',
    background: '#0066CC',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer'
  }
}

export default SedentaryMonitor
