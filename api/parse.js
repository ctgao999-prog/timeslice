export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const { text } = req.body
  if (!text || !text.trim()) {
    return res.status(400).json({ error: 'Missing text' })
  }

  const apiKey = process.env.QWEN_API_KEY || process.env.VITE_QWEN_API_KEY
  if (!apiKey) {
    return res.status(500).json({ error: 'API key not configured' })
  }

  const prompt = `你是一个时间记录助手。用户会用自然语言描述他做的事情，你需要从中提取结构化信息。

请严格按以下 JSON 格式返回，不要返回其他内容：
{
  "title": "事项标题（简短，去掉"了""写""开"等动词前缀）",
  "start_h": 开始小时（0-23的整数）,
  "start_m": 开始分钟（0或30，对齐到半小时）,
  "end_h": 结束小时（0-23的整数）,
  "end_m": 结束分钟（0或30，对齐到半小时）,
  "category": "分类（只能是以下之一：meeting/doc/issue/report/comm/other）",
  "date": "日期（YYYY-MM-DD格式，用户没指定就用今天的日期）"
}

分类规则：
- meeting：会议、评审、晨会、周会、对齐会
- doc：写文档、PRD、方案、报告、纪要、规划、PPT
- issue：bug、线上问题、异常、故障、紧急处理
- report：汇报、1v1、面谈
- comm：沟通、对接、讨论、回复消息/邮件
- other：其他

时间解析规则：
- "X点到Y点" → start=X, end=Y
- "X点开始，持续Z小时" → start=X, end=X+Z
- "花了Z小时做某事" → end=当前时间往前推，start=end-Z
- 如果用户说了"下午""晚上"，时间要+12
- 分钟对齐到0或30（如9:15→9:00或9:30，取最近的）
- 如果完全没有时间信息，默认 start_h=9, start_m=0, end_h=10, end_m=0

用户输入：${text}

今天日期：${new Date().toISOString().split('T')[0]}

只返回 JSON，不要其他内容。`

  try {
    const response = await fetch('https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'qwen-plus',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 200,
        temperature: 0.1,
      }),
    })

    const data = await response.json()

    if (data.choices && data.choices[0] && data.choices[0].message) {
      let content = data.choices[0].message.content.trim()
      // 提取 JSON（有时模型会包裹在 ```json 中）
      const jsonMatch = content.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0])
        return res.status(200).json(parsed)
      }
    }

    res.status(500).json({ error: 'AI 解析失败，请重试' })
  } catch (error) {
    console.error('AI parse error:', error)
    res.status(500).json({ error: 'AI 服务异常，请重试' })
  }
}
