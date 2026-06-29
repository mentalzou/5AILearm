// app.js
App({
  globalData: {
    // 当前听写语言类型：chinese/en
    language: 'chinese',
    // OCR 识别的词语列表
    wordList: [],
    // 用户选择的听写词语索引列表
    selectedWords: [],
    // 用户答案
    userAnswers: [],
    // 当前听写进度
    currentIndex: 0,
    // 是否暂停
    isPaused: false,
    // 用户信息
    userInfo: null,
    // 是否已登录
    isLoggedIn: false,
    // 当前用户ID（用于数据隔离）
    userId: ''
  },

  onLaunch() {
    console.log('听写小程序启动')
    // 初始化云开发
    this.initCloud()
    // 检查登录状态
    this.checkLoginStatus()
  },

  // 初始化云开发
  initCloud() {
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力')
      return
    }
    wx.cloud.init({
      env: 'cloud1-d1gaf3pzt6c3982e7', // 云开发环境 ID，请在微信公众平台配置 tingxie-env
      traceUser: true,
    })
    this.db = wx.cloud.database()
    console.log('云开发初始化成功')
  },

  // 检查登录状态
  checkLoginStatus() {
    try {
      const userInfo = wx.getStorageSync('user_info')
      const userId = wx.getStorageSync('user_id')
      if (userInfo && userId) {
        this.globalData.isLoggedIn = true
        this.globalData.userInfo = JSON.parse(userInfo)
        this.globalData.userId = userId
      }
    } catch (e) {
      console.error('检查登录状态失败', e)
    }
  },

  // 微信登录（getUserProfile 必须在用户点击事件中直接调用）
  wxLogin() {
    return new Promise((resolve, reject) => {
      wx.login({
        success: (loginRes) => {
          if (loginRes.code) {
            resolve({ code: loginRes.code })
          } else {
            reject(new Error('wx.login 失败'))
          }
        },
        fail: (err) => {
          console.error('微信登录失败', err)
          reject(err)
        }
      })
    })
  },

  // 保存登录信息（复用已有 userId，保证同一设备数据不丢失）
  saveLoginInfo(userInfo) {
    let userId = wx.getStorageSync('user_id')
    if (!userId) {
      userId = 'user_' + Date.now()
    }

    wx.setStorageSync('user_id', userId)
    wx.setStorageSync('user_info', JSON.stringify(userInfo))

    this.globalData.isLoggedIn = true
    this.globalData.userInfo = userInfo
    this.globalData.userId = userId

    return { userId, userInfo }
  },

  // 登出（保留 userId，确保数据不丢失）
  logout() {
    wx.removeStorageSync('user_info')

    this.globalData.isLoggedIn = false
    this.globalData.userInfo = null
    // 不清除 userId，保证同一设备数据始终关联到同一个 ID
  },

  // ========== 词库数据库操作 ==========

  // 获取词库列表（按用户隔离）
  getWordbooks() {
    return this.db.collection('wordbooks').where({
      userId: this.globalData.userId
    }).orderBy('updateTime', 'desc').get().then(res => res.data)
  },

  // 根据ID获取单个词库
  getWordbookById(id) {
    return this.db.collection('wordbooks').where({
      id: id,
      userId: this.globalData.userId
    }).get().then(res => res.data[0] || null)
  },

  // 创建词库
  addWordbook(wordbook) {
    return this.db.collection('wordbooks').add({
      data: wordbook
    })
  },

  // 更新词库
  updateWordbook(id, data) {
    return this.db.collection('wordbooks').where({
      id: id,
      userId: this.globalData.userId
    }).update({
      data: data
    })
  },

  // 删除词库
  deleteWordbook(id) {
    return this.db.collection('wordbooks').where({
      id: id,
      userId: this.globalData.userId
    }).remove()
  },

  // ========== 历史记录数据库操作 ==========

  // 保存历史记录
  saveHistoryRecord(record) {
    return this.db.collection('dictation_history').add({
      data: {
        ...record,
        userId: this.globalData.userId,
        createTime: this.db.serverDate()
      }
    }).then(() => true).catch(e => {
      console.error('保存历史记录失败', e)
      return false
    })
  },

  // 获取历史记录（按用户隔离，最多50条）
  getHistoryRecords() {
    return this.db.collection('dictation_history').where({
      userId: this.globalData.userId
    }).orderBy('createTime', 'desc').limit(50).get().then(res => res.data).catch(e => {
      console.error('获取历史记录失败', e)
      return []
    })
  },

  // 删除历史记录
  deleteHistoryRecord(id) {
    return this.db.collection('dictation_history').where({
      id: id,
      userId: this.globalData.userId
    }).remove().then(() => true).catch(e => {
      console.error('删除历史记录失败', e)
      return false
    })
  }
})
