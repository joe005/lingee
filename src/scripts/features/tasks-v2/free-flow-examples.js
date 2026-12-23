import {
  tkCurrentUserId,
  tkProjectsForCurrentUser,
  tkGetPerson,
  tkGetTasks,
  tkAddTask,
} from './data.js';
import { freeStart } from './page/free-flow.js';

export function ensureFreeFlowExamples() {
  const person = tkCurrentUserId();
  if (!person) return;
  const projects = tkProjectsForCurrentUser();
  const project =
    projects.find((p) => p.id === 'cosmic-app-dev') ||
    projects.find((p) => p.demoSeed) ||
    projects[0];
  if (!project) return;
  const key = 'lingee_free_flow_v1_' + person;
  try {
    if (localStorage.getItem(key)) return;
  } catch {
    return;
  }
  const owner = tkGetPerson(person).name;
  for (const done of [true, false]) {
    const demo = done ? 'history' : 'handoff';
    if (tkGetTasks().some((t) => t.freeFlowDemo === demo && t.createdBy === person)) continue;
    const desc =
      '销售订单提交时校验客户可用额度，超额时阻止提交。订单取消后释放额度，并防止重复占用。';
    const task = {
      title: '销售订单信用额度控制' + (done ? '（交接回顾）' : ''),
      desc,
      project: project.id,
      teamId: project.defaultTeam || '',
      assignee: person,
      createdBy: person,
      issueType: '需求',
      priority: 'high',
      labels: ['演示'],
      executionPlan: [],
      planStatus: 'draft',
      status: done ? 'done' : 'backlog',
      freeFlowDemo: demo,
      freeFlow: freeStart(
        '苍穹应用开发团队',
        ['需求分析专家', '开发专家', '测试专家', '团队负责人'],
        [...new Set([owner, '林顾问', '王育权'])],
        desc,
      ),
    };

    const f = task.freeFlow;
    f.example = true;
    f.current = 1;
    f.summary = '开发和自测已完成，可以交给测试专家验证。';
    f.decisions = ['未出库订单占用信用额度，各组织独立核算。'];
    f.comments = [{ by: '林顾问', text: f.decisions[0], time: '09:16' }];
    f.files = [
      {
        name: '需求说明书.md',
        live: 1,
        versions: [
          { by: 0, time: '09:10', text: '下单时检查可用额度。' },
          { by: 0, time: '09:22', text: task.desc + '\n' + f.decisions[0] },
        ],
      },
      {
        name: '变更说明.md',
        live: 0,
        versions: [
          {
            by: 1,
            time: '10:35',
            text: '订单服务 · C17\n已实现提交前校验、取消后释放和重复提交保护。三项自测通过。',
          },
        ],
      },
    ];
    f.runs = [
      {
        by: 0,
        time: '09:22',
        request: '请梳理销售订单的信用控制规则。',
        context: task.desc,
        inputs: [],
        steps: [{ text: '已根据顾问意见补充跨组织场景。' }],
        result: '已明确额度占用范围和取消规则。',
        outputs: [[0, 1]],
        status: '已完成',
      },
      {
        by: 1,
        time: '10:35',
        request: '按已确认的规则开发并完成自测。',
        context: task.desc + '\n' + f.decisions[0],
        inputs: [[0, 1]],
        steps: [
          { text: '已读取需求说明书 v2。' },
          {
            consult: '测试专家',
            question: '还有哪些边界情况需要补充？',
            reply: '请覆盖同一客户跨组织下单，以及取消后再次提交。',
          },
        ],
        result: '已提交订单服务变更 C17，三项自测通过。',
        outputs: [[1, 0]],
        status: '已完成',
      },
    ];
    f.log = [
      '10:35　开发专家提交变更说明',
      '09:28　转交开发专家',
      '09:22　需求说明书 v2 生效',
      '09:00　' + owner + ' 转交需求分析专家',
    ];
    if (done) {
      f.current = 2;
      f.files.push({
        name: '测试报告.md',
        live: 0,
        versions: [
          {
            by: 2,
            time: '11:20',
            text: '5 项通过，0 项失败。\n额度刚好用完允许提交，超出 1 元拒绝。\n取消后释放额度，重复提交只扣一次。\n同一客户在不同组织的额度独立。',
          },
        ],
      });
      f.runs.push({
        by: 2,
        time: '11:20',
        request: '核对信用额度规则并出具测试报告。',
        context: [task.desc, ...f.decisions, f.summary].join('\n'),
        inputs: [
          [0, 1],
          [1, 0],
        ],
        steps: [
          { text: '按需求说明书 v2 复核订单服务 C17。' },
          { text: '准备两家组织下的同一客户，分别测试提交与取消。' },
        ],
        result: '5 项验证通过，未发现阻断问题。',
        outputs: [[2, 0]],
        status: '已完成',
      });
      f.phase = 'done';
      f.summary = '订单服务 C17 已交付，5 项验证通过。';
      f.log.unshift(
        '11:30　' + owner + '验收通过',
        '11:20　测试专家提交测试报告',
        '10:40　开发专家转交测试专家',
      );
    }

    tkAddTask(task);
  }
  try {
    localStorage.setItem(key, '1');
  } catch {
    /* 已存在的示例按创建人去重 */
  }
}
