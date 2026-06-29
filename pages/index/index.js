// pages/index/index.js
const app = getApp()

Page({
  data: {
    isLoggedIn: false,
    userInfo: null
  },

  onShow() {
    // 检查登录状态并更新用户信息
    this.setData({
      isLoggedIn: app.globalData.isLoggedIn,
      userInfo: app.globalData.userInfo
    })
  },

  // 跳转到听写页面（需要登录）
  goToDictation(e) {
    if (!this.checkLogin()) return

    const language = e.currentTarget.dataset.language
    app.globalData.language = language
    app.globalData.wordList = []
    app.globalData.selectedWords = []
    app.globalData.userAnswers = []
    app.globalData.currentIndex = 0
    app.globalData.isPaused = false

    wx.navigateTo({
      url: '/pages/ocr/ocr'
    })
  },

  // 跳转到历史记录（需要登录）
  goToHistory() {
    if (!this.checkLogin()) return

    wx.navigateTo({
      url: '/pages/history/history'
    })
  },

  // 跳转到词库管理（需要登录）
  goToWordbook() {
    if (!this.checkLogin()) return

    wx.navigateTo({
      url: '/pages/wordbook/wordbook'
    })
  },

  // 退出登录
  onLogout() {
    wx.showModal({
      title: '提示',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          app.logout()
          this.setData({
            isLoggedIn: false,
            userInfo: null
          })

          // 跳转到登录页
          wx.reLaunch({
            url: '/pages/login/login'
          })
        }
      }
    })
  },

  // 检查登录状态
  checkLogin() {
    if (!app.globalData.isLoggedIn) {
      wx.showModal({
        title: '提示',
        content: '请先登录后再使用',
        confirmText: '去登录',
        success: (res) => {
          if (res.confirm) {
            wx.navigateTo({
              url: '/pages/login/login'
            })
          }
        }
      })
      return false
    }
    return true
  }
})
