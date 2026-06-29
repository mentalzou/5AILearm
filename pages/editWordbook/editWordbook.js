// pages/editWordbook/editWordbook.js
const app = getApp()
const baiduOcr = require('../../utils/baidu-ocr.js')

Page({
  data: {
    id: '',
    name: '',
    words: [],
    wordsWithStatus: [], // 带选中状态的词语列表
    manualWords: '',
    mode: 'edit', // 'edit' 或 'dictation'
    selectedWords: []
  },

  onLoad(options) {
    const { id, mode } = options

    this.setData({
      id,
      mode: mode || 'edit'
    })

    if (mode === 'dictation') {
      wx.setNavigationBarTitle({
        title: '选择听写词语'
      })
    }

    this.loadWordbook()
  },

  // 加载词库
  async loadWordbook() {
    try {
      const wordbook = await app.getWordbookById(this.data.id)

      if (wordbook) {
        const wordsWithStatus = wordbook.words.map(word => ({
          word,
          selected: false
        }))
        this.setData({
          name: wordbook.name,
          words: wordbook.words,
          wordsWithStatus
        })
      }
    } catch (error) {
      console.error('加载词库失败:', error)
    }
  },

  // 修改名称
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

    const uniqueWords = [...new Set(combinedWords.filter(word => word.trim()))]

    const wordsWithStatus = uniqueWords.map(word => ({
      word,
      selected: false
    }))

    this.setData({
      words: uniqueWords,
      wordsWithStatus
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

    const words = text.split(/[\n,，、;；\s]+/).filter(word => word.trim())
    this.addWords(words)

    this.setData({
      manualWords: ''
    })
  },

  // 删除词语
  onDeleteWord(e) {
    const index = e.currentTarget.dataset.index
    const wordsWithStatus = [...this.data.wordsWithStatus]
    const words = [...this.data.words]

    wordsWithStatus.splice(index, 1)
    words.splice(index, 1)

    this.setData({
      wordsWithStatus,
      words
    })
  },

  // 选中/取消选中词语
  onSelectWord(e) {
    const index = parseInt(e.currentTarget.dataset.index)
    const wordsWithStatus = [...this.data.wordsWithStatus]

    wordsWithStatus[index].selected = !wordsWithStatus[index].selected

    const selectedWords = wordsWithStatus
      .map((item, idx) => item.selected ? idx : -1)
      .filter(idx => idx !== -1)

    this.setData({
      wordsWithStatus,
      selectedWords
    })
  },

  // 全选
  onSelectAll() {
    const wordsWithStatus = this.data.wordsWithStatus.map(item => ({
      ...item,
      selected: true
    }))
    this.setData({
      wordsWithStatus,
      selectedWords: wordsWithStatus.map((_, index) => index)
    })
  },

  // 取消全选
  onDeselectAll() {
    const wordsWithStatus = this.data.wordsWithStatus.map(item => ({
      ...item,
      selected: false
    }))
    this.setData({
      wordsWithStatus,
      selectedWords: []
    })
  },

  // 随机选择
  onRandomSelect() {
    const totalCount = this.data.words.length

    if (totalCount === 0) {
      wx.showToast({ title: '词库中没有词语', icon: 'none' })
      return
    }

    wx.showModal({
      title: '随机选择',
      editable: true,
      placeholderText: `请输入选择数量 (1-${totalCount})`,
      success: (res) => {
        if (res.confirm && res.content) {
          const count = parseInt(res.content)

          if (isNaN(count) || count <= 0) {
            wx.showToast({ title: '请输入有效数字', icon: 'none' })
            return
          }

          if (count > totalCount) {
            wx.showToast({ title: `最多只能选择${totalCount}个词语`, icon: 'none' })
            return
          }

          this.performRandomSelect(count)
        }
      }
    })
  },

  // 执行随机选择
  performRandomSelect(count) {
    const wordsWithStatus = this.data.wordsWithStatus.map(item => ({
      ...item,
      selected: false
    }))

    const indices = Array.from({ length: wordsWithStatus.length }, (_, i) => i)

    // Fisher-Yates 洗牌算法
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[indices[i], indices[j]] = [indices[j], indices[i]]
    }

    const selectedIndices = indices.slice(0, count)

    selectedIndices.forEach(index => {
      wordsWithStatus[index].selected = true
    })

    this.setData({
      wordsWithStatus,
      selectedWords: selectedIndices
    })

    wx.showToast({ title: `已随机选择${count}个词语`, icon: 'success' })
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

      await app.updateWordbook(this.data.id, {
        name: name.trim(),
        words: words,
        updateTime: this.formatDate(new Date())
      })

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

  // 开始听写
  onStartDictation() {
    const selectedWords = this.data.selectedWords

    if (selectedWords.length === 0) {
      wx.showToast({ title: '请至少选择一个词语', icon: 'none' })
      return
    }

    const words = selectedWords.map(index => this.data.words[index])

    app.globalData.selectedWords = words

    wx.showModal({
      title: '选择语言',
      content: '请选择听写语言',
      confirmText: '中文',
      cancelText: '英文',
      success: (res) => {
        if (res.confirm) {
          app.globalData.language = 'chinese'
        } else {
          app.globalData.language = 'english'
        }

        app.globalData.currentIndex = 0
        app.globalData.userAnswers = []

        wx.redirectTo({
          url: '/pages/dictation/dictation'
        })
      }
    })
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
