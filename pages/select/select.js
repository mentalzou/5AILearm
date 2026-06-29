// pages/select/select.js
const app = getApp()

Page({
  data: {
    wordList: [],
    selectedCount: 0,
    allSelected: false
  },

  onLoad() {
    const wordList = app.globalData.wordList.map(word => ({
      word: word,
      selected: true
    }))

    this.setData({
      wordList,
      selectedCount: wordList.length,
      allSelected: wordList.length > 0
    })
  },

  // 切换单个词语选中状态
  toggleSelect(e) {
    const index = e.currentTarget.dataset.index
    const wordList = [...this.data.wordList]
    wordList[index].selected = !wordList[index].selected

    const selectedCount = wordList.filter(item => item.selected).length
    const allSelected = selectedCount === wordList.length && wordList.length > 0

    this.setData({
      wordList,
      selectedCount,
      allSelected
    })
  },

  // 全选
  selectAll() {
    const wordList = this.data.wordList.map(item => ({
      ...item,
      selected: true
    }))

    this.setData({
      wordList,
      selectedCount: wordList.length,
      allSelected: true
    })
  },

  // 取消全选
  cancelAll() {
    const wordList = this.data.wordList.map(item => ({
      ...item,
      selected: false
    }))

    this.setData({
      wordList,
      selectedCount: 0,
      allSelected: false
    })
  },

  // 开始听写
  startDictation() {
    if (this.data.selectedCount === 0) {
      wx.showToast({
        title: '请至少选择一个词语',
        icon: 'none'
      })
      return
    }

    // 保存用户选择的词语
    const selectedWords = this.data.wordList
      .filter(item => item.selected)
      .map(item => item.word)

    app.globalData.selectedWords = selectedWords
    app.globalData.userAnswers = new Array(selectedWords.length).fill('')
    app.globalData.currentIndex = 0
    app.globalData.isPaused = false

    wx.navigateTo({
      url: '/pages/dictation/dictation'
    })
  },

  // 返回
  goBack() {
    wx.navigateBack()
  }
})
