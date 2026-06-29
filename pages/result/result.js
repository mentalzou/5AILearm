// pages/result/result.js
const app = getApp()

Page({
  data: {
    totalCount: 0,
    correctCount: 0,
    wrongCount: 0,
    accuracy: 0,
    resultList: [],
    language: 'chinese'
  },

  onLoad() {
    this.calculateResult()
  },

  // 计算结果
  calculateResult() {
    const words = app.globalData.selectedWords
    const userAnswers = app.globalData.userAnswers
    const language = app.globalData.language

    let correctCount = 0
    let wrongCount = 0
    let skippedCount = 0

    const resultList = words.map((word, index) => {
      const userAnswer = userAnswers[index] || ''
      const isSkipped = !userAnswer.trim()
      const isCorrect = !isSkipped && userAnswer.trim() === word.trim()

      if (isSkipped) {
        skippedCount++
      } else if (isCorrect) {
        correctCount++
      } else {
        wrongCount++
      }

      return {
        word: word,
        userAnswer: userAnswer,
        isCorrect: isCorrect,
        isWrong: !isCorrect && !isSkipped,
        isSkipped: isSkipped
      }
    })

    const totalCount = words.length
    const accuracy = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0

    this.setData({
      totalCount,
      correctCount,
      wrongCount,
      accuracy,
      resultList,
      language
    })

    // 保存历史记录
    this.saveHistoryRecord()
  },

  // 保存历史记录
  saveHistoryRecord() {
    const record = {
      id: Date.now().toString(),
      language: this.data.language === 'chinese' ? '中文' : '英文',
      wordCount: this.data.totalCount,
      correctCount: this.data.correctCount,
      accuracy: this.data.accuracy,
      words: this.data.resultList
    }

    app.saveHistoryRecord(record)
  },

  // 返回首页
  goHome() {
    wx.navigateBack({
      delta: 3,
      fail: () => {
        wx.redirectTo({
          url: '/pages/index/index'
        })
      }
    })
  },

  // 再听一次
  retry() {
    // 重置状态
    app.globalData.userAnswers = new Array(app.globalData.selectedWords.length).fill('')
    app.globalData.currentIndex = 0
    app.globalData.isPaused = false

    wx.redirectTo({
      url: '/pages/dictation/dictation'
    })
  }
})
