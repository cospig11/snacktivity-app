import React, { useState, useRef } from 'react'

function HeartRateUploader({ onUploadComplete, onCancel }) {
  const [isUploading, setIsUploading] = useState(false)
  const [fileName, setFileName] = useState('')
  const [parseResult, setParseResult] = useState(null)
  const [error, setError] = useState('')
  const fileInputRef = useRef(null)

  // 支持的文件类型
  const acceptTypes = '.gpx,.tcx,.csv,application/gpx+xml,application/tcx+xml,text/csv'

  // 解析GPX文件
  const parseGPX = (content) => {
    const parser = new DOMParser()
    const doc = parser.parseFromString(content, 'text/xml')
    
    // 获取所有心率数据点
    const hrElements = doc.querySelectorAll('ns3\\:hr, hr')
    const trackPoints = doc.querySelectorAll('trkpt')
    
    const heartRates = []
    const timestamps = []
    
    trackPoints.forEach((point, index) => {
      const timeEl = point.querySelector('time')
      const hrEl = point.querySelector('ns3\\:hr, hr')
      
      if (timeEl && hrEl) {
        timestamps.push(new Date(timeEl.textContent))
        heartRates.push(parseInt(hrEl.textContent))
      }
    })

    if (heartRates.length === 0) {
      throw new Error('未找到心率数据，请确认文件包含心率记录')
    }

    return {
      type: 'gpx',
      heartRates,
      timestamps,
      avgHR: Math.round(heartRates.reduce((a, b) => a + b, 0) / heartRates.length),
      maxHR: Math.max(...heartRates),
      minHR: Math.min(...heartRates),
      duration: timestamps.length > 1 
        ? Math.round((timestamps[timestamps.length - 1] - timestamps[0]) / 1000 / 60)
        : 0
    }
  }

  // 解析TCX文件
  const parseTCX = (content) => {
    const parser = new DOMParser()
    const doc = parser.parseFromString(content, 'text/xml')
    
    const trackPoints = doc.querySelectorAll('Trackpoint')
    const heartRates = []
    const timestamps = []
    
    trackPoints.forEach(point => {
      const hrEl = point.querySelector('HeartRateBpm Value')
      const timeEl = point.querySelector('Time')
      
      if (hrEl && timeEl) {
        heartRates.push(parseInt(hrEl.textContent))
        timestamps.push(new Date(timeEl.textContent))
      }
    })

    if (heartRates.length === 0) {
      throw new Error('未找到心率数据')
    }

    return {
      type: 'tcx',
      heartRates,
      timestamps,
      avgHR: Math.round(heartRates.reduce((a, b) => a + b, 0) / heartRates.length),
      maxHR: Math.max(...heartRates),
      minHR: Math.min(...heartRates),
      duration: timestamps.length > 1
        ? Math.round((timestamps[timestamps.length - 1] - timestamps[0]) / 1000 / 60)
        : 0
    }
  }

  // 解析CSV文件
  const parseCSV = (content) => {
    const lines = content.trim().split('\n')
    if (lines.length < 2) {
      throw new Error('CSV文件数据不足')
    }

    // 尝试自动检测列
    const header = lines[0].toLowerCase()
    const hasHeartRate = header.includes('heart') || header.includes('bpm') || header.includes('心率')
    const hasTime = header.includes('time') || header.includes('时间') || header.includes('timestamp')

    const heartRates = []
    const timestamps = []

    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',')
      
      // 简单启发式：找数值在40-220之间的列作为心率
      for (let j = 0; j < cols.length; j++) {
        const val = parseInt(cols[j])
        if (!isNaN(val) && val >= 40 && val <= 220) {
          heartRates.push(val)
          timestamps.push(new Date()) // CSV没有时间戳时用当前时间
          break
        }
      }
    }

    if (heartRates.length === 0) {
      throw new Error('无法识别心率数据列，请确保包含40-220之间的数值')
    }

    return {
      type: 'csv',
      heartRates,
      timestamps,
      avgHR: Math.round(heartRates.reduce((a, b) => a + b, 0) / heartRates.length),
      maxHR: Math.max(...heartRates),
      minHR: Math.min(...heartRates),
      duration: heartRates.length // 假设每秒一个数据点
    }
  }

  // 处理文件上传
  const handleFileChange = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    setIsUploading(true)
    setError('')
    setFileName(file.name)
    setParseResult(null)

    try {
      const content = await file.text()
      const ext = file.name.toLowerCase().split('.').pop()

      let result
      if (ext === 'gpx') {
        result = parseGPX(content)
      } else if (ext === 'tcx') {
        result = parseTCX(content)
      } else if (ext === 'csv') {
        result = parseCSV(content)
      } else {
        throw new Error('不支持的文件格式，请上传 .gpx .tcx 或 .csv')
      }

      setParseResult(result)
    } catch (err) {
      setError(err.message || '文件解析失败')
    } finally {
      setIsUploading(false)
    }
  }

  // 确认上传
  const handleConfirm = () => {
    if (parseResult) {
      onUploadComplete({
        ...parseResult,
        fileName,
        uploadTime: new Date().toISOString()
      })
    }
  }

  // 生成心率曲线SVG
  const renderHeartRateChart = () => {
    if (!parseResult || parseResult.heartRates.length === 0) return null

    const data = parseResult.heartRates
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
        {/* 背景网格 */}
        <line x1={padding} y1={height/2} x2={width-padding} y2={height/2} stroke="#eee" strokeWidth="1"/>
        {/* 心率曲线 */}
        <polyline
          points={points}
          fill="none"
          stroke="#e53935"
          strokeWidth="2"
        />
        {/* 数据点 */}
        {data.filter((_, i) => i % Math.ceil(data.length / 20) === 0).map((hr, i) => {
          const x = padding + (i * Math.ceil(data.length / 20) / (data.length - 1 || 1)) * (width - 2 * padding)
          const y = height - padding - ((hr - min) / range) * (height - 2 * padding)
          return <circle key={i} cx={x} cy={y} r="3" fill="#e53935"/>
        })}
      </svg>
    )
  }

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        <div style={styles.header}>
          <h3 style={styles.title}>📤 上传心率数据</h3>
          <button style={styles.closeBtn} onClick={onCancel}>✕</button>
        </div>

        <div style={styles.body}>
          {/* 文件上传区域 */}
          {!parseResult && (
            <div 
              style={styles.uploadArea}
              onClick={() => fileInputRef.current?.click()}
            >
              <div style={styles.uploadIcon}>📁</div>
              <div style={styles.uploadText}>点击选择文件</div>
              <div style={styles.uploadSub}>
                支持：小米运动 .gpx、华为健康 .tcx、通用 .csv
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept={acceptTypes}
                style={{ display: 'none' }}
                onChange={handleFileChange}
              />
            </div>
          )}

          {/* 上传中 */}
          {isUploading && (
            <div style={styles.loading}>
              <div style={styles.spinner}>⏳</div>
              <div>正在解析 {fileName}...</div>
            </div>
          )}

          {/* 错误提示 */}
          {error && (
            <div style={styles.error}>
              <div style={styles.errorIcon}>⚠️</div>
              <div>{error}</div>
            </div>
          )}

          {/* 解析结果 */}
          {parseResult && (
            <div style={styles.result}>
              <div style={styles.resultHeader}>
                <span style={styles.successIcon}>✅</span>
                <span>解析成功</span>
              </div>

              {/* 文件信息 */}
              <div style={styles.fileInfo}>
                <div style={styles.fileName}>{fileName}</div>
                <div style={styles.fileMeta}>
                  {parseResult.heartRates.length} 个数据点 · {parseResult.duration} 分钟
                </div>
              </div>

              {/* 心率曲线 */}
              <div style={styles.chartContainer}>
                {renderHeartRateChart()}
              </div>

              {/* 统计数据 */}
              <div style={styles.statsGrid}>
                <div style={styles.statBox}>
                  <div style={styles.statValue} style={{color: '#e53935'}}>{parseResult.avgHR}</div>
                  <div style={styles.statLabel}>平均心率</div>
                </div>
                <div style={styles.statBox}>
                  <div style={styles.statValue}>{parseResult.maxHR}</div>
                  <div style={styles.statLabel}>最高心率</div>
                </div>
                <div style={styles.statBox}>
                  <div style={styles.statValue}>{parseResult.minHR}</div>
                  <div style={styles.statLabel}>最低心率</div>
                </div>
              </div>

              {/* 操作按钮 */}
              <div style={styles.actions}>
                <button 
                  style={styles.cancelBtn}
                  onClick={() => {
                    setParseResult(null)
                    setFileName('')
                  }}
                >
                  重新选择
                </button>
                <button 
                  style={styles.confirmBtn}
                  onClick={handleConfirm}
                >
                  确认上传
                </button>
              </div>
            </div>
          )}
        </div>

        {/* 底部说明 */}
        <div style={styles.footer}>
          <div style={styles.tips}>
            <strong>💡 如何导出文件：</strong>
          </div>
          <ul style={styles.tipList}>
            <li><strong>小米运动：</strong>运动记录 → 分享 → 导出GPX</li>
            <li><strong>华为健康：</strong>运动记录 → 详情 → 分享 → 保存为文件</li>
            <li><strong>Keep：</strong>运动详情 → 更多 → 导出数据</li>
          </ul>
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
  uploadArea: {
    border: '2px dashed #ddd',
    borderRadius: '16px',
    padding: '40px 20px',
    textAlign: 'center',
    cursor: 'pointer',
    transition: 'all 0.2s'
  },
  uploadIcon: {
    fontSize: '48px',
    marginBottom: '12px'
  },
  uploadText: {
    fontSize: '16px',
    fontWeight: '600',
    color: '#333',
    marginBottom: '8px'
  },
  uploadSub: {
    fontSize: '13px',
    color: '#888'
  },
  loading: {
    textAlign: 'center',
    padding: '40px 20px',
    color: '#666'
  },
  spinner: {
    fontSize: '32px',
    marginBottom: '12px',
    animation: 'spin 1s linear infinite'
  },
  error: {
    background: '#ffebee',
    color: '#c62828',
    padding: '16px',
    borderRadius: '12px',
    textAlign: 'center'
  },
  errorIcon: {
    fontSize: '24px',
    marginBottom: '8px'
  },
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
  fileInfo: {
    marginBottom: '16px'
  },
  fileName: {
    fontSize: '14px',
    fontWeight: '600',
    color: '#333',
    wordBreak: 'break-all'
  },
  fileMeta: {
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

export default HeartRateUploader
