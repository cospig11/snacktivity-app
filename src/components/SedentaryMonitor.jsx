import React, { useState, useEffect, useRef } from 'react'

// 久坐检测组件 - 结合手机运动传感器
function SedentaryMonitor({ onSedentaryAlert }) {
  const [sedentaryTime, setSedentaryTime] = useState(0)
  const [isSedentary, setIsSedentary] = useState(false)
  const [lastActivity, setLastActivity] = useState(Date.now())
  const [showAlert, setShowAlert] = useState(false)
  const [motionSupported, setMotionSupported] = useState(false)
  const [permissionGranted, setPermissionGranted] = useState(false)
  const [motionIntensity, setMotionIntensity] = useState(0)
  const [stepCount, setStepCount] = useState(0)
  
  const motionDataRef = useRef({
    lastX: 0,
    lastY: 0,
    lastZ: 0,
    lastMovementTime: Date.now(),
    stepThreshold: 1.2, // 步数检测阈值 (m/s²)
    movementThreshold: 0.3 // 运动检测阈值
  })

  const SEDENTARY_THRESHOLD = 6 * 60 // 6小时 = 360分钟
  const CHECK_INTERVAL = 30 * 1000 // 每30秒检查一次
  const INACTIVITY_THRESHOLD = 3 * 60 * 1000 // 3分钟无运动视为久坐

  // 请求运动传感器权限 (iOS 13+ 需要)
  const requestMotionPermission = async () => {
    if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
      try {
        const permission = await DeviceMotionEvent.requestPermission()
        if (permission === 'granted') {
          setPermissionGranted(true)
          startMotionDetection()
        }
      } catch (error) {
        console.log('运动传感器权限请求失败:', error)
      }
    } else {
      // 非iOS设备直接开始
      setPermissionGranted(true)
      startMotionDetection()
    }
  }

  // 检测运动强度
  const detectMovement = (acceleration) => {
    if (!acceleration) return false
    
    const { x, y, z } = acceleration
    const { lastX, lastY, lastZ, stepThreshold, movementThreshold } = motionDataRef.current
    
    // 计算加速度变化量
    const deltaX = Math.abs(x - lastX)
    const deltaY = Math.abs(y - lastY)
    const deltaZ = Math.abs(z - lastZ)
    
    // 合加速度
    const totalAcceleration = Math.sqrt(x*x + y*y + z*z)
    const intensity = Math.sqrt(deltaX*deltaX + deltaY*deltaY + deltaZ*deltaZ)
    
    // 更新运动强度显示
    setMotionIntensity(Math.min(intensity * 10, 100))
    
    // 保存当前值
    motionDataRef.current.lastX = x
    motionDataRef.current.lastY = y
    motionDataRef.current.lastZ = z
    
    // 步数检测 (模拟)
    if (intensity > stepThreshold && totalAcceleration > 10) {
      setStepCount(prev => prev + 1)
    }
    
    // 运动检测
    return intensity > movementThreshold
  }

  // 开始运动检测
  const startMotionDetection = () => {
    if (!window.DeviceMotionEvent) {
      setMotionSupported(false)
      return
    }
    
    setMotionSupported(true)
    
    window.addEventListener('devicemotion', (event) => {
      const acceleration = event.accelerationIncludingGravity
      
      if (detectMovement(acceleration)) {
        motionDataRef.current.lastMovementTime = Date.now()
        
        if (isSedentary) {
          setIsSedentary(false)
          setSedentaryTime(0)
        }
        setLastActivity(Date.now())
      }
    })
  }

  useEffect(() => {
    // 从本地存储加载历史数据
    const saved = localStorage.getItem('sedentary_data')
    const savedSteps = localStorage.getItem('step_count')
    if (saved) {
      const data = JSON.parse(saved)
      const today = new Date().toDateString()
      if (data.date === today) {
        setSedentaryTime(data.minutes)
        setLastActivity(data.lastActivity)
      }
    }
    if (savedSteps) {
      const data = JSON.parse(savedSteps)
      if (data.date === new Date().toDateString()) {
        setStepCount(data.count)
      }
    }

    // 请求运动传感器权限
    requestMotionPermission()

    // 同时监听屏幕操作作为辅助
    const activityEvents = ['mousedown', 'keydown', 'touchstart', 'scroll']
    const resetSedentaryTimer = () => {
      motionDataRef.current.lastMovementTime = Date.now()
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
      const timeSinceLastMovement = now - motionDataRef.current.lastMovementTime
      
      if (timeSinceLastMovement >= INACTIVITY_THRESHOLD) {
        setIsSedentary(true)
        setSedentaryTime(prev => {
          const newTime = prev + 0.5 // 每30秒增加0.5分钟
          
          localStorage.setItem('sedentary_data', JSON.stringify({
            date: new Date().toDateString(),
            minutes: newTime,
            lastActivity: now
          }))
          
          localStorage.setItem('step_count', JSON.stringify({
            date: new Date().toDateString(),
            count: stepCount
          }))
          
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
  }, [isSedentary, showAlert, onSedentaryAlert, stepCount])

  const formatTime = (minutes) => {
    const hours = Math.floor(minutes / 60)
    const mins = Math.floor(minutes % 60)
    return `${hours}小时${mins}分钟`
  }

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
          {motionSupported && (
            <span style={styles.sensorBadge}>📱 传感器已启用</span>
          )}
        </div>
        
        {/* 运动强度指示器 */}
        {motionSupported && (
          <div style={styles.motionBar}>
            <div style={styles.motionLabel}>当前运动强度</div>
            <div style={styles.motionTrack}>
              <div 
                style={{
                  ...styles.motionFill,
                  width: `${motionIntensity}%`,
                  background: motionIntensity > 30 ? '#4CAF50' : '#FF9800'
                }}
              />
            </div>
          </div>
        )}
        
        <div style={styles.timeDisplay}>
          <div style={styles.timeValue}>{formatTime(sedentaryTime)}</div>
          <div style={styles.timeLabel}>今日累计久坐时长</div>
        </div>

        {/* 步数显示 */}
        {stepCount > 0 && (
          <div style={styles.stepDisplay}>
            <span style={styles.stepIcon}>👟</span>
            <span style={styles.stepCount}>{stepCount}</span>
            <span style={styles.stepLabel}>步</span>
          </div>
        )}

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

        {/* iOS权限提示 */}
        {!permissionGranted && (
          <button style={styles.permissionBtn} onClick={requestMotionPermission}>
            📱 开启运动传感器权限
          </button>
        )}
      </div>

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
  sensorBadge: {
    fontSize: '11px',
    color: '#4CAF50',
    background: '#e8f5e9',
    padding: '2px 8px',
    borderRadius: '10px',
    marginLeft: 'auto'
  },
  motionBar: {
    marginBottom: '16px'
  },
  motionLabel: {
    fontSize: '12px',
    color: '#666',
    marginBottom: '6px'
  },
  motionTrack: {
    height: '6px',
    background: '#e0e0e0',
    borderRadius: '3px',
    overflow: 'hidden'
  },
  motionFill: {
    height: '100%',
    borderRadius: '3px',
    transition: 'all 0.2s ease'
  },
  timeDisplay: {
    textAlign: 'center',
    marginBottom: '12px'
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
  stepDisplay: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    marginBottom: '16px',
    padding: '8px',
    background: '#f0f8ff',
    borderRadius: '8px'
  },
  stepIcon: {
    fontSize: '18px'
  },
  stepCount: {
    fontSize: '20px',
    fontWeight: 'bold',
    color: '#0066CC'
  },
  stepLabel: {
    fontSize: '13px',
    color: '#666'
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
  permissionBtn: {
    width: '100%',
    marginTop: '12px',
    padding: '12px',
    background: '#0066CC',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    fontSize: '14px',
    cursor: 'pointer'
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
