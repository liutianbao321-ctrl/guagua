import type { IntakeChecklistItem, IntakeDraft, IntakeMode, IntakeStep } from "../types";

export interface IntakeModeOption {
  key: IntakeMode;
  label: string;
  desc: string;
  hero: string;
  ritual: string;
  badge: string;
  quickExamples: string[];
  imageSlots?: Array<{
    key: string;
    label: string;
    required?: boolean;
    tip: string;
  }>;
  steps: IntakeStep[];
}

export const emptyIntakeDraft: IntakeDraft = {
  fullName: "",
  gender: "",
  birthDate: "",
  birthHour: "",
  birthCalendar: "",
  location: "",
  question: "",
  concern: "",
  timeframe: "",
  background: "",
  relationshipStatus: "",
  targetPerson: "",
  targetBirth: "",
  careerStage: "",
  industry: "",
  moneyFocus: "",
  amountRange: "",
  houseType: "",
  houseOrientation: "",
  roomLayout: "",
  furnishingIssue: "",
  homeGoal: "",
  palmHand: "",
  palmFocus: "",
  palmFeatures: "",
  palmPhotoNote: "",
  faceFocus: "",
  faceFeatures: "",
  facePhotoNote: "",
};

const identityStep: IntakeStep = {
  id: "identity",
  title: "先留求测信息",
  description: "常见问卦会先记求测人基本信息，便于后续解读落位。",
  fields: [
    {
      key: "fullName",
      label: "称呼",
      input: "text",
      placeholder: "可填昵称或姓名",
      required: true,
    },
    {
      key: "gender",
      label: "性别",
      input: "select",
      required: true,
      options: ["男", "女", "其他/不便透露"],
    },
    {
      key: "birthCalendar",
      label: "生日历法",
      input: "select",
      required: true,
      options: ["公历", "农历"],
    },
    {
      key: "birthDate",
      label: "出生日期",
      input: "text",
      required: true,
      placeholder: "例如：1997-08-12 或 农历1997年七月初十",
    },
    {
      key: "birthHour",
      label: "出生时辰",
      input: "select",
      options: ["不清楚", "子时", "丑时", "寅时", "卯时", "辰时", "巳时", "午时", "未时", "申时", "酉时", "戌时", "亥时"],
      required: true,
    },
    {
      key: "location",
      label: "常住城市",
      input: "text",
      placeholder: "例如：杭州、深圳、成都",
    },
  ],
};

function askStep(
  title: string,
  description: string,
  fields: IntakeStep["fields"],
  id = title,
): IntakeStep {
  return {
    id,
    title,
    description,
    fields,
  };
}

export const intakeModeOptions: IntakeModeOption[] = [
  {
    key: "general",
    label: "问事起卦",
    desc: "适合近期拿不准的一件事，先问吉凶与时机。",
    hero: "为一件正在挂心的事，先定一卦。",
    badge: "六爻 / 梅花",
    ritual: "一事一问，先记求测信息，再写问题与背景，随后请卦。",
    quickExamples: ["这次换工作要不要动", "这个合作能不能继续", "下周面试能不能过"],
    steps: [
      identityStep,
      askStep(
        "写下你要问的事",
        "最好只问一件事，不要把几件事混在一起。",
        [
          {
            key: "question",
            label: "所问之事",
            input: "textarea",
            required: true,
            placeholder: "例如：我这个月适不适合主动提离职，转去新团队？",
          },
          {
            key: "timeframe",
            label: "想看时间范围",
            input: "select",
            required: true,
            options: ["七日内", "一月内", "三月内", "半年内", "一年内"],
          },
        ],
        "general-question",
      ),
      askStep(
        "补充事情来龙去脉",
        "把事情当前阶段写清楚，卦意会更贴合现实。",
        [
          {
            key: "background",
            label: "现在发展到哪一步",
            input: "textarea",
            required: true,
            placeholder: "例如：已经聊过两轮、对方说下周答复、我自己也还在犹豫。",
          },
          {
            key: "concern",
            label: "最担心什么",
            input: "textarea",
            placeholder: "例如：怕判断太早，怕错过窗口，怕投入后更被动。",
          },
        ],
        "general-background",
      ),
    ],
  },
  {
    key: "love",
    label: "感情姻缘",
    desc: "暧昧、复合、推进、婚恋走向，按关系逻辑来问。",
    hero: "先定关系，再看缘分的进退。",
    badge: "感情卦",
    ritual: "会先收双方关系、相识阶段与最近变化，再进入起卦。",
    quickExamples: ["我们还有没有复合机会", "该不该继续等他", "这段关系能不能见家长"],
    steps: [
      identityStep,
      askStep(
        "先说关系身份",
        "感情卦最怕关系不明，所以先把现状说准。",
        [
          {
            key: "relationshipStatus",
            label: "你们现在是什么关系",
            input: "select",
            required: true,
            options: ["单向喜欢", "暧昧接触", "恋爱中", "冷战中", "分开后想复合", "婚恋谈结婚"],
          },
          {
            key: "targetPerson",
            label: "对方情况",
            input: "textarea",
            required: true,
            placeholder: "例如：男，1994年，异地，最近回复慢，家里催婚。",
          },
          {
            key: "targetBirth",
            label: "对方生日或年龄",
            input: "text",
            placeholder: "知道的话尽量写，例：1994-11-02 或 30岁",
          },
        ],
        "love-status",
      ),
      askStep(
        "写下所问",
        "一句话点明你真正想知道的感情结果。",
        [
          {
            key: "question",
            label: "这次主要问什么",
            input: "textarea",
            required: true,
            placeholder: "例如：未来三个月我们还有没有重新开始的机会？",
          },
          {
            key: "timeframe",
            label: "想看多久",
            input: "select",
            required: true,
            options: ["七日内", "一月内", "三月内", "半年内"],
          },
        ],
        "love-question",
      ),
      askStep(
        "补最近变化",
        "感情判断特别看近期动向。",
        [
          {
            key: "background",
            label: "最近一次明显变化",
            input: "textarea",
            required: true,
            placeholder: "例如：五月分开，六月还有联系，最近一周突然冷淡。",
          },
          {
            key: "concern",
            label: "最在意的点",
            input: "textarea",
            placeholder: "例如：想知道他还有没有心、是不是另有对象、该不该主动。",
          },
        ],
        "love-background",
      ),
    ],
  },
  {
    key: "career",
    label: "事业学业",
    desc: "面试、转岗、跳槽、考试、升职，先按节点问清楚。",
    hero: "定目标，问时机，看成败。",
    badge: "事业卦",
    ritual: "会先收当前身份、目标事项和现实窗口，再进入起卦。",
    quickExamples: ["这次面试能不能过", "我要不要换赛道", "考编能不能上岸"],
    steps: [
      identityStep,
      askStep(
        "先说你当前处境",
        "工作和学业最讲时机，身份不同卦意也不同。",
        [
          {
            key: "careerStage",
            label: "当前状态",
            input: "select",
            required: true,
            options: ["在职观望", "准备跳槽", "已在面试中", "待录用/待结果", "学生备考", "自由职业/创业"],
          },
          {
            key: "industry",
            label: "行业或方向",
            input: "text",
            required: true,
            placeholder: "例如：互联网产品、教师编、国企财务、跨境电商。",
          },
        ],
        "career-status",
      ),
      askStep(
        "写下这次所问",
        "说清楚目标是什么，是求成、求稳还是求时机。",
        [
          {
            key: "question",
            label: "这次主要问什么",
            input: "textarea",
            required: true,
            placeholder: "例如：我这个月去谈新offer，能不能顺利拿下？",
          },
          {
            key: "timeframe",
            label: "想看多久",
            input: "select",
            required: true,
            options: ["七日内", "一月内", "三月内", "半年内"],
          },
        ],
        "career-question",
      ),
      askStep(
        "补现实阻碍",
        "把卡点说出来，解读会更有针对性。",
        [
          {
            key: "background",
            label: "现在卡在哪",
            input: "textarea",
            required: true,
            placeholder: "例如：薪资没谈拢、家里不支持、岗位方向变化大、竞争者多。",
          },
          {
            key: "concern",
            label: "最担心的结果",
            input: "textarea",
            placeholder: "例如：怕机会不稳、怕转过去更差、怕时机判断错。",
          },
        ],
        "career-background",
      ),
    ],
  },
  {
    key: "wealth",
    label: "财运决策",
    desc: "回款、收入、合作、投资、花销，都按钱的场景来问。",
    hero: "财问来路，也问去向。",
    badge: "财运卦",
    ritual: "会先收求财场景、金额区间与时间窗口，再进入起卦。",
    quickExamples: ["这笔钱能不能回款", "副业适不适合继续做", "今年适不适合投这个项目"],
    steps: [
      identityStep,
      askStep(
        "先定求财场景",
        "问财不能太空，先说这是哪一种钱。",
        [
          {
            key: "moneyFocus",
            label: "这次问的是哪类财",
            input: "select",
            required: true,
            options: ["工资收入", "回款催收", "合作分成", "副业生财", "投资投入", "大额开支"],
          },
          {
            key: "amountRange",
            label: "金额区间",
            input: "select",
            options: ["一千以内", "一万以内", "一到五万", "五到二十万", "二十万以上", "不便透露"],
          },
        ],
        "wealth-scene",
      ),
      askStep(
        "写明所问",
        "一句话写清楚你真正要问的是能不能成、能不能进、还是能不能守。",
        [
          {
            key: "question",
            label: "这次主要问什么",
            input: "textarea",
            required: true,
            placeholder: "例如：这个副业项目我下个月继续投钱，值不值得？",
          },
          {
            key: "timeframe",
            label: "想看多久",
            input: "select",
            required: true,
            options: ["七日内", "一月内", "三月内", "半年内"],
          },
        ],
        "wealth-question",
      ),
      askStep(
        "补现实信息",
        "钱最怕脱离现实，要把当前压力说出来。",
        [
          {
            key: "background",
            label: "现在的财务处境",
            input: "textarea",
            required: true,
            placeholder: "例如：手头紧、项目已投一部分、对方承诺月底回款、家里也等这笔钱。",
          },
          {
            key: "concern",
            label: "最怕哪种情况",
            input: "textarea",
            placeholder: "例如：亏损、拖延、被套住、钱回来但关系坏掉。",
          },
        ],
        "wealth-background",
      ),
    ],
  },
  {
    key: "home",
    label: "家宅布局",
    desc: "房屋朝向、卧室书桌、摆件位置、空间气场。",
    hero: "把空间说清楚，再谈怎么调。",
    badge: "家宅问局",
    ritual: "家宅会先收房屋格局和想改善的方向，有图可一并观察。",
    quickExamples: ["卧室这样摆会不会影响睡眠", "书桌财位要不要调整", "我家玄关这样放镜子好不好"],
    imageSlots: [
      { key: "room-main", label: "主要空间图", required: true, tip: "建议拍到门窗与主要家具。" },
      { key: "room-detail", label: "局部摆件图", tip: "例如玄关、床头、书桌、鱼缸等。" },
    ],
    steps: [
      askStep(
        "先说屋宅基本面",
        "家宅类先看房型、朝向与居住身份。",
        [
          {
            key: "houseType",
            label: "房屋类型",
            input: "select",
            required: true,
            options: ["出租单间", "一室一厅", "两居", "三居及以上", "自住房", "商铺/工作室"],
          },
          {
            key: "houseOrientation",
            label: "房屋朝向",
            input: "text",
            required: true,
            placeholder: "例如：坐北朝南、入户朝东，不清楚可写大致方向。",
          },
          {
            key: "homeGoal",
            label: "这次想改善什么",
            input: "select",
            required: true,
            options: ["睡眠", "财气", "专注学习", "关系和气", "整体顺气"],
          },
        ],
        "home-basic",
      ),
      askStep(
        "写清空间与问题",
        "家宅判断依赖具体布局，不要只写一句不舒服。",
        [
          {
            key: "roomLayout",
            label: "房间布局",
            input: "textarea",
            required: true,
            placeholder: "例如：入门见客厅，床靠西墙，书桌正对窗，镜子在床尾。",
          },
          {
            key: "furnishingIssue",
            label: "重点想问的摆件或位置",
            input: "textarea",
            required: true,
            placeholder: "例如：鱼缸、绿植、财神、镜子、床头、书桌、沙发。",
          },
        ],
        "home-layout",
      ),
      askStep(
        "写下所问",
        "把你想得到的判断写得直接一些。",
        [
          {
            key: "question",
            label: "这次主要问什么",
            input: "textarea",
            required: true,
            placeholder: "例如：我卧室和书桌这样摆，会不会影响财运和睡眠？",
          },
          {
            key: "background",
            label: "近期发生的家宅困扰",
            input: "textarea",
            placeholder: "例如：最近总睡不好、做事容易烦躁、客人来后更不顺。",
          },
        ],
        "home-question",
      ),
    ],
  },
  {
    key: "palm",
    label: "手相观察",
    desc: "上传掌心图，先看手型纹路，再看你关心的方向。",
    hero: "看纹路，也看你想问的人生题。",
    badge: "手相观察",
    ritual: "会先观察图片中的掌纹与手型，再结合问题给出娱乐性解读。",
    quickExamples: ["我更偏事业运还是财运", "最近是不是压力太重", "感情线这样是不是不顺"],
    imageSlots: [
      { key: "palm-main", label: "主掌心图", required: true, tip: "建议自然光下拍清楚掌心。" },
      { key: "palm-extra", label: "补充图", tip: "可补另一只手或局部纹路。" },
    ],
    steps: [
      askStep(
        "先留基本信息",
        "手相也先记求测人资料，至少知道掌纹对应谁。",
        [
          {
            key: "fullName",
            label: "称呼",
            input: "text",
            required: true,
            placeholder: "可填昵称或姓名",
          },
          {
            key: "gender",
            label: "性别",
            input: "select",
            required: true,
            options: ["男", "女", "其他/不便透露"],
          },
        ],
        "palm-basic",
      ),
      askStep(
        "先说你想怎么看",
        "手相不是只看图，最好先说你的关注点。",
        [
          {
            key: "palmHand",
            label: "主图是哪只手",
            input: "select",
            required: true,
            options: ["左手", "右手", "双手都有"],
          },
          {
            key: "palmFocus",
            label: "最想看哪一类",
            input: "select",
            required: true,
            options: ["感情", "事业", "财运", "整体状态", "健康与作息倾向"],
          },
          {
            key: "question",
            label: "这次主要问什么",
            input: "textarea",
            required: true,
            placeholder: "例如：我这只手看起来更偏事业运还是财运？",
          },
        ],
        "palm-focus",
      ),
      askStep(
        "补你自己观察到的纹路",
        "你自己注意到的线条特征也很有用。",
        [
          {
            key: "palmFeatures",
            label: "掌纹特点",
            input: "textarea",
            required: true,
            placeholder: "例如：事业线断续，智慧线有分叉，掌心偏红，感情线较浅。",
          },
          {
            key: "palmPhotoNote",
            label: "拍摄备注",
            input: "text",
            placeholder: "例如：惯用右手，室内暖光，最近熬夜明显。",
          },
        ],
        "palm-details",
      ),
    ],
  },
  {
    key: "face",
    label: "面相观察",
    desc: "上传正脸或侧脸图，先看轮廓气色，再看你关心的方向。",
    hero: "先观神色，再谈运势起伏。",
    badge: "面相观察",
    ritual: "会先观察面部可见特征，再结合你的问题做娱乐性解读。",
    quickExamples: ["最近气色是不是走低", "我这阶段整体运势如何", "面相里事业状态重不重"],
    imageSlots: [
      { key: "face-front", label: "正脸图", required: true, tip: "建议正脸、自然光、少遮挡。" },
      { key: "face-side", label: "侧脸图", tip: "可补 45 度或侧脸轮廓。" },
    ],
    steps: [
      askStep(
        "先留基本信息",
        "至少知道这张面相对应谁。",
        [
          {
            key: "fullName",
            label: "称呼",
            input: "text",
            required: true,
            placeholder: "可填昵称或姓名",
          },
          {
            key: "gender",
            label: "性别",
            input: "select",
            required: true,
            options: ["男", "女", "其他/不便透露"],
          },
        ],
        "face-basic",
      ),
      askStep(
        "先说你想看什么",
        "面相更适合聚焦一两个方向来看。",
        [
          {
            key: "faceFocus",
            label: "最想看哪一类",
            input: "select",
            required: true,
            options: ["近期运势", "感情状态", "事业气场", "整体气色", "情绪压力"],
          },
          {
            key: "question",
            label: "这次主要问什么",
            input: "textarea",
            required: true,
            placeholder: "例如：请结合我的面相，看看我最近的整体状态和运势起伏。",
          },
        ],
        "face-focus",
      ),
      askStep(
        "补你自己观察到的特征",
        "把你在意的五官和气色写出来。",
        [
          {
            key: "faceFeatures",
            label: "你自己留意到的特征",
            input: "textarea",
            required: true,
            placeholder: "例如：气色偏暗、眼下疲惫、鼻梁较直、法令纹明显、最近容易没精神。",
          },
          {
            key: "facePhotoNote",
            label: "拍摄备注",
            input: "text",
            placeholder: "例如：今天素颜、室外自然光、最近睡眠不足。",
          },
        ],
        "face-details",
      ),
    ],
  },
];

const intakeFieldLabels: Record<keyof IntakeDraft, string> = {
  fullName: "称呼",
  gender: "性别",
  birthDate: "出生日期",
  birthHour: "出生时辰",
  birthCalendar: "生日历法",
  location: "常住城市",
  question: "所问之事",
  concern: "最担心什么",
  timeframe: "时间范围",
  background: "背景补充",
  relationshipStatus: "关系状态",
  targetPerson: "对方情况",
  targetBirth: "对方生日或年龄",
  careerStage: "当前状态",
  industry: "行业方向",
  moneyFocus: "财务场景",
  amountRange: "金额区间",
  houseType: "房屋类型",
  houseOrientation: "房屋朝向",
  roomLayout: "空间布局",
  furnishingIssue: "摆件与位置",
  homeGoal: "希望改善方向",
  palmHand: "主图手别",
  palmFocus: "手相重点",
  palmFeatures: "掌纹特点",
  palmPhotoNote: "拍摄备注",
  faceFocus: "面相重点",
  faceFeatures: "面部特征",
  facePhotoNote: "拍摄备注",
};

export function getModeMeta(mode: IntakeMode): IntakeModeOption {
  return intakeModeOptions.find((item) => item.key === mode) ?? intakeModeOptions[0];
}

export function buildIntakeSummary(mode: IntakeMode, draft: IntakeDraft) {
  const fields: Array<{ label: string; value: string }> = [];
  for (const step of getModeMeta(mode).steps) {
    for (const field of step.fields) {
      const value = draft[field.key].trim();
      if (value) {
        fields.push({ label: field.label, value });
      }
    }
  }
  return fields;
}

export function buildContextPayload(mode: IntakeMode, draft: IntakeDraft): Record<string, string> {
  return Object.fromEntries(buildIntakeSummary(mode, draft).map((field) => [field.label, field.value]));
}

export function buildRawIntakePayload(draft: IntakeDraft): Partial<IntakeDraft> {
  return Object.fromEntries(
    Object.entries(draft).filter(([, value]) => value.trim()),
  ) as Partial<IntakeDraft>;
}

export function buildIntakeChecklist(mode: IntakeMode, draft: IntakeDraft): IntakeChecklistItem[] {
  return getModeMeta(mode).steps.flatMap((step) =>
    step.fields.map((field) => ({
      label: field.label || intakeFieldLabels[field.key],
      value: draft[field.key],
      done: Boolean(draft[field.key].trim()),
      required: field.required,
    })),
  );
}

export function getStepCompletion(step: IntakeStep, draft: IntakeDraft): number {
  if (!step.fields.length) {
    return 100;
  }
  const done = step.fields.filter((field) => draft[field.key].trim()).length;
  return Math.round((done / step.fields.length) * 100);
}

export function getIntakeCompletion(mode: IntakeMode, draft: IntakeDraft): number {
  const checklist = buildIntakeChecklist(mode, draft);
  if (!checklist.length) {
    return 0;
  }
  const score = checklist.reduce((sum, item) => sum + (item.done ? (item.required ? 1.6 : 1) : 0), 0);
  const total = checklist.reduce((sum, item) => sum + (item.required ? 1.6 : 1), 0);
  return Math.round((score / total) * 100);
}

export function restoreIntakeDraft(input?: Partial<IntakeDraft> | null): IntakeDraft {
  return {
    ...emptyIntakeDraft,
    ...(input ?? {}),
  };
}

export function buildQuestionFromDraft(mode: IntakeMode, draft: IntakeDraft): string {
  const base = draft.question.trim();
  if (base) {
    return base;
  }
  const modeLabel = getModeMeta(mode).label;
  return `请结合我提供的资料，帮我做一次${modeLabel}判断。`;
}

export function validateRequiredStep(step: IntakeStep, draft: IntakeDraft): string[] {
  return step.fields
    .filter((field) => field.required && !draft[field.key].trim())
    .map((field) => field.label || intakeFieldLabels[field.key]);
}
