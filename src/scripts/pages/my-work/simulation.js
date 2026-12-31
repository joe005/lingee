export function simulateWorkReply(message, goal) {
  const subject = String(goal || '当前任务')
    .split('\n')[0]
    .slice(0, 160);
  if (/结构|大纲|框架|提纲|怎么写|工作说明|列出|草稿/.test(message)) {
    return [
      '【模拟】以下是一份可编辑的工作说明提纲。',
      '1. 目标：' + subject,
      '2. 范围：说明本次要完成的事项、涉及的对象和已知限制。',
      '3. 分工与步骤：列出当前处理人、前置成果和下一位接手人。',
      '4. 交付与验收：写明成果形式、核对项和待确认的问题。',
    ].join('\n');
  }
  if (/验收|检查|核对|风险/.test(message)) {
    return (
      '【模拟】建议按这三项核对「' +
      subject +
      '」：目标是否覆盖、交付是否可供接手人使用、未确认事项是否单独列明。'
    );
  }
  return '【模拟】这条追问超出预设回复范围。可以试问工作说明结构、草稿提纲或验收要点。';
}
