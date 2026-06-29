// pages/history/history.js
const app = getApp()

Page({
  data: {
    historyList: []
  },

  onLoad() {
    this.loadHistory()
  },

  onShow() {
    this.loadHistory()
  },

  // 加载历史记录
  async loadHistory() {
    const history = await app.getHistoryRecords()

    // 使用数据库服务端时间戳格式化日期
    const historyList = history.map(item => ({
      ...item,
      showDetail: false,
      date: this.formatDate(item.createTime)
    }))

    this.setData({
      historyList
    })
  },

  // 格式化日期
  formatDate(dateVal) {
    try {
      // 数据库 createTime 可能是 Date 对象或 ISO 字符串
      const date = dateVal instanceof Date ? dateVal : new Date(dateVal)
      if (isNaN(date.getTime())) return ''

      const now = new Date()

      // 今天的记录
      if (date.toDateString() === now.toDateString()) {
        return `今天 ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`
      }

      // 昨天的记录
      const yesterday = new Date(now)
      yesterday.setDate(yesterday.getDate() - 1)
      if (date.toDateString() === yesterday.toDateString()) {
        return `昨天 ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`
      }

      // 其他日期
      return `${date.getMonth() + 1}月${date.getDate()}日 ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`
    } catch (e) {
      return ''
    }
  },

  // 展开/收起详情
  toggleDetail(e) {
    const id = e.currentTarget.dataset.id
    const historyList = this.data.historyList.map(item => ({
      ...item,
      showDetail: item.id === id ? !item.showDetail : false
    }))

    this.setData({
      historyList
    })
  },

  // 删除记录
  deleteRecord(e) {
    const id = e.currentTarget.dataset.id

    wx.showModal({
      title: '确认删除',
      content: '确定要删除这条记录吗？',
      success: (res) => {
        if (res.confirm) {
          app.deleteHistoryRecord(id)
          this.loadHistory()
          wx.showToast({
            title: '已删除',
            icon: 'success'
          })
        }
      }
    })
  },

  // 返回首页
  goHome() {
    wx.navigateBack({
      delta: 1,
      fail: () => {
        wx.redirectTo({
          url: '/pages/index/index'
        })
      }
    })
  }
})
