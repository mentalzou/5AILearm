// pages/createWordbook/createWordbook.js
const app = getApp()
const baiduOcr = require('../../utils/baidu-ocr.js')

Page({
  data: {
    name: '',
    words: [],
    manualWords: ''
  },

  // 输入词库名称
  onNameInput(e) {
    this.setData({
      name: e.detail.value
    })
  },

  // 拍照识别
  onTakePhoto() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['camera'],
      success: (res) => {
        const tempFilePath = res.tempFiles[0].tempFilePath
        this.recognizeImage(tempFilePath)
      }
    })
  },

  // 选择图片
  onChooseImage() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album'],
      success: (res) => {
        const tempFilePath = res.tempFiles[0].tempFilePath
        this.recognizeImage(tempFilePath)
      }
    })
  },

  // OCR 识别
  recognizeImage(filePath) {
    wx.showLoading({ title: '识别中...' })

    // 将图片转为 base64
    wx.getFileSystemManager().readFile({
      filePath,
      encoding: 'base64',
      success: (res) => {
        const base64Image = res.data
        this.performOCR(base64Image)
      },
      fail: (err) => {
        wx.hideLoading()
        console.error('读取图片失败:', err)
      }
    })
  },

  // 执行 OCR
  performOCR(base64Image) {
    baiduOcr.generalBasic({
      image: base64Image
    }, {
      success: (res) => {
        wx.hideLoading()
        const words = res.words_result.map(item => item.words).filter(word => word.trim())
        this.addWords(words)
      },
      fail: (err) => {
        wx.hideLoading()
        console.error('OCR 识别失败:', err)
      }
    })
  },

  // 添加词语
  addWords(newWords) {
    const existingWords = this.data.words
    const combinedWords = [...existingWords, ...newWords]

    // 去重
    const uniqueWords = [...new Set(combinedWords.filter(word => word.trim()))]

    this.setData({
      words: uniqueWords
    })
  },

  // 手动输入词语
  onManualWordsInput(e) {
    this.setData({
      manualWords: e.detail.value
    })
  },

  // 添加手动输入的词语
  onAddManualWords() {
    const text = this.data.manualWords.trim()
    if (!text) {
      return
    }

    // 按换行符分割
    const words = text.split(/[\n,，、;；\s]+/).filter(word => word.trim())
    this.addWords(words)

    this.setData({
      manualWords: ''
    })
  },

  // 删除词语
  onDeleteWord(e) {
    const index = e.currentTarget.dataset.index
    const words = [...this.data.words]
    words.splice(index, 1)
    this.setData({
      words
    })
  },

  // 保存词库
  async onSave() {
    const { name, words } = this.data

    if (!name.trim()) {
      wx.showToast({ title: '请输入词库名称', icon: 'none' })
      return
    }

    if (words.length === 0) {
      wx.showToast({ title: '请至少添加一个词语', icon: 'none' })
      return
    }

    try {
      wx.showLoading({ title: '保存中...' })

      const newWordbook = {
        id: Date.now().toString(),
        name: name.trim(),
        words: words,
        createTime: this.formatDate(new Date()),
        updateTime: this.formatDate(new Date()),
        userId: app.globalData.userId
      }

      await app.addWordbook(newWordbook)

      wx.hideLoading()
      wx.showToast({ title: '保存成功', icon: 'success' })

      setTimeout(() => {
        wx.navigateBack()
      }, 1500)

    } catch (error) {
      wx.hideLoading()
      console.error('保存词库失败:', error)
      wx.showToast({ title: '保存失败', icon: 'none' })
    }
  },

  // 格式化日期
  formatDate(date) {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    const hour = String(date.getHours()).padStart(2, '0')
    const minute = String(date.getMinutes()).padStart(2, '0')
    const second = String(date.getSeconds()).padStart(2, '0')
    return `${year}-${month}-${day} ${hour}:${minute}:${second}`
  }
})
