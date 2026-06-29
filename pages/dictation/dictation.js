// pages/dictation/dictation.js
const app = getApp()

Page({
  data: {
    total: 0,
    currentIndex: 0,
    progress: 0,
    currentWord: '',
    currentAnswer: '',
    completedCount: 0,
    completedList: [],
    showWord: false,
    language: 'chinese',
    isPlaying: false,
    started: false
  },

  onLoad() {
    const selectedWords = app.globalData.selectedWords
    const language = app.globalData.language

    // 从批量听写入口（全部听写/随机听写）进入时强制重置状态
    if (app.globalData.fromWordbook && app.globalData.autoPlay === false) {
      app.globalData.currentIndex = 0
      app.globalData.userAnswers = new Array(selectedWords.length).fill('')
    }

    this.setData({
      total: selectedWords.length,
      language: language,
      currentWord: selectedWords[0],
      currentIndex: 0,
      currentAnswer: '',
      completedCount: 0,
      completedList: [],
      showWord: false,
      progress: 0,
      started: false
    })

    wx.setNavigationBarTitle({
      title: language === 'chinese' ? '中文听写' : '英文听写'
    })

    // 初始化答案数组
    if (!app.globalData.userAnswers || app.globalData.userAnswers.length !== selectedWords.length) {
      app.globalData.userAnswers = new Array(selectedWords.length).fill('')
    }

    // 从批量听写进入时不自动播放第一个词
    const autoPlay = app.globalData.autoPlay !== false
    if (autoPlay) {
      this.playCurrentWord()
    }
  },

  onUnload() {
    // 页面卸载时停止语音
    this.stopVoice()
  },

  // 恢复状态
  restoreState() {
    const currentIndex = app.globalData.currentIndex
    const userAnswers = app.globalData.userAnswers

    // 计算已完成数量
    const completedList = []
    let completedCount = 0
    for (let i = 0; i < currentIndex; i++) {
      if (userAnswers[i]) {
        completedList.push('answered')
        completedCount++
      } else {
        completedList.push('skipped')
      }
    }

    this.setData({
      currentIndex,
      currentWord: app.globalData.selectedWords[currentIndex],
      currentAnswer: userAnswers[currentIndex] || '',
      completedCount,
      completedList,
      progress: (currentIndex / this.data.total) * 100,
      showWord: false
    })
  },

  // 切换显示/隐藏词语
  toggleShowWord() {
    this.setData({
      showWord: !this.data.showWord
    })
  },

  // 播放当前词语
  playCurrentWord() {
    const word = this.data.currentWord
    const language = this.data.language
    this.playWord(word, language)
  },

  // 播放词语
  playWord(word, language) {
    this.stopVoice()

    // 使用百度 TTS（更稳定的域名）
    const lang = language === 'chinese' ? 'zh' : 'en'
    const ttsUrl = `https://fanyi.baidu.com/gettts?lan=${lang}&text=${encodeURIComponent(word)}&spd=3&source=web`

    this.innerAudioContext = wx.createInnerAudioContext()
    this.innerAudioContext.src = ttsUrl
    this.innerAudioContext.autoplay = true

    this.setData({
      isPlaying: true
    })

    this.innerAudioContext.onPlay(() => {
      console.log('开始播放:', word)
    })

    this.innerAudioContext.onEnded(() => {
      console.log('播放结束')
      this.setData({
        isPlaying: false
      })
    })

    this.innerAudioContext.onError((err) => {
      console.error('播放失败:', err)
      this.setData({
        isPlaying: false
      })

      // 尝试备用方案
      this.playWordBackup(word, language)
    })
  },

  // 备用播放方案
  playWordBackup(word, language) {
    this.stopVoice()

    // 使用有道 TTS
    const lang = language === 'chinese' ? 'zh' : 'en'
    const ttsUrl = `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(word)}&type=${lang === 'zh' ? '2' : '1'}`

    this.innerAudioContext = wx.createInnerAudioContext()
    this.innerAudioContext.src = ttsUrl
    this.innerAudioContext.autoplay = true

    this.innerAudioContext.onEnded(() => {
      this.setData({
        isPlaying: false
      })
    })

    this.innerAudioContext.onError((err) => {
      console.error('备用方案也播放失败:', err)
      this.setData({
        isPlaying: false
      })
    })
  },

  // 停止语音
  stopVoice() {
    if (this.innerAudioContext) {
      this.innerAudioContext.stop()
      this.innerAudioContext.destroy()
      this.innerAudioContext = null
    }
  },

  // 输入答案
  onInput(e) {
    const answer = e.detail.value
    this.setData({
      currentAnswer: answer
    })

    // 保存答案
    app.globalData.userAnswers[this.data.currentIndex] = answer
  },

  // 上一个：回退并播放上一个词语
  onPrev() {
    const { currentIndex } = this.data
    if (currentIndex <= 0) return

    // 保存当前答案
    app.globalData.userAnswers[currentIndex] = this.data.currentAnswer

    const prevIndex = currentIndex - 1
    app.globalData.currentIndex = prevIndex

    this.setData({
      currentIndex: prevIndex,
      currentWord: app.globalData.selectedWords[prevIndex],
      currentAnswer: app.globalData.userAnswers[prevIndex] || '',
      progress: (prevIndex / this.data.total) * 100,
      showWord: false
    }, () => {
      this.playWord(app.globalData.selectedWords[prevIndex], this.data.language)
    })
  },

  // 下一个 / 开始听写
  onNext() {
    const { currentIndex, total, currentAnswer, started } = this.data

    // 首次点击"开始听写"：标记已开始并播放当前词语
    if (!started) {
      this.setData({ started: true })
      this.playCurrentWord()
      return
    }

    // 保存当前答案
    app.globalData.userAnswers[currentIndex] = currentAnswer

    // 更新完成列表
    const completedList = [...this.data.completedList]
    if (currentAnswer.trim()) {
      completedList.push('answered')
    } else {
      completedList.push('skipped')
    }

    // 如果是最后一个，跳转到结果页
    if (currentIndex >= total - 1) {
      this.finishDictation(completedList)
      return
    }

    // 进入下一个
    const nextIndex = currentIndex + 1
    app.globalData.currentIndex = nextIndex

    this.setData({
      currentIndex: nextIndex,
      currentWord: app.globalData.selectedWords[nextIndex],
      currentAnswer: app.globalData.userAnswers[nextIndex] || '',
      progress: ((nextIndex + 1) / total) * 100,
      completedCount: this.data.completedCount + 1,
      completedList,
      showWord: false
    }, () => {
      // setData 回调中播放新词语
      this.playWord(app.globalData.selectedWords[nextIndex], this.data.language)
    })
  },

  // 完成听写
  finishDictation(completedList) {
    const { currentIndex, currentAnswer } = this.data

    // 保存最后一个答案
    app.globalData.userAnswers[currentIndex] = currentAnswer

    // 更新完成列表
    if (currentAnswer.trim()) {
      completedList.push('answered')
    } else {
      completedList.push('skipped')
    }

    // 停止语音
    this.stopVoice()

    // 跳转到结果页
    wx.redirectTo({
      url: '/pages/result/result'
    })
  }
})
