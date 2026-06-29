// pages/ocr/ocr.js
const app = getApp()
const baiduOCR = require('../../utils/baidu-ocr.js')

Page({
  data: {
    language: 'chinese',
    imagePath: '',
    wordList: [],
    isRecognizing: false,
    showEditModal: false,
    editingIndex: -1,
    editingWord: ''
  },

  onLoad() {
    this.setData({
      language: app.globalData.language,
      wordList: [...app.globalData.wordList]
    })

    wx.setNavigationBarTitle({
      title: this.data.language === 'chinese' ? '中文听写' : '英文听写'
    })
  },

  // 拍照
  takePhoto() {
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['camera', 'album'],
      success: (res) => {
        const tempFilePath = res.tempFilePaths[0]
        this.setData({
          imagePath: tempFilePath,
          isRecognizing: true
        })
        this.recognizeImage(tempFilePath)
      },
      fail: (err) => {
        if (err.errMsg.includes('cancel')) {
          return
        }
        wx.showToast({
          title: '选择图片失败',
          icon: 'none'
        })
      }
    })
  },

  // OCR 识别图片
  async recognizeImage(imagePath) {
    wx.showLoading({
      title: '识别中...'
    })

    const language = this.data.language

    try {
      // 根据语言选择识别接口
      const ocrType = language === 'chinese' ? 'CHS' : 'ENG'

      // 调用百度 OCR
      const result = await baiduOCR.recognizeTextAccurate(imagePath, ocrType)

      wx.hideLoading()
      this.setData({
        isRecognizing: false
      })

      if (result.success && result.items && result.items.length > 0) {
        // 提取识别结果
        const words = this.extractWords(result.items, language)

        if (words.length > 0) {
          this.setData({
            wordList: words
          })
          wx.showToast({
            title: `识别到 ${words.length} 个词语`,
            icon: 'success'
          })
        } else {
          wx.showToast({
            title: '未识别到有效词语',
            icon: 'none'
          })
        }
      } else {
        throw new Error('识别失败')
      }
    } catch (err) {
      wx.hideLoading()
      this.setData({
        isRecognizing: false
      })

      console.error('OCR 识别失败', err)

      // 检查是否是域名问题
      if (err.errMsg && err.errMsg.includes('domain')) {
        wx.showModal({
          title: '域名未配置',
          content: '请在微信开发者工具中：\n1. 点击右上角"详情"\n2. 选择"本地设置"\n3. 勾选"不校验合法域名"\n\n或者在小程序后台配置百度 OCR 域名：\naip.baidubce.com',
          confirmText: '知道了',
          showCancel: false,
          success: () => {
            // 使用模拟数据
            this.useMockData()
          }
        })
        return
      }

      // 检查是否是配置问题
      if (err.message && err.message.includes('API')) {
        wx.showModal({
          title: 'OCR 配置错误',
          content: '请先在 utils/baidu-ocr.js 中填写你的百度 OCR API Key 和 Secret Key',
          showCancel: false,
          success: () => {
            this.useMockData()
          }
        })
        return
      }

      if (err.message && err.message.includes('Token')) {
        wx.showToast({
          title: 'Token 获取失败，请检查 API Key',
          icon: 'none',
          duration: 3000
        })
        this.useMockData()
        return
      }

      // 其他错误，使用模拟数据
      wx.showToast({
        title: '识别失败，使用模拟数据',
        icon: 'none',
        duration: 2000
      })
      this.useMockData()
    }
  },

  // 提取词语
  extractWords(items, language) {
    const words = []
    const seen = new Set()

    items.forEach(item => {
      if (item.text) {
        let text = item.text.trim()

        // 中文：提取2-4个字的词语
        if (language === 'chinese') {
          // 移除标点符号
          text = text.replace(/[^\u4e00-\u9fa5]/g, '')
          if (text.length >= 2 && text.length <= 4) {
            if (!seen.has(text)) {
              seen.add(text)
              words.push(text)
            }
          }
        }
        // 英文：提取单词
        else {
          // 移除特殊字符，只保留字母
          text = text.replace(/[^a-zA-Z\s]/g, '').trim()
          const wordList = text.split(/\s+/).filter(w => w.length > 0)

          wordList.forEach(word => {
            if (word.length >= 2 && !seen.has(word)) {
              seen.add(word)
              words.push(word)
            }
          })
        }
      }
    })

    return words
  },

  // 使用模拟数据（当 OCR 不可用时）
  useMockData() {
    const mockWords = this.data.language === 'chinese'
      ? ['春天', '学习', '进步', '快乐', '友谊', '知识', '勇敢', '坚持', '梦想', '希望']
      : ['apple', 'banana', 'orange', 'grape', 'mango', 'happy', 'study', 'learn', 'think', 'write']

    this.setData({
      wordList: mockWords
    })

    // 不显示提示消息
  },

  // 编辑词语
  editWord(e) {
    const index = e.currentTarget.dataset.index
    this.setData({
      showEditModal: true,
      editingIndex: index,
      editingWord: this.data.wordList[index]
    })
  },

  // 输入编辑内容
  onEditInput(e) {
    this.setData({
      editingWord: e.detail.value
    })
  },

  // 取消编辑
  cancelEdit() {
    this.setData({
      showEditModal: false,
      editingIndex: -1,
      editingWord: ''
    })
  },

  // 确认编辑
  confirmEdit() {
    if (!this.data.editingWord.trim()) {
      wx.showToast({
        title: '词语不能为空',
        icon: 'none'
      })
      return
    }

    const wordList = [...this.data.wordList]
    wordList[this.data.editingIndex] = this.data.editingWord.trim()

    this.setData({
      wordList,
      showEditModal: false,
      editingIndex: -1,
      editingWord: ''
    })
  },

  // 删除词语
  deleteWord(e) {
    const index = e.currentTarget.dataset.index
    const wordList = [...this.data.wordList]
    wordList.splice(index, 1)

    this.setData({
      wordList
    })
  },

  // 确认词语，下一步
  confirmWords() {
    if (this.data.wordList.length === 0) {
      wx.showToast({
        title: '请先识别词语',
        icon: 'none'
      })
      return
    }

    app.globalData.wordList = [...this.data.wordList]

    wx.navigateTo({
      url: '/pages/select/select'
    })
  }
})
