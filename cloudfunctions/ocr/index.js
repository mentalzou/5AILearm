// cloudfunctions/ocr/index.js
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

exports.main = async (event, context) => {
  try {
    const { type, imgUrl } = event

    // 调用微信 OCR 接口
    let result
    if (type === 'ocr.general') {
      // 中文 OCR
      result = await cloud.ocr.general({
        imgUrl: imgUrl
      })
    } else if (type === 'ocr.english') {
      // 英文 OCR
      result = await cloud.ocr.english({
        imgUrl: imgUrl
      })
    } else {
      throw new Error('不支持的 OCR 类型')
    }

    return {
      success: true,
      items: result.items || []
    }
  } catch (err) {
    console.error('OCR 调用失败', err)
    return {
      success: false,
      error: err.message
    }
  }
}
