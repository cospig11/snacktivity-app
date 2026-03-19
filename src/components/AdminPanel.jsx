import React, { useState, useEffect } from 'react'
import { db } from '../lib/supabase'

function AdminPanel({ user, onLogout }) {
  const [users, setUsers] = useState([])
  const [records, setRecords] = useState({})
  const [activeTab, setActiveTab] = useState('users')
  const [showAddUser, setShowAddUser] = useState(false)
  const [newUser, setNewUser] = useState({ 
    userId: '', 
    name: '',
    studentId: '',
    college: '',
    major: '',
    group: 'fragmented', 
    password: '123456' 
  })

  useEffect(() => {
    loadAllData()
  }, [])

  const loadAllData = async () => {
    try {
      // 从 Supabase 加载所有用户
      const allUsers = await db.getAllUsers()
      const userList = allUsers
        .filter(u => u.user_id !== 'admin')
        .map(u => {
          const userRecords = JSON.parse(localStorage.getItem(`records_${u.user_id}`) || '[]')
          const today = new Date().toDateString()
          const todayCount = userRecords.filter(r => 
            new Date(r.timestamp).toDateString() === today
          ).length
          
          return {
            id: u.user_id,
            name: u.name,
            studentId: u.student_id,
            college: u.college,
            major: u.major,
            group: u.group,
            password: u.password,
            registerDate: u.register_date,
            totalRecords: userRecords.length,
            todayRecords: todayCount,
            lastActive: userRecords.length > 0 
              ? new Date(userRecords[userRecords.length - 1].timestamp).toLocaleDateString('zh-CN')
              : '从未'
          }
        })
      
      setUsers(userList)
      
      // 加载所有记录
      const allRecords = {}
      userList.forEach(u => {
        allRecords[u.id] = JSON.parse(localStorage.getItem(`records_${u.id}`) || '[]')
      })
      setRecords(allRecords)
    } catch (err) {
      console.error('加载数据失败:', err)
    }
  }

  // 导出 Excel 格式数据
  const exportExcel = () => {
    // 构建表头
    let csv = '\uFEFF' // UTF-8 BOM
    csv += '用户ID,姓名,学号,学院,专业,实验分组,注册日期,'
    csv += '记录日期,记录时间,运动类型,时长(秒),平均心率(bpm),最高心率(bpm),数据来源,验证状态\n'
    
    // 遍历所有用户和记录
    users.forEach(u => {
      const userRecords = records[u.id] || []
      
      if (userRecords.length === 0) {
        // 用户没有记录，只导出用户信息
        csv += `${u.id},${u.name},${u.studentId},${u.college},${u.major},${u.group === 'fragmented' ? '碎片化运动组' : '持续运动组'},${u.registerDate ? new Date(u.registerDate).toLocaleDateString('zh-CN') : ''},,,,,,,,\n`
      } else {
        // 用户有记录，每条记录一行
        userRecords.forEach(r => {
          const date = new Date(r.timestamp)
          const hrData = r.heartRateData || {}
          
          csv += `${u.id},${u.name},${u.studentId},${u.college},${u.major},${u.group === 'fragmented' ? '碎片化运动组' : '持续运动组'},${u.registerDate ? new Date(u.registerDate).toLocaleDateString('zh-CN') : ''},`
          csv += `${date.toLocaleDateString('zh-CN')},${date.toLocaleTimeString('zh-CN')},${r.type},${r.duration},${r.heartRate || ''},${hrData.maxHR || ''},${r.source || ''},${r.verified ? '已验证' : '未验证'}\n`
        })
      }
    })
    
    // 下载文件
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `碎片化运动实验数据_${new Date().toLocaleDateString('zh-CN')}.csv`
    link.click()
    
    alert('数据导出成功！')
  }

  // 导出用户基本信息
  const exportUserInfo = () => {
    let csv = '\uFEFF'
    csv += '用户ID,姓名,学号,学院,专业,实验分组,注册日期,总记录数\n'
    
    users.forEach(u => {
      csv += `${u.id},${u.name},${u.studentId},${u.college},${u.major},${u.group === 'fragmented' ? '碎片化运动组' : '持续运动组'},${u.registerDate ? new Date(u.registerDate).toLocaleDateString('zh-CN') : ''},${u.totalRecords}\n`
    })
    
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `实验参与者信息_${new Date().toLocaleDateString('zh-CN')}.csv`
    link.click()
  }

  const addUser = async () => {
    if (!newUser.userId || !newUser.name || !newUser.studentId) {
      alert('请填写完整信息')
      return
    }
    
    try {
      // 检查用户是否已存在
      const exists = await db.userExists(newUser.userId)
      if (exists) {
        alert('该用户ID已存在')
        return
      }
      
      // 在 Supabase 创建用户
      await db.createUser(newUser.userId, {
        password: newUser.password,
        group: newUser.group,
        name: newUser.name,
        studentId: newUser.studentId,
        college: newUser.college,
        major: newUser.major
      })
      
      // 本地初始化记录
      localStorage.setItem(`records_${newUser.userId}`, JSON.stringify([]))
      
      await loadAllData()
      setShowAddUser(false)
      setNewUser({ 
        userId: '', name: '', studentId: '', college: '', major: '',
        group: 'fragmented', password: '123456' 
      })
      alert('用户创建成功')
    } catch (err) {
      console.error('创建用户失败:', err)
      alert('创建失败，请重试')
    }
  }

  const deleteUser = (userId) => {
    if (!confirm(`确定要删除用户 ${userId} 吗？此操作不可恢复。`)) return
    
    const users = JSON.parse(localStorage.getItem('dlut_users') || '{}')
    delete users[userId]
    localStorage.setItem('dlut_users', JSON.stringify(users))
    localStorage.removeItem(`records_${userId}`)
    
    loadAllData()
  }

  const getStats = () => {
    let totalRecords = 0
    let todayTotal = 0
    let fragmentedCount = 0
    let continuousCount = 0
    const today = new Date().toDateString()
    
    users.forEach(u => {
      totalRecords += u.totalRecords
      todayTotal += u.todayRecords
      if (u.group === 'fragmented') fragmentedCount++
      else continuousCount++
    })
    
    return { 
      totalRecords, 
      todayTotal, 
      userCount: users.length,
      fragmentedCount,
      continuousCount
    }
  }

  const stats = getStats()

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.logo}>
          <div style={styles.logoIcon}>🔬</div>
          <div>
            <div style={styles.logoTitle}>大连理工大学</div>
            <div style={styles.logoSub}>研究管理后台</div>
          </div>
        </div>
        <button style={styles.logoutBtn} onClick={onLogout}>退出</button>
      </div>

      {/* 统计卡片 */}
      <div style={styles.statsGrid}>
        <div style={styles.statCard}>
          <div style={styles.statValue}>{stats.userCount}</div>
          <div style={styles.statLabel}>参与人数</div>
        </div>
        <div style={styles.statCard}>
          <div style={styles.statValue}>{stats.fragmentedCount}</div>
          <div style={styles.statLabel}>碎片化组</div>
        </div>
        <div style={styles.statCard}>
          <div style={styles.statValue}>{stats.continuousCount}</div>
          <div style={styles.statLabel}>持续运动组</div>
        </div>
        <div style={styles.statCard}>
          <div style={styles.statValue}>{stats.totalRecords}</div>
          <div style={styles.statLabel}>总记录数</div>
        </div>
        <div style={styles.statCard}>
          <div style={styles.statValue}>{stats.todayTotal}</div>
          <div style={styles.statLabel}>今日打卡</div>
        </div>
      </div>

      {/* 导出按钮 */}
      <div style={styles.exportBar}>
        <button style={styles.exportBtn} onClick={exportExcel}>
          📊 导出完整数据
        </button>
        <button style={styles.exportBtn2} onClick={exportUserInfo}>
          👥 导出用户信息
        </button>
      </div>

      {/* Tab切换 */}
      <div style={styles.tabs}>
        <button 
          style={{...styles.tab, ...(activeTab === 'users' ? styles.tabActive : {})}}
          onClick={() => setActiveTab('users')}
        >
          用户管理
        </button>
        <button 
          style={{...styles.tab, ...(activeTab === 'data' ? styles.tabActive : {})}}
          onClick={() => setActiveTab('data')}
        >
          数据查看
        </button>
      </div>

      {/* 内容区 */}
      <div style={styles.content}>
        {activeTab === 'users' && (
          <>
            <div style={styles.actionBar}>
              <button style={styles.addBtn} onClick={() => setShowAddUser(true)}>
                + 添加用户
              </button>
            </div>

            <div style={styles.userList}>
              {users.map(u => (
                <div key={u.id} style={styles.userItem}>
                  <div style={styles.userInfo}>
                    <div style={styles.userHeader}>
                      <span style={styles.userName}>{u.name}</span>
                      <span style={{
                        ...styles.userGroup,
                        background: u.group === 'fragmented' ? '#e8f5e9' : '#fff3e0',
                        color: u.group === 'fragmented' ? '#2e7d32' : '#e65100'
                      }}>
                        {u.group === 'fragmented' ? '碎片化组' : '持续运动组'}
                      </span>
                    </div>
                    <div style={styles.userMeta}>
                      <div>🎓 {u.studentId} | {u.college} | {u.major}</div>
                      <div style={styles.userStats}>
                        总记录: {u.totalRecords} · 今日: {u.todayRecords} · 
                        最后活跃: {u.lastActive}
                      </div>
                    </div>
                  </div>
                  <button 
                    style={styles.deleteBtn}
                    onClick={() => deleteUser(u.id)}
                  >
                    🗑️
                  </button>
                </div>
              ))}
            </div>
          </>
        )}

        {activeTab === 'data' && (
          <div style={styles.dataView}>
            {users.map(u => {
              const userRecords = records[u.id] || []
              return (
                <div key={u.id} style={styles.userData}>
                  <div style={styles.userDataHeader}>
                    <div>
                      <span style={styles.dataUserName}>{u.name}</span>
                      <span style={styles.dataUserId}>({u.id})</span>
                    </div>
                    <span style={styles.recordCount}>{userRecords.length} 条记录</span>
                  </div>
                  
                  {userRecords.slice(-3).map(r => (
                    <div key={r.id} style={styles.dataRecord}>
                      <span>
                        {new Date(r.timestamp).toLocaleString('zh-CN', {
                          month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
                        })}
                      </span>
                      <span style={styles.dataType}>{r.type}</span>
                      <span style={styles.dataHr}>❤️ {r.heartRate || '-'} bpm</span>
                      <span style={r.verified ? styles.verified : styles.unverified}>
                        {r.verified ? '✓' : '✗'}
                      </span>
                    </div>
                  ))}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* 添加用户弹窗 */}
      {showAddUser && (
        <div style={styles.overlay}>
          <div style={styles.modal}>
            <h3 style={styles.modalTitle}>添加新用户</h3>
            
            <div style={styles.formGroup}>
              <label style={styles.label}>姓名 *</label>
              <input
                type="text"
                value={newUser.name}
                onChange={e => setNewUser({...newUser, name: e.target.value})}
                placeholder="真实姓名"
                style={styles.input}
              />
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>学号 *</label>
              <input
                type="text"
                value={newUser.studentId}
                onChange={e => setNewUser({...newUser, studentId: e.target.value})}
                placeholder="学号"
                style={styles.input}
              />
            </div>
            
            <div style={styles.formGroup}>
              <label style={styles.label}>用户ID *</label>
              <input
                type="text"
                value={newUser.userId}
                onChange={e => setNewUser({...newUser, userId: e.target.value})}
                placeholder="登录用的用户ID"
                style={styles.input}
              />
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>学院</label>
              <select 
                value={newUser.college} 
                onChange={e => setNewUser({...newUser, college: e.target.value})}
                style={styles.input}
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

            <div style={styles.formGroup}>
              <label style={styles.label}>专业</label>
              <input
                type="text"
                value={newUser.major}
                onChange={e => setNewUser({...newUser, major: e.target.value})}
                placeholder="专业名称"
                style={styles.input}
              />
            </div>
            
            <div style={styles.formGroup}>
              <label style={styles.label}>实验分组</label>
              <select 
                value={newUser.group} 
                onChange={e => setNewUser({...newUser, group: e.target.value})}
                style={styles.input}
              >
                <option value="fragmented">碎片化运动组</option>
                <option value="continuous">持续运动组</option>
              </select>
            </div>
            
            <div style={styles.formGroup}>
              <label style={styles.label}>初始密码</label>
              <input
                type="text"
                value={newUser.password}
                onChange={e => setNewUser({...newUser, password: e.target.value})}
                style={styles.input}
              />
            </div>
            
            <div style={styles.modalButtons}>
              <button style={styles.cancelBtn} onClick={() => setShowAddUser(false)}>取消</button>
              <button style={styles.confirmBtn} onClick={addUser}>确认添加</button>
            </div>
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
  logoIcon: {
    width: '44px',
    height: '44px',
    background: 'rgba(255,255,255,0.2)',
    borderRadius: '12px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '24px'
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
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(5, 1fr)',
    gap: '10px',
    padding: '12px'
  },
  statCard: {
    background: 'white',
    borderRadius: '12px',
    padding: '16px 10px',
    textAlign: 'center',
    boxShadow: '0 2px 12px rgba(0,0,0,0.06)'
  },
  statValue: {
    fontSize: '24px',
    fontWeight: 'bold',
    color: '#0066CC'
  },
  statLabel: {
    fontSize: '12px',
    color: '#666',
    marginTop: '4px'
  },
  exportBar: {
    display: 'flex',
    gap: '10px',
    padding: '0 12px',
    marginBottom: '12px'
  },
  exportBtn: {
    flex: 1,
    padding: '12px',
    background: '#0066CC',
    color: 'white',
    border: 'none',
    borderRadius: '10px',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer'
  },
  exportBtn2: {
    flex: 1,
    padding: '12px',
    background: '#4CAF50',
    color: 'white',
    border: 'none',
    borderRadius: '10px',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer'
  },
  tabs: {
    display: 'flex',
    padding: '0 12px',
    gap: '8px',
    marginBottom: '12px'
  },
  tab: {
    flex: 1,
    padding: '12px',
    background: 'white',
    border: 'none',
    borderRadius: '10px',
    fontSize: '14px',
    color: '#666',
    cursor: 'pointer',
    fontWeight: '500'
  },
  tabActive: {
    background: '#0066CC',
    color: 'white'
  },
  content: {
    padding: '0 12px'
  },
  actionBar: {
    marginBottom: '12px'
  },
  addBtn: {
    width: '100%',
    padding: '14px',
    background: '#4CAF50',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    fontSize: '15px',
    fontWeight: '600',
    cursor: 'pointer'
  },
  userList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px'
  },
  userItem: {
    background: 'white',
    borderRadius: '14px',
    padding: '16px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  userInfo: {
    flex: 1
  },
  userHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    marginBottom: '8px'
  },
  userName: {
    fontWeight: '600',
    fontSize: '16px'
  },
  userGroup: {
    padding: '4px 10px',
    borderRadius: '10px',
    fontSize: '12px'
  },
  userMeta: {
    fontSize: '13px',
    color: '#666',
    lineHeight: '1.6'
  },
  userStats: {
    marginTop: '4px',
    color: '#999'
  },
  deleteBtn: {
    padding: '8px',
    background: '#fee',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer'
  },
  dataView: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px'
  },
  userData: {
    background: 'white',
    borderRadius: '14px',
    padding: '16px'
  },
  userDataHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '12px',
    paddingBottom: '12px',
    borderBottom: '1px solid #eee'
  },
  dataUserName: {
    fontWeight: '600'
  },
  dataUserId: {
    color: '#999',
    fontSize: '13px',
    marginLeft: '6px'
  },
  recordCount: {
    fontSize: '13px',
    color: '#666',
    background: '#f5f5f5',
    padding: '4px 10px',
    borderRadius: '10px'
  },
  dataRecord: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '8px 0',
    fontSize: '14px',
    color: '#444'
  },
  dataType: {
    color: '#666',
    fontSize: '13px'
  },
  dataHr: {
    color: '#e91e63',
    fontWeight: '500',
    fontSize: '13px'
  },
  verified: {
    color: '#4CAF50'
  },
  unverified: {
    color: '#f44336'
  },
  overlay: {
    position: 'fixed',
    top: 0, left: 0, right: 0, bottom: 0,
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
    padding: '24px',
    width: '100%',
    maxWidth: '360px',
    maxHeight: '80vh',
    overflowY: 'auto'
  },
  modalTitle: {
    margin: '0 0 20px 0',
    fontSize: '18px'
  },
  formGroup: {
    marginBottom: '14px'
  },
  label: {
    display: 'block',
    fontSize: '13px',
    color: '#666',
    marginBottom: '4px'
  },
  input: {
    width: '100%',
    padding: '10px',
    border: '1px solid #ddd',
    borderRadius: '8px',
    fontSize: '14px'
  },
  modalButtons: {
    display: 'flex',
    gap: '12px',
    marginTop: '20px'
  },
  cancelBtn: {
    flex: 1,
    padding: '12px',
    border: '1px solid #ddd',
    background: 'white',
    borderRadius: '10px',
    fontSize: '15px',
    cursor: 'pointer'
  },
  confirmBtn: {
    flex: 1,
    padding: '12px',
    border: 'none',
    background: '#0066CC',
    color: 'white',
    borderRadius: '10px',
    fontSize: '15px',
    fontWeight: '600',
    cursor: 'pointer'
  }
}

export default AdminPanel
