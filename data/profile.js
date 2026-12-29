/**
 * ============================================================================
 * 夏苏哲灏（William Xia）个人作品集 · 单一数据源 (Single Source of Truth)
 * 文件路径：data/profile.js
 * 使用方式：直接修改下方文案、数字或链接并保存，刷新 index.html 即可生效（无需构建）。
 * 兼容环境：本地 file:// 直接打开 & GitHub Pages 静态托管。
 * ============================================================================
 */

(function (global) {
  'use strict';

  var PORTFOLIO_DATA = {
    /** -----------------------------------------------------------------------
     * 0. 基础个人信息与导航配置
     * --------------------------------------------------------------------- */
    meta: {
      name: '夏苏哲灏',
      englishName: 'William Xia',
      role: '用户研究员',
      focus: '用户研究 · 用户洞察 · 产品体验管理',
      email: 'suzhehaoxia@gmail.com',
      phone: '187-5603-4907',
      github: 'https://github.com/samuiyoru33',
      githubHandle: 'samuiyoru33',
      pageTitle: '夏苏哲灏 William Xia · 用户研究员'
    },

    // 顶部极简导航（对应 自我介绍 / 工作经历 / 项目经历）
    nav: [
      { id: 'intro', label: '自我介绍', chapterIndex: 1, stopT: 1.48 },
      { id: 'work', label: '工作经历', chapterIndex: 2, stopT: 2.52 },
      { id: 'projects', label: '项目经历', chapterIndex: 3, stopT: 3.48 }
    ],

    // OPPO 风格左下角章节标尺（6 章，短标签对齐 DESIGN_SPEC.md 水平标尺宽度）
    rail: [
      { index: 0, code: '01', label: '序幕', fullLabel: '序幕', theme: 'dark', stopT: 0.48 },
      { index: 1, code: '02', label: '底色', fullLabel: '研究底色', theme: 'light', stopT: 1.48 },
      { index: 2, code: '03', label: '工作', fullLabel: '工作经历', theme: 'dark', stopT: 2.52 },
      { index: 3, code: '04', label: '幽灵记', fullLabel: '幽灵记 GhostLedger', theme: 'dark', stopT: 3.48 },
      { index: 4, code: '05', label: '旅程', fullLabel: '用户旅程软件', theme: 'dark', stopT: 4.48 },
      { index: 5, code: '06', label: '联系', fullLabel: '保持联系', theme: 'dark', stopT: 5.00 }
    ],

    /** -----------------------------------------------------------------------
     * Chapter 01 · 序幕（#ch-0）
     * --------------------------------------------------------------------- */
    chapter1: {
      code: '01',
      label: '序幕',
      eyebrow: '夏苏哲灏 · William Xia',
      hook: '看见人，再看见产品。',
      // OPPO 风格逐字点亮宣言（每个字符会按滚动进度依次点亮）
      manifesto: '夏苏哲灏 · 心理学视角的用户研究员，连接海外真实体验与 AI 产品落地。',
      credentials: [
        '哥伦比亚大学 临床精神卫生硕士',
        'DREO 用户研究员 · 海外 AI 硬件',
        'AI 交互原型与独立产品开发者'
      ],
      scrollHint: '向下滚动探索',
      image: 'assets/hero-dusk.jpg'
    },

    /** -----------------------------------------------------------------------
     * Chapter 02 · 研究底色（#ch-1 · OPPO 05 非对称极细线框）
     * --------------------------------------------------------------------- */
    chapter2: {
      code: '02',
      label: '研究底色',
      eyebrow: '心理学训练 × 跨文化实战',
      headline: '先理解真实情境，再定义产品机会。',
      headlineLines: ['先理解真实情境，', '再定义产品机会。'],
      lead: '兼具心理学与服务设计训练，习惯在真实海外家庭与跨部门协作中，将隐性使用障碍转化为可落地的体验判断。',
      educationBrief: '哥伦比亚大学 临床精神卫生硕士 · 加州大学圣芭芭拉分校 心理学本科',
      education: [
        {
          school: '哥伦比亚大学',
          englishSchool: 'Columbia University',
          degree: '临床精神卫生 · 硕士',
          period: '2023.09 – 2025.05',
          coursework: '认知行为疗法 × 服务设计、1200+ 小时研究生临床实习与访谈训练、实验与研究方法、可用性测试'
        },
        {
          school: '加州大学圣芭芭拉分校',
          englishSchool: 'UC Santa Barbara',
          degree: '心理学 · 本科',
          period: '2019.09 – 2022.06',
          coursework: '认知心理学、社会心理学、行为心理学、实验与研究方法'
        }
      ],
      // 3 张 OPPO 垂直滚轮数字指标卡（同时支持左下角 ← → 按钮切换聚焦视角）
      metrics: [
        {
          id: 'interviews',
          value: '1200+',
          number: 1200,
          suffix: '+',
          unit: '小时',
          label: '研究生临床实习与访谈',
          perspectiveTitle: '追问行为背后的条件',
          perspectiveDetail: '研究生阶段完成 1200+ 小时临床实习与系统访谈训练，让我习惯在表层反馈之下拆解任务路径、心理预期与受阻条件。'
        },
        {
          id: 'cross-culture',
          value: '6 年',
          number: 6,
          suffix: ' 年',
          unit: '留美',
          label: '留美跨文化实战',
          perspectiveTitle: '直连海外真实语境',
          perspectiveDetail: '留美学习生活 6 年（英语工作语言，托福 111），能直接面向美国真实家庭开展深访、社群运营与可用性测试。'
        },
        {
          id: 'quantitative',
          value: '5000+',
          number: 5000,
          suffix: '+',
          unit: '样本',
          label: '海外定量累计样本',
          perspectiveTitle: '定性与定量交叉校准',
          perspectiveDetail: '多品线累计覆盖 5000+ 海外定量样本（单次最高 N=523，含箱扇 Kano、空净定量及睡眠 Hub 双轮 1000+ 样本），用结构化样本校验定性结论的边界与优先级。'
        }
      ],
      editorialImage: 'assets/editorial-craft.jpg'
    },

    /** -----------------------------------------------------------------------
     * Chapter 03 · 工作经历（#ch-2 · Tencent 景框放大 → 非对称分栏）
     * --------------------------------------------------------------------- */
    chapter3: {
      code: '03',
      label: '工作经历',
      // Tencent 风格景框视觉钩子（先抓眼球）
      hook: '走进美国真实家庭',
      hookSub: '从海外居家测试现场，到 AI 硬件体验改进输入',
      image: 'assets/home-living.jpg',
      company: 'DREO',
      role: '用户研究员',
      period: '2025.09 – 至今',
      roleHeader: 'DREO · 用户研究员 · 2025.09 – 至今',
      scopeNote: '覆盖北美真实家庭深访、5000+ 大样本定量与手板至 PP 体验评审',
      drawerHint: '点击条目展开研究拆解',
      scopeMetrics: [
        { value: '4 大品线', label: '塔扇 · 厨电 · 空净 · 睡眠 Hub' },
        { value: '5000+', label: '海外定量累计样本' },
        { value: '工作台 × 社群', label: '组内复用用研基建' },
        { value: '20+ 需求', label: 'Shu AI 平台共创上线' }
      ],
      // 3 张核心工作案例卡（点击任意一张展开右侧详情抽屉）
      cases: [
        {
          id: 'dreo-htf022as',
          index: '01',
          title: 'HTF022AS AI 二合一旗舰塔扇',
          subtitle: '美国真实家庭海外测试与跨部门推进',
          summary: '主导 2 轮定量 + 1 轮定性补充海外测试，定位语音误唤醒与风随人动方向识别短板，推动核心发现输入 OTA 优化与准出标准讨论。',
          tags: ['海外 Beta 测试', '定量 × 定性', 'OTA 与 IMS 推进'],
          ctaLabel: '研究拆解',
          drawer: {
            id: 'dreo-htf022as',
            eyebrow: 'DREO · AI 硬件海外用户研究',
            title: 'HTF022AS AI 二合一旗舰塔扇',
            meta: ['用户研究员', '美国真实家庭 Beta 测试', '2 轮定量 + 1 轮定性补充'],
            sections: [
              {
                heading: '背景与研究目标',
                items: [
                  '面向美国真实家庭使用环境，系统验证旗舰 AI 二合一塔扇的基础硬件体验稳定性，以及语音交互与智能送风等 AI 功能的真实价值与接受度。'
                ]
              },
              {
                heading: '研究设计与整合方法',
                items: [
                  '主导海外测试全流程：研究方案设计、美国真实家庭招募、2 轮定量追踪与 1 轮定性补充深访，完成综合报告交付。',
                  '交叉整合海外真实家庭数据与内部 / 居家体验反馈，建立“基础风险 — AI 价值 — 迭代优先级”评估框架，明确各问题的影响层级。'
                ]
              },
              {
                heading: '核心发现与跨部门推进',
                items: [
                  '精准定位语音误唤醒、风随人动方向识别偏差与人机镜像理解错位等关键体验短板。',
                  '推动产品、研发、品质与项目管理多方对齐问题口径与优先级，将核心研究结论输入 OTA 优化方案与准出标准讨论，并试跑 IMS 体验问题管理流程。'
                ]
              }
            ],
            evidenceNote: '内容基于真实海外研究执行与跨部门问题推进记录，不预设未复测验证的 OTA 修复结果。'
          }
        },
        {
          id: 'dreo-c4',
          index: '02',
          title: 'C4 AI 智能空气炸锅',
          subtitle: '混合节奏海外验证 × 工作台与社群机制沉淀',
          summary: '落地“小步快跑定性 + N=40 大批量定量”混合方案；首次搭建标准化用研工作台在组内沿用，并开启海外用户 Slack 社群持续追踪反馈。',
          tags: ['N=40 混合研究', '标准化工作台', '海外 Slack 社群'],
          ctaLabel: '方法与机制',
          drawer: {
            id: 'dreo-c4',
            eyebrow: 'DREO · AI 厨电海外测试与机制建设',
            title: 'C4 AI 智能空气炸锅',
            meta: ['用户研究员', '小步快跑定性 + N=40 定量', '用研工作台与 Slack 社群'],
            sections: [
              {
                heading: '背景与研究设计',
                items: [
                  '连续承接核心 AI 硬件海外测试任务，围绕真实居家烹饪的多元食材与操作习惯，兼顾快速暴露体验断点与批量量化验证。',
                  '主导设计并执行“小步快跑定性测试 + N=40 大批量定量测试”混合研究节奏，高效检验核心 AI 烹饪功能与交互接受度。'
                ]
              },
              {
                heading: '工具与机制沉淀',
                items: [
                  '首次搭建标准化用研工作台并在组内沿用，将招募进度、测试反馈、问题归档与跨角色同步结构化，提升海外测试执行一致性。',
                  '首次开启并运营海外用户 Slack 社群，沉淀高频真实使用日志与即时问题反馈，建立可持续追踪的用户沟通通道。'
                ]
              },
              {
                heading: '团队复用价值',
                items: [
                  '推动海外硬件测试从单次文档交付向可复用工作台与社群运营机制演进，为后续多品线 AI 硬件海外测试提供执行范式。'
                ]
              }
            ],
            evidenceNote: '聚焦已落地执行的混合研究方案、组内沿用的标准化工作台与海外用户 Slack 社群机制。'
          }
        },
        {
          id: 'dreo-ecosystem',
          index: '03',
          title: '研发体验标准 × 大样本定量 × Shu AI 共创',
          subtitle: '多品线研发体验评审、量化洞察与 AI 研究流程共创',
          summary: '参与塔扇/冷风扇/烹饪品线手板至 PP 体验评审与标准共创；多品线海外定量累计 5000+ 样本；向 Shu AI 提需 20+ 项并跑通日记研究。',
          tags: ['体验标准共创', '5000+ 海外定量', 'Shu AI 共创'],
          ctaLabel: '全景实践',
          drawer: {
            id: 'dreo-ecosystem',
            eyebrow: 'DREO · 体验管理拓展、定量调研与 AI 工具共创',
            title: '研发体验标准 × 大样本定量 × Shu AI 共创',
            meta: ['塔扇 / 冷风扇 / 烹饪品线', '5000+ 海外定量样本', 'Shu AI 20+ 需求上线'],
            sections: [
              {
                heading: '研发体验管理与标准共创',
                items: [
                  '负责塔扇、冷风扇及烹饪品线多款新品在手板 / EB / PP 阶段的内部与居家体验评审，输出分级问题清单并持续跟进整改。',
                  '随团队向体验管理方向延伸，参与共创产品体验标准并承接后续落地推进；完成塔扇 / 冷风扇 4 份 NPS 基础分析与开放题全量打标，参与梳理 NPS × VOC 标签体系。'
                ]
              },
              {
                heading: '海外大样本定量与趋势研究',
                items: [
                  '独立从 0 到 1 完成美国箱扇大样本定量研究（Pollfish，N=500，融合 Kano 模型），向产品侧宣讲核心结论并持续跟进。',
                  '负责空气净化器定量调研（N=523），研究结论实际落地于 PKMT 宣传策略与亚马逊 Listing 优化。',
                  '主导睡眠 Hub 类产品两轮定量调研（累计 N=1000+），验证核心场景需求与功能优先级；多品线定量项目累计覆盖 5000+ 海外样本。',
                  '深度参与美国户外烹饪定性研究（16 位美国用户深访）以及 CES / AWE 智能厨电跨展会趋势比较。'
                ]
              },
              {
                heading: 'AI 研究平台共创（Shu AI）',
                items: [
                  '对接内部 Shu AI 研究平台，基于海外项目真实任务提出 20+ 项产品需求并推动采纳上线，在实际海外调研中跑通 AI 辅助日记研究流程。'
                ]
              }
            ],
            evidenceNote: '严格区分已落地结论与协同推进事项，不含未经核验的工时节省或业绩提升百分比。'
          }
        }
      ],
      // 底部极细线次级实习注脚（同样可点击查看详情抽屉）
      secondaryExperience: {
        id: 'daihu-intern',
        company: '杭州袋虎信息技术有限公司',
        role: '用户研究运营（实习）',
        period: '2024.06 – 2024.08',
        summary: '搭建 5 维度咨询师筛选模型；分析 120+ 投诉上线评分看板；主导英文服务页 8 人跨文化可用性测试。',
        ctaLabel: '实习详情',
        drawer: {
          id: 'daihu-intern',
          eyebrow: '早期实习 · 服务体验与跨文化可用性',
          title: '杭州袋虎信息技术有限公司 · 用户研究运营',
          meta: ['用户研究运营实习', '2024.06 – 2024.08', '服务筛选 × 跨文化测试'],
          sections: [
            {
              heading: '筛选模型与投诉洞察',
              items: [
                '构建 5 维度咨询师准入筛选模型，统一审核评估口径，提升准入筛选清晰度。',
                '系统梳理 120+ 条用户投诉，定位回复慢、预约不便等关键痛点，推动上线咨询师评分看板以增强服务透明度。'
              ]
            },
            {
              heading: '跨文化可用性测试',
              items: [
                '主导英文版服务页改版，联动哥伦比亚大学社团招募并执行 8 人跨文化可用性测试，定位并消除 3 处文化语境与交互适配断点。'
              ]
            }
          ],
          evidenceNote: '呈现已核验的方法口径、样本量与核心交付成果。'
        }
      }
    },

    /** -----------------------------------------------------------------------
     * Chapter 04 · 项目 I：幽灵记 GhostLedger（#ch-3 · 深夜记账暗房 Nocturne Studio）
     * --------------------------------------------------------------------- */
    chapter4: {
      code: '04',
      label: '独立产品 · 幽灵记',
      title: '幽灵记',
      englishTitle: 'GhostLedger',
      version: '独立产品与全链路开发 · v9.3',
      platformBadge: 'PWA · ANDROID 15 · ZERO-NET',
      slogan: '累累的，但把账算清。',
      lead: '面向职场人的本地隐私优先极简情绪记账应用，以心理学视角消解消费负罪感，独立完成 PWA 与 Android 原生混合落地。',
      image: 'assets/ghost-mascot-cutout.png',
      mascotImage: 'assets/ghost-mascot-cutout.png',
      // 真实核验的在线 Demo 与源码仓库链接
      links: {
        demo: {
          label: '在线体验 Demo',
          url: 'https://samuiyoru33.github.io/ghost-ledger-pwa/'
        },
        github: {
          label: 'GitHub 源码',
          url: 'https://github.com/samuiyoru33/ghost-ledger-pwa'
        }
      },
      // 右侧 2 条精炼策展亮点（以 1px 极细线区隔）
      highlights: [
        {
          label: '心理学 × 情绪机制重构',
          title: '当下无负罪感，7 天后再回头看',
          description: '规划 6 阶段情绪记账旅程：记账当下改用温和体感词替代评判标签，将“值不值 / 吃灰”反思后置至 7 天回看闭环，并结合刚需与存钱目标核算真实可支配余额。'
        },
        {
          label: '零联网 × 全链路工程落地',
          title: '从 PWA 到 Android 15 原生自动抓账',
          description: '坚持无 INTERNET 权限的纯本地隐私架构；独立完成原生 JS/PWA 前端与 Kotlin Android 封装，实现多格式账单解析去重、支付通知 1 秒认领与 SAF 静默备份。'
        }
      ],
      // 左侧小幽灵暗房展柜的 4 个交互式情绪旅程阶段
      storySteps: [
        {
          id: 'capture',
          stepCode: '01',
          pill: '1秒抓账',
          mood: '轻盈捕捉',
          accentKey: 'cyan',
          bubble: '微信支付 ¥28.0 · 轻点 1 秒认领',
          telemetryCode: 'AUTO-CAPTURE',
          telemetryValue: 'Android 15 通知监听 · 1s 入账',
          caption: 'Android 15 支付通知监听自动捕账，弹窗 1 秒确认入账，告别手输阻力。'
        },
        {
          id: 'guilt-free',
          stepCode: '02',
          pill: '无负罪感',
          mood: '情绪减负',
          accentKey: 'violet',
          bubble: '今天累了，记作「试试看」就好',
          telemetryCode: 'MOOD TAGS',
          telemetryValue: '普通记录 · 刚需 · 挺值 · 试试看',
          caption: '去掉“冲动消费”道德标签，记账当下只用温和体感词忠实记录状态。'
        },
        {
          id: 'review-7d',
          stepCode: '03',
          pill: '7天回看',
          mood: '延迟觉察',
          accentKey: 'amber',
          bubble: '7 天前那杯咖啡，现在觉得「挺值」',
          telemetryCode: '7D REVIEW LOOP',
          telemetryValue: '后置觉察 · 不评判当下消费',
          caption: '把“值不值、有没有吃灰”后置到 7 天后温和回看，形成真实的消费觉察闭环。'
        },
        {
          id: 'offline',
          stepCode: '04',
          pill: '零联网',
          mood: '绝对隐私',
          accentKey: 'sage',
          bubble: '0 联网权限 · 账本只留在本机',
          telemetryCode: 'LOCAL-ONLY',
          telemetryValue: '零 INTERNET 权限 · SAF 静默备份',
          caption: '零 INTERNET 权限架构，账单解析去重与 SAF 文件夹备份全部留在设备本地。'
        }
      ],
      drawerCta: '查看产品复盘详情',
      drawer: {
        id: 'ghost-ledger',
        eyebrow: '独立产品与全链路开发 · 2026.12 · v9.3',
        title: '幽灵记（GhostLedger）',
        meta: ['0 → 1 独立产品', 'PWA + Kotlin Android', '零联网本地隐私'],
        links: [
          { label: '在线体验 Demo', url: 'https://samuiyoru33.github.io/ghost-ledger-pwa/' },
          { label: 'GitHub 源码', url: 'https://github.com/samuiyoru33/ghost-ledger-pwa' }
        ],
        sections: [
          {
            heading: '洞察起点与核心痛点',
            items: [
              '高频零碎消费场景下，传统手动记账步骤繁琐，难以长期坚持。',
              '常见的“冲动消费 / 剁手”道德化标签会给职场人带来心理负罪感，反而诱发对看账的逃避。'
            ]
          },
          {
            heading: '心理学视角与体验设计',
            items: [
              '规划 6 阶段完整用户旅程，重构消费情绪反馈机制：记账当下采用无负罪感的温和体感词，将“是否值得 / 是否吃灰”评估后置至 7 天回看闭环。',
              '构建纳入固定刚需与存钱目标的真实可支配财务模型，让用户清晰感知当下真正可支配的余量。'
            ]
          },
          {
            heading: '全链路开发与原生能力落地',
            items: [
              '独立借助 AI 辅助完成原型设计、原生 JS / PWA 前端及 Kotlin Android 原生混合封装，持续迭代至 v9.3，并通过 GitHub Pages 在线部署与 GitHub Actions 固定签名构建正式 APK。',
              '严格坚持零联网（不申请 INTERNET 权限）本地隐私架构；实现 PDF / CSV / XLSX 多格式账单本地解析去重、Android 15 支付通知监听自动抓账与 1 秒认领，以及基于 SAF 持久化授权的本机文件夹静默自动备份。'
            ]
          }
        ],
        evidenceNote: '项目代码、在线 PWA Demo 与迭代记录均已公开托管于 GitHub（samuiyoru33/ghost-ledger-pwa）。'
      }
    },

    /** -----------------------------------------------------------------------
     * Chapter 05 · 项目 II：用户旅程可视化与洞察软件（#ch-4 · 午夜观星台 3D 硬件工作台）
     * --------------------------------------------------------------------- */
    chapter5: {
      code: '05',
      label: 'AI 创新工具 · 旅程洞察',
      title: '用户旅程可视化与洞察软件',
      fullTitle: '用户旅程可视化与 3D 硬件反馈交互工作台',
      subtitle: '打通体验曲线、双语证据下钻与 3D 硬件拆解反馈的一体化 UXR 决策原型',
      hardwareModel: 'NovaBrew S1',
      scopeLabel: 'NovaBrew S1 · 4 户北美家庭模拟体验',
      scoringModes: [
        { id: 'all', label: '综合体验' },
        { id: 'direct', label: '仅直接评价' }
      ],

      // =====================================================================
      // [可 1 秒替换的 GitHub Demo / 源码配置位]
      // 当前已预填简历 v1.1 中已核验的公开脱敏作品集链接；
      // 如后续更换仓库或域名，直接修改下方 demo.url / github.url 即可：
      // =====================================================================
      links: {
        demo: {
          label: 'GitHub Demo',
          url: 'https://samuiyoru33.github.io/journey-insight-demo/',
          isPlaceholder: false
        },
        github: {
          label: 'GitHub 源码',
          url: 'https://github.com/SamuiYoru33/journey-insight-demo',
          isPlaceholder: false
        }
      },

      // 5 个可交互用户旅程节点（触达 → 使用 → 痛点 → 洞察 → 迭代）
      // score / scoreDirect 双口径驱动 SVG 体验曲线，并与 NovaBrew S1 3D 硬件拆解部件双向绑定
      nodes: [
        {
          id: 'reach',
          step: '01',
          stage: '触达',
          title: '开箱认知与双口径基线对齐',
          evidence: '分层汇总多户海外家庭初次接触记录，支持“综合体验”与“直接评价”敏感性切换。',
          score: 78,
          scoreDirect: 82,
          partId: 'panel',
          partLabel: '前置面板',
          severity: 'OK',
          severityLabel: '基线正向 · 140 ml',
          quoteAuthor: 'Mira',
          quote: '“I said ‘my usual’ and there was my little blue cup. That saved a scroll.”',
          quoteZh: '说了句“老样子”，常用小杯立刻就出来了。',
          tag: '分层等权户均值'
        },
        {
          id: 'use',
          step: '02',
          stage: '使用',
          title: '高频居家交互与情境逐帧回放',
          evidence: '将真实家庭日常操控、语音指令与备水放杯上下文按时间轴串联，还原连续节拍。',
          score: 84,
          scoreDirect: 76,
          partId: 'tank',
          partLabel: '顶部水箱',
          severity: 'P2',
          severityLabel: 'P2 视野受阻 · 2/4 户',
          quoteAuthor: 'June',
          quote: '“I used the light on my phone to find the minimum water mark.”',
          quoteZh: '得用手机手电筒照一下，才找到最低水位线。',
          tag: '3D 情境逐帧回放'
        },
        {
          id: 'pain',
          step: '03',
          stage: '痛点',
          title: '体验波谷与硬件部件双向定位',
          evidence: '点击曲线低点直达双语访谈摘录、语音判定分类与 3D 硬件拆解 P0 高危热点。',
          score: 32,
          scoreDirect: 22,
          partId: 'voice',
          partLabel: '语音与出液口',
          severity: 'P0',
          severityLabel: 'P0 溢出风险 · 2/4 户',
          quoteAuthor: 'Mira',
          quote: '“Stop, please. It said ‘stopping’ but that stream kept going.”',
          quoteZh: '它说正在停止，可咖啡还在流，吓了我一跳。',
          tag: '严重度 × 提及率'
        },
        {
          id: 'insight',
          step: '04',
          stage: '洞察',
          title: '跨家庭对比与 AI 评分依据核验',
          evidence: '同屏对比不同家庭称重与归零表现，核验 AI 辅助评分依据，直接回溯一手证据。',
          score: 64,
          scoreDirect: 58,
          partId: 'probe',
          partLabel: '称重与量杯',
          severity: 'P1',
          severityLabel: 'P1 称重阻断 · 2/4 户',
          quoteAuthor: 'June',
          quote: '“It says 68 grams and we haven’t brewed a drop. That’s confusing.”',
          quoteZh: '一滴咖啡还没做就显示 68 克，不确定是否已扣冰重。',
          tag: '多维证据下钻'
        },
        {
          id: 'iterate',
          step: '05',
          stage: '迭代',
          title: '从零散反馈收敛为评审改进清单',
          evidence: '打通体验阶段与具体硬件部件的双向追溯，将离散访谈与日记转化为清晰迭代优先级。',
          score: 90,
          scoreDirect: 92,
          partId: 'drawer',
          partLabel: '滑动杯托与格栅',
          severity: 'OK',
          severityLabel: 'P3 清洁优化 · 4/4 户',
          quoteAuthor: 'Sol',
          quote: '“The grate lifts straight out. One rinse and I’m back to drawing.”',
          quoteZh: '格栅一提就出来了，冲一下就能回去画画。',
          tag: 'UXR 决策闭环'
        }
      ],

      // 底部 3 栏极细线核心能力支撑
      pillars: [
        {
          code: '01',
          title: '双口径动态体验曲线',
          description: '支持综合体验与直接评价敏感性切换，基于分层等权户均值呈现真实体验起伏。'
        },
        {
          code: '02',
          title: '3D 硬件拆解与回放',
          description: '基于 Three.js 实现可拾取部件分解视图，打通部件热点与具体步骤的双向追溯。'
        },
        {
          code: '03',
          title: '零依赖全量脱敏部署',
          description: '纯原生 HTML/CSS/JS + Three.js + SVG 打造，已完成脱敏重构并上线 GitHub Pages。'
        }
      ],

      drawerCta: '查看项目说明',
      drawer: {
        id: 'journey-insight',
        eyebrow: 'AI 创新交互工作台 · 2026.12 · 公开脱敏作品集',
        title: '用户旅程可视化与 3D 硬件反馈交互工作台',
        meta: ['UXR / CEM 交互工作台', '原生 JS + Three.js + SVG', '全量脱敏 GitHub Pages'],
        links: [
          { label: '在线体验 Demo', url: 'https://samuiyoru33.github.io/journey-insight-demo/' },
          { label: 'GitHub 源码', url: 'https://github.com/SamuiYoru33/journey-insight-demo' }
        ],
        sections: [
          {
            heading: '切入痛点',
            items: [
              '传统静态用户旅程图往往只停留在抽象的低分折线，访谈原话、用户日记与硬件问题清单分散在不同文档，跨部门评审很难迅速回溯真实使用现场。'
            ]
          },
          {
            heading: '核心产品与交互设计',
            items: [
              '动态体验曲线：覆盖完整使用阶段，支持“综合体验 / 直接评价”双口径敏感性切换与分层等权户均值计算。',
              '多维证据下钻：贯通双语访谈摘录、语音助手结果分类与 AI 辅助评分依据对照，并支持跨家庭横向对比。',
              '3D 情境与硬件联动：结合 3D 情境逐帧回放与 3D 硬件部件分解视图（按严重度与提及率双维排序），实现从体验低点或硬件部件到具体用户操作步骤的双向定位。'
            ]
          },
          {
            heading: '技术落地与公开演示',
            items: [
              '基于原生 HTML / CSS / JavaScript、Three.js（WebGL 程序化 3D 建模与热点拾取）、SVG 可视化及 Canvas / Web Audio 打造零外部依赖的轻量化交互原型。',
              '独立完成全量脱敏 Mock 数据重构并部署至 GitHub Pages，支持招聘方与跨职能团队随时在线交互浏览。'
            ]
          }
        ],
        evidenceNote: '公开版本已完成全量数据脱敏，页面交互与 3D 能力均对应已部署仓库 SamuiYoru33/journey-insight-demo。'
      }
    },

    /** -----------------------------------------------------------------------
     * Chapter 06 · 尾声与联系（#ch-5 · 暮色地平线）
     * --------------------------------------------------------------------- */
    chapter6: {
      code: '06',
      label: '保持联系',
      kicker: '期待与你交流',
      closingLine: '好的产品体验，始于被认真看见的每一次真实使用。',
      subLine: '欢迎探讨用户研究、产品体验管理，或 AI 驱动的软硬件产品探索。',
      image: 'assets/closing-horizon.jpg',
      contact: {
        email: 'suzhehaoxia@gmail.com',
        emailCta: '复制邮箱 · suzhehaoxia@gmail.com',
        emailCopiedText: '已复制 ✓',
        phone: '187-5603-4907',
        githubUrl: 'https://github.com/samuiyoru33',
        githubCta: 'GitHub 主页',
        backToTopLabel: '回到序幕'
      },
      // 极简单行能力摘要（供克制底栏展示）
      skillsInline: [
        '海外 Beta 测试与深访',
        'Kano / 定量与 NPS·VOC',
        '体验标准与用户旅程',
        'R / Python / Figma',
        'PWA / Three.js / Kotlin',
        '英语工作语言 · 托福 111'
      ],
      // 结构化能力分组（严格对齐简历 v1.1）
      skills: [
        {
          group: '研究方法',
          items: ['海外 Beta 测试', '深度访谈', '可用性测试', 'Kano / 定量分析', 'NPS & VOC', '体验标准与旅程设计']
        },
        {
          group: '工具与开发',
          items: ['R / Python', 'Figma', 'Pollfish', 'Slack 海外社群', 'AI 研究工作流', 'PWA / Three.js / Kotlin']
        },
        {
          group: '语言与认证',
          items: ['英语工作语言（留美 6 年 · 托福 111）', 'Google UX 认证', 'CITI 研究伦理认证']
        }
      ],
      copyright: '© 2026 夏苏哲灏 · William Xia'
    }
  };

  /**
   * 自动生成扁平化 detailDrawer 索引表（供任意组件按 ID 一键唤起详情抽屉）：
   * PORTFOLIO_DATA.drawers['dreo-htf022as' | 'dreo-c4' | 'dreo-ecosystem' | 'daihu-intern' | 'ghost-ledger' | 'journey-insight']
   */
  var drawers = {};
  PORTFOLIO_DATA.chapter3.cases.forEach(function (item) {
    if (item.drawer) drawers[item.id] = item.drawer;
  });
  if (PORTFOLIO_DATA.chapter3.secondaryExperience && PORTFOLIO_DATA.chapter3.secondaryExperience.drawer) {
    drawers[PORTFOLIO_DATA.chapter3.secondaryExperience.id] = PORTFOLIO_DATA.chapter3.secondaryExperience.drawer;
  }
  if (PORTFOLIO_DATA.chapter4.drawer) {
    drawers[PORTFOLIO_DATA.chapter4.drawer.id] = PORTFOLIO_DATA.chapter4.drawer;
  }
  if (PORTFOLIO_DATA.chapter5.drawer) {
    drawers[PORTFOLIO_DATA.chapter5.drawer.id] = PORTFOLIO_DATA.chapter5.drawer;
  }
  PORTFOLIO_DATA.drawers = drawers;

  // Non-enumerable convenience aliases so Chapter4Module/Chapter5Module mount(sec, data, ctx)
  // works seamlessly whether a module reads `data.storySteps` or `data.chapter4.storySteps`.
  Object.defineProperty(PORTFOLIO_DATA.chapter4, 'chapter4', {
    value: PORTFOLIO_DATA.chapter4,
    enumerable: false,
    configurable: true
  });
  Object.defineProperty(PORTFOLIO_DATA.chapter5, 'chapter5', {
    value: PORTFOLIO_DATA.chapter5,
    enumerable: false,
    configurable: true
  });

  global.PORTFOLIO_DATA = PORTFOLIO_DATA;
})(typeof window !== 'undefined' ? window : globalThis);
