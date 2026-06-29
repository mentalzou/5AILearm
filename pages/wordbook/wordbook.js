// pages/wordbook/wordbook.js
const app = getApp()

Page({
  data: {
    wordbookList: [],
    showRandomDialog: false,
    randomInputValue: ''
  },

  onLoad() {
    this.loadWordbooks()
  },

  onShow() {
    this.loadWordbooks()
  },

  // 加载词库列表
  async loadWordbooks() {
    try {
      const wordbooks = await app.getWordbooks()
      this.setData({
        wordbookList: wordbooks.map(item => ({
          ...item,
          selected: false
        }))
      })
    } catch (error) {
      console.error('加载词库失败:', error)
    }
  },

  // 切换词库选择状态
  onToggleSelect(e) {
    const id = e.currentTarget.dataset.id
    const wordbookList = this.data.wordbookList.map(item => {
      if (item.id === id) {
        return {
          ...item,
          selected: !item.selected
        }
      }
      return item
    })
    this.setData({
      wordbookList
    })
  },

  // 创建新词库
  onCreateWordbook() {
    wx.navigateTo({
      url: '/pages/createWordbook/createWordbook'
    })
  },

  // 编辑词库
  onEditWordbook(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/editWordbook/editWordbook?id=${id}`
    })
  },

  // 删除词库
  onDeleteWordbook(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: '提示',
      content: '确定要删除这个词库吗？',
      success: (res) => {
        if (res.confirm) {
          this.deleteWordbook(id)
        }
      }
    })
  },

  // 执行删除
  async deleteWordbook(id) {
    try {
      await app.deleteWordbook(id)
      this.loadWordbooks()
    } catch (error) {
      console.error('删除词库失败:', error)
    }
  },

  // 使用词库进行听写
  onUseWordbook(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/editWordbook/editWordbook?id=${id}&mode=dictation`
    })
  },

  // 全部听写
  onDictationAll() {
    const selectedWordbooks = this.data.wordbookList.filter(item => item.selected)
    if (selectedWordbooks.length === 0) {
      wx.showToast({
        title: '请先选择词库',
        icon: 'none'
      })
      return
    }

    // 合并所有词库的词语
    const allWords = []
    selectedWordbooks.forEach(wordbook => {
      allWords.push(...wordbook.words)
    })

    if (allWords.length === 0) {
      wx.showToast({
        title: '选中的词库中没有词语',
        icon: 'none'
      })
      return
    }

    // 显示语言选择弹窗
    wx.showActionSheet({
      itemList: ['中文听写', '英文听写'],
      success: (res) => {
        const language = res.tapIndex === 0 ? 'chinese' : 'en'

        // 将词语设置到全局数据
        const app = getApp()
        app.globalData.selectedWords = allWords
        app.globalData.language = language
        app.globalData.fromWordbook = true
        app.globalData.wordbookNames = selectedWordbooks.map(wb => wb.name).join('、')
        app.globalData.currentIndex = 0
        app.globalData.userAnswers = new Array(allWords.length).fill('')
        app.globalData.autoPlay = false

        // 跳转到听写页面
        wx.redirectTo({
          url: '/pages/dictation/dictation'
        })
      }
    })
  },

  // 随机听写
  onDictationRandom() {
    const selectedWordbooks = this.data.wordbookList.filter(item => item.selected)
    if (selectedWordbooks.length === 0) {
      wx.showToast({
        title: '请先选择词库',
        icon: 'none'
      })
      return
    }

    this.setData({
      showRandomDialog: true,
      randomInputValue: ''
    })
  },

  onRandomInputChange(e) {
    this.setData({
      randomInputValue: e.detail.value
    })
  },

  onCancelRandomDialog() {
    this.setData({
      showRandomDialog: false,
      randomInputValue: ''
    })
  },

  onConfirmRandomDialog() {
    const count = parseInt(this.data.randomInputValue)
    if (isNaN(count) || count <= 0) {
      wx.showToast({
        title: '请输入有效的数量',
        icon: 'none'
      })
      return
    }

    this.setData({
      showRandomDialog: false,
      randomInputValue: ''
    })

    const selectedWordbooks = this.data.wordbookList.filter(item => item.selected)

    // 从每个词库中随机抽取指定数量词语
    const allWords = []
    selectedWordbooks.forEach(wordbook => {
      const words = wordbook.words
      const shuffled = this.shuffleArray([...words])
      const selectCount = Math.min(count, words.length)
      allWords.push(...shuffled.slice(0, selectCount))
    })

    if (allWords.length === 0) {
      wx.showToast({
        title: '选中的词库中没有词语',
        icon: 'none'
      })
      return
    }

    // 显示语言选择弹窗
    wx.showActionSheet({
      itemList: ['中文听写', '英文听写'],
      success: (res) => {
        const language = res.tapIndex === 0 ? 'chinese' : 'en'

        // 将词语设置到全局数据
        const app = getApp()
        app.globalData.selectedWords = allWords
        app.globalData.language = language
        app.globalData.fromWordbook = true
        app.globalData.wordbookNames = selectedWordbooks.map(wb => wb.name).join('、')
        app.globalData.currentIndex = 0
        app.globalData.userAnswers = new Array(allWords.length).fill('')
        app.globalData.autoPlay = false

        // 跳转到听写页面
        wx.redirectTo({
          url: '/pages/dictation/dictation'
        })
      }
    })
  },

  // Fisher-Yates 洗牌算法
  shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[array[i], array[j]] = [array[j], array[i]]
    }
    return array
  }
})
