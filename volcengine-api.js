const axios = require("axios");
const { Signer } = require("@volcengine/openapi");

class VolcengineVideoAPI {
  constructor(accessKeyId, secretAccessKey) {
    this.accessKeyId = accessKeyId;
    this.secretAccessKey = secretAccessKey;
    this.apiUrl = "https://visual.volcengineapi.com";
  }

  /**
   * 提交视频生成任务
   * @param {Object} params - 视频生成参数
   * @param {string} params.req_key - 请求key
   * @param {string} params.prompt - 提示词
   * @param {number} params.seed - 随机种子
   * @param {number} params.frames - 帧数，范围 25-241，必须满足 frames % 24 == 1
   * @param {string} params.aspect_ratio - 宽高比
   * @returns {Promise<Object>} - 返回任务ID等信息
   */
  async submitVideoTask(params) {
    const {
      req_key = "jimeng_t2v_v30_1080p",
      prompt,
      seed = -1,
      frames = 121,
      aspect_ratio = "16:9"
    } = params;

    // 验证 frames 参数: 必须满足 frames % 24 == 1，范围 25-241
    let validFrames = frames;
    if (validFrames < 25) validFrames = 25;
    if (validFrames > 241) validFrames = 241;
    // 调整到满足 frames % 24 == 1
    const remainder = validFrames % 24;
    if (remainder !== 1) {
      validFrames = validFrames - remainder + 1;
      if (validFrames > 241) validFrames = 241;
    }

    const requestBody = {
      req_key,
      prompt,
      seed,
      frames: validFrames,
      aspect_ratio
    };

    const openApiRequestData = {
      region: "cn-north-1",
      method: "POST",
      params: {
        Action: "CVSync2AsyncSubmitTask",
        Version: "2022-08-31",
      },
      headers: {
        Region: "cn-north-1",
        Service: "cv",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody),
    };

    // 使用官方SDK进行签名
    const signer = new Signer(openApiRequestData, "cv");
    signer.addAuthorization({
      accessKeyId: this.accessKeyId,
      secretKey: this.secretAccessKey,
    });

    console.log('提交任务请求头:', JSON.stringify(openApiRequestData.headers, null, 2));

    try {
      const response = await axios.post(this.apiUrl, openApiRequestData.body, {
        headers: openApiRequestData.headers,
        params: openApiRequestData.params,
      });
      return response.data;
    } catch (error) {
      const errorData = error.response?.data;
      const errorMessage = errorData?.ResponseMetadata?.Error?.Message || errorData?.message || error.message;
      
      const customError = new Error(`提交任务失败: ${errorMessage}`);
      customError.rawResponse = errorData || { message: error.message };
      customError.statusCode = error.response?.status;
      throw customError;
    }
  }

  /**
   * 查询视频生成任务结果
   * @param {string} taskId - 任务ID
   * @param {string} req_key - 请求key，需与提交任务时一致
   * @returns {Promise<Object>} - 返回任务状态和结果
   */
  async queryVideoTask(taskId, req_key = "jimeng_t2v_v30_1080p") {
    const requestBody = {
      req_key,
      task_id: taskId
    };
//https://visual.volcengineapi.com?Action=CVSync2AsyncGetResult&Version=2022-08-31
    const openApiRequestData = {
      region: "cn-north-1",
      method: "POST",
      params: {
        Action: "CVSync2AsyncGetResult",
        Version: "2022-08-31",
      },
      headers: {
        Region: "cn-north-1",
        Service: "cv",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody),
    };

    // 使用官方SDK进行签名 - 和提交任务完全一致的方式
    const signer = new Signer(openApiRequestData, "cv");
    signer.addAuthorization({
      accessKeyId: this.accessKeyId,
      secretKey: this.secretAccessKey,
    });

    console.log('查询任务请求参数:', JSON.stringify(openApiRequestData.params, null, 2));
    console.log('查询任务请求头:', JSON.stringify(openApiRequestData.headers, null, 2));
    console.log('查询任务请求体:', openApiRequestData.body);

    try {
      const response = await axios.post(this.apiUrl, openApiRequestData.body, {
        headers: openApiRequestData.headers,
        params: openApiRequestData.params,
      });
      console.log('查询任务响应:', JSON.stringify(response.data, null, 2));
      return response.data;
    } catch (error) {
      const errorData = error.response?.data;
      const errorMessage = errorData?.ResponseMetadata?.Error?.Message || errorData?.message || error.message;
      
      const customError = new Error(`查询任务失败: ${errorMessage}`);
      customError.rawResponse = errorData || { message: error.message };
      customError.statusCode = error.response?.status;
      throw customError;
    }
  }
}

module.exports = VolcengineVideoAPI;
