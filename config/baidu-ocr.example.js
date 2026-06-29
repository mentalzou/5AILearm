// 百度 OCR 配置文件示例
// 复制此文件为 baidu-ocr.js 并填写你的 API 凭证

module.exports = {
  // 百度 OCR API Key（必填）
  // 获取方式：
  // 1. 访问 https://cloud.baidu.com/
  // 2. 注册/登录账号
  // 3. 进入控制台 -> 文字识别 -> 创建应用
  // 4. 填写应用名称，选择文字识别服务
  // 5. 创建完成后，在应用列表中查看 API Key 和 Secret Key
  apiKey: '你的API_KEY',

  // 百度 OCR Secret Key（必填）
  secretKey: '你的SECRET_KEY',

  // Access Token 缓存时间（秒）
  tokenExpireTime: 2592000 // 30天
}
