import React, { useState, useEffect } from 'react'
import StairDetector from './StairDetector'
import History from './History'
import HeartRateUploader from './HeartRateUploader'
import HealthConnectReader from './HealthConnectReader'
import SedentaryMonitor from './SedentaryMonitor'
import AppleWatchReader from './AppleWatchReader'

function Dashboard({ user, onLogout }) {
  const [records, setRecords] = useState([])
  const [showDetector, setShowDetector] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const [showHRUploader, setShowHRUploader] = useState(false)
  const [showHRMenu, setShowHRMenu] = useState(false)
  const [showHealthConnect, setShowHealthConnect] = useState(false)
  const [showAppleWatch, setShowAppleWatch] = useState(false)
  const [todayCount, setTodayCount] = useState(0)
  const [weekCount, setWeekCount] = useState(0)
  const [showSedentaryAlert, setShowSedentaryAlert] = useState(false)

  // 加载历史记录
  useEffect(() => {
    const saved = localStorage.getItem(`records_${user.id}`)
    if (saved) {
      const allRecords = JSON.parse(saved)
      setRecords(allRecords)
      updateStats(allRecords)
    }
  }, [user.id])

  const updateStats = (allRecords) => {
    const today = new Date().toDateString()
    const todayRecords = allRecords.filter(r => 
      new Date(r.timestamp).toDateString() === today
    )
    setTodayCount(todayRecords.length)
    
    const weekAgo = new Date()
    weekAgo.setDate(weekAgo.getDate() - 7)
    const weekRecords = allRecords.filter(r => 
      new Date(r.timestamp) >= weekAgo
    )
    setWeekCount(weekRecords.length)
  }

  const handleDetectionComplete = (detectionResult) => {
    const newRecord = {
      id: Date.now(),
      timestamp: new Date().toISOString(),
      type: user.group === 'fragmented' ? '碎片化运动' : '持续运动',
      duration: detectionResult.duration,
      verified: detectionResult.verified,
      score: detectionResult.score,
      heartRate: detectionResult.heartRate,
      group: user.group
    }
    
    const updated = [...records, newRecord]
    setRecords(updated)
    localStorage.setItem(`records_${user.id}`, JSON.stringify(updated))
    updateStats(updated)
    setShowDetector(false)
  }

  // 处理心率文件上传完成
  const handleHRUploadComplete = (hrData) => {
    const newRecord = {
      id: Date.now(),
      timestamp: new Date().toISOString(),
      type: '心率数据导入',
      duration: hrData.duration * 60,
      verified: true,
      score: 100,
      heartRate: hrData.avgHR,
      heartRateData: hrData,
      group: user.group,
      source: hrData.source || hrData.fileName || '手动输入'
    }
    
    const updated = [...records, newRecord]
    setRecords(updated)
    localStorage.setItem(`records_${user.id}`, JSON.stringify(updated))
    updateStats(updated)
    setShowHRUploader(false)
    setShowAppleWatch(false)
    
    alert(`心率数据上传成功！\n平均心率: ${hrData.avgHR} bpm\n最高心率: ${hrData.maxHR} bpm`)
  }

  // 久坐提醒回调
  const handleSedentaryAlert = (minutes) => {
    setShowSedentaryAlert(true)
  }

  // 训练计划显示
  const getTrainingPlan = () => {
    if (user.group === 'fragmented') {
      return {
        name: '碎片化运动组',
        subtitle: '一天三次爬楼运动',
        targetPerDay: 3,
        targetDesc: '今日目标：3次 × 30秒 × 6层楼（126阶）',
        intervalDesc: '每次间隔1-4小时',
        progress: `${todayCount}/3`,
        color: '#4CAF50'
      }
    }
    return {
      name: '持续运动组',
      subtitle: '中强度持续运动',
      targetPerDay: 1,
      targetDesc: '今日目标：1次 × 30分钟运动',
      progress: `${todayCount}/1`,
      color: '#FF9800'
    }
  }

  const plan = getTrainingPlan()

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.logo}>
          <img src="/logo.svg" alt="大连理工大学" style={styles.logoImg} />
          <div>
            <div style={styles.logoTitle}>大连理工大学</div>
            <div style={styles.logoSub}>碎片化运动干预研究</div>
          </div>
        </div>
        <button style={styles.logoutBtn} onClick={onLogout}>退出</button>
      </div>

      {/* 久坐监测 */}
      <SedentaryMonitor onSedentaryAlert={handleSedentaryAlert} />

      {/* 今日进度卡片 */}
      <div style={styles.progressCard}>
        <div style={{...styles.planBadge, background: plan.color + '20', color: plan.color}}>
          {plan.name} · {plan.subtitle}
        </div>
        
        <div style={styles.date}>
          {new Date().toLocaleDateString('zh-CN', {month:'long', day:'numeric'})} 
          {' '}星期{['日','一','二','三','四','五','六'][new Date().getDay()]}
        </div>          
        
        <div style={styles.mainStat}>
          <div style={styles.statNumber}>{plan.progress}</div>
          <div style={styles.statLabel}>{plan.targetDesc}</div>
        </div>

        <div style={styles.progressBar}>
          <div 
            style={{
              ...styles.progressFill,
              width: `${Math.min((todayCount / plan.targetPerDay) * 100, 100)}%`,
              background: plan.color
            }} 
          />
        </div>
      </div>

      {/* 统计卡片 */}
      <div style={styles.statsGrid}>
        <div style={styles.statCard}>
          <div style={styles.statCardIcon}>🔥</div>
          <div style={styles.statCardValue}>{weekCount}</div>
          <div style={styles.statCardLabel}>本周完成</div>
        </div>
        <div style={styles.statCard}>
          <div style={styles.statCardIcon}>❤️</div>
          <div style={styles.statCardValue}>{records.filter(r => r.heartRate).length}</div>
          <div style={styles.statCardLabel}>心率记录</div>
        </div>
      </div>

      {/* 打卡按钮 */}
      <div style={styles.actionSection}>
        <button 
          style={{
            ...styles.checkInBtn,
            opacity: todayCount >= plan.targetPerDay ? 0.6 : 1,
            cursor: todayCount >= plan.targetPerDay ? 'default' : 'pointer'
          }}
          onClick={() => todayCount < plan.targetPerDay && setShowDetector(true)}
          disabled={todayCount >= plan.targetPerDay}
        >
          <div style={styles.btnIcon}>{todayCount >= plan.targetPerDay ? '✅' : '🏃'}</div>
          <div style={styles.btnText}>
            {todayCount >= plan.targetPerDay ? '今日已完成' : '开始运动打卡'}
          </div>
          <div style={styles.btnSub}>
            {user.group === 'fragmented' ? '30秒 × 6层楼爬升' : '30分钟持续运动'}
          </div>
        </button>
      </div>

      {/* 快捷操作 */}
      <div style={styles.quickActions}>
        <button style={styles.quickBtn} onClick={() => setShowHistory(true)}>
          <span style={styles.quickIcon}>📋</span>
          <span>历史记录</span>
        </button>
        <button style={styles.quickBtn} onClick={() => setShowHRMenu(true)}>
          <span style={styles.quickIcon}>❤️</span>
          <span>心率上传</span>
        </button>
      </div>

      {/* 研究信息 */}
      <div style={styles.infoCard}>
        <div style={styles.infoHeader}>
          <span>📋 研究信息</span>
        </div>
        <div style={styles.infoBody}>
          <p><strong>大连理工大学 碎片化运动干预研究</strong></p>
          <p style={styles.infoText}>
            本研究旨在比较碎片化运动与中强度持续运动对久坐人群健康的影响效果。
            您的数据将严格保密，仅用于学术研究。
          </p>
          <div style={styles.userInfo}>
            <div>👤 {user.name} | {user.studentId}</div>
            <div>🎓 {user.college} | {user.major}</div>
          </div>
        </div>
      </div>

      {/* Modals */}
      {showDetector && (
        <StairDetector 
          onComplete={handleDetectionComplete}
          onCancel={() => setShowDetector(false)}
          group={user.group}
        />
      )}

      {/* 心率上传菜单 */}
      {showHRMenu && (
        <div style={styles.hrMenuOverlay}>
          <div style={styles.hrMenuModal}>
            <div style={styles.hrMenuHeader}>
              <h3 style={styles.hrMenuTitle}>❤️ 选择心率数据来源</h3>
              <button style={styles.hrMenuClose} onClick={() => setShowHRMenu(false)}>✕</button>
            </div>
            <div style={styles.hrMenuBody}>
              <button 
                style={styles.hrMenuOption}
                onClick={() => {
                  setShowHRMenu(false)
                  setShowAppleWatch(true)
                }}
              >
                <div style={styles.hrOptionIcon}>🍎</div>
                <div style={styles.hrOptionContent}>
                  <div style={styles.hrOptionTitle}>Apple Watch</div>
                  <div style={styles.hrOptionDesc}>HealthKit 自动同步</div>
                </div>
                <div style={styles.hrOptionArrow}>→</div>
              </button>

              <button 
                style={styles.hrMenuOption}
                onClick={() => {
                  setShowHRMenu(false)
                  setShowHealthConnect(true)
                }}
              >
                <div style={styles.hrOptionIcon}>🔌</div>
                <div style={styles.hrOptionContent}>
                  <div style={styles.hrOptionTitle}>Health Connect</div>
                  <div style={styles.hrOptionDesc}>小米、华为、OPPO等手环</div>
                </div>
                <div style={styles.hrOptionArrow}>→</div>
              </button>
              
              <button 
                style={styles.hrMenuOption}
                onClick={() => {
                  setShowHRMenu(false)
                  setShowHRUploader(true)
                }}
              >
                <div style={styles.hrOptionIcon}>📁</div>
                <div style={styles.hrOptionContent}>
                  <div style={styles.hrOptionTitle}>文件导入</div>
                  <div style={styles.hrOptionDesc}>上传 GPX/TCX/CSV 文件</div>
                </div>
                <div style={styles.hrOptionArrow}>→</div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Apple Watch 读取器 */}
      {showAppleWatch && (
        <AppleWatchReader
          onDataReceived={handleHRUploadComplete}
          onCancel={() => setShowAppleWatch(false)}
        />
      )}

      {/* Health Connect 读取器 */}
      {showHealthConnect && (
        <HealthConnectReader
          onDataReceived={handleHRUploadComplete}
          onCancel={() => setShowHealthConnect(false)}
        />
      )}
      
      {showHRUploader && (
        <HeartRateUploader
          onUploadComplete={handleHRUploadComplete}
          onCancel={() => setShowHRUploader(false)}
        />
      )}
      
      {showHistory && (
        <History 
          records={records}
          onClose={() => setShowHistory(false)}
        />
      )}

      {/* 久坐提醒弹窗 */}
      {showSedentaryAlert && (
        <div style={styles.modalOverlay}>
          <div style={styles.modal}>
            <div style={styles.modalIcon}>🚨</div>
            <h3 style={styles.modalTitle}>久坐提醒</h3>
            <p style={styles.modalText}>
              您今日已连续久坐超过6小时，符合实验入选标准。
              请开始今日的运动打卡！
            </p>
            <button 
              style={styles.modalBtn}
              onClick={() => {
                setShowSedentaryAlert(false)
                setShowDetector(true)
              }}
            >
              开始运动
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

const styles = {
  container: {
    minHeight: '100vh',
    background: '#f5f7fa',
    paddingBottom: '20px'
  },
  header: {
    background: 'linear-gradient(135deg, #0066CC 0%, #004499 100%)',
    color: 'white',
    padding: '20px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  logo: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px'
  },
  logoImg: {
    width: '44px',
    height: '44px',
    borderRadius: '50%',
    background: 'white',
    padding: '2px'
  },
  logoTitle: {
    fontSize: '16px',
    fontWeight: '600'
  },
  logoSub: {
    fontSize: '13px',
    opacity: 0.9
  },
  logoutBtn: {
    padding: '8px 16px',
    background: 'rgba(255,255,255,0.2)',
    border: '1px solid rgba(255,255,255,0.3)',
    color: 'white',
    borderRadius: '20px',
    fontSize: '14px',
    cursor: 'pointer'
  },
  progressCard: {
    margin: '16px',
    background: 'white',
    borderRadius: '20px',
    padding: '24px',
    boxShadow: '0 4px 20px rgba(0,0,0,0.08)'
  },
  planBadge: {
    display: 'inline-block',
    padding: '6px 14px',
    borderRadius: '16px',
    fontSize: '13px',
    fontWeight: '600',
    marginBottom: '12px'
  },
  date: {
    color: '#666',
    fontSize: '15px',
    marginBottom: '16px'
  },
  mainStat: {
    textAlign: 'center',
    marginBottom: '16px'
  },
  statNumber: {
    fontSize: '56px',
    fontWeight: 'bold',
    color: '#0066CC',
    lineHeight: '1'
  },
  statLabel: {
    fontSize: '14px',
    color: '#666',
    marginTop: '8px'
  },
  progressBar: {
    height: '10px',
    background: '#e0e0e0',
    borderRadius: '5px',
    overflow: 'hidden'
  },
  progressFill: {
    height: '100%',
    borderRadius: '5px',
    transition: 'width 0.5s ease'
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '12px',
    padding: '0 16px',
    marginBottom: '16px'
  },
  statCard: {
    background: 'white',
    borderRadius: '16px',
    padding: '20px',
    textAlign: 'center',
    boxShadow: '0 2px 12px rgba(0,0,0,0.06)'
  },
  statCardIcon: {
    fontSize: '28px',
    marginBottom: '8px'
  },
  statCardValue: {
    fontSize: '28px',
    fontWeight: 'bold',
    color: '#0066CC'
  },
  statCardLabel: {
    fontSize: '13px',
    color: '#666',
    marginTop: '4px'
  },
  actionSection: {
    padding: '0 16px',
    marginBottom: '16px'
  },
  checkInBtn: {
    width: '100%',
    padding: '32px 28px',
    background: 'linear-gradient(135deg, #0066CC 0%, #004499 100%)',
    border: 'none',
    borderRadius: '20px',
    color: 'white',
    textAlign: 'center',
    boxShadow: '0 8px 28px rgba(0,102,204,0.35)'
  },
  btnIcon: {
    fontSize: '52px',
    marginBottom: '12px'
  },
  btnText: {
    fontSize: '22px',
    fontWeight: '600',
    marginBottom: '6px'
  },
  btnSub: {
    fontSize: '14px',
    opacity: 0.85
  },
  quickActions: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '12px',
    padding: '0 16px',
    marginBottom: '16px'
  },
  quickBtn: {
    padding: '18px',
    background: 'white',
    border: 'none',
    borderRadius: '14px',
    fontSize: '15px',
    color: '#333',
    cursor: 'pointer',
    boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '10px',
    fontWeight: '500'
  },
  quickIcon: {
    fontSize: '20px'
  },
  infoCard: {
    margin: '16px',
    background: 'white',
    borderRadius: '16px',
    overflow: 'hidden',
    boxShadow: '0 2px 12px rgba(0,0,0,0.06)'
  },
  infoHeader: {
    padding: '16px 20px',
    background: '#f8f9fa',
    fontWeight: '600',
    color: '#333',
    borderBottom: '1px solid #eee'
  },
  infoBody: {
    padding: '20px'
  },
  infoText: {
    fontSize: '14px',
    color: '#666',
    lineHeight: '1.7',
    marginTop: '8px'
  },
  userInfo: {
    marginTop: '16px',
    padding: '16px',
    background: '#e3f2fd',
    borderRadius: '12px',
    fontSize: '14px',
    color: '#1565c0',
    lineHeight: '1.8'
  },
  hrMenuOverlay: {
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
  hrMenuModal: {
    background: 'white',
    borderRadius: '20px',
    width: '100%',
    maxWidth: '360px',
    boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
  },
  hrMenuHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '20px',
    borderBottom: '1px solid #eee'
  },
  hrMenuTitle: {
    margin: 0,
    fontSize: '18px',
    color: '#333'
  },
  hrMenuClose: {
    background: 'none',
    border: 'none',
    fontSize: '20px',
    color: '#999',
    cursor: 'pointer'
  },
  hrMenuBody: {
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },
  hrMenuOption: {
    display: 'flex',
    alignItems: 'center',
    padding: '20px',
    background: '#f8f9fa',
    border: '2px solid transparent',
    borderRadius: '16px',
    cursor: 'pointer',
    textAlign: 'left'
  },
  hrOptionIcon: {
    fontSize: '28px',
    marginRight: '16px'
  },
  hrOptionContent: {
    flex: 1
  },
  hrOptionTitle: {
    fontSize: '16px',
    fontWeight: '600',
    color: '#333',
    marginBottom: '4px'
  },
  hrOptionDesc: {
    fontSize: '13px',
    color: '#888'
  },
  hrOptionArrow: {
    fontSize: '20px',
    color: '#ccc'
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

export default Dashboard
