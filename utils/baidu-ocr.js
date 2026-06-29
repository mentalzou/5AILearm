// 百度 OCR 工具类

// ==================== 配置区域 ====================
// 请在这里填写你的百度 OCR API 凭证
const CONFIG = {
  // 百度 OCR API Key（必填）
  // 获取方式：https://cloud.baidu.com/product/ocr
  apiKey: 'THsCylI8zgir5Gj1vwyHz6kX',

  // 百度 OCR Secret Key（必填）
  secretKey: '2uBfvWjJW6IJ3jyDr0fNgOH9cY2hmtbB',

  // Access Token 缓存时间（秒）
  tokenExpireTime: 2592000 // 30天
}
// ================================================

class BaiduOCR {
  constructor() {
    this.accessToken = ''
    this.tokenExpireTime = 0
  }

  // 获取 Access Token
  async getAccessToken() {
    // 检查缓存是否有效
    const now = Math.floor(Date.now() / 1000)
    const cachedToken = wx.getStorageSync('baidu_access_token')
    const cachedExpire = wx.getStorageSync('baidu_token_expire') || 0

    if (cachedToken && cachedExpire > now) {
      return cachedToken
    }

    // 检查配置是否已填写
    if (!CONFIG.apiKey || CONFIG.apiKey === 'YOUR_API_KEY' ||
        !CONFIG.secretKey || CONFIG.secretKey === 'YOUR_SECRET_KEY') {
      throw new Error('API')
    }

    // 请求新的 Access Token
    return new Promise((resolve, reject) => {
      wx.request({
        url: 'https://aip.baidubce.com/oauth/2.0/token',
        method: 'POST',
        header: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        data: {
          grant_type: 'client_credentials',
          client_id: CONFIG.apiKey,
          client_secret: CONFIG.secretKey
        },
        success: (res) => {
          if (res.data.access_token) {
            const accessToken = res.data.access_token
            const expiresIn = res.data.expires_in || 2592000

            // 缓存 Token
            wx.setStorageSync('baidu_access_token', accessToken)
            wx.setStorageSync('baidu_token_expire', now + expiresIn - 300) // 提前5分钟过期

            this.accessToken = accessToken
            this.tokenExpireTime = now + expiresIn
            resolve(accessToken)
          } else {
            reject(new Error('获取 Access Token 失败'))
          }
        },
        fail: (err) => {
          reject(err)
        }
      })
    })
  }

  // 图片转 Base64
  imageToBase64(filePath) {
    return new Promise((resolve, reject) => {
      wx.getFileSystemManager().readFile({
        filePath: filePath,
        encoding: 'base64',
        success: (res) => {
          resolve(res.data)
        },
        fail: (err) => {
          reject(err)
        }
      })
    })
  }

  // 通用文字识别（含位置信息）
  async recognizeText(imagePath, language = 'CHN_ENG') {
    try {
      const accessToken = await this.getAccessToken()
      const base64Image = await this.imageToBase64(imagePath)

      return new Promise((resolve, reject) => {
        wx.request({
          url: `https://aip.baidubce.com/rest/2.0/ocr/v1/general_basic?access_token=${accessToken}`,
          method: 'POST',
          header: {
            'Content-Type': 'application/x-www-form-urlencoded'
          },
          data: {
            image: base64Image,
            language_type: language, // CHN_ENG:中英文混合, ENG:英文, CHS:仅中文
            detect_direction: true, // 检测图像朝向
            probability: true // 返回识别结果中每一行的置信度
          },
          success: (res) => {
            if (res.data.words_result) {
              resolve({
                success: true,
                items: res.data.words_result.map(item => ({
                  text: item.words,
                  confidence: item.probability ? item.probability.average : 0
                }))
              })
            } else {
              reject(new Error(res.data.error_msg || '识别失败'))
            }
          },
          fail: (err) => {
            reject(err)
          }
        })
      })
    } catch (err) {
      throw err
    }
  }

  // 通用文字识别（高精度版）
  async recognizeTextAccurate(imagePath, language = 'CHN_ENG') {
    try {
      const accessToken = await this.getAccessToken()
      const base64Image = await this.imageToBase64(imagePath)

      return new Promise((resolve, reject) => {
        wx.request({
          url: `https://aip.baidubce.com/rest/2.0/ocr/v1/accurate_basic?access_token=${accessToken}`,
          method: 'POST',
          header: {
            'Content-Type': 'application/x-www-form-urlencoded'
          },
          data: {
            image: base64Image,
            language_type: language,
            detect_direction: true,
            probability: true
          },
          success: (res) => {
            if (res.data.words_result) {
              resolve({
                success: true,
                items: res.data.words_result.map(item => ({
                  text: item.words,
                  confidence: item.probability ? item.probability.average : 0
                }))
              })
            } else {
              reject(new Error(res.data.error_msg || '识别失败'))
            }
          },
          fail: (err) => {
            reject(err)
          }
        })
      })
    } catch (err) {
      throw err
    }
  }

  // 网络图片文字识别
  async recognizeUrl(imageUrl, language = 'CHN_ENG') {
    try {
      const accessToken = await this.getAccessToken()

      return new Promise((resolve, reject) => {
        wx.request({
          url: `https://aip.baidubce.com/rest/2.0/ocr/v1/webimage?access_token=${accessToken}`,
          method: 'POST',
          header: {
            'Content-Type': 'application/x-www-form-urlencoded'
          },
          data: {
            url: imageUrl,
            language_type: language,
            detect_direction: true,
            probability: true
          },
          success: (res) => {
            if (res.data.words_result) {
              resolve({
                success: true,
                items: res.data.words_result.map(item => ({
                  text: item.words,
                  confidence: item.probability ? item.probability.average : 0
                }))
              })
            } else {
              reject(new Error(res.data.error_msg || '识别失败'))
            }
          },
          fail: (err) => {
            reject(err)
          }
        })
      })
    } catch (err) {
      throw err
    }
  }
}

// 导出单例
const baiduOCR = new BaiduOCR()

module.exports = baiduOCR
