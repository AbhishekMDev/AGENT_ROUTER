const { generateCaptcha } = require('../middleware/captcha');
const ApiResponse = require('../utils/apiResponse');

const captchaController = {
  generate(req, res) {
    const captcha = generateCaptcha();
    return ApiResponse.success(res, {
      captchaId: captcha.captchaId,
      svg: captcha.svg
    });
  }
};

module.exports = captchaController;
