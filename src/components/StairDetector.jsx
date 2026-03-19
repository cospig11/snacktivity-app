import React, { useState } from 'react'
import { useMotionDetector } from '../hooks/useMotion'

function StairDetector({ onComplete, onCancel, group = 'fragmented' }) {
  const { isDetecting, progress, result, error, heartRate, setHeartRate, startDetection } = useMotionDetector()
  const [countdown, setCountdown] = useState(3)
  const [phase, setPhase] = useState('ready') // ready, countdown, detecting, result, heartrate
  const [inputHeartRate, setInputHeartRate] = useState('')

  const handleStart = async () => {
    setPhase('countdown')
    let count = 3
    const timer = setInterval(() => {
      count--
      setCountdown(count)
      if (count <= 0) {
        clearInterval(timer)
        setPhase('detecting')
        // 碎片化组30秒，持续组根据需求调整
        const duration = group === 'fragmented' ? 30000 : 120000
        startDetection(duration)
      }
    }, 1000)
  }

  const handleConfirm = () => {
    if (result?.valid && heartRate) {
      onComplete({
        score: result.score,
        duration: result.duration || 30,
        estimatedSteps: result.estimatedSteps,
        heartRate: heartRate,
        timestamp: new Date().toISOString(),
        verified: true,
        group: group
      })
    }
  }

  // 训练说明根据组别不同
  const getTrainingInfo = () => {
    if (group === 'fragmented') {
      return {
        title: '碎片化运动组',
        subtitle: '一天三次爬楼运动',
        desc: '30秒冲刺爬6层楼（约126级台阶）',
        detail: '每次间隔1-4小时',
        targetSteps: '126级台阶（6层楼）',
        duration: '30秒',
        color: '#4CAF50'
      }
    }
    return {
      title: '持续运动组',
      subtitle: '中强度持续运动',
      desc: '30分钟持续运动',
      detail: '保持中等强度运动',
      targetSteps: '持续运动',
      duration: '30分钟',
      color: '#FF9800'
    }
  }

  const trainingInfo = getTrainingInfo()

  if (phase === 'ready') {
    return (
      <div style={styles.overlay}>
        <div style={styles.modal}>
          <div style={{...styles.badge, background: trainingInfo.color}}>{trainingInfo.title}</div>
          <h3 style={styles.title}>🪜 {trainingInfo.subtitle}</h3>
          <div style={styles.infoBox}>
            <div style={styles.infoItem}>
              <span style={styles.infoLabel}>训练内容：</span>
              <span>{trainingInfo.desc}</span>
            </div>
            <div style={styles.infoItem}>
              <span style={styles.infoLabel}>目标台阶：</span>
              <span style={styles.highlight}>{trainingInfo.targetSteps}</span>
            </div>
            <div style={styles.infoItem}>
              <span style={styles.infoLabel}>运动时长：</span>
              <span style={styles.highlight}>{trainingInfo.duration}</span>
            </div>
            {group === 'fragmented' && (
              <div style={styles.infoItem}>
                <span style={styles.infoLabel}>间隔要求：</span>
                <span>{trainingInfo.detail}</span>
              </div>
            )}
          </div>

          <div style={styles.steps}>
            <div style={styles.step}>
              <div style={{...styles.stepNum, background: trainingInfo.color}}>1</div>
              <div>握紧手机，站在楼梯起点</div>
            </div>
            <div style={styles.step}>
              <div style={{...styles.stepNum, background: trainingInfo.color}}>2</div>
              <div>点击开始后全力冲刺爬楼</div>
            </div>
            <div style={styles.step}>
              <div style={{...styles.stepNum, background: trainingInfo.color}}>3</div>
              <div>结束后立即测量记录心率</div>
            </div>
          </div>

          {error && <div style={styles.error}>{error}</div>}

          <div style={styles.warning}>
            ⚠️ 训练全程有研究人员监督，请如实完成
          </div>

          <div style={styles.buttons}>
            <button style={styles.cancelBtn} onClick={onCancel}>取消</button>
            <button style={{...styles.startBtn, background: trainingInfo.color}} onClick={handleStart}>开始检测</button>
          </div>
        </div>
      </div>
    )
  }

  if (phase === 'countdown') {
    return (
      <div style={styles.overlay}>
        <div style={styles.countdown}>
          <div style={styles.countNumber}>{countdown}</div>
          <p style={styles.countText}>准备开始冲刺！</p>
        </div>
      </div>
    )
  }

  if (phase === 'detecting') {
    const duration = group === 'fragmented' ? 30 : 120
    const targetSteps = group === 'fragmented' ? '126级台阶（6层楼）' : '持续运动'
    return (
      <div style={styles.overlay}>
        <div style={styles.detecting}>
          <div style={styles.progressRing}>
            <svg viewBox="0 0 100 100" style={styles.svg}>
              <circle cx="50" cy="50" r="45" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="8"/>
              <circle 
                cx="50" cy="50" r="45" fill="none" stroke={group === 'fragmented' ? '#4CAF50' : '#FF9800'} strokeWidth="8"
                strokeDasharray={`${progress * 2.83} 283`}
                transform="rotate(-90 50 50)"
              />
            </svg>
            <div style={styles.progressText}>{Math.round(progress)}%</div>
          </div>
          <p style={styles.detectingText}>🔥 运动检测中...请全力爬楼！</p>
          <p style={styles.targetText}>目标：{targetSteps} | {duration}秒</p>
          <div style={styles.motionIndicator}>
            <div style={styles.pulseDot}></div>
            <span>检测中</span>
          </div>
          <style>{`
            @keyframes pulse {
              0%, 100% { transform: scale(1); opacity: 1; box-shadow: 0 0 0 0 rgba(255,215,0,0.7); }
              50% { transform: scale(1.2); opacity: 0.8; box-shadow: 0 0 0 10px rgba(255,215,0,0); }
            }
          `}</style>
        </div>
      </div>
    )
  }

  if (phase === 'result' || (result && phase !== 'heartrate' && phase !== 'complete')) {
    return (
      <div style={styles.overlay}>
        <div style={styles.modal}>
          <div style={{
            ...styles.resultIcon,
            background: result?.valid ? '#e8f5e9' : '#ffebee'
          }}>
            {result?.valid ? '✅' : '❌'}
          </div>
          <h3 style={{
            ...styles.resultTitle,
            color: result?.valid ? '#2e7d32' : '#c62828'
          }}>
            {result?.valid ? '运动检测通过！' : '检测失败'}
          </h3>
          
          <div style={styles.resultBox}>
            <div style={styles.resultRow}>
              <span>可信度评分</span>
              <span style={{
                ...styles.scoreValue,
                color: result?.valid ? '#4CAF50' : '#f44336'
              }}>{Math.round(result?.score || 0)}/100</span>
            </div>
            <div style={styles.resultRow}>
              <span>估计步数</span>
              <span>{result?.estimatedSteps || 0} 步</span>
            </div>
            <div style={styles.resultRow}>
              <span>检测时长</span>
              <span>{result?.duration || 0} 秒</span>
            </div>
          </div>

          {!result?.valid ? (
            <>
              <p style={styles.failReason}>{result?.reason}</p>
              <div style={styles.buttons}>
                <button style={styles.cancelBtn} onClick={onCancel}>重试</button>
              </div>
            </>
          ) : (
            <div style={styles.heartRateSection}>
              <p style={styles.hrTitle}>请记录运动后即时心率</p>
              <div style={styles.hrInput}>
                <input
                  type="number"
                  value={inputHeartRate}
                  onChange={(e) => setInputHeartRate(e.target.value)}
                  placeholder="输入心率 (bpm)"
                  style={styles.hrField}
                  min="60"
                  max="200"
                />
                <span style={styles.hrUnit}>bpm</span>
              </div>
              <button 
                style={{...styles.startBtn, background: group === 'fragmented' ? '#4CAF50' : '#FF9800'}} 
                onClick={() => {
                  if (inputHeartRate) {
                    setPhase('complete')
                  } else {
                    alert('请输入心率值')
                  }
                }}
                disabled={!inputHeartRate}
              >
                继续
              </button>
            </div>
          )}
        </div>
      </div>
    )
  }

  if (phase === 'complete') {
    const duration = group === 'fragmented' ? 30 : 120
    return (
      <div style={styles.overlay}>
        <div style={styles.modal}>
          <div style={{...styles.resultIcon, background: '#e8f5e9'}}>🎉</div>
          <h3 style={{...styles.resultTitle, color: '#2e7d32'}}>训练完成！</h3>
          
          <div style={styles.summaryBox}>
            <div style={styles.summaryItem}>
              <div style={styles.summaryIcon}>🪜</div>
              <div>
                <div style={styles.summaryLabel}>爬楼梯</div>
                <div style={styles.summaryValue}>{duration}秒</div>
              </div>
            </div>
            
            <div style={styles.summaryItem}>
              <div style={styles.summaryIcon}>❤️</div>
              <div>
                <div style={styles.summaryLabel}>心率</div>
                <div style={styles.summaryValue}>{inputHeartRate} bpm</div>
              </div>
            </div>
            
            <div style={styles.summaryItem}>
              <div style={styles.summaryIcon}>👣</div>
              <div>
                <div style={styles.summaryLabel}>估计步数</div>
                <div style={styles.summaryValue}>{result?.estimatedSteps || '--'} 步</div>
              </div>
            </div>
          </div>

          {group === 'fragmented' && (
            <div style={{...styles.infoBox, background: '#e8f5e9', marginBottom: '20px'}}>
              <div style={{fontSize: '13px', color: '#2e7d32'}}>
                💡 提示：下次训练请在1-4小时后进行
              </div>
            </div>
          )}

          <div style={styles.buttons}>
            <button style={styles.cancelBtn} onClick={onCancel}>取消</button>
            <button 
              style={{...styles.startBtn, background: group === 'fragmented' ? '#4CAF50' : '#FF9800'}} 
              onClick={() => onComplete({
                score: result?.score || 80,
                duration: duration,
                estimatedSteps: result?.estimatedSteps || 0,
                heartRate: parseInt(inputHeartRate),
                timestamp: new Date().toISOString(),
                verified: true,
                group: group
              })}
            >
              确认打卡
            </button>
          </div>
        </div>
      </div>
    )
  }

  return null
}

const styles = {
  overlay: {
    position: 'fixed',
    top: 0, left: 0, right: 0, bottom: 0,
    background: 'rgba(0,0,0,0.7)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '20px',
    zIndex: 1000
  },
  modal: {
    background: 'white',
    borderRadius: '20px',
    padding: '28px',
    width: '100%',
    maxWidth: '360px',
    textAlign: 'center'
  },
  badge: {
    display: 'inline-block',
    padding: '6px 16px',
    background: '#0066CC',
    color: 'white',
    borderRadius: '16px',
    fontSize: '13px',
    fontWeight: '600',
    marginBottom: '16px'
  },
  title: {
    fontSize: '20px',
    marginBottom: '20px',
    color: '#333'
  },
  infoBox: {
    background: '#f8f9fa',
    borderRadius: '12px',
    padding: '16px',
    marginBottom: '20px',
    textAlign: 'left'
  },
  infoItem: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '8px 0',
    borderBottom: '1px solid #eee',
    fontSize: '14px'
  },
  infoLabel: {
    color: '#666'
  },
  highlight: {
    color: '#0066CC',
    fontWeight: '600'
  },
  steps: {
    marginBottom: '20px'
  },
  step: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '10px 0',
    fontSize: '15px',
    color: '#444'
  },
  stepNum: {
    width: '28px',
    height: '28px',
    background: '#0066CC',
    color: 'white',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '14px',
    fontWeight: '600'
  },
  warning: {
    background: '#fff3e0',
    color: '#e65100',
    padding: '12px',
    borderRadius: '8px',
    fontSize: '13px',
    marginBottom: '20px'
  },
  buttons: {
    display: 'flex',
    gap: '12px',
    marginTop: '20px'
  },
  cancelBtn: {
    flex: 1,
    padding: '14px',
    border: '1px solid #ddd',
    background: 'white',
    borderRadius: '10px',
    fontSize: '16px',
    cursor: 'pointer'
  },
  startBtn: {
    flex: 1,
    padding: '14px',
    border: 'none',
    background: '#0066CC',
    color: 'white',
    borderRadius: '10px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer'
  },
  countdown: {
    color: 'white',
    textAlign: 'center'
  },
  countNumber: {
    fontSize: '120px',
    fontWeight: 'bold',
    textShadow: '0 0 40px rgba(255,215,0,0.5)'
  },
  countText: {
    fontSize: '24px',
    marginTop: '20px'
  },
  detecting: {
    color: 'white',
    textAlign: 'center'
  },
  progressRing: {
    width: '200px',
    height: '200px',
    margin: '0 auto 24px',
    position: 'relative'
  },
  svg: {
    width: '100%',
    height: '100%'
  },
  progressText: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    fontSize: '42px',
    fontWeight: 'bold',
    color: 'white'
  },
  detectingText: {
    fontSize: '22px',
    fontWeight: '600',
    marginBottom: '8px'
  },
  targetText: {
    fontSize: '15px',
    opacity: 0.8,
    marginBottom: '20px'
  },
  motionIndicator: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '10px'
  },
  pulseDot: {
    width: '14px',
    height: '14px',
    background: '#FFD700',
    borderRadius: '50%',
    animation: 'pulse 1s infinite'
  },
  resultIcon: {
    width: '80px',
    height: '80px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '40px',
    margin: '0 auto 16px'
  },
  resultTitle: {
    fontSize: '22px',
    marginBottom: '20px'
  },
  resultBox: {
    background: '#f8f9fa',
    borderRadius: '12px',
    padding: '16px',
    marginBottom: '16px',
    textAlign: 'left'
  },
  resultRow: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '8px 0',
    borderBottom: '1px solid #eee',
    fontSize: '14px'
  },
  scoreValue: {
    fontWeight: 'bold',
    fontSize: '18px'
  },
  failReason: {
    color: '#666',
    fontSize: '14px',
    marginBottom: '16px'
  },
  heartRateSection: {
    marginTop: '20px'
  },
  hrTitle: {
    fontSize: '15px',
    color: '#333',
    marginBottom: '12px'
  },
  hrInput: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    marginBottom: '16px'
  },
  hrField: {
    width: '120px',
    padding: '12px',
    border: '2px solid #0066CC',
    borderRadius: '10px',
    fontSize: '18px',
    textAlign: 'center'
  },
  hrUnit: {
    color: '#666',
    fontSize: '14px'
  },
  summaryBox: {
    background: '#f8f9fa',
    borderRadius: '12px',
    padding: '16px',
    marginBottom: '20px'
  },
  summaryItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '12px 0',
    borderBottom: '1px solid #eee'
  },
  summaryIcon: {
    width: '40px',
    height: '40px',
    background: 'white',
    borderRadius: '10px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '20px'
  },
  summaryLabel: {
    fontSize: '13px',
    color: '#666'
  },
  summaryValue: {
    fontSize: '16px',
    fontWeight: '600',
    color: '#333'
  },
  error: {
    background: '#ffebee',
    color: '#c62828',
    padding: '10px',
    borderRadius: '6px',
    fontSize: '14px',
    marginBottom: '16px'
  }
}

export default StairDetector
