import { useState, useEffect, useRef, useCallback } from 'react'

export function useMotionDetector() {
  const [isDetecting, setIsDetecting] = useState(false)
  const [progress, setProgress] = useState(0)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [heartRate, setHeartRate] = useState(null)
  
  const motionData = useRef([])
  const startTime = useRef(null)
  const animationFrame = useRef(null)
  const stepsStart = useRef(0)

  // 请求传感器权限
  const requestPermission = async () => {
    if (typeof DeviceMotionEvent !== 'undefined' && 
        typeof DeviceMotionEvent.requestPermission === 'function') {
      try {
        const permission = await DeviceMotionEvent.requestPermission()
        return permission === 'granted'
      } catch (e) {
        return false
      }
    }
    return true
  }

  // 获取步数（如果设备支持）
  const getStepCount = async () => {
    if ('getBattery' in navigator) {
      // 某些设备支持步数传感器
      return null
    }
    return null
  }

  // 分析运动数据 - 针对20秒冲刺爬楼优化
  const analyzeMotion = useCallback((data) => {
    if (data.length < 10) return { valid: false, score: 0, reason: '数据不足' }

    // 提取Z轴加速度 (垂直方向)
    const zValues = data.map(d => d.accelerationIncludingGravity?.z || 0)
    const yValues = data.map(d => d.accelerationIncludingGravity?.y || 0)
    
    // 计算总加速度变化
    const totalAccel = zValues.map((z, i) => {
      const y = yValues[i] || 0
      return Math.sqrt(z*z + y*y)
    })
    
    // 检测高强度运动特征
    const mean = totalAccel.reduce((a, b) => a + b, 0) / totalAccel.length
    const maxAccel = Math.max(...totalAccel)
    const minAccel = Math.min(...totalAccel)
    
    // 检测步伐频率 (冲刺爬楼应该有快速连续的垂直波动)
    let steps = 0
    let lastPeak = 0
    for (let i = 2; i < totalAccel.length - 2; i++) {
      if (totalAccel[i] > totalAccel[i-1] && 
          totalAccel[i] > totalAccel[i+1] && 
          totalAccel[i] > mean * 1.3 &&
          i - lastPeak > 3) {
        steps++
        lastPeak = i
      }
    }
    
    // 20秒冲刺应该至少有10-15步 (假设每步1.3秒)
    const estimatedSteps = steps
    
    // 评分算法 (针对20秒冲刺优化)
    let score = 0
    
    // 1. 运动强度 (0-40分)
    if (maxAccel > 15) score += 40
    else if (maxAccel > 12) score += 30
    else if (maxAccel > 9) score += 20
    else if (maxAccel > 6) score += 10
    
    // 2. 步伐频率 (0-40分) - 20秒内应有合理步数
    if (estimatedSteps >= 12) score += 40
    else if (estimatedSteps >= 8) score += 30
    else if (estimatedSteps >= 5) score += 20
    else score += estimatedSteps * 3
    
    // 3. 持续时间 (0-20分)
    const duration = data.length * (1000/60) // 估算毫秒
    if (duration >= 18000) score += 20 // 18秒以上
    else if (duration >= 15000) score += 15
    else if (duration >= 10000) score += 10
    
    return {
      valid: score >= 65,
      score,
      maxAccel: maxAccel.toFixed(2),
      estimatedSteps,
      duration: Math.round(duration / 1000),
      reason: score >= 65 ? '检测通过' : '运动强度或时长不足，请确保完成20秒冲刺'
    }
  }, [])

  const startDetection = async (targetDuration = 20000) => { // 20秒检测
    const hasPermission = await requestPermission()
    if (!hasPermission) {
      setError('需要传感器权限才能继续')
      return false
    }

    setIsDetecting(true)
    setProgress(0)
    setResult(null)
    setError(null)
    setHeartRate(null)
    motionData.current = []
    startTime.current = Date.now()

    const handleMotion = (event) => {
      motionData.current.push({
        acceleration: event.acceleration,
        accelerationIncludingGravity: event.accelerationIncludingGravity,
        rotationRate: event.rotationRate,
        timestamp: Date.now()
      })
    }

    window.addEventListener('devicemotion', handleMotion)

    // 进度动画
    const updateProgress = () => {
      const elapsed = Date.now() - startTime.current
      const pct = Math.min((elapsed / targetDuration) * 100, 100)
      setProgress(pct)
      
      if (elapsed < targetDuration) {
        animationFrame.current = requestAnimationFrame(updateProgress)
      } else {
        // 检测结束
        window.removeEventListener('devicemotion', handleMotion)
        const analysis = analyzeMotion(motionData.current)
        setResult(analysis)
        setIsDetecting(false)
      }
    }
    
    animationFrame.current = requestAnimationFrame(updateProgress)

    return () => {
      window.removeEventListener('devicemotion', handleMotion)
      if (animationFrame.current) {
        cancelAnimationFrame(animationFrame.current)
      }
    }
  }

  const stopDetection = useCallback(() => {
    if (animationFrame.current) {
      cancelAnimationFrame(animationFrame.current)
    }
    setIsDetecting(false)
    setProgress(0)
  }, [])

  useEffect(() => {
    return () => stopDetection()
  }, [stopDetection])

  return {
    isDetecting,
    progress,
    result,
    error,
    heartRate,
    setHeartRate,
    startDetection,
    stopDetection,
    motionData: motionData.current
  }
}
