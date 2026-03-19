import React from 'react'

function History({ records, onClose }) {
  // 按日期分组
  const grouped = records.reduce((acc, record) => {
    const date = new Date(record.timestamp).toLocaleDateString('zh-CN')
    if (!acc[date]) acc[date] = []
    acc[date].push(record)
    return acc
  }, {})

  const sortedDates = Object.keys(grouped).sort((a, b) => 
    new Date(b) - new Date(a)
  )

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        <div style={styles.header}>
          <h3>📋 训练记录</h3>
          <button style={styles.closeBtn} onClick={onClose}>✕</button>
        </div>

        <div style={styles.content}>
          {sortedDates.length === 0 ? (
            <div style={styles.empty}>
              <div style={styles.emptyIcon}>📝</div>
              <p>暂无训练记录</p>
              <p style={styles.emptySub}>开始你的第一次爬楼冲刺吧！</p>
            </div>
          ) : (
            sortedDates.map(date => (
              <div key={date} style={styles.dayGroup}>
                <div style={styles.dayHeader}>
                  <span>{date}</span>
                  <span style={styles.dayCount}>
                    {grouped[date].length} 次
                  </span>
                </div>
                {grouped[date].map(record => (
                  <div key={record.id} style={styles.record}>
                    <div style={styles.recordLeft}>
                      <div style={styles.recordIcon}>🪜</div>
                      <div style={styles.recordInfo}>
                        <div style={styles.recordType}>{record.type}</div>
                        <div style={styles.recordTime}>
                          {new Date(record.timestamp).toLocaleTimeString('zh-CN', {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </div>
                      </div>
                    </div>
                    
                    <div style={styles.recordRight}>
                      <div style={styles.recordHr}>
                        ❤️ {record.heartRate} bpm
                      </div>
                      {record.verified && (
                        <div style={styles.verified}>✓ 已验证</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ))
          )}
        </div>

        <div style={styles.footer}>
          <button style={styles.okBtn} onClick={onClose}>确定</button>
        </div>
      </div>
    </div>
  )
}

const styles = {
  overlay: {
    position: 'fixed',
    top: 0, left: 0, right: 0, bottom: 0,
    background: 'rgba(0,0,0,0.5)',
    display: 'flex',
    alignItems: 'flex-end',
    justifyContent: 'center',
    zIndex: 1000
  },
  modal: {
    background: 'white',
    width: '100%',
    maxWidth: '480px',
    maxHeight: '85vh',
    borderRadius: '24px 24px 0 0',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden'
  },
  header: {
    padding: '20px 24px',
    borderBottom: '1px solid #eee',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    background: '#f8f9fa'
  },
  closeBtn: {
    width: '36px',
    height: '36px',
    border: 'none',
    background: '#e0e0e0',
    borderRadius: '50%',
    fontSize: '18px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  content: {
    flex: 1,
    overflow: 'auto',
    padding: '20px'
  },
  empty: {
    textAlign: 'center',
    padding: '80px 20px',
    color: '#999'
  },
  emptyIcon: {
    fontSize: '72px',
    marginBottom: '20px'
  },
  emptySub: {
    fontSize: '14px',
    marginTop: '12px'
  },
  dayGroup: {
    marginBottom: '24px'
  },
  dayHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '12px 4px',
    marginBottom: '8px',
    color: '#333',
    fontSize: '15px',
    fontWeight: '600',
    borderBottom: '2px solid #0066CC'
  },
  dayCount: {
    background: '#e3f2fd',
    color: '#1565c0',
    padding: '4px 12px',
    borderRadius: '12px',
    fontSize: '12px'
  },
  record: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '16px',
    background: '#f8f9fa',
    borderRadius: '14px',
    marginBottom: '10px'
  },
  recordLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '14px'
  },
  recordIcon: {
    width: '48px',
    height: '48px',
    background: 'linear-gradient(135deg, #e8f5e9 0%, #c8e6c9 100%)',
    borderRadius: '14px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '26px'
  },
  recordInfo: {
    flex: 1
  },
  recordType: {
    fontWeight: '600',
    fontSize: '15px',
    marginBottom: '4px',
    color: '#333'
  },
  recordTime: {
    fontSize: '13px',
    color: '#888'
  },
  recordRight: {
    textAlign: 'right'
  },
  recordHr: {
    fontWeight: '600',
    color: '#e91e63',
    fontSize: '14px',
    marginBottom: '4px'
  },
  verified: {
    fontSize: '11px',
    color: '#4CAF50',
    fontWeight: '500'
  },
  footer: {
    padding: '16px 20px 24px',
    borderTop: '1px solid #eee',
    background: '#f8f9fa'
  },
  okBtn: {
    width: '100%',
    padding: '16px',
    background: '#0066CC',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer'
  }
}

export default History
