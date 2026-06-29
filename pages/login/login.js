// pages/login/login.js
const app = getApp()

Page({
  data: {
    loading: false
  },

  onShow() {
    // 如果已登录，直接跳转到首页
    if (app.globalData.isLoggedIn) {
      wx.reLaunch({
        url: '/pages/index/index'
      })
    }
  },

  // 微信登录（getUserProfile 必须在用户 tap 事件中直接调用）
  onLogin() {
    this.setData({ loading: true })

    // 必须直接在 tap 回调中调用 getUserProfile
    wx.getUserProfile({
      desc: '用于完善用户信息',
      success: (profileRes) => {
        // 获取用户信息成功后再调 wx.login
        app.wxLogin()
          .then(() => {
            const loginInfo = app.saveLoginInfo(profileRes.userInfo)

            wx.showToast({
              title: '登录成功',
              icon: 'success'
            })

            setTimeout(() => {
              wx.reLaunch({
                url: '/pages/index/index'
              })
            }, 1000)
          })
          .catch((err) => {
            console.error('登录失败:', err)
            wx.showToast({
              title: '登录失败，请重试',
              icon: 'none'
            })
          })
          .finally(() => {
            this.setData({ loading: false })
          })
      },
      fail: (err) => {
        console.error('获取用户信息失败:', err)
        this.setData({ loading: false })
        wx.showToast({
          title: '需要授权才能使用',
          icon: 'none'
        })
      }
    })
  }
})
