import { createClient } from '@supabase/supabase-js'

// Supabase 配置
const supabaseUrl = 'https://zfknjjmvclljbwjhqfwx.supabase.co'
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inpma25qam12Y2xsamJ3amhxZnd4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDIzOTg3MzEsImV4cCI6MjA1Nzk3NDczMX0.HOdWH4NIQzl6kgKRj14LoyTHKPq7r3_M0bY0OxPSdMA'

export const supabase = createClient(supabaseUrl, supabaseKey)

// 初始化数据库表
export const initDatabase = async () => {
  try {
    // 检查 users 表是否存在
    const { data, error } = await supabase
      .from('users')
      .select('count', { count: 'exact' })
      .limit(1)
    
    if (error) {
      console.log('数据库表检查:', error.message)
    }
  } catch (err) {
    console.log('数据库初始化:', err)
  }
}

// 用户相关操作
export const db = {
  // 创建用户
  async createUser(userId, userData) {
    const { data, error } = await supabase
      .from('users')
      .insert([
        {
          user_id: userId,
          password: userData.password,
          name: userData.name,
          student_id: userData.studentId,
          college: userData.college,
          major: userData.major,
          group: userData.group,
          register_date: new Date().toISOString()
        }
      ])
      .select()
    
    if (error) throw error
    return data[0]
  },

  // 获取用户
  async getUser(userId) {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('user_id', userId)
      .single()
    
    if (error) return null
    return data
  },

  // 获取所有用户
  async getAllUsers() {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .order('register_date', { ascending: false })
    
    if (error) throw error
    return data || []
  },

  // 检查用户是否存在
  async userExists(userId) {
    const user = await this.getUser(userId)
    return !!user
  }
}
