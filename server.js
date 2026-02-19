require('dotenv').config();
const express = require('express');
const path = require('path');
const VolcengineVideoAPI = require('./volcengine-api');

const app = express();
const port = process.env.PORT || 3000;

// 中间件
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// 初始化API客户端
const videoAPI = new VolcengineVideoAPI(
  process.env.ACCESS_KEY_ID,
  process.env.SECRET_ACCESS_KEY
);

// 路由：首页
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// 路由：提交视频生成任务
app.post('/api/submit', async (req, res) => {
  try {
    const { prompt, req_key, aspect_ratio, frames, seed } = req.body;

    // 参数验证
    if (!prompt || prompt.trim() === '') {
      return res.status(400).json({
        success: false,
        error: '提示词不能为空'
      });
    }

    // 调用API提交任务
    const result = await videoAPI.submitVideoTask({
      req_key: req_key || 'jimeng_t2v_v30_720p',
      prompt: prompt.trim(),
      seed: seed || -1,
      frames: frames || 121,
      aspect_ratio: aspect_ratio || '16:9'
    });

    // 检查响应状态
    if (result.code === 10000 && result.data && result.data.task_id) {
      res.json({
        success: true,
        data: {
          task_id: result.data.task_id,
          message: '任务提交成功'
        },
        raw_response: result  // 返回完整的原始API响应
      });
    } else {
      res.status(500).json({
        success: false,
        error: result.message || '任务提交失败',
        raw_response: result  // 返回完整的原始API响应用于调试
      });
    }
  } catch (error) {
    console.error('提交任务错误:', error);
    res.status(500).json({
      success: false,
      error: error.message || '服务器内部错误',
      raw_error: error.rawResponse || null,
      status_code: error.statusCode || null
    });
  }
});

// 路由：查询视频生成任务状态
app.get('/api/query/:taskId', async (req, res) => {
  try {
    const { taskId } = req.params;
    const { req_key } = req.query;

    if (!taskId) {
      return res.status(400).json({
        success: false,
        error: '任务ID不能为空'
      });
    }

    // 调用API查询任务，传入 req_key 确保一致性
    const result = await videoAPI.queryVideoTask(taskId, req_key);

    // 检查响应状态
    if (result.code === 10000 && result.data) {
      const taskData = result.data;
      
      // 解析任务状态
      let status = 'pending';
      let videoUrl = null;

      if (taskData.status === 'done' || taskData.task_status === 'done') {
        status = 'done';
        // 视频URL可能在不同字段中
        videoUrl = taskData.video_url || 
                   taskData.video_urls?.[0] || 
                   taskData.result?.video_url ||
                   taskData.result?.video_urls?.[0] ||
                   null;
      } else if (taskData.status === 'failed' || taskData.task_status === 'failed') {
        status = 'failed';
      } else if (taskData.status === 'processing' || taskData.task_status === 'processing') {
        status = 'processing';
      }

      res.json({
        success: true,
        data: {
          task_id: taskId,
          status: status,
          video_url: videoUrl,
          raw_data: taskData
        }
      });
    } else {
      res.status(500).json({
        success: false,
        error: result.message || '查询任务失败'
      });
    }
  } catch (error) {
    console.error('查询任务错误:', error);
    res.status(500).json({
      success: false,
      error: error.message || '服务器内部错误',
      raw_error: error.rawResponse || null,
      status_code: error.statusCode || null
    });
  }
});

// 启动服务器
app.listen(port, () => {
  console.log(`\n========================================`);
  console.log(`🚀 火山引擎视频生成服务已启动`);
  console.log(`========================================`);
  console.log(`📍 本地访问地址: http://localhost:${port}`);
  console.log(`📍 网络访问地址: http://0.0.0.0:${port}`);
  console.log(`========================================\n`);
});

// 错误处理
process.on('uncaughtException', (error) => {
  console.error('未捕获的异常:', error);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('未处理的Promise拒绝:', reason);
});
