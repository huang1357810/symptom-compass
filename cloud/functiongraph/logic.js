/**
 * 分诊逻辑（服务端）
 * @version v2.10.0
 * ⚠️ 由 tools/gen-cloud-logic.js 从 site/index.html 自动生成，请勿手工修改。
 * 该 script 末尾已自带 module.exports，因此可直接被 require。
 */



/* 内容版本与接口地址（可被 config.js 覆盖；未配置时走同源） */
const CONTENT_VERSION = 'v2.10.0';
const FEEDBACK_API = (typeof window !== 'undefined' && window.__FEEDBACK_API__) || '/api/feedback';
const METRICS_API = (typeof window !== 'undefined' && window.__METRICS_API__) || '/api/metrics/event';

/* =========================================================
   数据层
   ========================================================= */
const GROUPS = ['全身','头面','呼吸','消化','泌尿生殖','皮肤','骨骼肌肉','神经与情绪'];

const SYMPTOMS = {
  /* 全身 */
  fever:{label:'发热',group:'全身'},
  high_fever:{label:'高热 ≥39℃',group:'全身'},
  chills:{label:'畏寒/寒战',group:'全身'},
  fatigue:{label:'乏力',group:'全身'},
  persistent_high_fever:{label:'持续高热超过 3 天',group:'全身'},
  night_sweat:{label:'夜间盗汗',group:'全身'},
  weight_loss:{label:'体重下降',group:'全身'},
  poor_appetite:{label:'食欲不振',group:'全身'},
  pallor:{label:'面色苍白',group:'全身'},
  dehydration:{label:'口干/少尿',group:'全身'},

  /* 头面 */
  headache:{label:'头痛',group:'头面'},
  throbbing_headache:{label:'搏动性头痛（一跳一跳地痛）',group:'头面'},
  thunderclap_headache:{label:'雷击样剧烈头痛',group:'头面'},
  dizziness:{label:'头晕',group:'头面'},
  sore_throat:{label:'咽痛',group:'头面'},
  congestion:{label:'鼻塞',group:'头面'},
  runny_nose:{label:'流涕',group:'头面'},
  sneeze:{label:'打喷嚏',group:'头面'},
  nasal_itch:{label:'鼻痒',group:'头面'},
  smell_loss:{label:'嗅觉/味觉减退',group:'头面'},
  facial_pain:{label:'面部压痛',group:'头面'},
  toothache:{label:'牙痛',group:'头面'},
  ear_pain:{label:'耳痛',group:'头面'},
  ear_fullness:{label:'耳闷、耳堵感',group:'头面'},
  tinnitus:{label:'耳鸣',group:'头面'},
  hearing_loss:{label:'听力下降',group:'头面'},
  eye_itch:{label:'眼痒',group:'头面'},
  eye_red:{label:'眼红',group:'头面'},
  eye_discharge:{label:'眼分泌物增多',group:'头面'},
  eye_pain:{label:'眼痛',group:'头面'},
  vision_blur:{label:'视物模糊',group:'头面'},
  photophobia:{label:'畏光',group:'头面'},

  /* 呼吸 */
  dry_cough:{label:'干咳',group:'呼吸'},
  sputum:{label:'咳痰',group:'呼吸'},
  chest_tight:{label:'胸闷',group:'呼吸'},
  dyspnea:{label:'气短/呼吸困难',group:'呼吸'},
  hemoptysis:{label:'咯血',group:'呼吸'},
  wheeze:{label:'喘息/喘鸣',group:'呼吸'},
  chest_pain:{label:'胸痛',group:'呼吸'},

  /* 消化 */
  nausea:{label:'恶心',group:'消化'},
  vomiting:{label:'呕吐',group:'消化'},
  abdominal_pain:{label:'腹痛',group:'消化'},
  severe_abd:{label:'剧烈腹痛',group:'消化'},
  diarrhea:{label:'腹泻',group:'消化'},
  constipation:{label:'便秘',group:'消化'},
  heartburn:{label:'反酸/烧心',group:'消化'},
  bloating:{label:'腹胀',group:'消化'},
  gi_bleed:{label:'呕血/黑便',group:'消化'},
  dysphagia:{label:'吞咽困难',group:'消化'},
  rectal_bleeding:{label:'便血',group:'消化'},
  anal_pain:{label:'肛门疼痛/肿物',group:'消化'},

  /* 泌尿生殖 */
  urinary_freq:{label:'尿频/尿急',group:'泌尿生殖'},
  dysuria:{label:'尿痛',group:'泌尿生殖'},
  hematuria:{label:'血尿',group:'泌尿生殖'},
  flank_pain:{label:'腰侧痛',group:'泌尿生殖'},
  radiating_flank_pain:{label:'腰痛向会阴或下腹放射',group:'泌尿生殖'},
  dysmenorrhea:{label:'经期下腹痛',group:'泌尿生殖'},
  vaginal_discharge:{label:'白带异常',group:'泌尿生殖'},
  pregnancy_bleed:{label:'孕期出血/腹痛',group:'泌尿生殖'},

  /* 皮肤 */
  rash:{label:'皮疹',group:'皮肤'},
  annular_rash:{label:'环形、边界清楚的红斑',group:'皮肤'},
  itch:{label:'瘙痒',group:'皮肤'},
  hives:{label:'风团',group:'皮肤'},
  dry_skin:{label:'皮肤干燥脱屑',group:'皮肤'},
  interdigital_itch:{label:'趾缝瘙痒、脱皮',group:'皮肤'},
  blister:{label:'水疱',group:'皮肤'},

  /* 骨骼肌肉 */
  joint_pain:{label:'关节痛',group:'骨骼肌肉'},
  joint_swelling:{label:'关节红肿发热',group:'骨骼肌肉'},
  back_pain:{label:'腰背痛',group:'骨骼肌肉'},
  neck_pain:{label:'颈肩痛',group:'骨骼肌肉'},
  myalgia:{label:'肌肉酸痛',group:'骨骼肌肉'},

  /* 神经与情绪 */
  insomnia:{label:'失眠',group:'神经与情绪'},
  anxious:{label:'焦虑/紧张',group:'神经与情绪'},
  low_mood:{label:'情绪低落',group:'神经与情绪'},
  palpitation:{label:'心悸',group:'神经与情绪'},
  numbness:{label:'手脚麻木',group:'神经与情绪'},
  weakness_one_side:{label:'单侧肢体无力',group:'神经与情绪'},
  speech_diff:{label:'言语不清',group:'神经与情绪'},
  seizure:{label:'抽搐',group:'神经与情绪'},
  confusion:{label:'意识模糊',group:'神经与情绪'},
  syncope:{label:'意识丧失 / 晕厥',group:'神经与情绪'},
  stiff_neck:{label:'颈部僵硬',group:'神经与情绪'},

  /* 补充症状 */
  purulent_discharge:{label:'脓涕/黄绿鼻涕',group:'头面'},
  oral_ulcer:{label:'口腔溃疡/疱疹',group:'头面'},
  epigastric_pain:{label:'上腹痛/胃部不适',group:'消化'},
  hand_foot_rash:{label:'手足皮疹',group:'皮肤'},
  heat_exposure:{label:'高温环境暴露',group:'全身'},

  /* 胸壁 / 肋骨 / 消化补充 */
  rib_pain:{label:'肋部疼痛',group:'骨骼肌肉'},
  chest_wall_pain:{label:'胸壁按压痛',group:'骨骼肌肉'},
  belching:{label:'嗳气/打嗝',group:'消化'}
};

const CONDITIONS = [
  {
    id:'cold', source:'《内科学》《外科学》《皮肤性病学》等公开教材与诊疗指南综合整理', reviewer:'明辨康途内容组（待执业医师复核）', updated:'2026-11-22', name:'普通感冒', dept:'呼吸内科 / 全科', tag:'最常见',
    summary:'以鼻塞、流涕、咽部不适为主，多由病毒引起，通常 1 周左右自行好转。',
    symptoms:{runny_nose:1, congestion:0.9, sneeze:0.8, sore_throat:0.7, dry_cough:0.6, fever:0.4, fatigue:0.5, headache:0.4, myalgia:0.3, smell_loss:0.3},
    core:['runny_nose','congestion','sneeze','sore_throat'],
    typicalDays:[0,10],
    keyNegatives:['dyspnea','high_fever'],
    care:['多休息、多饮水，保证睡眠','温盐水漱口缓解咽痛','保持室内湿度，避免冷风直吹','复方感冒药只选一种，避免成分重复'],
    meds:[
      {n:'对乙酰氨基酚', note:'退热止痛；勿与其他含同成分的感冒药同服，避免过量伤肝'},
      {n:'布洛芬', note:'退热止痛；胃溃疡、肾功能不全者慎用，饭后服'},
      {n:'生理性海水鼻腔喷雾', note:'缓解鼻塞，温和安全；减充血剂连续使用不超过 7 天'}
    ],
    see:'超过 10 天不缓解、高热不退、出现耳痛/气短/咳黄脓痰，或婴幼儿精神差时就医。'
  },
  {
    id:'flu', refs:[{title:'流行性感冒诊疗方案（2020年版）', org:'国家卫生健康委员会', year:2020, url:'https://www.nhc.gov.cn/'}], source:'《内科学》《外科学》《皮肤性病学》等公开教材与诊疗指南综合整理', reviewer:'明辨康途内容组（待执业医师复核）', updated:'2026-11-22', name:'流行性感冒', dept:'呼吸内科', tag:'起病急',
    summary:'起病急，高热伴明显肌肉酸痛、乏力，传染性强，冬春季多见。',
    symptoms:{fever:1, myalgia:0.9, fatigue:0.9, chills:0.7, headache:0.7, dry_cough:0.6, sore_throat:0.5, poor_appetite:0.5, congestion:0.3},
    core:['fever','myalgia'],
    typicalDays:[0,7],
    keyNegatives:['sputum','diarrhea'],
    care:['居家休息并适当隔离，避免传染家人','多饮水，监测体温变化','老人、孕妇、儿童及有基础病者尽早评估','咳嗽打喷嚏时遮挡，勤洗手'],
    meds:[
      {n:'对乙酰氨基酚 / 布洛芬', note:'退热止痛，按说明书间隔使用，两种不要交替叠加'},
      {n:'奥司他韦', note:'处方药，发病 48 小时内使用效果最好，需医生评估后使用'}
    ],
    see:'高热超过 3 天、呼吸困难、胸痛、意识改变，或属于高危人群，应尽快就医。'
  },
  {
    id:'allergic_rhinitis', refs:[{title:'中国变应性鼻炎诊断和治疗指南（2022年，修订版）', org:'中华医学会耳鼻咽喉头颈外科学分会', year:2022, url:'https://www.cma.org.cn/'}], source:'《内科学》《外科学》《皮肤性病学》等公开教材与诊疗指南综合整理', reviewer:'明辨康途内容组（待执业医师复核）', updated:'2026-11-22', name:'过敏性鼻炎', dept:'耳鼻喉科 / 变态反应科', tag:'反复发作',
    summary:'接触花粉、尘螨后出现阵发性喷嚏、清水样鼻涕，常伴眼痒，脱离环境可缓解。',
    symptoms:{sneeze:1, runny_nose:1, congestion:0.9, eye_itch:0.7, itch:0.3, dry_cough:0.2, smell_loss:0.3, nasal_itch:0.35},
    core:['sneeze','runny_nose','nasal_itch'],
    typicalDays:[0,90],
    keyNegatives:['fever'],
    care:['减少接触过敏原，花粉季外出戴口罩','回家后洗脸、洗鼻、换外衣','生理盐水冲洗鼻腔','保持室内清洁，勤晒被褥'],
    meds:[
      {n:'氯雷他定 / 西替利嗪', note:'二代抗组胺药，嗜睡较轻，规律服用比按需更有效'},
      {n:'糠酸莫米松鼻喷雾', note:'需连续使用数天起效，属处方药，长期使用需医生指导'}
    ],
    see:'症状影响睡眠和工作、出现喘息胸闷，或需要长期用药时，到耳鼻喉科/过敏科评估。'
  },
  {
    id:'pharyngitis', source:'《内科学》《外科学》《皮肤性病学》等公开教材与诊疗指南综合整理', reviewer:'明辨康途内容组（待执业医师复核）', updated:'2026-11-22', name:'急性咽炎 / 扁桃体炎', dept:'耳鼻喉科', tag:'',
    summary:'咽部疼痛、吞咽时加重，可为病毒感染，也可为细菌性扁桃体炎。',
    symptoms:{sore_throat:1, dysphagia:0.7, fever:0.6, fatigue:0.4, headache:0.3, congestion:0.2},
    core:['sore_throat'],
    typicalDays:[0,7],
    keyNegatives:['runny_nose','sneeze'],
    care:['温盐水漱口，每日数次','多饮水，避免烟酒和辛辣食物','减少说话，让声带休息','保持室内空气湿润'],
    meds:[
      {n:'对乙酰氨基酚 / 布洛芬', note:'缓解咽痛和发热，饭后服用'},
      {n:'局部含片（如溶菌酶含片）', note:'仅缓解局部不适，效果有限，不要依赖'}
    ],
    see:'高热、张口困难、单侧扁桃体明显肿大、颈部肿块，或症状超过 1 周。是否用抗生素须医生判断，不要自行服用。'
  },
  {
    id:'bronchitis', source:'《内科学》《外科学》《皮肤性病学》等公开教材与诊疗指南综合整理', reviewer:'明辨康途内容组（待执业医师复核）', updated:'2026-11-22', name:'急性支气管炎', dept:'呼吸内科', tag:'',
    summary:'感冒后咳嗽加重、可有痰，多由病毒引起，咳嗽可能持续 2–3 周。',
    symptoms:{dry_cough:1, sputum:0.9, chest_tight:0.5, wheeze:0.4, fever:0.4, fatigue:0.4, sore_throat:0.3},
    core:['dry_cough','sputum'],
    typicalDays:[2,21],
    keyNegatives:['sneeze','eye_itch'],
    care:['多饮水，帮助稀释痰液','避免冷空气、烟雾和油烟刺激','咳嗽期间不要强行憋咳','多数不需要抗生素'],
    meds:[
      {n:'氨溴索 / 乙酰半胱氨酸', note:'祛痰药，痰多黏稠时优先，服后多饮水'},
      {n:'右美沙芬', note:'仅用于干咳影响睡眠时；痰多者不宜使用'}
    ],
    see:'咯血、气短、高热不退、咳嗽超过 3 周，或原有心肺疾病者，需就医。'
  },
  {
    id:'pneumonia', refs:[{title:'中国成人社区获得性肺炎诊断和治疗指南（2016年版）', org:'中华医学会呼吸病学分会', year:2016, url:'https://www.cma.org.cn/'}], source:'《内科学》《外科学》《皮肤性病学》等公开教材与诊疗指南综合整理', reviewer:'明辨康途内容组（待执业医师复核）', updated:'2026-11-22', name:'肺炎', dept:'呼吸内科 / 急诊', tag:'需就医',
    summary:'发热伴咳嗽咳痰、气短，可能为肺部感染，需要医生听诊和胸片/CT 评估。',
    symptoms:{fever:0.9, high_fever:0.85, sputum:0.9, dry_cough:0.7, dyspnea:0.8, chest_tight:0.7, chills:0.6, fatigue:0.6, poor_appetite:0.4},
    core:['dyspnea','sputum','high_fever'],
    typicalDays:[1,14],
    care:['尽早就医，不要自行使用抗生素','注意休息，适量补液','有条件可监测血氧饱和度','老人可能不发热，仅表现为精神差、食欲下降'],
    meds:[
      {n:'抗生素', note:'必须由医生根据病情处方，切勿自行服用、减量或停药'}
    ],
    see:'出现气短、呼吸急促、口唇发紫、意识改变或高热不退，请立即就医或拨打 120。'
  },
  {
    id:'tb', refs:[{title:'肺结核诊断（WS 288—2017）', org:'国家卫生和计划生育委员会', year:2017, url:'https://www.nhc.gov.cn/'}], source:'《内科学》《外科学》《皮肤性病学》等公开教材与诊疗指南综合整理', reviewer:'明辨康途内容组（待执业医师复核）', updated:'2026-11-22', name:'肺结核（需排查）', dept:'呼吸内科 / 结核病定点医院', tag:'需筛查',
    summary:'咳嗽咳痰超过 2 周，伴午后低热、夜间盗汗、体重下降，需排查肺结核。',
    symptoms:{dry_cough:0.9, sputum:0.8, fever:0.7, night_sweat:0.9, weight_loss:0.9, fatigue:0.6, poor_appetite:0.6, hemoptysis:0.7, chest_pain:0.3, dyspnea:0.3},
    core:['night_sweat','weight_loss','hemoptysis'],
    typicalDays:[7,90],
    care:['戴口罩，避免近距离传染家人','不要随地吐痰，痰液需妥善处理','尽早做胸片/CT 和痰检，这是确诊关键','加强营养、规律作息，戒烟酒','确诊后抗结核药必须足疗程，不可自行停药'],
    meds:[
      {n:'抗结核药（异烟肼、利福平等）', note:'必须由结核病定点医院规范处方，全程督导服药；自行购买或中断治疗会导致耐药'}
    ],
    see:'咳嗽咳痰超过 2 周、痰中带血、盗汗消瘦，请到呼吸科或结核病防治机构就诊；确诊后需按规范隔离治疗。'
  },
  {
    id:'gerd', refs:[{title:'2020年中国胃食管反流病专家共识', org:'中华医学会消化病学分会', year:2020, url:'https://www.cma.org.cn/'}], source:'《内科学》《外科学》《皮肤性病学》等公开教材与诊疗指南综合整理', reviewer:'明辨康途内容组（待执业医师复核）', updated:'2026-11-22', name:'胃食管反流', dept:'消化内科', tag:'',
    summary:'反酸、烧心，餐后或平卧时加重，可伴慢性干咳和咽部不适。',
    symptoms:{heartburn:1, nausea:0.3, dry_cough:0.4, sore_throat:0.3, bloating:0.4, chest_tight:0.3, dysphagia:0.3},
    core:['heartburn'],
    typicalDays:[0,90],
    keyNegatives:['diarrhea','fever'],
    care:['少食多餐，避免过饱','睡前 3 小时不进食，床头抬高 15–20 cm','减少咖啡、浓茶、酒、高脂和辛辣食物','超重者减重，避免紧身衣物'],
    meds:[
      {n:'铝碳酸镁', note:'中和胃酸，短期缓解烧心，与其他药物间隔 1–2 小时'},
      {n:'奥美拉唑等质子泵抑制剂', note:'饭前服用，疗程需医生指导，长期使用需评估'}
    ],
    see:'吞咽困难、体重下降、黑便、贫血，或症状每周多次影响生活；40 岁以上新发症状建议胃镜评估。'
  },
  {
    id:'gastroenteritis', source:'《内科学》《外科学》《皮肤性病学》等公开教材与诊疗指南综合整理', reviewer:'明辨康途内容组（待执业医师复核）', updated:'2026-11-22', name:'急性胃肠炎', dept:'消化内科', tag:'多可自愈',
    summary:'进食不洁后出现腹泻、呕吐、腹痛，多为病毒或细菌感染，关键是防脱水。',
    symptoms:{diarrhea:1, nausea:0.9, vomiting:0.9, abdominal_pain:0.8, fever:0.5, poor_appetite:0.5, dehydration:0.4},
    core:['diarrhea','vomiting'],
    typicalDays:[0,5],
    keyNegatives:['dyspnea','chest_pain'],
    care:['口服补液盐少量多次，是最重要的处理','清淡饮食，腹泻期间避免牛奶和高脂食物','注意手卫生，避免传染家人','不要自行使用止泻药（尤其发热或血便时）'],
    meds:[
      {n:'口服补液盐 III', note:'补液首选，按说明冲配，少量多次饮用'},
      {n:'蒙脱石散', note:'吸附毒素，与其他药物间隔 1–2 小时'},
      {n:'益生菌', note:'辅助恢复，与抗生素间隔 2 小时服用'}
    ],
    see:'血便、高热、剧烈腹痛、明显脱水（口干、少尿、头晕），或持续超过 3 天；婴幼儿、老人、孕妇应更早就医。'
  },
  {
    id:'dyspepsia', refs:[{title:'中国功能性消化不良专家共识意见（2015年，上海）', org:'中华医学会消化病学分会', year:2015, url:'https://www.cma.org.cn/'}], source:'《内科学》《外科学》《皮肤性病学》等公开教材与诊疗指南综合整理', reviewer:'明辨康途内容组（待执业医师复核）', updated:'2026-11-22', name:'功能性消化不良', dept:'消化内科', tag:'',
    summary:'餐后饱胀、早饱、上腹不适，检查常无明显器质性病变，与饮食和压力相关。',
    symptoms:{bloating:0.9, belching:0.7, poor_appetite:0.7, nausea:0.6, abdominal_pain:0.6, heartburn:0.5, constipation:0.2},
    core:['bloating'],
    typicalDays:[0,90],
    keyNegatives:['fever','rectal_bleeding'],
    care:['规律进食、细嚼慢咽','减少油腻、产气和过冷食物','适度运动，管理压力','避免餐后立即躺下'],
    meds:[
      {n:'多潘立酮', note:'促动力药，短期使用；心脏病患者及孕妇慎用，需咨询医生'},
      {n:'复方消化酶', note:'辅助消化，餐中或餐后服用'}
    ],
    see:'体重下降、贫血、黑便、吞咽困难、反复呕吐，或 40 岁以上新发、症状持续加重，需胃镜等检查。'
  },
  {
    id:'constipation', refs:[{title:'中国慢性便秘诊治指南（2013年，武汉）', org:'中华医学会消化病学分会', year:2013, url:'https://www.cma.org.cn/'}], source:'《内科学》《外科学》《皮肤性病学》等公开教材与诊疗指南综合整理', reviewer:'明辨康途内容组（待执业医师复核）', updated:'2026-11-22', name:'便秘', dept:'消化内科', tag:'',
    summary:'排便次数减少、粪便干硬或排便费力，多与饮水、膳食纤维和活动量不足有关。',
    symptoms:{constipation:1, bloating:0.7, abdominal_pain:0.4, poor_appetite:0.2},
    core:['constipation'],
    typicalDays:[2,90],
    care:['每日饮水 1.5–2 L','增加膳食纤维：蔬菜、全谷、火龙果、西梅','规律如厕，不要长期憋便','适度运动，避免久坐'],
    meds:[
      {n:'乳果糖', note:'渗透性泻剂，温和，可较长期使用，起效需 1–2 天'},
      {n:'聚乙二醇 4000', note:'渗透性泻剂，需充足饮水'},
      {n:'开塞露', note:'临时应急，不宜长期依赖'}
    ],
    see:'便血、体重下降、贫血、新发便秘超过 2 周（尤其 50 岁以上），或排便习惯明显改变。'
  },
  {
    id:'migraine', refs:[{title:'中国偏头痛诊治指南（2022版）', org:'中华医学会神经病学分会', year:2022, url:'https://www.cma.org.cn/'}], source:'《内科学》《外科学》《皮肤性病学》等公开教材与诊疗指南综合整理', reviewer:'明辨康途内容组（待执业医师复核）', updated:'2026-11-22', name:'偏头痛', dept:'神经内科', tag:'',
    summary:'单侧搏动性头痛，伴恶心、畏光，活动后加重，可持续 4–72 小时。',
    symptoms:{headache:1, nausea:0.7, photophobia:0.6, vomiting:0.5, vision_blur:0.4, dizziness:0.3, throbbing_headache:0.4},
    core:['headache','throbbing_headache'],
    typicalDays:[0,3],
    keyNegatives:['fever','stiff_neck'],
    care:['发作时在安静、昏暗环境休息','记录诱因：睡眠不足、红酒、奶酪、月经周期','规律作息和进餐，避免过度饥饿','适度有氧运动'],
    meds:[
      {n:'布洛芬 / 萘普生', note:'发作早期使用效果更好，饭后服，胃病者慎用'},
      {n:'对乙酰氨基酚', note:'轻中度疼痛可用，避免与复方感冒药重复'},
      {n:'曲普坦类', note:'处方药，需医生评估，心血管疾病者禁用'}
    ],
    see:'突发“一生最剧烈”的头痛、伴发热颈强、肢体无力或言语不清，须立即急诊；每月用止痛药超过 10 天应就诊。'
  },
  {
    id:'tension_headache', source:'《内科学》《外科学》《皮肤性病学》等公开教材与诊疗指南综合整理', reviewer:'明辨康途内容组（待执业医师复核）', updated:'2026-11-22', name:'紧张性头痛', dept:'神经内科 / 全科', tag:'最常见',
    summary:'双侧紧箍样压迫性头痛，常与压力、久坐、睡眠不足和颈肩紧张有关。',
    symptoms:{headache:1, neck_pain:0.6, anxious:0.5, insomnia:0.4, fatigue:0.3, dizziness:0.2},
    core:['headache'],
    typicalDays:[0,90],
    keyNegatives:['fever','vomiting'],
    care:['热敷颈肩，轻柔拉伸','每 45 分钟起身活动，调整坐姿','规律作息，保证睡眠','深呼吸、放松训练'],
    meds:[
      {n:'对乙酰氨基酚 / 布洛芬', note:'短期使用，每周不超过 2–3 天，避免药物过度使用性头痛'}
    ],
    see:'头痛性质改变、进行性加重、伴神经症状，或每月止痛药使用超过 10 天。'
  },
  {
    id:'uti', refs:[{title:'中国泌尿外科和男科疾病诊断治疗指南（2019版）', org:'中华医学会泌尿外科学分会', year:2019, url:'https://www.cma.org.cn/'}], source:'《内科学》《外科学》《皮肤性病学》等公开教材与诊疗指南综合整理', reviewer:'明辨康途内容组（待执业医师复核）', updated:'2026-11-22', name:'尿路感染', dept:'泌尿外科 / 肾内科', tag:'',
    summary:'尿频、尿急、尿痛，多为细菌感染，女性更常见。',
    symptoms:{urinary_freq:1, dysuria:1, hematuria:0.6, flank_pain:0.5, fever:0.4, abdominal_pain:0.3},
    core:['dysuria','urinary_freq'],
    typicalDays:[0,7],
    care:['多饮水，增加排尿冲刷','不憋尿，注意会阴清洁','治疗期间避免性生活','完成医生开具的全程疗程，不要症状一好就停药'],
    meds:[
      {n:'抗生素（如呋喃妥因、磷霉素）', note:'均为处方药，需医生根据尿检结果选择，不要自行购买服用'}
    ],
    see:'发热、寒战、腰侧痛（可能为上尿路感染）、血尿，男性或孕期出现症状，应尽快就医。'
  },
  {
    id:'kidney_stone', refs:[{title:'中国泌尿外科和男科疾病诊断治疗指南（2019版）', org:'中华医学会泌尿外科学分会', year:2019, url:'https://www.cma.org.cn/'}], source:'《内科学》《外科学》《皮肤性病学》等公开教材与诊疗指南综合整理', reviewer:'明辨康途内容组（待执业医师复核）', updated:'2026-11-22', name:'泌尿系结石', dept:'泌尿外科 / 急诊', tag:'疼痛剧烈',
    summary:'突发腰侧绞痛，可向会阴部放射，常伴血尿、恶心呕吐。',
    symptoms:{flank_pain:1, hematuria:0.7, nausea:0.5, abdominal_pain:0.5, urinary_freq:0.4, vomiting:0.3, radiating_flank_pain:0.4},
    core:['flank_pain','radiating_flank_pain'],
    typicalDays:[1,14],
    care:['无呕吐时大量饮水','记录疼痛位置和尿量','小结石可能自行排出，但需医生确认','不要热敷腹部，可能加重不适'],
    meds:[
      {n:'双氯芬酸 / 布洛芬', note:'止痛，需医生评估肾功能后使用'},
      {n:'坦索罗辛', note:'处方药，辅助排石，需医生指导'}
    ],
    see:'疼痛剧烈无法缓解、发热寒战、无尿、呕吐无法进水，请立即急诊。'
  },
  {
    id:'dysmenorrhea', source:'《内科学》《外科学》《皮肤性病学》等公开教材与诊疗指南综合整理', reviewer:'明辨康途内容组（待执业医师复核）', updated:'2026-11-22', name:'痛经', dept:'妇科', tag:'',
    summary:'经期下腹痉挛性疼痛，原发性多见；进行性加重需排除子宫内膜异位症等。',
    symptoms:{dysmenorrhea:1, back_pain:0.6, nausea:0.4, headache:0.2, diarrhea:0.2, fatigue:0.3},
    core:['dysmenorrhea'],
    typicalDays:[1,3],
    care:['下腹热敷，每次 15–20 分钟','经期适度活动，避免受凉','规律作息，减少咖啡因','记录疼痛程度与周期变化'],
    meds:[
      {n:'布洛芬 / 萘普生', note:'经期开始或疼痛出现时服用，饭后服；胃病、哮喘者慎用'}
    ],
    see:'疼痛逐年加重、经量过多、非经期也痛、备孕困难，或止痛药无效，需妇科检查。'
  },
  {
    id:'vaginitis', source:'《内科学》《外科学》《皮肤性病学》等公开教材与诊疗指南综合整理', reviewer:'明辨康途内容组（待执业医师复核）', updated:'2026-11-22', name:'阴道炎', dept:'妇科', tag:'',
    summary:'白带增多、性状或气味改变，可伴外阴瘙痒，常见为细菌性、霉菌性或滴虫性。',
    symptoms:{vaginal_discharge:1, itch:0.6, dysuria:0.3, abdominal_pain:0.3},
    core:['vaginal_discharge'],
    typicalDays:[3,14],
    care:['保持外阴清洁干燥，穿棉质内裤','不要冲洗阴道内部，会破坏正常菌群','治疗期间避免性生活','滴虫性阴道炎需要伴侣同时治疗'],
    meds:[
      {n:'抗真菌栓剂 / 甲硝唑', note:'必须先做白带常规明确类型再用药，不同类型用药完全不同，均为处方药'}
    ],
    see:'首次出现、反复发作、伴下腹痛或发热、孕期出现症状，需妇科检查；不要自行长期使用栓剂。'
  },
  {
    id:'anemia', refs:[{title:'铁缺乏症和缺铁性贫血诊治和预防多学科专家共识', org:'中华医学会血液学分会', year:2018, url:'https://www.cma.org.cn/'}], source:'《内科学》《外科学》《皮肤性病学》等公开教材与诊疗指南综合整理', reviewer:'明辨康途内容组（待执业医师复核）', updated:'2026-11-22', name:'缺铁性贫血', dept:'血液科 / 全科', tag:'',
    summary:'乏力、头晕、面色苍白、活动后心悸气短，可能与缺铁或慢性失血有关。',
    symptoms:{fatigue:1, dizziness:0.8, palpitation:0.7, pallor:0.7, dyspnea:0.5, headache:0.3},
    core:['fatigue','pallor'],
    typicalDays:[30,120],
    care:['多吃富含铁的食物：红肉、动物肝、血制品','搭配维生素 C 促进铁吸收','避免餐后立即喝浓茶和咖啡','不要自行长期补铁，先明确贫血类型'],
    meds:[
      {n:'铁剂（如琥珀酸亚铁）', note:'需先查血常规和铁蛋白，遵医嘱服用；可能引起黑便和胃部不适'}
    ],
    see:'必须先查血常规明确贫血类型；男性或绝经后女性贫血，要排查消化道出血。'
  },
  {
    id:'eczema', refs:[{title:'中国湿疹诊疗指南（2011年）', org:'中华医学会皮肤性病学分会', year:2011, url:'https://www.cma.org.cn/'}], source:'《内科学》《外科学》《皮肤性病学》等公开教材与诊疗指南综合整理', reviewer:'明辨康途内容组（待执业医师复核）', updated:'2026-11-22', name:'湿疹 / 皮炎', dept:'皮肤科', tag:'',
    summary:'皮肤干燥、红斑、丘疹伴瘙痒，容易反复发作。',
    symptoms:{itch:1, rash:1, dry_skin:0.8, blister:0.3},
    core:['itch','rash'],
    typicalDays:[7,30],
    care:['每天足量保湿，是最重要的一步','洗澡水温不宜过高、时间不宜过长','穿棉质宽松衣物，避免抓挠','避免已知刺激物和过敏原'],
    meds:[
      {n:'弱效糖皮质激素软膏（如氢化可的松）', note:'短期局部使用，面部和皮肤薄处慎用，症状控制后逐渐停'},
      {n:'抗组胺药', note:'止痒用；夜间可选用有嗜睡作用的第一代药物'}
    ],
    see:'皮损渗液、脓疱、发热（可能继发感染），或大面积反复发作影响睡眠。'
  },
  {
    id:'urticaria', refs:[{title:'中国荨麻疹诊疗指南（2014版）', org:'中华医学会皮肤性病学分会', year:2014, url:'https://www.cma.org.cn/'}], source:'《内科学》《外科学》《皮肤性病学》等公开教材与诊疗指南综合整理', reviewer:'明辨康途内容组（待执业医师复核）', updated:'2026-11-22', name:'荨麻疹', dept:'皮肤科', tag:'',
    summary:'突然出现风团、剧烈瘙痒，单个皮损多在 24 小时内消退，可反复成批出现。',
    symptoms:{hives:1, itch:0.9, rash:0.6, dyspnea:0.2},
    core:['hives'],
    typicalDays:[1,42],
    care:['寻找并避免诱因：食物、药物、冷热刺激、压力','不要热水烫洗，避免剧烈搔抓','穿宽松衣物，保持凉爽','记录发作时间和可疑接触物'],
    meds:[
      {n:'西替利嗪 / 氯雷他定', note:'二代抗组胺药，规律服用比痒了才吃更有效'}
    ],
    see:'出现口唇/眼睑肿胀、呼吸困难、声音嘶哑、头晕（警惕过敏性休克），请立即急诊。'
  },
  {
    id:'conjunctivitis', source:'《内科学》《外科学》《皮肤性病学》等公开教材与诊疗指南综合整理', reviewer:'明辨康途内容组（待执业医师复核）', updated:'2026-11-22', name:'结膜炎', dept:'眼科', tag:'',
    summary:'眼红、分泌物增多或眼痒，可为过敏性，也可为细菌/病毒感染。',
    symptoms:{eye_red:1, eye_discharge:0.8, eye_itch:0.8, eye_pain:0.4, vision_blur:0.2},
    core:['eye_red'],
    typicalDays:[3,14],
    care:['冷敷缓解不适','勤洗手，不要揉眼','毛巾、脸盆单独使用','暂停佩戴隐形眼镜，停用眼部化妆品'],
    meds:[
      {n:'奥洛他定滴眼液', note:'过敏性结膜炎常用，需药师/医生指导'},
      {n:'抗生素滴眼液', note:'仅细菌性使用，需医生判断，勿与他人共用'}
    ],
    see:'视力下降、剧烈眼痛、明显畏光、角膜混浊，或佩戴隐形眼镜期间发生，请尽快眼科就诊。'
  },
  {
    id:'otitis', refs:[{title:'儿童急性中耳炎诊疗——临床实践指南（2015年制定）', org:'中华医学会耳鼻咽喉头颈外科学分会', year:2015, url:'https://www.cma.org.cn/'}], source:'《内科学》《外科学》《皮肤性病学》等公开教材与诊疗指南综合整理', reviewer:'明辨康途内容组（待执业医师复核）', updated:'2026-11-22', name:'急性中耳炎', dept:'耳鼻喉科', tag:'儿童多见',
    summary:'耳痛、听力下降，常继发于感冒，儿童更常见。',
    symptoms:{ear_pain:1, fever:0.6, hearing_loss:0.5, tinnitus:0.4, headache:0.3, ear_fullness:0.3},
    core:['ear_pain','ear_fullness'],
    typicalDays:[3,14],
    care:['以止痛为主，多数可自行缓解','避免耳朵进水','不要自行掏耳或滴入药物','感冒时正确擤鼻，避免用力过猛'],
    meds:[
      {n:'布洛芬 / 对乙酰氨基酚', note:'止痛退热，按体重或说明书剂量使用'}
    ],
    see:'儿童、症状超过 48–72 小时、耳流脓、高热或耳后红肿，需耳鼻喉科评估是否使用抗生素。'
  },
  {
    id:'dental', source:'《内科学》《外科学》《皮肤性病学》等公开教材与诊疗指南综合整理', reviewer:'明辨康途内容组（待执业医师复核）', updated:'2026-11-22', name:'牙痛 / 智齿冠周炎', dept:'口腔科', tag:'',
    summary:'牙痛、咬合痛或智齿周围红肿，多为龋齿、牙髓炎或冠周炎。',
    symptoms:{toothache:1, facial_pain:0.6, fever:0.4, dysphagia:0.3, headache:0.2},
    core:['toothache'],
    typicalDays:[2,10],
    care:['温盐水漱口，保持口腔清洁','避免患侧咀嚼和过冷过热食物','不要自行挑破牙龈或使用偏方','尽快预约口腔科处理病因'],
    meds:[
      {n:'布洛芬', note:'止痛，饭后服；只能暂时缓解，不能替代牙科治疗'},
      {n:'甲硝唑', note:'处方药，仅医生诊断为厌氧菌感染时使用，服药期间及停药后 3 天内禁酒'}
    ],
    see:'面部肿胀、张口受限、发热、吞咽或呼吸困难，请尽快口腔科或急诊处理。'
  },
  {
    id:'low_back', source:'《内科学》《外科学》《皮肤性病学》等公开教材与诊疗指南综合整理', reviewer:'明辨康途内容组（待执业医师复核）', updated:'2026-11-22', name:'腰肌劳损 / 腰椎问题', dept:'骨科 / 康复科', tag:'',
    summary:'久坐或负重后腰背酸痛，活动后可能加重，休息可缓解。',
    symptoms:{back_pain:1, myalgia:0.4, numbness:0.4, neck_pain:0.2},
    core:['back_pain'],
    typicalDays:[0,90],
    care:['避免久坐和弯腰搬重物','急性期适度休息，但不宜长期卧床','热敷，轻柔拉伸','加强核心肌群锻炼'],
    meds:[
      {n:'布洛芬', note:'短期止痛，饭后服，不超过 3–5 天'},
      {n:'双氯芬酸二乙胺凝胶', note:'外用，局部刺激小，皮肤破损处禁用'}
    ],
    see:'下肢放射痛/麻木无力、大小便功能障碍（需急诊）、发热、外伤后疼痛，或超过 6 周不缓解。'
  },
  {
    id:'cervical', source:'《内科学》《外科学》《皮肤性病学》等公开教材与诊疗指南综合整理', reviewer:'明辨康途内容组（待执业医师复核）', updated:'2026-11-22', name:'颈椎病', dept:'骨科 / 康复科', tag:'',
    summary:'颈肩僵硬疼痛，可伴手臂麻木、头晕，与长期低头、姿势不良有关。',
    symptoms:{neck_pain:1, numbness:0.7, headache:0.5, dizziness:0.5, myalgia:0.3},
    core:['neck_pain'],
    typicalDays:[7,60],
    care:['调整屏幕高度，保持视线平齐','每 30–45 分钟活动颈部','热敷颈肩，避免高枕','避免长时间低头看手机'],
    meds:[
      {n:'布洛芬', note:'短期止痛'},
      {n:'甲钴胺', note:'营养神经，需医生指导，不要长期自行服用'}
    ],
    see:'手臂麻木无力加重、走路不稳、手精细动作变差，需骨科/神经科评估。'
  },
  {
    id:'gout', refs:[{title:'中国高尿酸血症与痛风诊疗指南（2019）', org:'中华医学会内分泌学分会', year:2019, url:'https://www.cma.org.cn/'}], source:'《内科学》《外科学》《皮肤性病学》等公开教材与诊疗指南综合整理', reviewer:'明辨康途内容组（待执业医师复核）', updated:'2026-11-22', name:'痛风', dept:'风湿免疫科', tag:'夜间突发',
    summary:'突发单关节（多见于大脚趾）红、肿、热、剧痛，常在夜间或饮酒后发作。',
    symptoms:{joint_pain:1, joint_swelling:1, fever:0.3},
    core:['joint_pain','joint_swelling'],
    typicalDays:[1,14],
    care:['抬高患肢，局部冷敷','大量饮水，促进尿酸排泄','急性期避免饮酒、海鲜、动物内脏和含糖饮料','不要热敷或按摩患处'],
    meds:[
      {n:'布洛芬 / 依托考昔', note:'抗炎止痛，需医生评估心血管和肾功能'},
      {n:'秋水仙碱', note:'处方药，越早使用效果越好，需遵医嘱，腹泻时减量'}
    ],
    see:'首次发作需查血尿酸并排除感染性关节炎；发热伴关节红肿需急诊排除化脓性关节炎。'
  },
  {
    id:'sleep_anxiety', refs:[{title:'中国失眠症诊断和治疗指南（2017）', org:'中华医学会神经病学分会', year:2017, url:'https://www.cma.org.cn/'}], source:'《内科学》《外科学》《皮肤性病学》等公开教材与诊疗指南综合整理', reviewer:'明辨康途内容组（待执业医师复核）', updated:'2026-11-22', name:'失眠 / 焦虑状态', dept:'精神心理科 / 睡眠门诊', tag:'',
    summary:'入睡困难、易醒或紧张不安，常与压力、作息紊乱和情绪有关。',
    symptoms:{insomnia:1, anxious:0.9, low_mood:0.6, palpitation:0.5, fatigue:0.5, headache:0.3, dizziness:0.2},
    core:['insomnia','anxious'],
    typicalDays:[14,180],
    care:['固定起床时间，比固定入睡时间更重要','睡前 1 小时远离屏幕，避免咖啡因和酒精','卧室只用于睡眠，睡不着就起身离开','白天适度运动，但避免睡前剧烈运动'],
    meds:[
      {n:'褪黑素', note:'短期调节节律，个体差异大，不建议长期大剂量使用'},
      {n:'安眠/抗焦虑药', note:'均为处方药，需医生评估，不可自行长期服用或突然停药'}
    ],
    see:'持续超过 1 个月影响工作生活，或出现明显情绪低落、兴趣减退，建议精神心理科/睡眠门诊。'
  },
  {
    id:'hemorrhoids', refs:[{title:'中国痔病诊疗指南（2020）', org:'中华医学会外科学分会', year:2020, url:'https://www.cma.org.cn/'}], source:'《内科学》《外科学》《皮肤性病学》等公开教材与诊疗指南综合整理', reviewer:'明辨康途内容组（待执业医师复核）', updated:'2026-11-22', name:'痔疮', dept:'肛肠科', tag:'',
    summary:'便血（鲜红色）、肛门疼痛或肿物脱出，常与便秘、久坐、久蹲有关。',
    symptoms:{rectal_bleeding:1, anal_pain:0.8, constipation:0.5, itch:0.3},
    core:['rectal_bleeding','anal_pain'],
    typicalDays:[3,14],
    care:['温水坐浴 10–15 分钟，每日 1–2 次','增加膳食纤维和水分，避免用力排便','避免久坐久蹲，如厕不玩手机','保持肛周清洁干燥'],
    meds:[
      {n:'痔疮膏 / 栓剂', note:'含局麻或激素成分，短期使用，孕妇慎用'},
      {n:'乳果糖', note:'软化粪便，减少排便对创面的刺激'}
    ],
    see:'便血持续或量大、贫血、体重下降、40 岁以上新发便血，需排查结直肠疾病。'
  },
  {
    id:'sinusitis', refs:[{title:'中国慢性鼻窦炎诊断和治疗指南（2018）', org:'中华医学会耳鼻咽喉头颈外科学分会', year:2018, url:'https://www.cma.org.cn/'}], source:'《内科学》《外科学》《皮肤性病学》等公开教材与诊疗指南综合整理', reviewer:'明辨康途内容组（待执业医师复核）', updated:'2026-11-22', name:'急性鼻窦炎', dept:'耳鼻喉科', tag:'',
    summary:'鼻塞、脓涕超过 10 天，伴面部胀痛或压痛，多为鼻窦的细菌感染。',
    symptoms:{purulent_discharge:1, facial_pain:1, congestion:0.9, headache:0.6, smell_loss:0.5, fever:0.3, toothache:0.2, dry_cough:0.2},
    core:['purulent_discharge','facial_pain'],
    typicalDays:[7,21],
    care:['生理盐水冲洗鼻腔，每日 1–2 次','多饮水，保持室内湿度','可做蒸汽吸入缓解鼻塞','不要用力擤鼻，避免炎症扩散'],
    meds:[
      {n:'生理性海水鼻腔喷雾', note:'冲洗鼻腔，稀释分泌物，可长期使用'},
      {n:'布洛芬', note:'缓解面部胀痛和头痛，饭后服'},
      {n:'抗生素', note:'仅细菌性鼻窦炎需要，必须由医生判断后处方，不要自行服用'}
    ],
    see:'高热、面部肿胀、视力改变或剧烈头痛，需警惕眶内/颅内并发症，立即就医；症状超过 10 天不缓解也需耳鼻喉科评估。'
  },
  {
    id:'aphthous', source:'《内科学》《外科学》《皮肤性病学》等公开教材与诊疗指南综合整理', reviewer:'明辨康途内容组（待执业医师复核）', updated:'2026-11-22', name:'口腔溃疡', dept:'口腔科', tag:'',
    summary:'口腔黏膜出现单个或多个疼痛性溃疡，进食、说话时加重，常与疲劳、压力有关。',
    symptoms:{oral_ulcer:1, sore_throat:0.4, poor_appetite:0.4, dysphagia:0.3, fever:0.2},
    core:['oral_ulcer'],
    typicalDays:[5,14],
    care:['避免辛辣、过烫和酸性食物','用软毛牙刷，动作轻柔','饭后漱口，保持口腔清洁','保证睡眠，减少熬夜和压力'],
    meds:[
      {n:'口腔溃疡贴 / 凝胶', note:'覆盖创面、减轻疼痛，睡前使用效果更好'},
      {n:'氯己定含漱液', note:'抗菌，短期使用，长期用可能染色牙齿'},
      {n:'维生素 B 族', note:'辅助修复，对反复发作者有一定帮助'}
    ],
    see:'溃疡超过 2 周不愈合、反复发作、伴发热或皮疹，需口腔科排查白塞病等其他疾病。'
  },
  {
    id:'tinea_pedis', refs:[{title:'中国手癣和足癣诊疗指南（2017修订版）', org:'中华医学会皮肤性病学分会', year:2017, url:'https://www.cma.org.cn/'}], source:'《内科学》《外科学》《皮肤性病学》等公开教材与诊疗指南综合整理', reviewer:'明辨康途内容组（待执业医师复核）', updated:'2026-11-22', name:'足癣 / 皮肤真菌感染', dept:'皮肤科', tag:'',
    summary:'趾间或足底脱屑、瘙痒、水疱，潮湿闷热环境易发，具有传染性。',
    symptoms:{itch:1, dry_skin:0.8, rash:0.7, blister:0.3, interdigital_itch:0.4, annular_rash:0.35},
    core:['itch','dry_skin'],
    typicalDays:[14,28],
    care:['保持足部干燥，洗脚后擦干趾缝','穿透气鞋袜，袜子每天更换','不与他人共用拖鞋、毛巾、指甲刀','症状消失后继续用药 1 周，防止复发'],
    meds:[
      {n:'抗真菌软膏（特比萘芬 / 酮康唑）', note:'需坚持 2–4 周，症状好转不要立即停药'}
    ],
    see:'局部红肿热痛、流脓（可能继发细菌感染），或糖尿病患者出现足部问题，需尽快就诊；规范用药 2 周无改善也应就医。'
  },
  {
    id:'gastritis', refs:[{title:'消化性溃疡诊断与治疗规范（2016年，西安）', org:'中华医学会消化病学分会', year:2016, url:'https://www.cma.org.cn/'}], source:'《内科学》《外科学》《皮肤性病学》等公开教材与诊疗指南综合整理', reviewer:'明辨康途内容组（待执业医师复核）', updated:'2026-11-22', name:'急性胃炎 / 消化性溃疡', dept:'消化内科', tag:'',
    summary:'上腹隐痛或烧灼感，常与进食相关，可能为胃炎或消化性溃疡。',
    symptoms:{epigastric_pain:1, heartburn:0.6, nausea:0.6, bloating:0.6, belching:0.5, poor_appetite:0.5, gi_bleed:0.2},
    core:['epigastric_pain'],
    typicalDays:[7,56],
    care:['规律进食，少食多餐','避免酒、浓茶、咖啡和辛辣刺激','戒烟','不要空腹长期服用止痛药（如布洛芬、阿司匹林）'],
    meds:[
      {n:'铝碳酸镁', note:'中和胃酸、保护黏膜，餐后或睡前嚼服'},
      {n:'质子泵抑制剂（奥美拉唑等）', note:'抑制胃酸，饭前服用；长期使用需医生评估'}
    ],
    see:'黑便、呕血、体重下降、吞咽困难，或疼痛剧烈、持续加重，需尽快胃镜检查；幽门螺杆菌检测需到医院完成。'
  },
  {
    id:'hfmd', refs:[{title:'手足口病诊疗指南（2018年版）', org:'国家卫生健康委员会', year:2018, url:'https://www.nhc.gov.cn/'}], source:'《内科学》《外科学》《皮肤性病学》等公开教材与诊疗指南综合整理', reviewer:'明辨康途内容组（待执业医师复核）', updated:'2026-11-22', name:'手足口病', dept:'儿科 / 感染科', tag:'儿童多见',
    summary:'儿童多见，发热伴口腔疱疹和手足皮疹，多数为自限性，少数可发展为重症。',
    symptoms:{hand_foot_rash:1, oral_ulcer:0.9, fever:0.8, sore_throat:0.5, poor_appetite:0.5, fatigue:0.3},
    core:['hand_foot_rash','oral_ulcer'],
    typicalDays:[5,10],
    care:['居家隔离至症状消失后 1 周，避免传染其他儿童','清淡流质饮食，避免过烫','勤洗手，玩具和餐具消毒','密切观察精神状态和体温'],
    meds:[
      {n:'对乙酰氨基酚 / 布洛芬', note:'退热止痛，儿童按体重计算剂量，不要用阿司匹林'}
    ],
    see:'持续高热、精神差、嗜睡、抽搐、肢体抖动、呼吸心率明显增快，是重症信号，需立即就医。'
  },
  {
    id:'heat_illness', refs:[{title:'职业性中暑诊断标准（GBZ 41—2019）', org:'国家卫生健康委员会', year:2019, url:'https://www.nhc.gov.cn/'}], source:'《内科学》《外科学》《皮肤性病学》等公开教材与诊疗指南综合整理', reviewer:'明辨康途内容组（待执业医师复核）', updated:'2026-11-22', name:'中暑', dept:'急诊科', tag:'夏季高发',
    summary:'高温高湿环境下出现头晕、乏力、恶心，严重时可出现高热和意识障碍。',
    symptoms:{heat_exposure:1, dizziness:0.9, nausea:0.7, headache:0.6, fatigue:0.6, vomiting:0.4, palpitation:0.4},
    core:['heat_exposure'],
    typicalDays:[1,3],
    care:['立即转移到阴凉通风处','解开衣物，用冷水擦拭身体降温','少量多次补充含盐饮料','意识不清时不要强行喂水'],
    meds:[
      {n:'口服补液盐', note:'补充水分和电解质，按说明冲配'},
      {n:'藿香正气类中成药', note:'仅辅助缓解轻度不适，不能替代降温和补液'}
    ],
    see:'体温超过 40℃、意识模糊、抽搐、无汗或皮肤湿冷，可能是热射病，立即拨打 120。'
  },
  {
    id:'costochondritis', source:'《内科学》《外科学》《皮肤性病学》等公开教材与诊疗指南综合整理', reviewer:'明辨康途内容组（待执业医师复核）', updated:'2026-11-22', name:'肋软骨炎 / 胸壁疼痛', dept:'骨科 / 胸外科', tag:'需排除心脏问题',
    summary:'胸壁局部按压痛，深呼吸、咳嗽或转身时加重，多为肋软骨或胸壁肌肉的良性炎症。',
    symptoms:{rib_pain:1, chest_wall_pain:1, chest_pain:0.4, dyspnea:0.2, myalgia:0.2},
    core:['rib_pain','chest_wall_pain'],
    typicalDays:[7,56],
    care:['避免剧烈转体、提重物和扩胸动作','局部热敷，每次 15 分钟','疼痛明显时短期使用止痛药','注意与心脏来源的胸痛区分'],
    meds:[
      {n:'布洛芬', note:'短期止痛，饭后服，不超过 3–5 天'},
      {n:'双氯芬酸二乙胺凝胶', note:'外用，局部刺激小，皮肤破损处禁用'}
    ],
    see:'若疼痛为压榨感、放射至左臂或下颌、伴大汗或气促，请立即按心梗处理并拨打 120；发热、呼吸困难、疼痛持续加重或超过 2 周需就医排查。'
  }
];

/* 危险信号 */
const CONDITION_REFS = {
 "cold": [
  {
   "title": "急性上呼吸道感染基层诊疗指南（2018年）",
   "org": "中华医学会全科医学分会等",
   "year": 2018,
   "url": "https://cs.medjournals.cn/article/doi/full/10.3760/cma.j.issn.1671-7368.2019.05.005",
   "scope": "general"
  }
 ],
 "pharyngitis": [
  {
   "title": "儿童A族链球菌咽扁桃体炎临床诊疗专家共识（2025）",
   "org": "国家儿童感染与过敏性疾病监测中心等",
   "year": 2025,
   "url": "https://cs.medjournals.cn/cn/zhekzz/toc/65807",
   "scope": "children"
  }
 ],
 "flu": [
  {
   "title": "流行性感冒诊疗方案（2025年版）",
   "org": "国家卫生健康委员会办公厅",
   "year": 2025,
   "url": "https://www.nhc.gov.cn/ylyjs/zcwj/202501/f8fcecca59a048bebc4a71847ce57594.shtml",
   "scope": "general"
  }
 ],
 "bronchitis": [
  {
   "title": "急性气管-支气管炎基层诊疗指南（2018年）",
   "org": "中华医学会全科医学分会等",
   "year": 2018,
   "url": "https://cmab.yiigle.com/uploads/guide_html/%E6%80%A5%E6%80%A7%E6%B0%94%E7%AE%A1-%E6%94%AF%E6%B0%94%E7%AE%A1%E7%82%8E%E5%9F%BA%E5%B1%82%E8%AF%8A%E7%96%97%E6%8C%87%E5%8D%97%EF%BC%882018%E5%B9%B4%EF%BC%89.html",
   "scope": "general"
  }
 ],
 "pneumonia": [
  {
   "title": "成人社区获得性肺炎基层诊疗指南（2018年）",
   "org": "中华医学会全科医学分会等",
   "year": 2018,
   "url": "https://cs.medjournals.cn/article/doi/full/10.3760/cma.j.issn.1671-7368.2019.02.005",
   "scope": "general"
  },
  {
   "title": "儿童肺炎支原体肺炎诊疗指南（2025年版）",
   "org": "国家卫生健康委员会",
   "year": 2025,
   "url": "https://www.nhc.gov.cn/yzygj/c100068/202509/19e7145436b049a68d4ba8c2060dfa56/files/%E5%84%BF%E7%AB%A5%E8%82%BA%E7%82%8E%E6%94%AF%E5%8E%9F%E4%BD%93%E8%82%BA%E7%82%8E%E8%AF%8A%E7%96%97%E6%8C%87%E5%8D%97%EF%BC%882025%E5%B9%B4%E7%89%88%EF%BC%89.pdf",
   "scope": "children"
  }
 ],
 "tb": [
  {
   "title": "肺结核基层诊疗指南（2018年）",
   "org": "中华医学会全科医学分会等",
   "year": 2018,
   "url": "https://tb.chinacdc.cn/xxjlg/201912/P020191204651893563356.pdf",
   "scope": "general"
  }
 ],
 "sinusitis": [
  {
   "title": "中国慢性鼻窦炎诊断和治疗指南（2018）",
   "org": "中华耳鼻咽喉头颈外科杂志编辑委员会鼻科组等",
   "year": 2018,
   "url": "https://cmab.yiigle.com/uploads/guide_html/%E4%B8%AD%E5%9B%BD%E6%85%A2%E6%80%A7%E9%BC%BB%E7%AA%A6%E7%82%8E%E8%AF%8A%E6%96%AD%E5%92%8C%E6%B2%BB%E7%96%97%E6%8C%87%E5%8D%97%EF%BC%882018%EF%BC%89.html",
   "scope": "general"
  }
 ],
 "allergic_rhinitis": [
  {
   "title": "儿童变应性鼻炎诊断和治疗指南（2022年，修订版）",
   "org": "中华耳鼻咽喉头颈外科杂志编辑委员会鼻科组等",
   "year": 2022,
   "url": "https://cs.medjournals.cn/article/doi/full/10.3760/cma.j.cn115330-20220303-00092",
   "scope": "children"
  }
 ],
 "gastroenteritis": [
  {
   "title": "成人急性感染性腹泻诊疗专家共识",
   "org": "中华医学会消化病学分会",
   "year": 2013,
   "url": "https://master.yiigle.com/uploads/guide_html/%E6%88%90%E4%BA%BA%E6%80%A5%E6%80%A7%E6%84%9F%E6%9F%93%E6%80%A7%E8%85%B9%E6%B3%BB%E8%AF%8A%E7%96%97%E4%B8%93%E5%AE%B6%E5%85%B1%E8%AF%86.html",
   "scope": "general"
  },
  {
   "title": "儿童急性感染性腹泻病诊疗规范（2020年版）",
   "org": "国家卫生健康委员会",
   "year": 2020,
   "url": "https://www.nhc.gov.cn/yzygj/c100068/202009/a0720947d2c744b49fc91b32d82293ef.shtml",
   "scope": "children"
  }
 ],
 "gerd": [
  {
   "title": "2020年中国胃食管反流病专家共识",
   "org": "中华医学会消化病学分会",
   "year": 2020,
   "url": "https://seleguide.yiigle.com/uploads/guide_html/2020%E5%B9%B4%E4%B8%AD%E5%9B%BD%E8%83%83%E9%A3%9F%E7%AE%A1%E5%8F%8D%E6%B5%81%E7%97%85%E4%B8%93%E5%AE%B6%E5%85%B1%E8%AF%86.html",
   "scope": "general"
  }
 ],
 "gastritis": [
  {
   "title": "消化性溃疡诊断与治疗共识意见（2022年，上海）",
   "org": "中华医学会消化病学分会",
   "year": 2022,
   "url": "https://csg.cma.org.cn/csg/a/cjmvt4",
   "scope": "general"
  }
 ],
 "dyspepsia": [
  {
   "title": "2022中国功能性消化不良诊治专家共识",
   "org": "中华医学会消化病学分会胃肠动力学组等",
   "year": 2022,
   "url": "https://rs.yiigle.com/cmaid/1472591",
   "scope": "general"
  }
 ],
 "constipation": [
  {
   "title": "中国慢性便秘专家共识意见（2019，广州）",
   "org": "中华医学会消化病学分会胃肠动力学组等",
   "year": 2019,
   "url": "https://cs.medjournals.cn/article/doi/full/10.3760/cma.j.issn.0254-1432.2019.09.001",
   "scope": "general"
  }
 ],
 "uti": [
  {
   "title": "尿路感染诊断与治疗中国专家共识（2015版）——复杂性尿路感染",
   "org": "中华医学会泌尿外科学分会等",
   "year": 2015,
   "url": "https://seleguide.yiigle.com/uploads/guide_html/%E5%B0%BF%E8%B7%AF%E6%84%9F%E6%9F%93%E8%AF%8A%E6%96%AD%E4%B8%8E%E6%B2%BB%E7%96%97%E4%B8%AD%E5%9B%BD%E4%B8%93%E5%AE%B6%E5%85%B1%E8%AF%86(2015%E7%89%88)%E2%80%94%E2%80%94%E5%A4%8D%E6%9D%82%E6%80%A7%E5%B0%BF%E8%B7%AF%E6%84%9F%E6%9F%93.html",
   "scope": "specific"
  }
 ],
 "kidney_stone": [
  {
   "title": "儿童泌尿系结石诊疗中国专家共识",
   "org": "中华医学会泌尿外科学分会结石学组等",
   "year": 2021,
   "url": "https://cua.cma.org.cn/art/2021/7/14/art_3888_40184.html",
   "scope": "children"
  }
 ],
 "migraine": [
  {
   "title": "中国偏头痛诊治指南（2022版）",
   "org": "中华医学会神经病学分会等",
   "year": 2022,
   "url": "https://cs.medjournals.cn/article/doi/full/10.3760/cma.j.cn113694-20230222-00118",
   "scope": "general"
  }
 ],
 "tension_headache": [
  {
   "title": "中国紧张型头痛诊断与治疗指南（中华医学会神经病学分会第一版）",
   "org": "中华医学会神经病学分会头痛协作组",
   "year": 2023,
   "url": "https://cs.medjournals.cn/cn/zhsjkzz/collections/6734",
   "scope": "general"
  }
 ],
 "conjunctivitis": [
  {
   "title": "我国过敏性结膜炎诊断和治疗专家共识（2018年）",
   "org": "中华医学会眼科学分会等",
   "year": 2018,
   "url": "https://seleguide.yiigle.com/uploads/guide_html/%E6%88%91%E5%9B%BD%E8%BF%87%E6%95%8F%E6%80%A7%E7%BB%93%E8%86%9C%E7%82%8E%E8%AF%8A%E6%96%AD%E5%92%8C%E6%B2%BB%E7%96%97%E4%B8%93%E5%AE%B6%E5%85%B1%E8%AF%86%EF%BC%882018%E5%B9%B4%EF%BC%89.html",
   "scope": "specific"
  }
 ],
 "otitis": [
  {
   "title": "儿童分泌性中耳炎诊断和治疗指南（2021）",
   "org": "中华耳鼻咽喉头颈外科杂志编辑委员会等",
   "year": 2021,
   "url": "https://cs.medjournals.cn/article/doi/full/10.3760/cma.j.cn115330-20210511-00264",
   "scope": "children"
  }
 ],
 "hfmd": [
  {
   "title": "手足口病诊疗指南（2018年版）",
   "org": "国家卫生健康委员会",
   "year": 2018,
   "url": "https://www.nhc.gov.cn/wjw/c100175/201805/d290036e18ad41e5baf7d63f2e3e2c33.shtml",
   "scope": "general"
  }
 ],
 "gout": [
  {
   "title": "中国高尿酸血症与痛风诊疗指南(2019)",
   "org": "中华医学会内分泌学分会",
   "year": 2019,
   "url": "https://seleguide.yiigle.com/uploads/guide_html/%E4%B8%AD%E5%9B%BD%E9%AB%98%E5%B0%BF%E9%85%B8%E8%A1%80%E7%97%87%E4%B8%8E%E7%97%9B%E9%A3%8E%E8%AF%8A%E7%96%97%E6%8C%87%E5%8D%97(2019).html",
   "scope": "general"
  }
 ]
};

const RED_FLAGS = [
  {ids:['chest_pain'], title:'胸痛', msg:'压榨样胸痛、放射至左臂或下颌、伴大汗或气短，可能是心肌梗死，请立即拨打 120。'},
  {ids:['dyspnea'], title:'呼吸困难', msg:'明显气短、呼吸费力、不能平卧或口唇发紫，请立即就医。'},
  {ids:['hemoptysis'], title:'咯血', msg:'咳出血性痰液或鲜血，需要尽快排查肺部疾病。'},
  {ids:['gi_bleed'], title:'呕血 / 黑便', msg:'提示上消化道出血，请立即急诊。'},
  {ids:['weakness_one_side'], title:'单侧肢体无力', msg:'突发一侧手脚无力或麻木，可能是脑卒中，越早溶栓效果越好，立即拨打 120。'},
  {ids:['speech_diff'], title:'言语不清', msg:'突然说话含糊、听不懂别人说话，可能是脑卒中，立即拨打 120。'},
  {ids:['seizure'], title:'抽搐', msg:'首次抽搐或抽搐持续不缓解，需立即急诊处理。'},
  {ids:['confusion'], title:'意识模糊', msg:'意识不清、答非所问、嗜睡难唤醒，需立即就医。'},
  {ids:['stiff_neck','high_fever'], mode:'all', title:'高热 + 颈部僵硬', msg:'需警惕脑膜炎，请立即急诊。'},
  {ids:['severe_abd'], title:'剧烈腹痛', msg:'腹痛剧烈、拒按或伴冷汗，需排除急腹症，请立即就医。'},
  {ids:['dehydration'], title:'明显脱水', msg:'口干、少尿、头晕、站起时眼前发黑，需尽快补液并就医。'},
  {ids:['pregnancy_bleed'], title:'孕期出血 / 腹痛', msg:'孕期出现阴道出血或腹痛，请立即到产科急诊。'},
  {ids:['eye_pain','vision_blur'], mode:'all', title:'眼痛 + 视力下降', msg:'可能为急性青光眼等眼科急症，需立即就诊。'},
  {ids:['high_fever','rash'], mode:'all', title:'高热 + 皮疹', msg:'需急诊排查严重感染或药物反应。'},
  {ids:['heat_exposure','confusion'], mode:'all', title:'高温暴露 + 意识改变', msg:'可能是热射病，致死率高，请立即拨打 120 并开始物理降温。'},
  {ids:['thunderclap_headache'], title:'雷击样剧烈头痛', msg:'突发“这辈子最剧烈”的头痛，需要立即排除蛛网膜下腔出血，请拨打 120。'},
  {ids:['persistent_high_fever'], title:'持续高热超过 3 天', msg:'高热持续 3 天以上不退，需尽快就医查因，不要继续自行退烧观察。'},
  {ids:['syncope'], title:'意识丧失 / 晕厥', msg:'突然晕倒或短暂失去意识，需尽快排查心脑血管原因；若未清醒立即拨打 120。'},
  {ids:['fever'], when:{ageMax:0.25}, title:'3 个月以下婴儿发热', msg:'3 个月以下婴儿发热可能提示严重感染，请立即就医，不要在家观察。'},
  {ids:['fever'], when:{durationDaysMin:5}, level:'yellow', title:'发热超过 5 天', msg:'发热持续 5 天以上仍未缓解，建议尽快就医查找原因，不要继续只靠退烧药观察。'}
];

const PRESETS = {
  cold:['congestion','runny_nose','sore_throat','fatigue'],
  gut:['diarrhea','nausea','abdominal_pain','vomiting'],
  head:['headache','dizziness','nausea','insomnia']
};

/* =========================================================
   人体部位图：点位 → 该部位常见症状
   只做“提词”用，不替患者判断；数据改动后跑 tools/test-bodymap.js
   ========================================================= */
const BODY_PARTS = [
  {
    id: 'head', label: '头部', view: 'front',
    groups: [
      { name: '头面', ids: ['headache', 'throbbing_headache', 'thunderclap_headache', 'dizziness', 'syncope', 'facial_pain', 'photophobia', 'vision_blur'] },
      { name: '眼', ids: ['eye_pain', 'eye_red', 'eye_itch', 'eye_discharge'] },
      { name: '耳鼻', ids: ['ear_pain', 'ear_fullness', 'tinnitus', 'hearing_loss', 'congestion', 'runny_nose', 'sneeze', 'nasal_itch', 'smell_loss', 'purulent_discharge'] },
      { name: '口腔咽喉', ids: ['sore_throat', 'toothache', 'oral_ulcer', 'dysphagia'] }
    ]
  },
  {
    id: 'neck', label: '颈部', view: 'front',
    groups: [{ name: '颈部', ids: ['neck_pain', 'stiff_neck'] }]
  },
  {
    id: 'chest', label: '胸部', view: 'front',
    groups: [{ name: '胸部', ids: ['chest_pain', 'chest_tight', 'rib_pain', 'chest_wall_pain', 'dyspnea', 'dry_cough', 'sputum', 'wheeze', 'hemoptysis', 'palpitation'] }]
  },
  {
    id: 'upper_abd', label: '上腹', view: 'front',
    groups: [{ name: '上腹', ids: ['epigastric_pain', 'heartburn', 'nausea', 'vomiting', 'bloating', 'abdominal_pain', 'gi_bleed'] }]
  },
  {
    id: 'lower_abd', label: '下腹', view: 'front',
    groups: [{ name: '下腹与泌尿生殖', ids: ['abdominal_pain', 'severe_abd', 'diarrhea', 'constipation', 'dysmenorrhea', 'vaginal_discharge', 'urinary_freq', 'dysuria', 'hematuria', 'pregnancy_bleed'] }]
  },
  {
    id: 'arm', label: '肩臂', view: 'front',
    groups: [{ name: '肩臂', ids: ['joint_pain', 'joint_swelling', 'myalgia', 'numbness', 'weakness_one_side'] }]
  },
  {
    id: 'hand', label: '手', view: 'front',
    groups: [{ name: '手', ids: ['joint_pain', 'joint_swelling', 'numbness', 'hand_foot_rash'] }]
  },
  {
    id: 'leg', label: '腿、膝', view: 'front',
    groups: [{ name: '腿、膝', ids: ['joint_pain', 'joint_swelling', 'myalgia', 'numbness', 'weakness_one_side'] }]
  },
  {
    id: 'foot', label: '小腿、足', view: 'front',
    groups: [{ name: '小腿、足', ids: ['joint_pain', 'numbness', 'hand_foot_rash', 'interdigital_itch', 'myalgia'] }]
  },
  {
    id: 'back', label: '上背', view: 'back',
    groups: [{ name: '上背', ids: ['back_pain', 'neck_pain', 'myalgia', 'numbness'] }]
  },
  {
    id: 'lowback', label: '腰部、肾区', view: 'back',
    groups: [{ name: '腰部、肾区', ids: ['back_pain', 'flank_pain', 'radiating_flank_pain', 'urinary_freq', 'dysuria', 'hematuria'] }]
  },
  {
    id: 'glute', label: '臀部、肛周', view: 'back',
    groups: [{ name: '臀部、肛周', ids: ['anal_pain', 'rectal_bleeding', 'back_pain'] }]
  },
  {
    id: 'skin', label: '全身 / 皮肤', view: 'all',
    groups: [
      { name: '皮肤', ids: ['rash', 'annular_rash', 'itch', 'hives', 'blister', 'dry_skin'] },
      { name: '全身', ids: ['fever', 'high_fever', 'persistent_high_fever', 'chills', 'fatigue', 'night_sweat', 'weight_loss', 'poor_appetite', 'pallor', 'dehydration', 'heat_exposure'] },
      { name: '情绪与睡眠', ids: ['insomnia', 'anxious', 'low_mood'] }
    ]
  },

  /* 内脏器官：打开「内脏」图层后可点 */
  {
    id: 'ribs', label: '肋骨 / 肋间', layer: 'bone',
    groups: [{ name: '胸壁与肋骨', ids: ['rib_pain', 'chest_wall_pain', 'chest_pain'] }]
  },
  {
    id: 'heart', label: '心脏', layer: 'organ',
    groups: [{ name: '心脏相关不适', ids: ['palpitation', 'chest_pain', 'chest_tight', 'dyspnea'] }]
  },
  {
    id: 'lung', label: '肺', layer: 'organ',
    groups: [{ name: '肺部相关不适', ids: ['dry_cough', 'sputum', 'dyspnea', 'wheeze', 'hemoptysis', 'chest_pain'] }]
  },
  {
    id: 'stomach', label: '胃', layer: 'organ',
    groups: [{ name: '胃部相关不适', ids: ['epigastric_pain', 'heartburn', 'nausea', 'vomiting', 'bloating'] }]
  },
  {
    id: 'liver', label: '肝 / 右上腹', layer: 'organ',
    groups: [{ name: '肝区相关不适', ids: ['epigastric_pain', 'abdominal_pain', 'poor_appetite', 'fatigue', 'pallor'] }]
  },
  {
    id: 'kidney', label: '肾 / 腰侧', layer: 'organ',
    groups: [{ name: '肾与泌尿道相关不适', ids: ['flank_pain', 'back_pain', 'urinary_freq', 'dysuria', 'hematuria', 'fever'] }]
  },
  {
    id: 'intestine', label: '肠', layer: 'organ',
    groups: [{ name: '肠道相关不适', ids: ['abdominal_pain', 'diarrhea', 'constipation', 'bloating', 'gi_bleed', 'severe_abd'] }]
  }
];

const BODY_MAP = BODY_PARTS.reduce((map, p) => { map[p.id] = p; return map; }, {});

/* 分诊问卷：三个问题，score 越高越需要尽快就医 */
const QUESTIONS = [
  {
    id: 'duration',
    title: '症状持续多久了？',
    hint: '从第一个症状出现算起',
    options: [
      { label: '今天刚开始', score: 0, reason: '' },
      { label: '1–3 天', score: 0, reason: '' },
      { label: '4–7 天', score: 1, reason: '症状已持续 4–7 天' },
      { label: '超过 1 周', score: 2, reason: '症状持续超过 1 周' }
    ]
  },
  {
    id: 'fever',
    title: '有没有发热？最高多少度？',
    hint: '按测量到的最高温度选',
    options: [
      { label: '没有发热', score: 0, reason: '' },
      { label: '37.3–38℃', score: 1, reason: '低热 37.3–38℃' },
      { label: '38.1–39℃', score: 2, reason: '中度发热 38.1–39℃' },
      { label: '超过 39℃', score: 3, reason: '高热超过 39℃' }
    ]
  },
  {
    id: 'activity',
    title: '目前的状态怎么样？',
    hint: '按最难受的时候判断',
    options: [
      { label: '活动正常', score: 0, reason: '' },
      { label: '影响工作，但能自理', score: 1, reason: '已影响日常活动' },
      { label: '卧床，需要人照顾', score: 3, reason: '需要卧床、无法自理' }
    ]
  }
];

/* 自适应追问（纯函数）：命中危险信号不求值；最多 2 个新问题；无匹配时返回空，由原三问兜底 */
const ADAPTIVE_QUESTIONS = {
  headache_onset: {
    id: 'headache_onset',
    title: '头痛是突然还是逐渐出现？',
    hint: '突然炸裂样剧痛需要警惕',
    options: [
      { label: '突然出现，几分钟内到最痛' },
      { label: '逐渐加重，几小时到几天' },
      { label: '说不清' }
    ]
  },
  abd_location: {
    id: 'abd_location',
    title: '腹痛主要在哪个位置？',
    hint: '',
    options: [
      { label: '上腹（心口窝）' },
      { label: '下腹 / 小腹' },
      { label: '全腹 / 说不清' }
    ]
  },
  cough_phlegm: {
    id: 'cough_phlegm',
    title: '咳嗽有痰吗？痰是什么颜色？',
    hint: '',
    options: [
      { label: '干咳，基本无痰' },
      { label: '白痰' },
      { label: '黄痰 / 黄绿痰' },
      { label: '说不清' }
    ]
  }
};

function nextQuestions(symptomIds, answersMap){
  const ids = symptomIds instanceof Set ? symptomIds : new Set(symptomIds || []);
  const ans = answersMap || {};
  if (flagsFor(ids).length) return [];

  const out = [];
  if (ids.has('headache') && ans.headache_onset === undefined){
    out.push(ADAPTIVE_QUESTIONS.headache_onset);
  }
  if ((ids.has('fever') || ids.has('high_fever') || ids.has('persistent_high_fever')) && ans.fever === undefined){
    const feverQ = QUESTIONS.find(q => q.id === 'fever');
    if (feverQ) out.push(feverQ);
  }
  if (ids.has('abdominal_pain') && ans.abd_location === undefined){
    out.push(ADAPTIVE_QUESTIONS.abd_location);
  }
  if ((ids.has('dry_cough') || ids.has('sputum') || ids.has('wheeze')) && ans.cough_phlegm === undefined){
    out.push(ADAPTIVE_QUESTIONS.cough_phlegm);
  }
  return out.slice(0, 2);
}

function activeQuestions(){
  const extra = nextQuestions(selected, answers);
  const ids = new Set(extra.map(q => q.id));
  return extra.concat(QUESTIONS.filter(q => !ids.has(q.id)));
}

/* =========================================================
   逻辑层（纯函数，便于校验）
   ========================================================= */
const SYMPTOM_IDS = Object.keys(SYMPTOMS);
const RED_SET = new Set(RED_FLAGS.flatMap(f => f.ids));

/* =========================================================
   自然语言解析（纯本地、零依赖）
   一句话 → 症状 id：最长匹配 + 否定词过滤 + 体温数值识别
   ========================================================= */
const SYMPTOM_ALIASES = {
  /* 全身 */
  fever: ['发烧', '低烧', '有点烧', '体温高', '体温升高'],
  persistent_high_fever: ['持续高热', '高热三天不退', '连续几天高烧', '高烧超过三天'],
  high_fever: ['高烧', '高热', '烧得很厉害', '体温很高', '持续高烧'],
  chills: ['怕冷', '发冷', '畏寒', '寒战', '打寒战', '浑身发冷'],
  fatigue: ['乏力', '没力气', '没有力气', '浑身无力', '疲劳', '疲惫', '很累', '没精神', '浑身没劲'],
  night_sweat: ['盗汗', '夜间出汗', '晚上出汗', '睡着出汗', '半夜出汗'],
  weight_loss: ['体重下降', '体重减轻', '瘦了', '消瘦', '掉秤'],
  poor_appetite: ['食欲不振', '没胃口', '没有胃口', '不想吃饭', '吃不下', '胃口差', '食欲差', '没有食欲'],
  pallor: ['面色苍白', '脸色白', '脸发白', '嘴唇发白', '面色发白'],
  dehydration: ['口干', '口渴', '少尿', '尿少', '脱水', '嘴唇干', '尿量少'],

  /* 头面 */
  headache: ['头痛', '头疼', '脑袋疼', '头胀', '偏头痛', '头很痛'],
  throbbing_headache: ['一跳一跳', '跳着痛', '跳动性头痛', '搏动性', '一跳一跳地痛', '太阳穴一跳一跳', '跳着疼', '太阳穴跳着疼', '一跳一跳地疼', '搏动性头痛'],
  thunderclap_headache: ['雷击样头痛', '炸裂样头痛', '突发剧烈头痛', '这辈子最痛的头痛'],
  dizziness: ['头晕', '眩晕', '头昏', '天旋地转', '晕得厉害', '站不稳'],
  sore_throat: ['咽痛', '嗓子疼', '嗓子痛', '喉咙痛', '咽喉痛', '嗓子不舒服', '喉咙疼'],
  congestion: ['鼻塞', '鼻子不通', '鼻子堵', '鼻子塞'],
  runny_nose: ['流涕', '流鼻涕', '鼻涕', '清鼻涕', '流清鼻'],
  sneeze: ['打喷嚏', '喷嚏', '老打喷嚏'],
  nasal_itch: ['鼻痒', '鼻子痒', '鼻子发痒', '鼻腔痒', '鼻子里痒', '鼻子里面痒', '鼻腔发痒', '鼻子老痒', '鼻子痒得厉害'],
  smell_loss: ['嗅觉减退', '闻不到', '闻不出', '味觉减退', '尝不出', '没有嗅觉', '失去嗅觉'],
  facial_pain: ['面部压痛', '脸疼', '面部胀痛', '眼眶胀痛', '颧骨疼', '脸胀', '脸一按就疼', '一按就疼', '脸上按着疼', '脸颊疼'],
  toothache: ['牙痛', '牙疼', '牙齿疼', '牙齿痛'],
  ear_pain: ['耳痛', '耳朵疼', '耳朵痛'],
  ear_fullness: ['耳闷', '耳朵闷', '耳堵', '耳朵堵', '耳朵发闷', '耳朵像塞了东西', '耳朵像塞了棉花', '耳朵闷胀', '耳内闷堵'],
  tinnitus: ['耳鸣', '耳朵嗡嗡', '耳朵响'],
  hearing_loss: ['听力下降', '听不清', '听不见', '耳朵聋'],
  eye_itch: ['眼痒', '眼睛痒', '眼睛发痒', '眼发痒'],
  eye_red: ['眼红', '眼睛红', '红眼', '眼睛充血', '眼睛里有血丝'],
  eye_discharge: ['眼屎', '眼屎多', '眼睛分泌物', '眼分泌物', '分泌物多'],
  eye_pain: ['眼痛', '眼睛疼', '眼睛痛'],
  vision_blur: ['视物模糊', '看不清', '视力模糊', '看东西模糊', '眼花', '视力下降'],
  photophobia: ['畏光', '怕光', '见光难受', '见光就疼'],

  /* 呼吸 */
  dry_cough: ['干咳', '咳嗽', '咳', '咳得厉害', '老咳嗽'],
  sputum: ['咳痰', '有痰', '痰多', '黄痰', '咳黄痰', '白痰'],
  chest_tight: ['胸闷', '胸口闷', '胸口发闷', '胸发闷'],
  dyspnea: ['气短', '呼吸困难', '喘不上气', '呼吸费劲', '憋气', '喘不过气'],
  hemoptysis: ['咯血', '咳血', '痰中带血', '咳出血'],
  wheeze: ['喘息', '喘鸣', '喘', '拉风箱', '嗓子有哨音'],
  chest_pain: ['胸痛', '胸口疼', '胸口痛', '心口疼', '心口痛'],

  /* 消化 */
  nausea: ['恶心', '想吐', '反胃', '干呕'],
  vomiting: ['呕吐', '吐了', '吐'],
  abdominal_pain: ['腹痛', '肚子疼', '肚子痛', '腹部疼痛', '小肚子疼'],
  severe_abd: ['剧烈腹痛', '肚子剧痛', '腹痛难忍', '疼得受不了', '肚子疼得厉害'],
  diarrhea: ['腹泻', '拉肚子', '拉稀', '水样便', '拉水'],
  constipation: ['便秘', '大便干', '排便困难', '拉不出来', '好几天没大便'],
  heartburn: ['反酸', '烧心', '胃烧', '泛酸', '打嗝反酸'],
  bloating: ['腹胀', '肚子胀', '胀气', '肚子胀气'],
  gi_bleed: ['呕血', '黑便', '大便发黑', '吐血', '拉黑便', '大便黑'],
  dysphagia: ['吞咽困难', '咽东西费劲', '吞咽痛', '吃东西噎'],
  rectal_bleeding: ['便血', '大便带血', '拉血', '大便有血'],
  anal_pain: ['肛门痛', '肛门疼', '痔疮', '肛门肿物', '肛门肿'],

  /* 泌尿生殖 */
  urinary_freq: ['尿频', '尿急', '总想尿', '老想上厕所', '老跑厕所'],
  dysuria: ['尿痛', '小便疼', '排尿痛', '尿尿疼', '小便痛'],
  hematuria: ['血尿', '尿血', '小便带血', '尿液发红'],
  flank_pain: ['腰侧痛', '侧腰痛', '腰两边疼', '肾区痛'],
  radiating_flank_pain: ['腰痛往下面窜', '腰疼放射到会阴', '腰痛连着下腹', '腰侧痛往小腹串', '腰痛往下放射', '腰疼往下面窜', '腰疼往下窜', '腰痛往下窜', '腰疼连着下腹', '腰侧痛往下串'],
  dysmenorrhea: ['痛经', '经期腹痛', '月经痛', '来大姨妈疼', '例假疼'],
  vaginal_discharge: ['白带异常', '白带多', '白带发黄', '白带异味', '白带有味'],
  pregnancy_bleed: ['孕期出血', '怀孕出血', '孕期腹痛', '怀孕见红', '孕早期出血'],

  /* 皮肤 */
  rash: ['皮疹', '起疹子', '出疹子', '红疹', '身上起红点'],
  annular_rash: ['环形红斑', '圈状红斑', '边界清楚的红斑', '一圈圈的红斑', '环状红疹', '边界清楚的红圈', '圈状红疹', '环状红斑', '环形红疹', '边界清楚的红斑块'],
  itch: ['瘙痒', '皮肤痒', '身上痒', '发痒', '痒得厉害'],
  hives: ['风团', '荨麻疹', '风疙瘩', '起风包'],
  dry_skin: ['皮肤干燥', '脱皮', '脱屑', '皮肤干'],
  interdigital_itch: ['脚趾缝痒', '趾缝痒', '脚缝痒', '脚趾间痒', '脚趾缝脱皮', '趾缝脱皮', '趾缝脱皮还痒', '脚缝痒得厉害', '趾缝瘙痒', '脚趾缝脱皮发痒'],
  blister: ['水疱', '水泡', '起泡', '小水泡', '疱疹'],

  /* 骨骼肌肉 */
  joint_pain: ['关节痛', '关节疼', '关节酸痛', '关节不舒服'],
  joint_swelling: ['关节红肿', '关节肿', '关节发热', '关节又红又肿'],
  back_pain: ['腰背痛', '后背疼', '背痛', '腰疼', '腰痛', '腰酸'],
  neck_pain: ['颈肩痛', '脖子疼', '脖子痛', '肩颈痛', '肩膀酸', '脖子酸'],
  myalgia: ['肌肉酸痛', '浑身酸痛', '全身酸痛', '肌肉疼', '肌肉痛'],

  /* 神经与情绪 */
  insomnia: ['失眠', '睡不着', '入睡困难', '睡眠不好', '老是醒', '早醒'],
  anxious: ['焦虑', '紧张', '心烦', '烦躁', '心里不安'],
  low_mood: ['情绪低落', '心情不好', '抑郁', '没兴趣', '高兴不起来', '情绪差'],
  palpitation: ['心悸', '心慌', '心跳快', '心跳厉害', '心脏砰砰跳'],
  numbness: ['手脚麻木', '麻木', '手麻', '脚麻', '手脚发麻'],
  weakness_one_side: ['一侧无力', '单侧无力', '半边身子没劲', '半身不遂', '一侧手脚没劲', '一边手脚没劲', '半边不能动', '半边身子发麻'],
  speech_diff: ['言语不清', '说话不清', '说话含糊', '大舌头', '吐字不清', '说不清楚话'],
  seizure: ['抽搐', '抽风', '抽过去', '翻白眼抽'],
  confusion: ['意识模糊', '神志不清', '迷迷糊糊', '叫不醒', '胡言乱语', '反应迟钝'],
  syncope: ['晕厥', '晕倒', '昏倒', '失去意识', '眼前一黑倒下', '短暂意识丧失'],
  stiff_neck: ['颈部僵硬', '脖子硬', '脖子僵硬', '低头困难', '脖子发挺'],

  /* 补充症状 */
  purulent_discharge: ['脓涕', '黄鼻涕', '绿鼻涕', '黄绿鼻涕', '鼻涕发黄'],
  oral_ulcer: ['口腔溃疡', '嘴里溃疡', '嘴里有溃疡', '嘴里起溃疡', '口腔疱疹', '嘴角起泡', '嘴里起泡'],
  epigastric_pain: ['上腹痛', '胃疼', '胃痛', '胃不舒服', '胃胀', '上腹部疼'],
  hand_foot_rash: ['手足皮疹', '手脚起疹', '手脚起疹子', '手上脚上起疹', '手上起疹', '脚上起疹', '手心脚心起疹', '手上有疹子', '脚上有疹子'],
  heat_exposure: ['高温暴露', '中暑', '热到了', '晒太久', '在太阳下暴晒']
};

/* 否定词：出现在症状词之前时，表示「没有这个症状」 */
const NEGATION = /(没有|没|无|未|不|否认|并非|不是)/;
const NEGATION_EXCEPT = /(不但|不仅|不得不|不停|不断)/;
const NLP_PUNCT = '，,。；;！!？?、';

/* 口语填充词：去掉不影响症状判断的虚词，让「小便还疼」「心情也不好」也能对上 */
const NL_FILLERS = /(也|都|还|总是|一直|非常|特别|比较|稍微|了)/g;

/* 整理文本：全角数字转半角、去空白与填充词、统一小写 */
function normalizeText(text){
  return String(text || '')
    .replace(/[０-９]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
    .replace(/[\s\u3000]+/g, '')
    .replace(NL_FILLERS, '')
    .toLowerCase();
}

/* 口语 / 方言补充词表：只做增量，不改上面的原词表 */
const EXTRA_ALIASES = {
  fever: ['发烧', '发热', '烧得慌', '身上烫', '身上滚烫', '体温高', '有点烧', '低烧'],
  high_fever: ['高烧', '烧到39', '烧到四十', '烧得厉害', '高热不退'],
  chills: ['发冷', '打冷战', '打寒战', '怕冷', '浑身发冷', '打摆子', '冷得发抖'],
  fatigue: ['没劲', '没力气', '浑身没劲', '累得慌', '疲乏', '没精神', '提不起劲', '蔫了'],
  night_sweat: ['盗汗', '出虚汗', '夜里出汗', '睡觉出汗', '晚上一身汗'],
  weight_loss: ['瘦了', '掉秤', '体重掉了', '体重减轻', '瘦了一圈'],
  poor_appetite: ['不想吃', '没胃口', '吃不下', '没食欲', '厌食', '吃啥都没味'],
  pallor: ['脸色白', '脸发白', '面色发白', '嘴唇发白', '没血色'],
  dehydration: ['口干', '嘴干', '尿少', '没尿', '渴得厉害', '嘴唇干'],
  headache: ['头疼', '脑袋疼', '脑壳疼', '头胀', '太阳穴疼', '头疼得厉害'],
  dizziness: ['头晕', '晕乎', '天旋地转', '头昏', '迷糊', '站不稳', '眼前发黑', '晕得慌'],
  sore_throat: ['嗓子疼', '嗓子痛', '喉咙疼', '喉咙痛', '嗓子眼疼', '咽口水疼', '嗓子发炎'],
  congestion: ['鼻塞', '鼻子不通', '鼻子堵', '鼻子不通气', '堵鼻子'],
  runny_nose: ['流鼻涕', '淌鼻涕', '鼻涕多', '清水鼻涕', '流清涕'],
  sneeze: ['打喷嚏', '喷嚏', '连打喷嚏'],
  smell_loss: ['闻不到味', '鼻子不灵', '闻不出味', '嗅觉没了'],
  facial_pain: ['脸疼', '脸痛', '脸颊疼', '脸一按就疼', '面部疼'],
  toothache: ['牙疼', '牙痛', '虫牙疼', '智齿疼', '牙根疼'],
  ear_pain: ['耳朵疼', '耳朵痛', '耳心疼', '耳朵里面疼'],
  tinnitus: ['耳鸣', '耳朵嗡嗡响', '耳朵响'],
  hearing_loss: ['听不清', '耳朵背', '听力下降', '听不见'],
  eye_itch: ['眼睛痒', '眼痒', '眼睛刺挠'],
  eye_red: ['眼睛红', '红眼', '眼充血', '眼白发红'],
  eye_discharge: ['眼屎多', '眼分泌物', '眼睛糊住'],
  vision_blur: ['看不清', '眼花', '视物模糊', '眼前模糊', '看东西发花'],
  photophobia: ['怕光', '怕亮', '见光难受', '畏光'],
  dry_cough: ['咳嗽', '干咳', '嗓子痒咳', '咳得厉害', '呛咳'],
  sputum: ['有痰', '咳痰', '吐痰', '痰多', '黄痰', '白痰'],
  chest_tight: ['胸闷', '胸口闷', '胸口发闷', '胸口堵', '胸口压着'],
  dyspnea: ['喘不上气', '透不过气', '上不来气', '呼吸困难', '憋得慌', '气短', '喘得厉害'],
  hemoptysis: ['咳血', '痰里带血', '痰中带血'],
  wheeze: ['喘鸣', '嗓子拉弦', '呼吸有响声', '哮鸣'],
  chest_pain: ['胸口疼', '胸痛', '胸疼', '心前区疼', '胸口一阵疼'],
  nausea: ['恶心', '想吐', '反胃', '犯恶心', '胃里翻腾', '干哕'],
  vomiting: ['呕吐', '吐了', '吐出来', '干呕', '翻胃吐'],
  abdominal_pain: ['肚子疼', '肚子痛', '肚疼', '肚子绞痛', '小肚子疼', '肚子不舒服'],
  severe_abd: ['肚子疼得打滚', '剧烈腹痛', '疼得直不起腰'],
  diarrhea: ['腹泻', '拉肚子', '闹肚子', '拉稀', '窜稀', '跑肚', '坏肚子', '拉水', '稀便', '闹肚', '屙肚', '肚屙'],
  constipation: ['便秘', '拉不出来', '解不出大便', '大便干', '几天没拉', '排便困难', '蹲半天'],
  heartburn: ['反酸', '烧心', '吐酸水', '胃里发烧'],
  bloating: ['腹胀', '肚子胀', '胀气', '肚子鼓', '撑得慌'],
  gi_bleed: ['吐血', '呕血', '黑便', '大便发黑', '柏油便', '拉黑屎'],
  dysphagia: ['吞咽困难', '咽东西费劲', '噎得慌', '咽不下去'],
  rectal_bleeding: ['便血', '大便带血', '拉血', '血便'],
  anal_pain: ['肛门疼', '屁眼疼', '痔疮疼', '肛门肿'],
  urinary_freq: ['尿频', '尿急', '老想尿', '总想上厕所', '起夜多', '憋不住尿'],
  dysuria: ['尿痛', '尿疼', '小便疼', '尿尿疼', '撒尿疼', '排尿疼'],
  hematuria: ['血尿', '尿血', '尿里有血', '小便发红'],
  flank_pain: ['腰侧痛', '腰侧面疼', '腰眼疼', '肾区疼', '侧腰疼'],
  dysmenorrhea: ['痛经', '来事疼', '例假疼', '月经疼', '大姨妈疼'],
  vaginal_discharge: ['白带异常', '白带多', '白带发黄'],
  pregnancy_bleed: ['孕期出血', '怀孕出血', '见红'],
  rash: ['皮疹', '起疹子', '出疹子', '红疹', '起红点', '起疙瘩', '皮肤起包'],
  itch: ['痒', '瘙痒', '刺挠', '痒痒', '痒得难受'],
  hives: ['风团', '风疙瘩', '起风包', '荨麻疹', '风疹块'],
  dry_skin: ['脱皮', '起皮', '皮肤干', '掉皮', '干燥脱屑'],
  blister: ['水疱', '起泡', '水泡', '起疱'],
  joint_pain: ['关节疼', '关节痛', '膝盖疼', '关节不舒服'],
  joint_swelling: ['关节肿', '关节红肿', '关节发热'],
  back_pain: ['腰疼', '腰痛', '腰酸', '闪了腰', '腰不舒服', '后背疼'],
  neck_pain: ['脖子疼', '脖子痛', '脖子酸', '肩膀疼', '落枕', '肩颈疼'],
  myalgia: ['肌肉酸痛', '浑身疼', '全身酸痛', '肌肉疼', '身上酸疼'],
  insomnia: ['失眠', '睡不着', '睡不好', '入睡困难', '整宿睡不着', '老是醒', '早醒'],
  anxious: ['焦虑', '紧张', '坐立不安', '心里发紧', '烦躁'],
  low_mood: ['情绪低落', '心情不好', '抑郁', '高兴不起来', '没兴趣', '心情差'],
  palpitation: ['心悸', '心慌', '心跳快', '心里扑通', '心跳厉害', '心里发慌'],
  numbness: ['麻木', '发麻', '手麻', '脚麻', '手脚发麻'],
  weakness_one_side: ['单侧无力', '一侧无力', '半边身子没劲', '半身不遂', '一边手脚没劲', '半边不能动'],
  speech_diff: ['言语不清', '说话不清', '说话含糊', '大舌头', '吐字不清', '说不清楚'],
  seizure: ['抽搐', '抽风', '羊癫疯', '抽过去', '翻白眼'],
  confusion: ['意识模糊', '神志不清', '说胡话', '叫不醒', '反应迟钝'],
  stiff_neck: ['颈部僵硬', '脖子硬', '脖子僵硬', '低头困难', '脖子发挺'],
  purulent_discharge: ['脓涕', '黄鼻涕', '绿鼻涕', '黄绿鼻涕', '鼻涕发黄'],
  oral_ulcer: ['口腔溃疡', '嘴里溃疡', '嘴里有溃疡', '口腔疱疹', '嘴角起泡', '嘴里起泡', '上火起泡'],
  epigastric_pain: ['上腹痛', '胃疼', '胃痛', '胃不舒服', '心口疼', '心窝疼', '胃里难受'],
  hand_foot_rash: ['手足皮疹', '手脚起疹', '手脚起疹子', '手上脚上起疹', '手心起疹', '脚心起疹', '手足口'],
  heat_exposure: ['高温暴露', '中暑', '热到了', '晒太久', '热晕了'],
  rib_pain: ['肋部疼痛', '肋部疼', '肋骨疼', '肋骨痛', '肋骨里面', '左侧肋骨', '右边肋骨', '肋间疼', '肋叉子疼', '肋骨不舒服', '肋骨按压疼', '肋骨一按就疼'],
  chest_wall_pain: ['胸壁按压痛', '胸壁按压', '胸壁疼', '胸口一按就疼', '胸骨旁疼', '按着胸口疼', '胸骨疼'],
  belching: ['嗳气', '打嗝', '老打嗝', '胃里反气', '打饱嗝']
};

/* 合并进主词表（去重由 ALIAS_INDEX 统一处理） */
Object.keys(EXTRA_ALIASES).forEach(id => {
  if (!SYMPTOMS[id]) return;
  const base = SYMPTOM_ALIASES[id] || [];
  const merged = base.slice();
  EXTRA_ALIASES[id].forEach(w => {
    if (merged.indexOf(w) === -1) merged.push(w);
  });
  SYMPTOM_ALIASES[id] = merged;
});

/* 搜索用：名称或任一别名命中即算匹配 */
function symptomMatchesQuery(id, q){
  if (!q) return true;
  if (SYMPTOMS[id].label.toLowerCase().indexOf(q) >= 0) return true;
  const list = SYMPTOM_ALIASES[id] || [];
  for (const w of list){
    if (w.toLowerCase().indexOf(q) >= 0) return true;
  }
  return false;
}

/* 词表：label 与别名一起建索引，同一短语只保留先出现者；长词优先 */
const ALIAS_INDEX = (() => {
  const seen = new Set();
  const list = [];
  SYMPTOM_IDS.forEach(id => {
    const words = [SYMPTOMS[id].label].concat(SYMPTOM_ALIASES[id] || []);
    words.forEach(raw => {
      const word = normalizeText(raw);
      if (!word || seen.has(word)) return;
      seen.add(word);
      list.push({ id, word });
    });
  });
  return list.sort((a, b) => b.word.length - a.word.length);
})();

/* 语气/否定作用域：回溯到最近的标点或「但」，只看前 8 个字 */
function isNegated(text, start){
  let i = start - 1;
  let scope = '';
  while (i >= 0 && scope.length < 8){
    const ch = text[i];
    if (NLP_PUNCT.indexOf(ch) !== -1 || ch === '但') break;
    scope = ch + scope;
    i--;
  }
  if (!scope) return false;
  if (NEGATION_EXCEPT.test(scope)) return false;
  return NEGATION.test(scope);
}

/* 体温数值：37.3–38.9 → 发热；≥39 → 高热；与「度/℃」一起出现才认 */
const TEMP_RE = /(3[6-9](?:\.\d)?|4[0-2](?:\.\d)?)\s*(?:度|℃|°c)/g;

function rangeOverlap(a, b){
  return a.start < b.end && b.start < a.end;
}

function parseSymptoms(text){
  const norm = normalizeText(text);
  const out = { ids: [], words: [], coverage: 0, text: String(text || '') };
  if (!norm) return out;

  const candidates = [];
  ALIAS_INDEX.forEach(entry => {
    let from = 0;
    let idx;
    while ((idx = norm.indexOf(entry.word, from)) !== -1){
      candidates.push({ id: entry.id, word: entry.word, start: idx, end: idx + entry.word.length });
      from = idx + 1;
    }
  });

  /* 体温数值也算候选，避免「烧到 39 度」只识别出发热 */
  const tempHits = [];
  let m;
  TEMP_RE.lastIndex = 0;
  while ((m = TEMP_RE.exec(norm)) !== null){
    const value = parseFloat(m[1]);
    if (value < 37.3) continue;
    tempHits.push({
      id: value >= 39 ? 'high_fever' : 'fever',
      word: m[0],
      start: m.index,
      end: m.index + m[0].length
    });
  }

  /* 长词优先的贪心匹配，互不重叠 */
  const all = candidates.concat(tempHits).sort(
    (a, b) => (b.end - b.start) - (a.end - a.start) || a.start - b.start
  );
  const taken = [];
  const picked = [];
  all.forEach(c => {
    if (taken.some(t => rangeOverlap(t, c))) return;
    taken.push(c);
    picked.push(c);
  });

  const kept = picked.filter(c => !isNegated(norm, c.start));
  const negatedSet = new Set();
  picked.forEach(c => { if (kept.indexOf(c) === -1) negatedSet.add(c.id); });
  const ids = new Set();
  let covered = 0;
  /* 覆盖率按「提到过」算，被否定的症状也算已理解 */
  picked.forEach(c => { covered += c.word.length; });
  kept.forEach(c => { ids.add(c.id); });

  /* 语义归并：明确高热必然包含发热；剧烈腹痛必然包含腹痛；关节肿必然伴痛。
     不做跨位置的「有痰→删干咳」：「干咳、咳痰」是两个不同位置的明确描述，应同时保留；
     同一位置的多个候选已由上面的「长词优先」决定。 */
  if (ids.has('high_fever')) ids.add('fever');
  if (ids.has('severe_abd')) ids.add('abdominal_pain');
  if (ids.has('joint_swelling')) ids.add('joint_pain');
  /* 有痰时：只有明确说了「干咳」才保留 dry_cough（不同位置的描述不互相吞并）；
     若只是泛称「咳嗽」+ 黄痰，则归为 sputum。 */
  if (ids.has('sputum') && ids.has('dry_cough')){
    const explicitDry = kept.some(c => c.id === 'dry_cough' && c.word.indexOf('干咳') !== -1);
    if (!explicitDry) ids.delete('dry_cough');
  }

  out.ids = SYMPTOM_IDS.filter(id => ids.has(id));
  /* 关键阴性：明确说「没有/不」的症状，只用于给对应方向降权 */
  out.negated = SYMPTOM_IDS.filter(id => negatedSet.has(id));
  out.words = kept.map(c => c.word);
  out.coverage = norm.length ? Math.min(1, covered / norm.length) : 0;
  return out;
}

function flagsFor(selected, ctx){
  const age = ctx && typeof ctx.age === 'number' ? ctx.age : null;
  const days = ctx && typeof ctx.durationDays === 'number' ? ctx.durationDays : null;
  return RED_FLAGS.filter(f => {
    const mode = f.mode || 'any';
    const hit = mode === 'all' ? f.ids.every(id => selected.has(id)) : f.ids.some(id => selected.has(id));
    if (!hit) return false;
    const w = f.when;
    if (!w) return true;
    /* 条件红旗：年龄或病程不满足时不算命中，避免把普通人误判为急症 */
    if (typeof w.ageMax === 'number' && (age === null || !(age < w.ageMax))) return false;
    if (typeof w.durationDaysMin === 'number' && (days === null || !(days >= w.durationDaysMin))) return false;
    return true;
  });
}

/**
 * 远端分诊只提供线索，安全判定以本地为准：
 * 本地危险信号与远端取并集，本地优先，按 id/title 去重。
 */
function mergeRedFlags(localFlags, remoteFlags){
  const out = [];
  const seen = new Set();

  const push = f => {
    if (!f || typeof f !== 'object') return;
    const title = typeof f.title === 'string' ? f.title : '';
    const id = typeof f.id === 'string' ? f.id : '';
    if (!title && !id) return;
    /* title 与 id 任一命中即视为同一条，保证远端同义项不会重复触发 */
    if ((title && seen.has(title)) || (id && seen.has(id))) return;
    if (title) seen.add(title);
    if (id) seen.add(id);
    out.push(f);
  };

  (Array.isArray(localFlags) ? localFlags : []).forEach(push);
  (Array.isArray(remoteFlags) ? remoteFlags : []).forEach(push);
  return out;
}

/* 排序算法开关：默认值即线上组合；评测脚本可逐项覆盖 */
const RANK_FLAGS = {
  v2: true,           /* 阶段 1：IDF 加权（分母回退 smooth，优先临床合理性） */
  denom: 'smooth',    /* 'smooth' | 'pow' —— 已回退 smooth */
  negPenalty: true,   /* 阶段 2：阴性按权重罚（不影响无否定输入） */
  coreBonus: true,    /* 阶段 3：core 加成 + 证据门槛 */
  evidence: true,     /* 证据充分性降权：仅命中 1 个症状且证据弱时 ×0.55 */
  ageDuration: false, /* 阶段 4：病程/年龄乘子 */
  minScore: null      /* 阶段 5：最低分阈值覆盖，null = 0.18 */
};

/* IDF：从 CONDITIONS 统计 df，首次调用时计算一次并缓存，不写死 */
let IDF_CACHE = null;
function symptomIdf(){
  if (IDF_CACHE) return IDF_CACHE;
  const N = CONDITIONS.length;
  const df = {};
  CONDITIONS.forEach(c => {
    Object.keys(c.symptoms).forEach(sid => { df[sid] = (df[sid] || 0) + 1; });
  });
  const idf = {};
  Object.keys(df).forEach(sid => {
    const raw = Math.log((N + 1) / (df[sid] + 1)) + 1;
    idf[sid] = Math.max(0.6, Math.min(2.2, raw));
  });
  IDF_CACHE = idf;
  return idf;
}

function scoreConditions(selectedIds, negatedIds, ctx){
  const sel = selectedIds instanceof Set ? selectedIds : new Set(selectedIds);
  const neg = negatedIds instanceof Set ? negatedIds : new Set(negatedIds || []);
  const minHit = sel.size >= 3 ? 2 : 1;
  const useIdf = RANK_FLAGS.v2 === true;
  const idf = useIdf ? symptomIdf() : null;

  const scored = CONDITIONS.map(c => {
    const entries = Object.entries(c.symptoms);
    let total = 0, hit = 0, hitRaw = 0, negWeight = 0;
    const matched = [];
    for (const [sid, w] of entries){
      const wEff = useIdf ? w * (idf[sid] || 1) : w;
      total += wEff;
      if (sel.has(sid)){ hit += wEff; hitRaw += w; matched.push(sid); }
      else if (neg.has(sid)){ negWeight += wEff; }
    }
    let score;
    if (!total){
      score = 0;
    } else if (!useIdf){
      score = hit / total;
    } else if (RANK_FLAGS.denom === 'pow'){
      score = hit / Math.pow(total, 0.7);
    } else {
      score = hit / (hit + 0.4 * (total - hit) + 0.2);
    }
    if (RANK_FLAGS.negPenalty === true){
      /* 阶段 2：用户明确否定的症状，按其在本题中的权重占比降权，上限 40% */
      if (negWeight > 0){
        const penalty = Math.min(0.4, (negWeight / total) * 1.5);
        score = Math.max(0, score * (1 - penalty));
      }
    } else {
      /* 旧逻辑：仅 keyNegatives 命中才每个 -8%，最多 -20% */
      const negatives = Array.isArray(c.keyNegatives) ? c.keyNegatives : [];
      let negHits = 0;
      negatives.forEach(id => { if (neg.has(id)) negHits++; });
      if (negHits) score = Math.max(0, score * (1 - Math.min(0.20, 0.08 * negHits)));
    }
    const core = c.core || [];
    const coreHitCount = core.filter(s => sel.has(s)).length;
    const coreHit = coreHitCount > 0;
    const coreAll = core.length > 0 && coreHitCount === core.length;
    if (RANK_FLAGS.coreBonus === true && coreHitCount > 0){
      /* 阶段 3：core 命中越多加成越高，乘子上限 1.2 */
      score = score * Math.min(1.2, 1 + 0.08 * coreHitCount);
    }
    if (RANK_FLAGS.evidence !== false){
      /* 证据充分性：单症状查询、core 命中、或命中占比 ≥0.34 时不降权；
         否则 ×0.55。比「仅看 matched.length===1」更严，避免命中 2 个
         泛化症状但 core 全无的短表病种（如手足口病）冲进前三。仍不进榜剔除。 */
      const singleMatch = matched.length === 1;
      const ratioOk = total > 0 && hit / total >= 0.34;
      const evidenceOk = sel.size === 1 || coreAll || coreHit || (!singleMatch && ratioOk);
      if (!evidenceOk) score *= 0.55;
    }
    if (RANK_FLAGS.ageDuration === true && ctx && typeof ctx === 'object'){
      /* 阶段 4：病程落在典型区间 ×1.15，超出 ×0.85；年龄加成 ×1.10 */
      const days = typeof ctx.durationDays === 'number' ? ctx.durationDays : null;
      const age = typeof ctx.age === 'number' ? ctx.age : null;
      if (Array.isArray(c.typicalDays) && days !== null){
        const lo = c.typicalDays[0], hi = c.typicalDays[1];
        score = score * (days >= lo && days <= hi ? 1.15 : 0.85);
      }
      if (age !== null){
        if (age < 12 && (c.id === 'otitis' || c.id === 'hfmd')) score *= 1.10;
        if (age >= 65 && (c.id === 'pneumonia' || c.id === 'uti')) score *= 1.10;
      }
    }
    return Object.assign({}, c, {score, matched, coreHit, coreAll, hitRaw});
  });

  const minScore = typeof RANK_FLAGS.minScore === 'number' ? RANK_FLAGS.minScore : 0.18;
  const evidenceGate = c => !(RANK_FLAGS.coreBonus === true && !c.coreAll && c.hitRaw < 0.8);
  const byScore = (a, b) => b.score - a.score || b.matched.length - a.matched.length;

  const normal = scored
    .filter(c => {
      if (c.matched.length < minHit) return false;
      /* 阶段 3：证据门槛，core 全部命中可豁免 */
      if (!evidenceGate(c)) return false;
      return c.score >= minScore && (c.coreHit || c.score >= 0.5);
    })
    .sort(byScore)
    .slice(0, 8);
  if (normal.length) return normal;

  /* 空结果兜底（本轮新增）：只报新症状时 core 未命中且分数不足 0.5，
     正常门槛会把全部病种剔除。此时去掉「coreHit 或 score>=0.5」的强制要求，
     仅保留 score>=minScore（0.18 不变）与原有证据门槛，取 Top3 作为低置信度结果，
     并在对象上标记 degraded:true 供前端改写标题与提示；仍为空则原样返回空数组。 */
  return scored
    .filter(c => c.matched.length >= minHit && evidenceGate(c) && c.score >= minScore)
    .sort(byScore)
    .slice(0, 3)
    .map(c => Object.assign({}, c, { degraded: true }));
}

function gradeOf(score){
  if (score >= 0.65) return ['吻合度较高', 'hi'];
  if (score >= 0.42) return ['中等吻合', ''];
  return ['吻合度较低', ''];
}

/* 空结果降级兜底的前端文案（scoreConditions 返回 degraded:true 时使用） */
const DEGRADED_TITLE = '可能方向（吻合度较低）';
const DEGRADED_HINT = '描述的症状不够典型，建议补充部位、病程或体温，或直接就医评估。';

/* =========================================================
   用户档案（只存在本机 localStorage）与关心提醒
   ========================================================= */
const PROFILE_KEY = 'mingbian.profile.v1';
const PROFILE_RULES = {
  days: 3,            /* 就医提醒的观察窗口 */
  times: 3,           /* 同一方向在窗口内出现几次 */
  careDays: 7,        /* 多久没再查就关心是否康复 */
  dedupeMs: 10 * 60 * 1000,
  maxEntries: 200
};

function emptyProfile(){
  return { entries: [], muted: {}, ignore: {}, resolved: {}, notify: false };
}

function loadProfile(){
  try {
    const raw = window.localStorage.getItem(PROFILE_KEY);
    if (!raw) return emptyProfile();
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.entries)) return emptyProfile();
    return {
      entries: data.entries.slice(-PROFILE_RULES.maxEntries),
      muted: data.muted || {},
      ignore: data.ignore || {},
      resolved: data.resolved || {},
      notify: !!data.notify
    };
  } catch (e){
    return emptyProfile();
  }
}

function saveProfile(p){
  try { window.localStorage.setItem(PROFILE_KEY, JSON.stringify(p)); } catch (e) {}
}

function clearProfileData(){
  try { window.localStorage.removeItem(PROFILE_KEY); } catch (e) {}
}

/* =========================================================
   症状时间轴：按天记录 0–10 的严重度
   来源：查看结果时自动估算 + 档案里手动打卡（手动优先）
   ========================================================= */
const TIMELINE_KEY = 'mingbian.timeline.v1';
const TIMELINE_DAYS = 14;

function dayKey(t){
  const d = new Date(t || Date.now());
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return d.getFullYear() + '-' + m + '-' + day;
}

const REVISIT_KEY = 'mingbian.revisit.v1';
const LOGIN_HINT_KEY = 'mingbian.loginHint.v1';
const LOGIN_HINT_COOLDOWN = 7 * 24 * 3600 * 1000;

/* 复诊提醒纯函数：日期计算 / 到期判断 / 无通知权限时降级 */
function revisitDate(days, fromMs){
  return dayKey((fromMs || Date.now()) + Math.max(0, Number(days) || 0) * 86400000);
}

function reminderDue(rem, today){
  if (!rem || !rem.date || rem.notified) return false;
  return rem.date <= (today || dayKey(Date.now()));
}

function reminderChannel(permission){
  return permission === 'granted' ? 'system' : 'inline';
}

/* 时间轴单日条目（本地与服务端共用同一结构） */
function timelineEntryFor(sym, level, now){
  const score = estimateSeverity(sym, level);
  const symptoms = {};
  (sym || []).forEach(id => {
    symptoms[id] = Math.min(10, score + (RED_SET.has(id) ? 1 : 0));
  });
  return { score: score, source: 'auto', level: level || '', sym: (sym || []).slice(), symptoms: symptoms };
}

/* 合并两天及以上：同日取较高分、症状取最大值、manual 优先 */
function mergeTimelineDays(baseDays, incomingDays){
  const out = Object.assign({}, baseDays || {});
  Object.keys(incomingDays || {}).forEach(key => {
    const prev = out[key] || null;
    const next = incomingDays[key] || {};
    const prevSym = Array.isArray(prev && prev.sym) ? prev.sym : [];
    const nextSym = Array.isArray(next.sym) ? next.sym : [];
    const sym = Array.from(new Set(prevSym.concat(nextSym)));
    const symptoms = Object.assign({}, prev && prev.symptoms ? prev.symptoms : {});
    const add = next.symptoms && typeof next.symptoms === 'object' ? next.symptoms : {};
    Object.keys(add).forEach(id => {
      const v = Number(add[id]);
      if (!Number.isFinite(v)) return;
      symptoms[id] = Math.max(Number(symptoms[id]) || 0, Math.min(10, Math.round(v)));
    });
    const manual = (prev && prev.source === 'manual') || next.source === 'manual';
    out[key] = {
      score: Math.max(Number(prev && prev.score) || 0, Number(next.score) || 0),
      source: manual ? 'manual' : 'auto',
      level: next.level || (prev && prev.level) || '',
      sym: sym,
      symptoms: symptoms
    };
  });
  return out;
}

function emptyTimeline(){ return { days: {} }; }

function loadTimeline(){
  try {
    const raw = window.localStorage.getItem(TIMELINE_KEY);
    if (!raw) return emptyTimeline();
    const data = JSON.parse(raw);
    if (!data || !data.days || typeof data.days !== 'object') return emptyTimeline();
    return { days: data.days };
  } catch (e){
    return emptyTimeline();
  }
}

function saveTimeline(tl){
  try { window.localStorage.setItem(TIMELINE_KEY, JSON.stringify(tl)); } catch (e) {}
}

function clearTimelineData(){
  try { window.localStorage.removeItem(TIMELINE_KEY); } catch (e) {}
}

/* 0–10：症状越多、分诊等级越高，分值越高 */
function estimateSeverity(sym, level){
  const n = (sym || []).length;
  let score = Math.min(n * 1.4, 6);
  if (level === 'yellow') score += 2;
  if (level === 'red') score += 4;
  return Math.max(0, Math.min(10, Math.round(score)));
}

/* 自动记录当天；当天已有手动记录时不覆盖。同时记录每个症状的分值 */
function recordTimeline(sym, level, now){
  const t = now || Date.now();
  const key = dayKey(t);
  const tl = loadTimeline();
  const prev = tl.days[key];
  if (prev && prev.source === 'manual') return tl;

  const entry = timelineEntryFor(sym, level, t);
  const merged = Object.assign({}, prev && prev.symptoms ? prev.symptoms : {});
  Object.keys(entry.symptoms).forEach(id => {
    merged[id] = Math.max(merged[id] || 0, entry.symptoms[id]);
  });

  tl.days[key] = {
    score: prev ? Math.max(prev.score, entry.score) : entry.score,
    source: 'auto',
    level: level || '',
    sym: (sym || []).slice(),
    symptoms: merged
  };
  saveTimeline(tl);
  return tl;
}

/* 手动打卡：轻 3 / 中 6 / 重 9 / 已好转 0；同时记到当天所选症状上 */
function setManualSeverity(score, sym, now){
  const key = dayKey(now || Date.now());
  const tl = loadTimeline();
  const value = Math.max(0, Math.min(10, score));
  const symptoms = {};
  (sym || []).forEach(id => { symptoms[id] = value; });

  tl.days[key] = {
    score: value,
    source: 'manual',
    level: '',
    sym: (sym || []).slice(),
    symptoms
  };
  saveTimeline(tl);
  return tl;
}

/* 取最近 N 天（含今天）的点，缺失天为 null；每天带上各症状分值 */
function timelinePoints(tl, days, now){
  const base = new Date(now || Date.now());
  base.setHours(0, 0, 0, 0);
  const out = [];
  for (let i = days - 1; i >= 0; i--){
    const d = new Date(base.getTime() - i * 86400000);
    const key = dayKey(d.getTime());
    const hit = tl.days[key];
    out.push({
      key,
      label: (d.getMonth() + 1) + '/' + d.getDate(),
      score: hit ? hit.score : null,
      source: hit ? hit.source : '',
      symptoms: hit && hit.symptoms ? hit.symptoms : null
    });
  }
  return out;
}

/* 每个症状一条序列：按出现天数、最近出现时间排序，最多取 limit 条 */
function timelineSeries(tl, days, now, limit){
  const pts = timelinePoints(tl, days, now);
  const counts = {};
  const lastSeen = {};

  pts.forEach((p, i) => {
    if (!p.symptoms) return;
    Object.keys(p.symptoms).forEach(id => {
      counts[id] = (counts[id] || 0) + 1;
      lastSeen[id] = i;
    });
  });

  const ids = Object.keys(counts).sort((a, b) =>
    counts[b] - counts[a] || (lastSeen[b] || 0) - (lastSeen[a] || 0)
  ).slice(0, limit || 5);

  return ids.map(id => ({
    id,
    label: SYMPTOMS[id] ? SYMPTOMS[id].label : id,
    points: pts.map(p => (p.symptoms && p.symptoms[id] !== undefined ? p.symptoms[id] : null))
  }));
}

function severityLabel(score){
  if (score >= 8) return '较重';
  if (score >= 5) return '中等';
  if (score >= 2) return '较轻';
  return '已经好转';
}

/* 自动解读：按症状分别描述，第 N 天从窗口内第一次记录算起 */
function analyzeTimeline(tl, days, now){
  const pts = timelinePoints(tl, days, now);
  const series = timelineSeries(tl, days, now);
  const valid = pts.filter(p => p.score !== null);
  if (!valid.length){
    return { empty: true, text: '最近还没有记录。查看一次结果，或点「记录今天」开始。', pts, series };
  }

  const firstIdx = pts.findIndex(p => p.score !== null);
  const dayNo = i => i - firstIdx + 1;
  const lastIdx = pts.length - 1;

  /* 兼容没有症状明细的旧记录：退回整体曲线 */
  if (!series.length){
    let peak = valid[0];
    valid.forEach(p => { if (p.score > peak.score) peak = p; });
    let rise = null;
    for (let i = 1; i < valid.length; i++){
      if (valid[i].score - valid[i - 1].score >= 2){ rise = valid[i]; break; }
    }
    let fall = null;
    for (let i = valid.indexOf(peak) + 1; i < valid.length; i++){
      if (peak.score - valid[i].score >= 2){ fall = valid[i]; break; }
    }
    const d = p => dayNo(pts.indexOf(p));
    let text;
    if (fall && rise) text = '第 ' + d(rise) + ' 天加重，第 ' + d(fall) + ' 天开始缓解。';
    else if (fall) text = '第 ' + d(peak) + ' 天最重，第 ' + d(fall) + ' 天开始缓解。';
    else if (valid[valid.length - 1].score >= 8) text = '最近一次记录为较重，若持续没有缓解，建议尽快就医。';
    else text = '最近一次记录为' + severityLabel(valid[valid.length - 1].score) + '。';
    return { empty: false, text, pts, series };
  }

  const parts = [];
  series.slice(0, 3).forEach(s => {
    const idx = [];
    s.points.forEach((v, i) => { if (v !== null) idx.push(i); });
    if (!idx.length) return;

    const peak = idx.reduce((best, i) => (s.points[i] > s.points[best] ? i : best), idx[0]);
    const end = idx[idx.length - 1];
    const after = pts.slice(end + 1).filter(p => p.score !== null);

    if (idx.length === 1 && after.length){
      parts.push(s.label + '只在第 ' + dayNo(idx[0]) + ' 天出现');
    } else if (after.length){
      parts.push(s.label + '第 ' + dayNo(peak) + ' 天最重，第 ' + dayNo(end) + ' 天后缓解');
    } else if (s.points[end] >= 8){
      parts.push(s.label + '仍较重，持续到第 ' + dayNo(end) + ' 天');
    } else {
      parts.push(s.label + '持续到第 ' + dayNo(end) + ' 天');
    }
  });

  let text = parts.length ? parts.join('；') + '。' : '这段时间症状比较平稳。';
  if (series.some(s => s.points[lastIdx] !== null && s.points[lastIdx] >= 8)){
    text += ' 目前仍有较重的症状，建议尽快就医。';
  }

  return { empty: false, text, pts, series };
}

/* 记录一次查看；十分钟内同一组症状只记一次，避免反复点「查看结果」刷屏 */
function recordVisit(sym, dir, dirName, level, now){
  const t = now || Date.now();
  const p = loadProfile();
  const sig = (sym || []).slice().sort().join(',');
  const last = p.entries[p.entries.length - 1];
  if (last && last.sig === sig && t - last.t < PROFILE_RULES.dedupeMs) return p;

  p.entries.push({
    t,
    sig,
    sym: (sym || []).slice(),
    dir: dir || '',
    dirName: dirName || '',
    level: level || ''
  });
  if (p.entries.length > PROFILE_RULES.maxEntries){
    p.entries = p.entries.slice(-PROFILE_RULES.maxEntries);
  }
  saveProfile(p);
  return p;
}

/* 纯函数：算出该提醒就医的方向，以及该关心康复的方向 */
function summarizeProfile(p, now){
  const time = now || Date.now();
  const DAY = 86400000;
  const since = time - PROFILE_RULES.days * DAY;
  const entries = (p && p.entries) || [];
  const muted = (p && p.muted) || {};
  const ignore = (p && p.ignore) || {};
  const groups = {};
  const advise = [];
  const care = [];

  entries.forEach(e => {
    if (!e.dir) return;
    (groups[e.dir] = groups[e.dir] || []).push(e);
  });

  Object.keys(groups).forEach(dir => {
    const list = groups[dir];
    const last = list[list.length - 1];
    const name = last.dirName || '这个情况';
    const recent = list.filter(e => e.t >= since);

    if (!ignore['advise:' + dir] && recent.length >= PROFILE_RULES.times && (muted['advise:' + dir] || 0) < since){
      advise.push({ dir, name, count: recent.length, last: last.t });
      return;
    }
    if (ignore['care:' + dir]) return;
    if (time - last.t >= PROFILE_RULES.careDays * DAY && (muted['care:' + dir] || 0) < last.t){
      care.push({ dir, name, days: Math.floor((time - last.t) / DAY), last: last.t });
    }
  });

  advise.sort((a, b) => b.count - a.count || b.last - a.last);
  care.sort((a, b) => b.days - a.days);
  return { advise, care };
}

function esc(s){
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* =========================================================
   年龄分级与用药冲突检查
   ========================================================= */
/* 常见药名 → 长期用药类别（用户可直接输入药名） */
const MED_DICT = [
  {n:'华法林', cat:'anticoag', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'阿司匹林', cat:'anticoag', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'氯吡格雷', cat:'anticoag', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'替格瑞洛', cat:'anticoag', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'利伐沙班', cat:'anticoag', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'达比加群', cat:'anticoag', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'阿哌沙班', cat:'anticoag', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'依诺肝素', cat:'anticoag', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'低分子肝素', cat:'anticoag', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'双嘧达莫', cat:'anticoag', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'西洛他唑', cat:'anticoag', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'氨氯地平', cat:'bp', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'硝苯地平', cat:'bp', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'非洛地平', cat:'bp', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'左旋氨氯地平', cat:'bp', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'缬沙坦', cat:'bp', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'氯沙坦', cat:'bp', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'厄贝沙坦', cat:'bp', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'替米沙坦', cat:'bp', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'奥美沙坦', cat:'bp', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'卡托普利', cat:'bp', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'依那普利', cat:'bp', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'培哚普利', cat:'bp', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'贝那普利', cat:'bp', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'雷米普利', cat:'bp', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'美托洛尔', cat:'bp', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'比索洛尔', cat:'bp', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'阿替洛尔', cat:'bp', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'普萘洛尔', cat:'bp', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'氢氯噻嗪', cat:'bp', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'吲达帕胺', cat:'bp', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'特拉唑嗪', cat:'bp', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'可乐定', cat:'bp', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'呋塞米', cat:'diuretic', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'螺内酯', cat:'diuretic', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'托拉塞米', cat:'diuretic', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'托伐普坦', cat:'diuretic', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'二甲双胍', cat:'dm', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'格列美脲', cat:'dm', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'格列齐特', cat:'dm', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'格列吡嗪', cat:'dm', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'格列本脲', cat:'dm', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'阿卡波糖', cat:'dm', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'西格列汀', cat:'dm', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'沙格列汀', cat:'dm', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'利格列汀', cat:'dm', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'达格列净', cat:'dm', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'恩格列净', cat:'dm', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'卡格列净', cat:'dm', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'胰岛素', cat:'dm', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'门冬胰岛素', cat:'dm', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'甘精胰岛素', cat:'dm', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'利拉鲁肽', cat:'dm', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'司美格鲁肽', cat:'dm', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'阿托伐他汀', cat:'statin', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'瑞舒伐他汀', cat:'statin', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'辛伐他汀', cat:'statin', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'普伐他汀', cat:'statin', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'氟伐他汀', cat:'statin', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'匹伐他汀', cat:'statin', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'舍曲林', cat:'ssri', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'帕罗西汀', cat:'ssri', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'氟西汀', cat:'ssri', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'西酞普兰', cat:'ssri', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'艾司西酞普兰', cat:'ssri', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'文拉法辛', cat:'ssri', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'度洛西汀', cat:'ssri', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'米氮平', cat:'ssri', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'阿米替林', cat:'ssri', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'泼尼松', cat:'steroid', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'泼尼松龙', cat:'steroid', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'甲泼尼龙', cat:'steroid', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'地塞米松', cat:'steroid', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'氢化可的松', cat:'steroid', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'奥美拉唑', cat:'ppi', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'泮托拉唑', cat:'ppi', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'雷贝拉唑', cat:'ppi', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'埃索美拉唑', cat:'ppi', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'兰索拉唑', cat:'ppi', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'左甲状腺素', cat:'thyroid', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'优甲乐', cat:'thyroid', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'卡马西平', cat:'antiepileptic', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'丙戊酸钠', cat:'antiepileptic', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'左乙拉西坦', cat:'antiepileptic', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'苯妥英钠', cat:'antiepileptic', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'别嘌醇', cat:'gout', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'非布司他', cat:'gout', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'秋水仙碱', cat:'gout', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  {n:'苯溴马隆', cat:'gout', drugSource:'《中国药典》/ 说明书', drugReviewed:'待核对', drugUpdated:'2026-11-22'},
  /* —— 追加：OTC 常用药（用药自查用，2026-12-01；阿司匹林、奥美拉唑复用上面已有条目）—— */
  {n:'布洛芬', cat:'nsaid', drugSource:'药品说明书', drugReviewed:'待核对', drugUpdated:'2026-12-01'},
  {n:'双氯芬酸', cat:'nsaid', drugSource:'药品说明书', drugReviewed:'待核对', drugUpdated:'2026-12-01'},
  {n:'萘普生', cat:'nsaid', drugSource:'药品说明书', drugReviewed:'待核对', drugUpdated:'2026-12-01'},
  {n:'对乙酰氨基酚', cat:'apap', drugSource:'药品说明书', drugReviewed:'待核对', drugUpdated:'2026-12-01'},
  {n:'复方氨酚烷胺', cat:'apap', drugSource:'药品说明书', drugReviewed:'待核对', drugUpdated:'2026-12-01'},
  {n:'氨酚黄那敏', cat:'apap', drugSource:'药品说明书', drugReviewed:'待核对', drugUpdated:'2026-12-01'},
  {n:'感冒灵', cat:'apap', drugSource:'药品说明书', drugReviewed:'待核对', drugUpdated:'2026-12-01'},
  {n:'氯雷他定', cat:'antihistamine', drugSource:'药品说明书', drugReviewed:'待核对', drugUpdated:'2026-12-01'},
  {n:'西替利嗪', cat:'antihistamine', drugSource:'药品说明书', drugReviewed:'待核对', drugUpdated:'2026-12-01'},
  {n:'氯苯那敏', cat:'antihistamine', drugSource:'药品说明书', drugReviewed:'待核对', drugUpdated:'2026-12-01'},
  {n:'蒙脱石散', cat:'adsorbent', drugSource:'药品说明书', drugReviewed:'待核对', drugUpdated:'2026-12-01'},
  {n:'铝碳酸镁', cat:'adsorbent', drugSource:'药品说明书', drugReviewed:'待核对', drugUpdated:'2026-12-01'},
  {n:'口服补液盐', cat:'ors', drugSource:'药品说明书', drugReviewed:'待核对', drugUpdated:'2026-12-01'},
  {n:'益生菌制剂', cat:'probiotic', drugSource:'药品说明书', drugReviewed:'待核对', drugUpdated:'2026-12-01'},
  {n:'头孢类抗生素', cat:'antibiotic', drugSource:'药品说明书', drugReviewed:'待核对', drugUpdated:'2026-12-01'},
  {n:'阿莫西林', cat:'antibiotic', drugSource:'药品说明书', drugReviewed:'待核对', drugUpdated:'2026-12-01'},
  {n:'左氧氟沙星', cat:'antibiotic', drugSource:'药品说明书', drugReviewed:'待核对', drugUpdated:'2026-12-01'},
  {n:'甲硝唑', cat:'antibiotic', drugSource:'药品说明书', drugReviewed:'待核对', drugUpdated:'2026-12-01'},
  {n:'四环素', cat:'tetracycline', drugSource:'药品说明书', drugReviewed:'待核对', drugUpdated:'2026-12-01'}
];

/* OTC 类别中文名（供用药自查查询；CHRONIC_MEDS 仍是长期用药下拉，不混用） */
const MED_CATS = {
  nsaid: '解热镇痛抗炎药（NSAID）',
  apap: '对乙酰氨基酚类',
  antihistamine: '抗组胺药',
  adsorbent: '吸附/抗酸药',
  antibiotic: '抗菌药',
  tetracycline: '四环素类',
  ors: '口服补液盐',
  probiotic: '益生菌'
};

/* 模糊匹配：支持"华法林钠片""拜阿司匹林"这类写法 */
function matchMedName(q){
  const s = String(q || '').trim();
  if (!s) return null;
  let best = null;
  for (const item of MED_DICT){
    const name = item.n, cat = item.cat;
    if (s === name) return { name, cat, exact: true };
    if (!best && (s.indexOf(name) >= 0 || name.indexOf(s) >= 0)) best = { name, cat, exact: false };
  }
  return best;
}

const CHRONIC_MEDS = [
  { id: 'anticoag', label: '抗凝/抗血小板' },
  { id: 'bp', label: '降压药' },
  { id: 'dm', label: '降糖药' },
  { id: 'statin', label: '他汀类降脂药' },
  { id: 'ssri', label: '抗抑郁药（SSRI）' },
  { id: 'diuretic', label: '利尿剂' },
  { id: 'steroid', label: '激素（泼尼松等）' },
  { id: 'ppi', label: '胃药（奥美拉唑等）' },
  { id: 'thyroid', label: '甲状腺药（左甲状腺素）' },
  { id: 'antiepileptic', label: '抗癫痫药' },
  { id: 'gout', label: '降尿酸药' }
];

/* 类别中文名 & 用户已识别的药名 */
const CAT_LABEL = {};
CHRONIC_MEDS.forEach(m => { CAT_LABEL[m.id] = m.label; });
const chronicNames = [];

let patientAge = null;              /* 单位：岁；null = 未填写 */
const chronicMeds = new Set();

function ageGroup(age){
  if (age === null || isNaN(age)) return 'unknown';
  if (age < 1) return 'infant';
  if (age < 14) return 'child';
  if (age < 18) return 'teen';
  if (age < 65) return 'adult';
  return 'senior';
}

function ageLabel(age){
  const map = { infant: '婴儿', child: '儿童', teen: '青少年', adult: '成人', senior: '老人', unknown: '未填写' };
  return map[ageGroup(age)] || '未填写';
}

/* 年龄相关的用药禁忌 */
const AGE_MED_RULES = [
  { re: /阿司匹林/, test: a => a !== null && a < 18, level: 'red',
    text: '18 岁以下（尤其发热时）禁用阿司匹林，可能诱发瑞氏综合征' },
  { re: /布洛芬|萘普生|双氯芬酸|依托考昔/, test: a => a !== null && a < 0.5, level: 'red',
    text: '6 个月以下婴儿不建议使用这类退热止痛药，请先就医' },
  { re: /右美沙芬/, test: a => a !== null && a < 6, level: 'red',
    text: '6 岁以下儿童不建议使用右美沙芬镇咳' },
  { re: /氯苯那敏|扑尔敏/, test: a => a !== null && a < 2, level: 'red',
    text: '2 岁以下儿童禁用第一代抗组胺药' },
  { re: /甲硝唑/, test: a => a !== null && a < 12, level: 'yellow',
    text: '12 岁以下使用甲硝唑需医生评估' },
  { re: /布洛芬|萘普生|双氯芬酸|依托考昔/, test: a => a !== null && a >= 65, level: 'yellow',
    text: '老人使用这类止痛药，消化道出血与肾损伤风险更高，建议短期、饭后服' },
  { re: /氯苯那敏|扑尔敏/, test: a => a !== null && a >= 65, level: 'yellow',
    text: '老人使用第一代抗组胺药易嗜睡、跌倒、排尿困难，建议改用二代抗组胺' },
  { re: /奥美拉唑|泮托拉唑/, test: a => a !== null && a >= 65, level: 'yellow',
    text: '老人长期使用质子泵抑制剂需评估骨折与低镁风险' },
  { re: /铁剂|琥珀酸亚铁/, test: a => a !== null && a < 6, level: 'yellow',
    text: '铁剂对幼儿有误服中毒风险，请放在儿童拿不到的地方' }
];

/* 与长期用药的相互作用 */
const INTERACTION_RULES = [
  { re: /布洛芬|萘普生|双氯芬酸|依托考昔|阿司匹林/, chronic: 'anticoag', level: 'red',
    text: '正在服用抗凝/抗血小板药，再叠加这类止痛药会显著增加出血风险，请先咨询医生' },
  { re: /布洛芬|萘普生|双氯芬酸|依托考昔/, chronic: 'bp', level: 'yellow',
    text: '这类止痛药可能削弱降压药效果并影响肾功能，需监测血压' },
  { re: /布洛芬|萘普生|双氯芬酸|依托考昔/, chronic: 'diuretic', level: 'yellow',
    text: '止痛药与利尿剂同用可能增加肾损伤风险，注意补水' },
  { re: /布洛芬|萘普生|双氯芬酸|依托考昔/, chronic: 'ssri', level: 'yellow',
    text: '与 SSRI 类抗抑郁药同用，消化道出血风险升高' },
  { re: /布洛芬|萘普生|双氯芬酸|依托考昔/, chronic: 'steroid', level: 'yellow',
    text: '与激素同用，消化道溃疡风险升高，必要时加用胃黏膜保护' },
  { re: /甲硝唑/, chronic: 'anticoag', level: 'red',
    text: '甲硝唑会增强华法林的抗凝作用，需医生调整剂量' },
  { re: /铁剂|琥珀酸亚铁/, chronic: 'ppi', level: 'yellow',
    text: '胃药会降低铁剂吸收，建议间隔 2 小时以上服用' },
  { re: /减充血剂|伪麻黄碱/, chronic: 'bp', level: 'yellow',
    text: '含减充血剂的复方感冒药可能升高血压，高血压患者慎用' },
  { re: /糖皮质激素|泼尼松/, chronic: 'dm', level: 'yellow',
    text: '激素可能升高血糖，糖尿病患者需增加监测' },
  /* —— 追加：与长期用药的相互作用 —— */
  { re: /对乙酰氨基酚/, chronic: 'anticoag', level: 'yellow',
    text: '连续多日使用对乙酰氨基酚可能增强华法林的抗凝作用，需留意出血倾向' },
  { re: /奥美拉唑|泮托拉唑|雷贝拉唑/, chronic: 'anticoag', level: 'yellow',
    text: '质子泵抑制剂可能影响抗凝药或氯吡格雷的效果，长期同用请让医生评估' },
  { re: /铁剂|琥珀酸亚铁|硫酸亚铁/, chronic: 'thyroid', level: 'yellow',
    text: '铁剂会明显降低左甲状腺素的吸收，两者至少间隔 4 小时' },
  { re: /奥美拉唑|泮托拉唑/, chronic: 'thyroid', level: 'yellow',
    text: '抑酸药会降低左甲状腺素吸收，建议间隔服用并定期复查甲功' },
  { re: /布洛芬|萘普生|双氯芬酸/, chronic: 'gout', level: 'yellow',
    text: '痛风患者使用这类止痛药可能诱发发作或影响尿酸，尽量短期使用' },
  { re: /阿司匹林/, chronic: 'gout', level: 'yellow',
    text: '小剂量阿司匹林可能升高尿酸，痛风患者需与医生确认' },
  { re: /氢氯噻嗪|呋塞米|吲达帕胺/, chronic: 'gout', level: 'yellow',
    text: '利尿剂可能升高尿酸，痛风患者需监测' },
  { re: /泼尼松|甲泼尼龙/, chronic: 'gout', level: 'yellow',
    text: '激素可能升高尿酸并影响血糖，痛风与糖尿病患者需谨慎' },
  { re: /右美沙芬/, chronic: 'ssri', level: 'red',
    text: '右美沙芬与 SSRI 类抗抑郁药同用有 5-羟色胺综合征风险，避免自行合用' },
  { re: /氯苯那敏|扑尔敏/, chronic: 'antiepileptic', level: 'yellow',
    text: '第一代抗组胺药与抗癫痫药都可能引起嗜睡、头晕，叠加时避免驾车' },
  { re: /对乙酰氨基酚/, chronic: 'antiepileptic', level: 'yellow',
    text: '卡马西平等药物可能影响对乙酰氨基酚代谢，长期同用需医生评估' },
  { re: /布洛芬|萘普生|双氯芬酸/, chronic: 'antiepileptic', level: 'yellow',
    text: '部分抗癫痫药与止痛药同用可能影响肝功能，注意监测' },
  { re: /蒙脱石散/, chronic: 'thyroid', level: 'yellow',
    text: '蒙脱石散会吸附其他药物，与左甲状腺素至少间隔 2 小时' },
  { re: /蒙脱石散/, chronic: 'anticoag', level: 'yellow',
    text: '蒙脱石散可能吸附抗凝药，建议间隔 2 小时以上服用' },
  { re: /蒙脱石散/, chronic: 'dm', level: 'yellow',
    text: '蒙脱石散可能影响降糖药吸收，建议间隔 2 小时以上' },
  { re: /益生菌/, chronic: 'dm', level: 'yellow',
    text: '益生菌与降糖药一般可同用，但腹泻期间血糖可能波动，注意监测' },
  { re: /布洛芬|萘普生|双氯芬酸/, chronic: 'statin', level: 'yellow',
    text: '长期大剂量止痛药与他汀同用需关注肝功能与肌肉症状' },
  { re: /秋水仙碱/, chronic: 'statin', level: 'red',
    text: '秋水仙碱与他汀同用增加肌病风险，出现肌肉酸痛要及时就医' },
  /* —— 追加：推荐药之间的组合 —— */
  { pair: [/布洛芬|萘普生|双氯芬酸/, /阿司匹林/], level: 'red',
    text: '同时推荐了阿司匹林与这类止痛药：出血风险叠加，通常不建议同服，请二选一' },
  { pair: [/对乙酰氨基酚/, /布洛芬|萘普生/], level: 'yellow',
    text: '对乙酰氨基酚与布洛芬可交替使用，但不要同时服用，注意间隔与每日总量' },
  { pair: [/氯苯那敏|扑尔敏/, /右美沙芬/], level: 'yellow',
    text: '抗组胺药与镇咳药都可能引起嗜睡，同服时不要驾车或操作机器' },
  { pair: [/氯苯那敏|扑尔敏/, /氯雷他定|西替利嗪/], level: 'yellow',
    text: '两种抗过敏药不需要同时使用，选一种即可' },
  { pair: [/奥美拉唑|泮托拉唑/, /铁剂|琥珀酸亚铁|硫酸亚铁/], level: 'yellow',
    text: '抑酸药会降低铁剂吸收，建议间隔 2 小时以上' },
  { pairAny: [/蒙脱石散/], level: 'yellow',
    text: '蒙脱石散会吸附同时服用的其他药物，需要与其他药间隔 2 小时以上' },
  { pairAny: [/益生菌/], level: 'yellow',
    text: '益生菌与抗生素需间隔 2 小时以上（若同时在用抗生素）' },
  /* —— 追加：用药自查的药药组合（同类叠加 / 复方成分重复）—— */
  { pairDistinct: [/布洛芬|萘普生|双氯芬酸/], level: 'red', queryOnly: true,
    text: '两种同类止痛药（NSAID）叠加会明显增加消化道出血与肾损伤风险，不要同时使用' },
  { pairDistinct: [/复方氨酚烷胺|氨酚黄那敏|感冒灵/], level: 'red', queryOnly: true,
    text: '多种感冒药常含同一成分，叠加会过量伤肝；不要同时服用两种复方感冒药' }
];

/* 食物/饮品与药物的相互作用（用药自查用；food 与页面复选框取值一致） */
const FOOD_INTERACTIONS = [
  { re: /硝苯地平|非洛地平|氨氯地平|左旋氨氯地平/, food: '西柚', level: 'yellow',
    text: '西柚会抑制代谢酶，可能使这类降压药在体内蓄积，导致血压过低或心率异常' },
  { re: /阿托伐他汀|辛伐他汀|洛伐他汀/, food: '西柚', level: 'red',
    text: '西柚会显著升高这类他汀的血药浓度，增加肌肉损伤风险；出现不明原因的肌痛、乏力要及时就医' },
  { re: /头孢/, food: '酒精', level: 'red',
    text: '饮酒后使用头孢类抗菌药可能引起双硫仑样反应（面部潮红、心悸、恶心），用药期间及停药后数天内都应避免饮酒' },
  { re: /甲硝唑/, food: '酒精', level: 'red',
    text: '甲硝唑与酒精同用可能引起双硫仑样反应，用药期间及停药后数天内都应避免饮酒' },
  { re: /对乙酰氨基酚/, food: '酒精', level: 'yellow',
    text: '饮酒会增加对乙酰氨基酚的肝损伤风险，避免同时饮酒或长期大量饮酒后服用' },
  { re: /氯苯那敏|扑尔敏|苯海拉明|氯雷他定|西替利嗪/, food: '酒精', level: 'yellow',
    text: '酒精会加重抗组胺药的嗜睡和头晕，服药期间避免饮酒、驾车或操作机器' },
  { re: /四环素|左氧氟沙星/, food: '乳制品/钙', level: 'yellow',
    text: '牛奶、钙片会与这类抗菌药结合，降低吸收，建议与乳制品间隔 2 小时以上' },
  { re: /布洛芬|萘普生|双氯芬酸|阿司匹林/, food: '酒精', level: 'yellow',
    text: '饮酒会加重这类止痛药对胃黏膜的刺激，增加消化道出血风险' }
];

/* 纯函数：返回需要提示的用药安全问题 */
function safetyCheck(age, chronic, results){
  const items = [];
  const seen = new Set();
  const push = (level, text) => {
    if (seen.has(text)) return;
    seen.add(text);
    items.push({ level: level, text: text });
  };

  const meds = [];
  (results || []).forEach(c => (c.meds || []).forEach(m => meds.push(m.n)));

  AGE_MED_RULES.forEach(rule => {
    if (!rule.test(age)) return;
    if (meds.some(n => rule.re.test(n))) push(rule.level, rule.text);
  });

  INTERACTION_RULES.forEach(rule => {
    /* queryOnly 规则只供「用药自查」，不参与分诊结果页，保证原有用药提示不变 */
    if (rule.queryOnly) return;
    if (rule.pair){
      const [a, b] = rule.pair;
      const hitA = meds.some(n => a.test(n));
      const hitB = meds.some(n => b.test(n));
      if (hitA && hitB) push(rule.level, rule.text);
      return;
    }
    if (rule.pairAny){
      const re = rule.pairAny[0];
      if (meds.some(n => re.test(n)) && meds.length > 1) push(rule.level, rule.text);
      return;
    }
    if (rule.pairDistinct){
      const re = rule.pairDistinct[0];
      const hits = meds.filter(n => re.test(n));
      if (new Set(hits).size >= 2) push(rule.level, rule.text);
      return;
    }
    if (!chronic.has(rule.chronic)) return;
    if (meds.some(n => rule.re.test(n))) push(rule.level, rule.text);
  });

  if (age !== null && age >= 65 && meds.length > 0){
    push('yellow', '老人肾功能普遍下降，用药剂量通常需要下调，建议让医生或药师核对');
  }
  if (age !== null && age < 14 && meds.length > 0){
    push('yellow', '儿童用药按体重计算，不要直接使用成人剂量');
  }

  items.sort((a, b) => (a.level === b.level ? 0 : a.level === 'red' ? -1 : 1));
  return items;
}

/* 把检查结果渲染到结果页 */
function renderSafety(age, chronic, results){
  const box = document.getElementById('safetyBox');
  if (!box) return;
  const items = safetyCheck(age, chronic, results);
  if (!items.length){
    box.className = '';
    box.innerHTML = '';
    return;
  }
  const hasRed = items.some(i => i.level === 'red');
  const who = (age === null || isNaN(age)) ? '未填写年龄' : ageLabel(age) + '（' + age + ' 岁）';
  const named = (typeof chronicNames !== 'undefined' && chronicNames.length)
    ? chronicNames.map(x => x.name).join('、')
    : '';
  const chronicText = named || (chronic && chronic.size ? chronic.size + ' 项长期用药' : '未填写长期用药');
  box.className = 'safety-box' + (hasRed ? '' : ' ok');
  box.innerHTML =
    '<h4>' + (hasRed ? '用药安全提示（需要留意）' : '用药安全提示') + '</h4>' +
    '<ul>' + items.map(i => '<li class="' + (i.level === 'red' ? 'red' : '') + '">' + i.text + '</li>').join('') + '</ul>' +
    '<p class="note">已按「' + who + '」和「' + chronicText + '」检查；具体用药请遵医嘱或咨询药师。</p>';
}

/* =========================================================
   用药自查（OTC + 食物/饮品；只提示已知风险，不给肯定结论）
   ========================================================= */
const MED_QUERY_EMPTY = '本次未发现已知相互作用。但本库只收录常见组合，未提示不等于安全，请以药品说明书为准，拿不准时咨询药师。';
const MED_QUERY_DISCLAIMER = '本工具仅提示已知风险，不能替代医生或药师的判断。';

/* 纯函数：把用户输入药名 + 食物勾选，跑现有 INTERACTION_RULES / FOOD_INTERACTIONS */
function medQueryCheck(rawNames, foods){
  const foodsSet = foods instanceof Set ? foods : new Set(foods || []);
  const unknown = [];
  const picked = [];
  const seen = new Set();
  (rawNames || []).forEach(raw => {
    const s = String(raw || '').trim();
    if (!s) return;
    const hit = matchMedName(s);
    if (!hit){ if (unknown.indexOf(s) === -1) unknown.push(s); return; }
    if (!seen.has(hit.name)){ seen.add(hit.name); picked.push({ name: hit.name, cat: hit.cat }); }
  });
  const recognized = picked.map(p => p.name);
  const cats = new Set(picked.map(p => p.cat));

  const items = [];
  const push = (level, text) => { if (!items.some(i => i.text === text)) items.push({ level, text }); };

  INTERACTION_RULES.forEach(rule => {
    if (rule.pair){
      const a = rule.pair[0], b = rule.pair[1];
      if (recognized.some(n => a.test(n)) && recognized.some(n => b.test(n))) push(rule.level, rule.text);
      return;
    }
    if (rule.pairAny){
      const re = rule.pairAny[0];
      if (recognized.some(n => re.test(n)) && recognized.length > 1) push(rule.level, rule.text);
      return;
    }
    if (rule.pairDistinct){
      const re = rule.pairDistinct[0];
      const hits = recognized.filter(n => re.test(n));
      if (new Set(hits).size >= 2) push(rule.level, rule.text);
      return;
    }
    /* re+chronic：把用户录入药名映射回其类别，再复用既有长期用药规则 */
    if (rule.re && rule.chronic){
      if (!cats.has(rule.chronic)) return;
      if (recognized.some(n => rule.re.test(n))) push(rule.level, rule.text);
    }
  });

  FOOD_INTERACTIONS.forEach(rule => {
    if (!foodsSet.has(rule.food)) return;
    if (recognized.some(n => rule.re.test(n))) push(rule.level, rule.text);
  });

  items.sort((a, b) => (a.level === b.level ? 0 : a.level === 'red' ? -1 : 1));
  return { items, unknown, recognized };
}

/* 纯函数：生成结果区 HTML（红→黄；无警告时给「未提示不等于安全」提示） */
function medQueryHtml(result){
  const items = (result && result.items) || [];
  const unknown = (result && result.unknown) || [];
  const recognized = (result && result.recognized) || [];
  const hasRed = items.some(i => i.level === 'red');
  let html = '<h4>用药自查结果</h4>';
  if (unknown.length){
    html += '<p class="note">未收录「' + esc(unknown.join('、')) + '」，可换通用名，或咨询药师。</p>';
  }
  if (items.length){
    html += '<ul>' + items.map(i => '<li class="' + (i.level === 'red' ? 'red' : '') + '">' + esc(i.text) + '</li>').join('') + '</ul>';
  } else if (!unknown.length && recognized.length){
    html += '<p class="note">' + esc(MED_QUERY_EMPTY) + '</p>';
  }
  html += '<p class="note">' + esc(MED_QUERY_DISCLAIMER) + '</p>';
  const cls = 'safety-box' + (items.length ? (hasRed ? '' : ' ok') : (unknown.length ? '' : ' ok'));
  return { className: cls, html: html };
}

/* 视图绑定：用药自查卡片（最多 3 种药 + 3 个食物复选框） */
function initMedQuery(){
  const card = document.getElementById('medQueryCard');
  if (!card) return;
  const input = document.getElementById('medQueryInput');
  const addBtn = document.getElementById('medQueryAdd');
  const tags = document.getElementById('medQueryTags');
  const hint = document.getElementById('medQueryHint');
  const listEl = document.getElementById('medQueryList');
  const resultBox = document.getElementById('medQueryResult');
  const alcohol = document.getElementById('mqAlcohol');
  const grapefruit = document.getElementById('mqGrapefruit');
  const dairy = document.getElementById('mqDairy');
  const checkBtn = document.getElementById('medQueryCheck');
  const picked = [];

  if (listEl) listEl.innerHTML = MED_DICT.map(m => '<option value="' + esc(m.n) + '"></option>').join('');

  const catLabelOf = cat => CAT_LABEL[cat] || MED_CATS[cat] || cat;

  function renderTags(){
    if (!tags) return;
    tags.innerHTML = picked.map((p, i) =>
      '<span class="med-tag"><b>' + esc(p.name) + '</b><span>' + esc(catLabelOf(p.cat)) + '</span>' +
      '<button type="button" data-i="' + i + '" aria-label="移除">×</button></span>'
    ).join('');
    tags.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => {
        const i = Number(btn.getAttribute('data-i'));
        const gone = picked.splice(i, 1)[0];
        renderTags();
        if (hint) hint.textContent = gone ? '已移除「' + gone.name + '」' : '';
      });
    });
  }

  function addName(){
    const raw = (input && input.value || '').trim();
    if (!raw) return;
    if (picked.length >= 3){
      if (hint){ hint.textContent = '最多添加 3 种药。'; hint.classList.remove('warn'); }
      return;
    }
    const hit = matchMedName(raw);
    if (!hit){
      if (hint){ hint.textContent = '未收录「' + raw + '」，可换通用名，或咨询药师。'; hint.classList.add('warn'); }
      return;
    }
    if (picked.some(p => p.name === hit.name)){
      if (hint){ hint.textContent = '「' + hit.name + '」已添加。'; hint.classList.remove('warn'); }
      if (input) input.value = '';
      return;
    }
    picked.push({ name: hit.name, cat: hit.cat });
    renderTags();
    if (hint){ hint.textContent = '已添加：' + hit.name + ' → ' + catLabelOf(hit.cat); hint.classList.remove('warn'); }
    if (input) input.value = '';
  }

  if (addBtn) addBtn.addEventListener('click', addName);
  if (input){
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter'){ e.preventDefault(); addName(); }
    });
    input.addEventListener('change', () => { if (input.value.trim()) addName(); });
  }

  if (checkBtn) checkBtn.addEventListener('click', () => {
    if (!picked.length){
      if (hint){ hint.textContent = '请先添加至少 1 种药。'; hint.classList.add('warn'); }
      if (resultBox){ resultBox.className = 'safety-box hidden'; resultBox.innerHTML = ''; }
      return;
    }
    const foods = new Set();
    if (alcohol && alcohol.checked) foods.add('酒精');
    if (grapefruit && grapefruit.checked) foods.add('西柚');
    if (dairy && dairy.checked) foods.add('乳制品/钙');
    const result = medQueryCheck(picked.map(p => p.name), foods);
    const view = medQueryHtml(result);
    if (resultBox){ resultBox.className = view.className; resultBox.innerHTML = view.html; }
  });
}

/* =========================================================
   用药问答（AI 直答；只回答能否同用，不出剂量/品牌/诊断）
   ========================================================= */
const MED_ASK_SYSTEM = `你是「明辨康途」的用药问答助手。用户会用一句话问两种药、或一种药和一种食物能不能一起用。
先用一句话给出结论，再一句话说原因，最后一句说怎么做，总共不超过 150 字。

结论只能从这个集合里选：
不建议同用 / 可以同用但需间隔 / 可以同用 / 我不确定

示例 1
问：我在吃华法林，牙疼能吃布洛芬吗
答：不建议同用。两者都影响凝血，合用会显著增加消化道出血风险。止痛请先问医生换一种药。

示例 2
问：吃完头孢能喝酒吗
答：不建议。头孢与酒精会引起双硫仑样反应，可能出现面部潮红、心悸、恶心。用药期间及停药后数天内都不要饮酒。

示例 3
问：蒙脱石散和西柚能一起吃吗
答：我不确定。蒙脱石散是肠道吸附剂，与西柚没有已知的明确相互作用，但资料有限，无法给出确定结论。

规则：
- 没有把握时必须回答「我不确定」，不要猜测
- 原因里点出机制名称，如 CYP3A4 抑制、双硫仑样反应、吸收络合、出血风险叠加
- 不要给剂量，不要推荐品牌
- 如果用户问的内容与用药无关，回答「我只回答用药相关的问题」`;

const MED_ASK_CACHE_STORE = 'mingbian.medask.cache.v1';
const MED_ASK_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MED_ASK_MAX = 200;

function medAskClip(s){ return String(s == null ? '' : s).trim().slice(0, 120); }
function medAskNorm(s){ return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }

async function medAskSha256(s){
  try {
    if (typeof crypto !== 'undefined' && crypto && crypto.subtle && typeof TextEncoder !== 'undefined'){
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
      return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
    }
  } catch (e) { /* 回退：非安全上下文无 subtle */ }
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return 'fallback-' + (h >>> 0).toString(16);
}

/* 清理：移除过期/非法条目；超过上限（200）时删最早的一半（保留较新） */
function medAskCacheClean(list){
  const now = Date.now();
  let out = (Array.isArray(list) ? list : []).filter(e =>
    e && typeof e.k === 'string' && typeof e.t === 'number' && typeof e.a === 'string' && (now - e.t) <= MED_ASK_TTL_MS);
  out.sort((a, b) => a.t - b.t);
  if (out.length > MED_ASK_MAX) out = out.slice(Math.floor(out.length / 2));
  return out;
}
function medAskCacheLoad(){
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(MED_ASK_CACHE_STORE);
    let list = [];
    try { list = raw ? JSON.parse(raw) : []; } catch (e) { list = []; }
    const cleaned = medAskCacheClean(list);
    if (JSON.stringify(cleaned) !== JSON.stringify(list)) localStorage.setItem(MED_ASK_CACHE_STORE, JSON.stringify(cleaned));
    return cleaned;
  } catch (e) { return []; }
}
function medAskCacheRead(key){
  const hit = medAskCacheLoad().find(e => e.k === key);
  return hit ? hit.a : null;
}
function medAskCacheWrite(key, answer){
  try {
    if (typeof localStorage === 'undefined') return;
    const list = medAskCacheLoad().filter(e => e.k !== key);
    list.push({ k: key, t: Date.now(), a: answer });
    localStorage.setItem(MED_ASK_CACHE_STORE, JSON.stringify(medAskCacheClean(list)));
  } catch (e) { /* 存储不可用时忽略 */ }
}

/* 请求模型：返回 {kind:'ok'|'invalid'|'ratelimit'|'error', answer, q, cached}；q 为整句原文（trim+截断 120） */
async function medAskRequest(qRaw){
  const q = medAskClip(qRaw);
  if (q.replace(/\s+/g, '').length < 2) return { kind: 'invalid', q: q };
  const key = await medAskSha256(medAskNorm(q));
  const cached = medAskCacheRead(key);
  if (cached !== null) return { kind: 'ok', answer: cached, q: q, cached: true };
  let resp = null;
  try {
    resp = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [
          { role: 'system', content: MED_ASK_SYSTEM },
          { role: 'user', content: q }
        ],
        model: 'qwen-plus',
        max_tokens: 250,
        temperature: 0.2
      })
    });
  } catch (e) {
    return { kind: 'error', q: q };
  }
  if (resp && resp.status === 429) return { kind: 'ratelimit', q: q };
  let data = null;
  try { data = await resp.json(); } catch (e) { data = null; }
  if (!resp || !resp.ok || !data || data.ok !== true || typeof data.content !== 'string') {
    return { kind: 'error', q: q };
  }
  medAskCacheWrite(key, data.content);
  return { kind: 'ok', answer: data.content, q: q, cached: false };
}

/* 渲染：问句 + 回答（转义）；「我不确定」灰色；命中缓存加小字 */
function medAskHtml(qRaw, result){
  const kind = result && result.kind;
  const q = (result && result.q != null) ? result.q : medAskClip(qRaw);
  const top = q ? '<div class="medask-q">问：' + esc(q) + '</div>' : '';
  if (kind === 'invalid') return { className: '', html: top + '<div class="medask-msg">说说你在吃什么药、想和什么一起吃</div>' };
  if (kind === 'ratelimit') return { className: '', html: top + '<div class="medask-msg warn">问得太频繁，请稍后再试</div>' };
  if (kind === 'error') return { className: '', html: top + '<div class="medask-msg warn">AI 暂不可用，请稍后再试</div>' };
  const ans = String((result && result.answer) || '');
  const unsure = ans.indexOf('我不确定') !== -1;
  const cacheNote = (result && result.cached) ? '<div class="medask-cache">（结果来自本地缓存）</div>' : '';
  return { className: 'medask-ans' + (unsure ? ' unsure' : ''), html: top + '<div class="medask-a' + (unsure ? ' unsure' : '') + '">' + esc(ans) + '</div>' + cacheNote };
}

/* 视图绑定：单文本框整句提问；示例按钮只填充不发送 */
function initMedAsk(){
  const card = document.getElementById('medAskCard');
  if (!card) return;
  const q = document.getElementById('medAskQ');
  const btn = document.getElementById('medAskBtn');
  const resultBox = document.getElementById('medAskResult');
  let asking = false;

  if (card.querySelectorAll){
    card.querySelectorAll('.medask-quick').forEach(b => b.addEventListener('click', () => {
      if (!q) return;
      q.value = b.getAttribute('data-q') || b.textContent.trim();
      if (q.focus) q.focus();
    }));
  }

  async function doAsk(){
    if (asking) return;
    const raw = q ? String(q.value || '') : '';
    if (medAskClip(raw).replace(/\s+/g, '').length < 2){
      const v0 = medAskHtml(raw, { kind: 'invalid', q: medAskClip(raw) });
      if (resultBox){ resultBox.className = 'medask-result'; resultBox.innerHTML = v0.html; }
      return;
    }
    asking = true;
    if (btn){ btn.disabled = true; btn.textContent = '查询中…'; }
    let res;
    try { res = await medAskRequest(raw); }
    catch (e) { res = { kind: 'error', q: medAskClip(raw) }; }
    const v = medAskHtml(raw, res);
    if (resultBox){ resultBox.className = 'medask-result ' + v.className; resultBox.innerHTML = v.html; }
    asking = false;
    if (btn){ btn.disabled = false; btn.textContent = '问一下'; }
  }

  if (btn) btn.addEventListener('click', doAsk);
  if (q && q.addEventListener){
    q.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey){ e.preventDefault(); doAsk(); }
    });
  }
}

/* =========================================================
   视图层
   ========================================================= */
const selected = new Set();
let chipMap = {};
/* 自然语言识别自动勾选的症状；用户手动点击后即「接管」，不再被自动清除 */
let autoIds = new Set();
/* 用户手动操作过的症状：一旦手动勾选或取消，就不再被自动识别改动 */
let manualIds = new Set();
let nluTimer = null;
/* 本机档案：搜索历史 + 提醒状态 */
let profile = null;
/* 最近一次分析结果，供反馈记录对应病症 */
let lastResults = null;
let lastTriage = null;
/* 最近一次自然语言里被明确否定的症状，用于关键阴性降权 */
let lastNegated = new Set();
let notifiedThisSession = {};

/* 云端分诊 API（部署在华为云 FunctionGraph 时自动启用，否则本地计算） */
const CLOUD = { enabled: false, endpoint: '/api/triage' };

async function detectCloud(){
  try {
    const resp = await fetch('/api/health', { cache: 'no-store' });
    if (!resp.ok) return;
    const data = await resp.json();
    if (data && data.ok === true){
      CLOUD.enabled = true;
    }
  } catch (e) {
    /* 没有云端 API，保持本地分析 */
  }
}

/* 问卷答案：{ 问题id: 选项下标 } */
const answers = {};

/* 修改症状 / 返回首页时清空问卷，避免沿用上一次答案 */
function resetAnswers(){
  Object.keys(answers).forEach(k => delete answers[k]);
}

function showTriage(){
  if (!selected.size) return;
  /* 命中危险信号时跳过问卷，直接给出急诊提示——不能让人先答三个问题才看到警告 */
  if (flagsFor(selected).length > 0){
    showResults();
    return;
  }
  renderQuestions();
  document.getElementById('intake').classList.add('hidden');
  document.getElementById('notice').classList.add('hidden');
  document.getElementById('results').classList.add('hidden');
  document.getElementById('triage').classList.remove('hidden');
  updateTriageProgress();
  window.scrollTo({top: 0, behavior: 'smooth'});
}

function renderQuestions(){
  const box = document.getElementById('questions');
  box.innerHTML = activeQuestions().map((q, qi) =>
    '<div class="qcard">' +
      '<div class="qtitle">' + (qi + 1) + '. ' + q.title + (q.hint ? '<i>' + q.hint + '</i>' : '') + '</div>' +
      '<div class="qopts">' +
        q.options.map((o, oi) =>
          '<button type="button" class="opt' + (answers[q.id] === oi ? ' on' : '') + '" data-q="' + q.id + '" data-i="' + oi + '">' + o.label + '</button>'
        ).join('') +
      '</div>' +
    '</div>'
  ).join('');

  box.querySelectorAll('.opt').forEach(btn => {
    btn.addEventListener('click', () => {
      const qid = btn.dataset.q;
      answers[qid] = Number(btn.dataset.i);
      box.querySelectorAll('.opt[data-q="' + qid + '"]').forEach(b => b.classList.toggle('on', b === btn));
      updateTriageProgress();
    });
  });
}

function updateTriageProgress(){
  const list = activeQuestions();
  const n = list.filter(q => answers[q.id] !== undefined).length;
  document.getElementById('triageProgress').textContent = n + ' / ' + list.length;
  document.getElementById('toResults').disabled = n < list.length;
}

/* 问卷加权：0–8 分 */
function triageScore(){
  let score = 0;
  const reasons = [];
  QUESTIONS.forEach(q => {
    const idx = answers[q.id];
    if (idx === undefined) return;
    const opt = q.options[idx];
    score += opt.score;
    if (opt.reason) reasons.push(opt.reason);
  });
  return { score, reasons };
}

/* 问卷选项 → 病程天数下限，供条件红旗判断 */
const DURATION_DAYS = [0, 1, 4, 8];
function durationDaysFromAnswers(){
  const idx = answers.duration;
  if (idx === undefined || idx === null) return null;
  return DURATION_DAYS[idx] !== undefined ? DURATION_DAYS[idx] : null;
}

/* 红 / 黄 / 绿 三级分诊 */
function computeTriage(results, flags){
  const allFlags = Array.isArray(flags) ? flags : [];
  /* level:'yellow' 的条件规则只提示尽快就医，不做一票判红 */
  const redFlags = allFlags.filter(f => f.level !== 'yellow');
  const warnFlags = allFlags.filter(f => f.level === 'yellow');

  if (redFlags.length){
    return {
      level: 'red',
      title: '建议立即就医',
      advice: '你选择的症状里有需要紧急处理的情况，不适合自我观察或自行用药。请立即前往医院急诊，紧急时拨打 120。',
      reasons: redFlags.map(f => f.title),
      flags: redFlags
    };
  }

  /* 1 岁以下婴儿发热：直接红色，不进入加权流程 */
  if (patientAge !== null && patientAge < 1 && selected.has('fever')){
    return {
      level: 'red',
      title: '婴儿发热，建议立即就医',
      advice: '1 岁以下婴儿发热可能提示严重感染，不建议在家观察，请尽快到医院就诊。',
      reasons: ['年龄小于 1 岁'].concat(selected.has('high_fever') ? ['高热'] : ['发热']),
      flags: []
    };
  }

  const t = triageScore();
  const warnReasons = warnFlags.map(f => f.title);
  if (!results.length){
    return {
      level: 'yellow',
      title: '信息不足，建议面诊',
      advice: '没有匹配到足够接近的情况，症状组合可能不典型。建议补充症状，或直接到医院让医生面诊。',
      reasons: t.reasons.concat(warnReasons),
      flags: []
    };
  }

  const top = results[0];
  const urgentDept = top.dept.indexOf('急诊') >= 0 || top.tag === '需就医';

  if (t.score >= 7){
    return {
      level: 'red',
      title: '建议今天内就医',
      advice: '结合病程、体温和活动能力，整体情况偏重，建议今天内前往医院就诊，不要继续自行观察。',
      reasons: t.reasons.concat(warnReasons),
      flags: []
    };
  }
  if (urgentDept){
    return {
      level: 'yellow',
      title: '建议 24 小时内就诊',
      advice: '最可能的情况需要医生评估，不宜长期自行处理。建议尽快到 ' + top.dept + ' 就诊。',
      reasons: t.reasons.concat(warnReasons),
      flags: []
    };
  }
  if (t.score >= 3){
    return {
      level: 'yellow',
      title: '建议尽快就诊',
      advice: '症状已经持续或影响到日常活动，建议这两天到 ' + top.dept + ' 检查一下。',
      reasons: t.reasons.concat(warnReasons),
      flags: []
    };
  }
  if (warnFlags.length){
    return {
      level: 'yellow',
      title: '建议尽快就诊',
      advice: warnFlags[0].msg || '有需要留意的信号，建议尽快就医。',
      reasons: warnReasons,
      flags: []
    };
  }
  return {
    level: 'green',
    title: '可以先观察',
    advice: '目前整体偏轻，可以先按下方建议自我照护。若 3 天内没有好转，或症状加重，请及时就医。',
    reasons: t.reasons,
    flags: []
  };
}

function init(){
  const summ = document.getElementById('allSymptomsSummary');
  if (summ) summ.textContent = '全部 ' + SYMPTOM_IDS.length + ' 个症状（按系统分组）';
  document.getElementById('stat-cond').textContent = CONDITIONS.length;
  document.getElementById('stat-sym').textContent = SYMPTOM_IDS.length;

  renderGroups();
  bindEvents();
  initLargeText();
  bindBodyMap();
  bindPager();
  applyBodyLayers();
  updateCount();
  detectCloud();

  /* 读取本机档案，判断是否需要就医提醒或康复关心 */
  profile = loadProfile();
  renderCareBanner();

  /* 支持通过 #s=症状id,症状id 直接打开结果，方便把当前选择分享给家人或医生 */
  try {
    if (location.hash.indexOf('#s=') === 0){
      const ids = decodeURIComponent(location.hash.slice(3)).split(',').filter(id => SYMPTOMS[id]);
      if (ids.length){
        ids.forEach(id => selected.add(id));
        Object.entries(chipMap).forEach(([id, ch]) => {
          const on = selected.has(id);
          ch.classList.toggle('on', on);
          ch.setAttribute('aria-pressed', String(on));
        });
        updateCount();
        showResults();
      }
    }
  } catch (e) { /* 忽略非法链接参数 */ }
}

function renderGroups(){
  const wrap = document.getElementById('groups');
  wrap.textContent = '';
  chipMap = {};

  GROUPS.forEach(g => {
    const ids = SYMPTOM_IDS.filter(id => SYMPTOMS[id].group === g);
    if (!ids.length) return;

    const sec = document.createElement('div');
    sec.className = 'group';
    sec.dataset.group = g;

    const title = document.createElement('div');
    title.className = 'group-title';
    title.textContent = g;

    const box = document.createElement('div');
    box.className = 'chips';

    ids.forEach(id => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.dataset.id = id;
      b.textContent = SYMPTOMS[id].label;
      b.setAttribute('aria-pressed', 'false');
      if (RED_SET.has(id)) b.classList.add('flag');
      b.addEventListener('click', () => toggle(id));
      box.appendChild(b);
      chipMap[id] = b;
    });

    sec.appendChild(title);
    sec.appendChild(box);
    wrap.appendChild(sec);
  });
}

function toggle(id){
  autoIds.delete(id);
  manualIds.add(id);
  lastNegated = new Set();
  if (selected.has(id)){
    selected.delete(id);
  } else {
    selected.add(id);
  }
  const chip = chipMap[id];
  if (chip){
    chip.classList.toggle('on', selected.has(id));
    chip.setAttribute('aria-pressed', String(selected.has(id)));
  }
  updateCount();
  /* 同步人体图热点与 3D 器官高亮 */
  if (typeof updateBodySelection === 'function') updateBodySelection();
}

function updateCount(){
  const n = selected.size;
  document.getElementById('count').textContent = '已选 ' + n + ' 项';
  const ci = document.getElementById('clearInline');
  if (ci) ci.classList.toggle('hidden', n === 0);
  document.getElementById('go').disabled = n === 0;
  updateBodySelection();
}

function clearAll(){
  selected.clear();
  autoIds.clear();
  manualIds.clear();
  lastNegated = new Set();
  const nluBox = document.getElementById('nluResult');
  if (nluBox) nluBox.classList.add('hidden');
  const nluInput = document.getElementById('nluInput');
  if (nluInput) nluInput.value = '';
  if (typeof answers === 'object' && answers) resetAnswers();
  Object.values(chipMap).forEach(c => {
    c.classList.remove('on');
    c.setAttribute('aria-pressed', 'false');
  });
  updateCount();
}

/* 一键重新开始：清空已选 + 回到第一页 */
function restartAll(){
  clearAll();
  document.getElementById('results').classList.add('hidden');
  document.getElementById('triage').classList.add('hidden');
  document.getElementById('intake').classList.remove('hidden');
  document.getElementById('notice').classList.remove('hidden');
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  if (typeof setPager === 'function') setPager(0, false);
  if (typeof renderCareBanner === 'function') renderCareBanner();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* 自然语言识别结果：合并勾选 + 结果提示 */
function highlightChips(ids){
  ids.forEach(id => {
    const chip = chipMap[id];
    if (!chip) return;
    chip.classList.remove('flash');
    void chip.offsetWidth; /* 重置动画 */
    chip.classList.add('flash');
  });
}

function syncChips(){
  Object.entries(chipMap).forEach(([id, ch]) => {
    const on = selected.has(id);
    ch.classList.toggle('on', on);
    ch.setAttribute('aria-pressed', String(on));
  });
  updateCount();
}

function applyParsed(parsed, scroll){
  const box = document.getElementById('nluResult');
  if (!box) return;

  const ids = parsed.ids || [];
  const plain = String(parsed.text || '').trim();
  lastNegated = new Set(parsed.negated || []);
  const prevAuto = autoIds;
  const fresh = [];

  ids.forEach(id => {
    if (!SYMPTOMS[id]) return;
    if (manualIds.has(id)) return;
    if (!selected.has(id)) fresh.push(id);
    selected.add(id);
  });

  /* 上一轮自动勾选、这一轮没识别到的，撤回（用户手动点过的已在 toggle 中移除） */
  autoIds = new Set();
  prevAuto.forEach(id => {
    if (ids.indexOf(id) !== -1){
      autoIds.add(id);
    } else if (selected.has(id)){
      selected.delete(id);
    }
  });
  fresh.forEach(id => autoIds.add(id));

  syncChips();
  box.classList.remove('hidden');

  if (!plain){
    box.classList.add('hidden');
    return;
  }

  if (!ids.length){
    box.classList.add('warn');
    box.textContent = '没识别到明确的症状，换个更直接的说法，或直接勾选下方症状。';
    return;
  }

  highlightChips(fresh.length ? fresh : ids);

  const names = ids.map(id => SYMPTOMS[id].label).join('、');
  const low = parsed.coverage < 0.35 && plain.length >= 8;
  box.classList.toggle('warn', low);
  box.innerHTML = '已识别并勾选 <b>' + names + '</b>' +
    (fresh.length ? '（新增 ' + fresh.length + ' 项）' : '（原本就已选中）') +
    (low ? '<br><span class="miss">描述里还有内容没对上，建议再手动补充。</span>' : '');

  if (scroll && fresh.length){
    const first = chipMap[fresh[0]];
    if (first && first.scrollIntoView) first.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
}

/* ---------------- 提醒横幅与档案面板 ---------------- */
function renderCareBanner(now){
  const box = document.getElementById('careBanner');
  if (!box) return;
  if (!profile) profile = loadProfile();

  const sum = summarizeProfile(profile, now || Date.now());
  const advise = sum.advise[0];
  const care = sum.care[0];

  if (!advise && !care){
    box.className = 'care-banner hidden';
    box.innerHTML = '';
    return;
  }

  if (advise){
    box.className = 'care-banner advise fade';
    box.innerHTML =
      '<h3>「' + esc(advise.name) + '」在 ' + PROFILE_RULES.days + ' 天内被查看了 ' + advise.count + ' 次</h3>' +
      '<p>同一个方向反复出现，线上判断只能作参考。<b>建议去医院让医生当面看一下</b>，也可以把最近一次结果导出给医生。</p>' +
      '<div class="care-actions">' +
        '<button class="btn ghost" type="button" data-care="advise-ok">知道了</button>' +
        '<button class="btn ghost" type="button" data-care="advise-never">这个方向不再提醒</button>' +
      '</div>';
  } else {
    box.className = 'care-banner fade';
    box.innerHTML =
      '<h3>距上次查看「' + esc(care.name) + '」已经 ' + care.days + ' 天</h3>' +
      '<p>这段时间没再查，希望已经在好转。如果症状还在，建议去医院复诊确认一下。</p>' +
      '<div class="care-actions">' +
        '<button class="btn ghost" type="button" data-care="care-ok">好多了</button>' +
        '<button class="btn ghost" type="button" data-care="care-bad">还没好</button>' +
      '</div>';
  }

  maybeNotify(advise, care);
}

/* 浏览器通知只在本页面打开时发；关闭页面后不会主动推送 */
function maybeNotify(advise, care){
  if (!profile || !profile.notify) return;
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;

  const item = advise || care;
  if (!item) return;
  const key = advise ? 'advise:' + item.dir : 'care:' + item.dir;
  if (notifiedThisSession[key]) return;
  notifiedThisSession[key] = true;

  try {
    new Notification('明辨康途', {
      body: advise
        ? '你最近 ' + PROFILE_RULES.days + ' 天内查看了「' + item.name + '」' + item.count + ' 次，建议去医院面诊。'
        : '「' + item.name + '」已经 ' + item.days + ' 天没再查看，现在好些了吗？',
      icon: 'icon-192.png',
      tag: 'mbkt-' + key
    });
  } catch (e) {
    /* file:// 等环境不允许构造通知 */
  }
}

function handleCare(action){
  const now = Date.now();
  const sum = summarizeProfile(profile, now);
  const target = sum.advise[0] || sum.care[0];
  if (!target) return;

  if (action === 'advise-ok'){
    profile.muted['advise:' + target.dir] = now;
  } else if (action === 'advise-never'){
    profile.ignore['advise:' + target.dir] = true;
  } else if (action === 'care-ok'){
    profile.muted['care:' + target.dir] = now;
    profile.resolved[target.dir] = now;
  } else if (action === 'care-bad'){
    profile.muted['care:' + target.dir] = now;
  }
  saveProfile(profile);
  renderCareBanner(now);
}

function openProfile(){
  profile = loadProfile();
  renderProfilePanel();
  const modal = document.getElementById('profileModal');
  if (modal) modal.classList.remove('hidden');
  /* 登录后时间轴来自服务端，首次打开时拉取 */
  if (accountMe && !accountTimeline) loadAccountTimeline();
}

/* ---------------- 症状时间轴：曲线绘制 ---------------- */
const TL_COLORS = { high: '#d9503f', mid: '#d98a2b', low: '#0e8f86', good: '#3a9d6a' };

function severityColor(score){
  if (score >= 8) return TL_COLORS.high;
  if (score >= 5) return TL_COLORS.mid;
  if (score >= 2) return TL_COLORS.low;
  return TL_COLORS.good;
}

/* =========================================================
   皮肤拍照：只做外观特征描述与护理建议，不做诊断、不识别病名
   ========================================================= */
const SKIN_SYMPTOMS = ['rash', 'itch', 'hives', 'blister', 'dry_skin', 'hand_foot_rash'];

const SKIN_CARE = {
  itch: ['尽量不要抓挠，可以冷敷或外用炉甘石洗剂止痒', '洗澡水温不要太高，少用碱性强的肥皂或沐浴露'],
  rash: ['保持局部清洁干燥，避免摩擦与热水烫洗', '新出现的皮疹先停用新换的护肤品、洗衣液或药物'],
  hives: ['留意并避开可能的诱因（食物、药物、冷热刺激）', '反复发作或伴嘴唇肿胀、呼吸不畅要立即就医'],
  blister: ['不要挑破水疱，保持清洁干燥', '破溃处可用干净纱布覆盖，不要自行涂抹刺激性药膏'],
  dry_skin: ['洗澡后及时涂保湿霜，减少搓澡和频繁去角质', '室内干燥时可以用加湿器'],
  hand_foot_rash: ['手部和足部保持清洁干燥，避免共用毛巾', '出现脱皮、水疱时不要撕扯']
};

function rgbToHsv(r, g, b){
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0){
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s: max === 0 ? 0 : d / max, v: max };
}

/* 纯函数：统计颜色/纹理特征，不输出任何病名 */
function analyzeSkinPixels(data, width, height){
  const lum = k => (0.299 * data[k] + 0.587 * data[k + 1] + 0.114 * data[k + 2]) / 255;

  let total = 0;
  let red = 0;
  let vSum = 0;
  let sSum = 0;
  let hueX = 0;
  let hueY = 0;
  let hueCount = 0;
  let texSum = 0;
  let texCount = 0;
  const step = 2;

  for (let y = 0; y < height; y += step){
    for (let x = 0; x < width; x += step){
      const i = (y * width + x) * 4;
      const hsv = rgbToHsv(data[i] / 255, data[i + 1] / 255, data[i + 2] / 255);
      total++;
      vSum += hsv.v;
      sSum += hsv.s;

      if (hsv.s > 0.2 && hsv.v > 0.2 && (hsv.h < 25 || hsv.h > 335)) red++;

      if (hsv.s > 0.15){
        const rad = hsv.h * Math.PI / 180;
        hueX += Math.cos(rad);
        hueY += Math.sin(rad);
        hueCount++;
      }

      if (x + step < width){
        texSum += Math.abs(lum(i) - lum(i + step * 4));
        texCount++;
      }
    }
  }

  return {
    redRatio: total ? red / total : 0,
    brightness: total ? vSum / total : 0,
    saturation: total ? sSum / total : 0,
    hueSpread: hueCount ? Math.min(1, Math.max(0, 1 - Math.sqrt(hueX * hueX + hueY * hueY) / hueCount)) : 0,
    texture: texCount ? Math.min(1, (texSum / texCount) * 4) : 0
  };
}

function describeSkinFeatures(f){
  const lines = [];
  if (f.redRatio >= 0.28) lines.push('偏红的区域比较明显');
  else if (f.redRatio <= 0.06) lines.push('没有看到大片明显发红');
  else lines.push('有少量偏红的区域');

  if (f.hueSpread >= 0.18) lines.push('颜色不太均匀');
  if (f.texture >= 0.12) lines.push('表面纹理看起来比较粗糙');
  if (f.brightness <= 0.28) lines.push('局部颜色偏深');
  return lines;
}

/* 纯函数：分层给出可执行的护理方案与就医路径，不给病名、不给处方与剂量 */
function skinAdvice(selectedSet, features){
  const hasSkin = SKIN_SYMPTOMS.some(id => selectedSet.has(id));
  const steps = [];
  const avoid = [];
  const redFlags = [];
  const followUp = [];
  const prepare = [];
  const add = (arr, text) => { if (arr.indexOf(text) === -1) arr.push(text); };

  /* 紧急度：急诊 / 24–48 小时就诊 / 可先居家 */
  let urgency = 'home';
  if (selectedSet.has('dyspnea')) urgency = 'emergency';
  else if (selectedSet.has('high_fever')) urgency = 'emergency';
  else if (selectedSet.has('oral_ulcer') || selectedSet.has('eye_red') || selectedSet.has('eye_pain')) urgency = 'emergency';
  else if (selectedSet.has('fever')) urgency = 'soon';
  else if (features && features.redRatio >= 0.5) urgency = 'soon';
  else if (selectedSet.has('blister')) urgency = 'soon';

  /* 今天就能照着做的步骤 */
  if (hasSkin){
    add(steps, '用不超过 37℃ 的温水快速冲洗，不用肥皂搓洗，洗后用干净毛巾轻拍吸干');
    add(steps, '擦干后 3 分钟内薄涂一层无香精保湿霜，每天 2 次（早晚各一次）');
    add(steps, '痒的时候用冷毛巾敷 10–15 分钟；可以外用炉甘石洗剂止痒，用前摇匀，破皮处不要涂');
    add(steps, '穿宽松的棉质衣物，出汗后及时更换，避免摩擦和闷热');
  }

  if (selectedSet.has('itch')) add(steps, '把指甲剪短；晚上痒得明显可以戴薄棉手套，避免睡着后抓破');
  if (selectedSet.has('blister')) add(steps, '水疱不要挑破；已经破的地方用生理盐水轻轻冲洗，覆盖无菌纱布，每天更换一次');
  if (selectedSet.has('hives')) add(steps, '记录 24 小时内吃过的东西、用过的药和冷热刺激，方便找出诱因');
  if (selectedSet.has('dry_skin')) add(steps, '减少洗澡次数和时间，不用搓澡巾；洗澡后立刻涂保湿霜');
  if (selectedSet.has('hand_foot_rash')) add(steps, '毛巾、拖鞋单独使用并定期清洗晾干，手足保持干燥');

  add(avoid, '抓挠、热水烫洗、用力搓洗');
  add(avoid, '自行使用激素类、抗生素类或抗真菌类软膏');
  add(avoid, '用酒精、碘伏反复擦拭，或使用偏方、不明成分的药膏');
  add(avoid, '新换的护肤品、洗衣液、沐浴露先停用，等皮肤恢复后再逐个试');

  if (!hasSkin) add(redFlags, '没有勾选皮肤症状时，当前只是拍照记录；出现瘙痒、疼痛或扩散，请补充症状后再看');
  if (selectedSet.has('fever')) add(redFlags, '皮疹同时伴发热，建议今天内就医');
  if (selectedSet.has('high_fever')) add(redFlags, '高热伴皮疹，建议立即就医');
  if (selectedSet.has('dyspnea')) add(redFlags, '呼吸不畅、口唇或眼睑肿胀，请立即急诊或拨打 120');
  if (selectedSet.has('oral_ulcer') || selectedSet.has('eye_red') || selectedSet.has('eye_pain')) add(redFlags, '皮疹累及口腔或眼睛，需尽快就医');
  if (selectedSet.has('blister')) add(redFlags, '水疱变大、破溃后流脓或疼痛加重，需尽快就医');
  if (features && features.redRatio >= 0.5) add(redFlags, '照片里发红范围较大，建议尽快到皮肤科面诊');

  if (urgency === 'home'){
    add(followUp, '居家护理 3 天：范围缩小、瘙痒减轻就继续；3 天没有改善就挂皮肤科');
    add(followUp, '1 周仍未好转、范围扩大、出现新皮疹或渗液，改为尽快就医');
  } else if (urgency === 'soon'){
    add(followUp, '建议 24–48 小时内到皮肤科就诊，不要自行加用激素或抗生素软膏');
  } else {
    add(followUp, '先按急诊处理，情况稳定后再到皮肤科复诊');
  }

  add(prepare, '带上这次生成的报告（结果页右上角可导出 PDF）');
  add(prepare, '记下皮疹出现的时间、变化过程、用过的药和护肤品');
  add(prepare, '给医生看照片和近 14 天症状变化，能帮助判断');

  const headline = urgency === 'emergency'
    ? '建议立即就医（急诊）'
    : urgency === 'soon'
      ? '建议 24–48 小时内看皮肤科'
      : '可以先居家护理并观察 3 天';

  return { urgency, headline, steps, avoid, redFlags, followUp, prepare };
}

const SERIES_COLORS = ['#0e8f86', '#d98a2b', '#d9503f', '#7b8fd4', '#b58bd0', '#3a9d6a'];

function chartSvg(pts, series){
  const W = 560;
  const H = 176;
  const L = 28;
  const R = 14;
  const T = 16;
  const B = 34;
  const pw = W - L - R;
  const ph = H - T - B;
  const x = i => L + (pts.length <= 1 ? pw / 2 : (i / (pts.length - 1)) * pw);
  const y = v => T + (1 - v / 10) * ph;

  let svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="最近 14 天各症状变化曲线">';

  [0, 5, 10].forEach(v => {
    svg += '<line x1="' + L + '" y1="' + y(v) + '" x2="' + (W - R) + '" y2="' + y(v) + '" stroke="#e6f0ee" stroke-width="1"/>';
    svg += '<text x="' + (L - 7) + '" y="' + (y(v) + 3) + '" text-anchor="end" font-size="8" fill="#9fb8b4">' + v + '</text>';
  });

  /* 每条线独立断开：某天没有这个症状就不连线 */
  const drawSeries = (values, color) => {
    let run = [];
    const segments = [];
    values.forEach((v, i) => {
      if (v === null){
        if (run.length) segments.push(run);
        run = [];
        return;
      }
      run.push(x(i).toFixed(1) + ',' + y(v).toFixed(1));
    });
    if (run.length) segments.push(run);

    segments.forEach(seg => {
      if (seg.length < 2) return;
      svg += '<polyline points="' + seg.join(' ') + '" fill="none" stroke="' + color + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>';
    });

    values.forEach((v, i) => {
      if (v === null) return;
      svg += '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(v).toFixed(1) + '" r="2.4" fill="' + color + '"/>';
    });
  };

  if (series && series.length){
    series.forEach((s, si) => {
      drawSeries(s.points, SERIES_COLORS[si % SERIES_COLORS.length]);
    });
  } else {
    /* 没有症状明细的旧记录：退回一条整体曲线 */
    drawSeries(pts.map(p => p.score), '#0e8f86');
  }

  pts.forEach((p, i) => {
    if (i % 3 !== 0 && i !== pts.length - 1) return;
    svg += '<text x="' + x(i).toFixed(1) + '" y="' + (H - 12) + '" text-anchor="middle" font-size="8" fill="#9fb8b4">' +
      (i === pts.length - 1 ? '今天' : p.label) + '</text>';
  });

  svg += '</svg>';
  return svg;
}

function renderTimeline(){
  const box = document.getElementById('tlChart');
  const read = document.getElementById('tlRead');
  const legend = document.getElementById('tlLegend');
  if (!box) return;

  const tl = currentTimeline();
  const view = analyzeTimeline(tl, TIMELINE_DAYS);

  if (legend){
    legend.innerHTML = view.series.length
      ? view.series.map((s, i) =>
          '<span class="tl-key"><i style="background:' + SERIES_COLORS[i % SERIES_COLORS.length] + '"></i>' + esc(s.label) + '</span>'
        ).join('')
      : '';
  }

  box.innerHTML = chartSvg(view.pts, view.series);
  if (read) read.textContent = view.text;

  const today = tl.days[dayKey(Date.now())];
  const manual = document.getElementById('tlManual');
  if (manual){
    manual.querySelectorAll('.tl-sev').forEach(btn => {
      btn.classList.toggle('on', !!today && today.source === 'manual' && Number(btn.dataset.sev) === today.score);
    });
  }

  /* 到期复诊提醒：一直显示，直到用户删除/重设 */
  const due = document.getElementById('revisitDue');
  if (due){
    const rem = revisitReminder();
    const isDue = !!(rem && rem.date && rem.date <= dayKey(Date.now()));
    due.classList.toggle('hidden', !isDue);
  }
}

/* 档案面板：我的反馈（本地记录 + 对应方向 + 改进状态） */
function renderFeedbackHistory(){
  const box = document.getElementById('fbHistory');
  if (!box) return;

  let arr = [];
  try { arr = JSON.parse(localStorage.getItem(FB_KEY) || '[]'); } catch (e) {}

  if (!arr.length){
    box.innerHTML = '<h5>我的反馈</h5><p class="fb-empty">还没有提交过反馈。在结果页最下方可以打分并提改进建议。</p>';
    return;
  }

  const rows = arr.slice(-6).reverse().map(fb => {
    const ctx = fb.context || {};
    const top = ctx.top && ctx.top.name ? ctx.top.name : '未记录方向';
    const d = new Date(fb.t || Date.now());
    const date = (d.getMonth() + 1) + '/' + d.getDate() + ' ' +
      String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    const improved = fb.status === 'improved';
    return '<li>' +
      '<span class="fb-date">' + date + '</span>' +
      '<span class="fb-rate">' + '★'.repeat(fb.rating || 0) + '</span>' +
      '<span class="fb-top">' + esc(top) + '</span>' +
      '<span class="fb-state' + (improved ? ' done' : '') + '">' + (improved ? '已改进' : '待改进') + '</span>' +
      '</li>';
  }).join('');

  box.innerHTML = '<h5>我的反馈</h5><ul class="fb-list">' + rows + '</ul>' +
    '<p class="fb-tip">对应方向用于说明是哪条判断需要改进；改进状态由开发者更新，本机记录不会自动同步。</p>';
}

function renderProfilePanel(){
  const stats = document.getElementById('profileStats');
  const list = document.getElementById('profileList');
  const btn = document.getElementById('notifyBtn');
  const entries = (profile && profile.entries) || [];

  renderTimeline();

  if (stats){
    stats.textContent = entries.length
      ? '本机共记录 ' + entries.length + ' 次查看，最近一次是 ' +
        new Date(entries[entries.length - 1].t).toLocaleString('zh-CN') + '。'
      : '还没有记录。查看一次结果后，这里会保存历史。';
  }

  if (list){
    list.innerHTML = entries.length
      ? '<ul class="profile-list">' + entries.slice(-10).reverse().map(e => {
          const labels = (e.sym || []).map(id => SYMPTOMS[id] ? SYMPTOMS[id].label : id).join('、');
          return '<li><span class="pt">' + new Date(e.t).toLocaleString('zh-CN') + '</span>' +
                 '<span class="pn">' + esc(e.dirName || '未匹配到明确方向') + '</span>' +
                 '<span class="psym">' + esc(labels) + '</span></li>';
        }).join('') + '</ul>'
      : '';
  }

  if (btn){
    if (typeof Notification === 'undefined'){
      btn.disabled = true;
      btn.textContent = '此浏览器不支持通知';
    } else if (Notification.permission === 'denied'){
      btn.disabled = true;
      btn.textContent = '通知已被浏览器拦截';
    } else if (profile.notify && Notification.permission === 'granted'){
      btn.disabled = false;
      btn.textContent = '浏览器通知：已开启';
    } else {
      btn.disabled = false;
      btn.textContent = '开启浏览器通知';
    }
  }

  renderFeedbackHistory();
}

function enableNotify(){
  if (typeof Notification === 'undefined') return;

  const apply = permission => {
    if (!profile) profile = loadProfile();
    profile.notify = permission === 'granted';
    saveProfile(profile);
    renderProfilePanel();
    if (permission === 'granted'){
      try {
        new Notification('明辨康途', { body: '提醒已开启：打开本页面时会检查是否需要提醒。', icon: 'icon-192.png' });
      } catch (e) {}
    }
  };

  if (Notification.permission === 'granted' || Notification.permission === 'denied'){
    apply(Notification.permission);
    return;
  }
  const ret = Notification.requestPermission(apply);
  if (ret && typeof ret.then === 'function') ret.then(apply);
}

function clearAllProfile(){
  if (!window.confirm('清除后，历史记录和提醒状态都会删除，无法恢复。确定清除吗？')) return;
  clearProfileData();
  clearTimelineData();
  profile = emptyProfile();
  renderProfilePanel();
  renderCareBanner();
}

/* ---------------- 人体部位图 ---------------- */
let currentBodyPart = '';

/* 2.5D 图层：皮肤 / 肌肉 / 骨骼 / 内脏，可叠加 */
const BODY_LAYERS = ['skin', 'muscle', 'bone', 'organ'];
let activeLayers = { skin: true, muscle: false, bone: false, organ: false };

function applyBodyLayers(){
  document.querySelectorAll('.body-layer').forEach(g => {
    const layer = g.dataset.layer;
    const on = !!activeLayers[layer];
    g.classList.toggle('off', !on);
    if (layer === 'skin'){
      const inner = activeLayers.muscle || activeLayers.bone || activeLayers.organ;
      g.classList.toggle('dim', on && inner);
    }
  });

  document.querySelectorAll('.layer-toggle').forEach(btn => {
    const on = !!activeLayers[btn.dataset.layer];
    btn.classList.toggle('on', on);
    btn.setAttribute('aria-pressed', String(on));
  });
}

function toggleLayer(layer){
  if (BODY_LAYERS.indexOf(layer) === -1) return;
  activeLayers[layer] = !activeLayers[layer];
  applyBodyLayers();
  closeBodyPart();
}

function openBodyPart(id){
  const part = BODY_MAP[id];
  const title = document.getElementById('bodyPanelTitle');
  const box = document.getElementById('bodyPanelChips');
  const close = document.getElementById('bodyClose');
  if (!part || !title || !box) return;

  currentBodyPart = id;
  title.textContent = part.label;
  if (close) close.classList.remove('hidden');

  box.innerHTML = part.groups.map(g =>
    '<div class="bp-group">' +
      '<div class="bp-gname">' + g.name + '</div>' +
      '<div class="bp-row">' +
        g.ids.map(sid =>
          '<button type="button" class="chip' + (selected.has(sid) ? ' on' : '') + '" data-sym="' + sid + '">' +
            SYMPTOMS[sid].label +
          '</button>'
        ).join('') +
      '</div>' +
    '</div>'
  ).join('');

  box.querySelectorAll('.chip').forEach(btn => {
    btn.addEventListener('click', () => {
      toggle(btn.dataset.sym);
      btn.classList.toggle('on', selected.has(btn.dataset.sym));
    });
  });
}

function closeBodyPart(){
  currentBodyPart = '';
  const title = document.getElementById('bodyPanelTitle');
  const box = document.getElementById('bodyPanelChips');
  const close = document.getElementById('bodyClose');
  if (title) title.textContent = '点一下不舒服的位置';
  if (close) close.classList.add('hidden');
  if (box){
    box.innerHTML = '<p class="bp-hint">圆点是体表部位。打开下面的「骨骼 / 内脏」图层后，还能直接点肋骨、心、肺、胃、肝、肾、肠，右侧会列出对应的不适。</p>';
  }
}

function switchBodyView(view){
  document.querySelectorAll('.body-tab').forEach(b => b.classList.toggle('on', b.dataset.view === view));
  document.querySelectorAll('.body-view').forEach(g => g.classList.toggle('hidden', g.dataset.view !== view));
  closeBodyPart();
}

function updateBodySelection(){
  document.querySelectorAll('.body-hot').forEach(g => {
    const part = BODY_MAP[g.dataset.part];
    const on = !!part && part.groups.some(gr => gr.ids.some(id => selected.has(id)));
    g.classList.toggle('on', on);
  });

  /* 面板里的 chip 状态跟随下方分组选择 */
  if (currentBodyPart){
    const box = document.getElementById('bodyPanelChips');
    if (box) box.querySelectorAll('.chip').forEach(btn => btn.classList.toggle('on', selected.has(btn.dataset.sym)));
  }

  /* 3D 视图打开时，同步器官高亮 */
}

/* ---------------- 3D 躯干（懒加载，失败自动回退 2.5D） ---------------- */
/* 分页相关（3D 移除时被误删，现恢复） */
function pagerPages(){
  return document.querySelectorAll('.pager-page');
}

function setPager(index, smooth){
  const pager = document.getElementById('pager');
  const pages = pagerPages();
  if (!pager || !pages.length) return;

  const i = Math.max(0, Math.min(pages.length - 1, index));
  pagerIndex = i;
  const left = pages[i].offsetLeft - pages[0].offsetLeft;
  try {
    pager.scrollTo({ left, behavior: smooth === false ? 'auto' : 'smooth' });
  } catch (e) {
    pager.scrollLeft = left;
  }
  syncPagerNav(i);
}

function syncPagerHeight(){
  const pager = document.getElementById('pager');
  const pages = pagerPages();
  if (!pager || !pages.length) return;

  const i = Math.max(0, Math.min(pages.length - 1, pagerIndex));
  const page = pages[i];
  if (!page) return;

  const h = page.scrollHeight || 0;
  if (h > 0) pager.style.height = h + 'px';
}

function syncPagerNav(index){
  document.querySelectorAll('.pager-tab').forEach(btn => {
    const on = Number(btn.dataset.page) === index;
    btn.classList.toggle('on', on);
    btn.setAttribute('aria-selected', String(on));
  });
  document.querySelectorAll('.pager-dots i').forEach((dot, i) => dot.classList.toggle('on', i === index));
  pagerPages().forEach((p, i) => p.classList.toggle('is-active', i === index));
  syncPagerHeight();
}

function bindPager(){
  const pager = document.getElementById('pager');
  if (!pager) return;

  document.querySelectorAll('.pager-tab').forEach(btn => {
    btn.addEventListener('click', () => setPager(Number(btn.dataset.page)));
  });

  /* 滑动结束后同步页签与指示点 */
  let timer = 0;
  pager.addEventListener('scroll', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const pages = pagerPages();
      if (!pages.length) return;
      const width = pages[0].offsetWidth || pager.clientWidth || 1;
      const i = Math.max(0, Math.min(pages.length - 1, Math.round(pager.scrollLeft / width)));
      pagerIndex = i;
      /* 对齐到整页：避免停在两页之间露出邻页一条边 */
      const target = i * width;
      if (Math.abs(pager.scrollLeft - target) > 1){
        try { pager.scrollTo({ left: target, behavior: 'smooth' }); } catch (e) { pager.scrollLeft = target; }
      }
      syncPagerNav(i);
    }, 90);
  }, { passive: true });

  syncPagerNav(pagerIndex);   /* 初始化时把第 1 页标记为当前页（否则两页都不可点） */
  syncPagerHeight();
  if (typeof ResizeObserver !== 'undefined'){
    /* 页内内容变化（展开/收起症状、识别结果出现）时重新贴合高度 */
    const ro = new ResizeObserver(() => syncPagerHeight());
    pagerPages().forEach(p => ro.observe(p));
  }
}

let pagerIndex = 0;

function bindBodyMap(){
  document.querySelectorAll('.body-hot').forEach(g => {
    g.addEventListener('click', () => openBodyPart(g.dataset.part));
  });
  document.querySelectorAll('.body-jump').forEach(btn => {
    btn.addEventListener('click', () => openBodyPart(btn.dataset.part));
  });
  document.querySelectorAll('.body-tab[data-view]').forEach(btn => {
    btn.addEventListener('click', () => switchBodyView(btn.dataset.view));
  });
  document.querySelectorAll('.layer-toggle').forEach(btn => {
    btn.addEventListener('click', () => toggleLayer(btn.dataset.layer));
  });
  const close = document.getElementById('bodyClose');
  if (close) close.addEventListener('click', closeBodyPart);
}

/* =========================================================
   匿名账号（可选）：注册 / 登录 / 退出 / 注销
   不收集手机号、邮箱、真实姓名；健康档案仍只存本机
   ========================================================= */
const ACCOUNT_API = '/api/auth';
const ANON_KEY = 'mingbian.anonId.v1';
let accountMe = null;
/* 登录后的服务端时间轴（{days:{}}）；游客为 null，继续用本机 storage */
let accountTimeline = null;

function currentTimeline(){
  return (accountMe && accountTimeline) ? accountTimeline : loadTimeline();
}

async function loadAccountTimeline(){
  if (!accountMe) return;
  try {
    const r = await acFetch('/api/timeline');
    if (r.ok && r.data.timeline){
      accountTimeline = r.data.timeline;
      renderTimeline();
    }
  } catch (e) { /* 降级：保持当前显示 */ }
}

async function pushTimelineDays(days){
  if (!accountMe || !days) return;
  try {
    const r = await acFetch('/api/timeline', { days: days });
    if (r.ok && r.data.timeline){
      accountTimeline = r.data.timeline;
      renderTimeline();
    }
  } catch (e) { /* 静默：不影响结果展示 */ }
}

/* 登录时把本机记录合并到服务端（同日期取高分/并集），成功后清本机 */
async function mergeLocalTimeline(){
  if (!accountMe) return;
  const local = loadTimeline();
  const days = local.days || {};
  if (!Object.keys(days).length){
    await loadAccountTimeline();
    return;
  }
  try {
    const r = await acFetch('/api/timeline', { days: days });
    if (r.ok && r.data.timeline){
      clearTimelineData();
      accountTimeline = r.data.timeline;
      renderTimeline();
    }
  } catch (e) { /* 失败保留本机，下次登录再合并 */ }
}

async function clearMyTimeline(){
  if (accountMe){
    try {
      const r = await acFetch('/api/timeline', undefined, 'DELETE');
      if (!r.ok){ acMsg(r.data.error || '清空失败', 'err'); return; }
      accountTimeline = { days: {} };
      renderTimeline();
    } catch (e) {
      acMsg('网络不可用，清空未完成', 'err');
    }
    return;
  }
  clearTimelineData();
  renderTimeline();
}

/* 游客匿名编号：仅本机随机串，不含任何个人信息 */
function anonId(){
  try {
    let v = localStorage.getItem(ANON_KEY);
    if (!v){
      v = 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
      localStorage.setItem(ANON_KEY, v);
    }
    return v;
  } catch (e) { return ''; }
}

function acMsg(text, cls){
  const el = document.getElementById('acMsg');
  if (!el) return;
  el.textContent = text || '';
  el.className = 'ac-msg' + (cls ? ' ' + cls : '');
}

function renderAccount(){
  const guest = document.getElementById('acGuest');
  const member = document.getElementById('acMember');
  const state = document.getElementById('acState');
  const name = document.getElementById('acName');
  if (!guest || !member) return;
  const on = !!(accountMe && accountMe.userId);
  guest.classList.toggle('hidden', on);
  member.classList.toggle('hidden', !on);
  if (state) state.textContent = on ? '已登录（匿名）' : '游客模式';
  if (name && on) name.textContent = accountMe.username || '';
}

async function acFetch(path, body, method){
  const url = path.indexOf('/api/') === 0 ? path : ACCOUNT_API + path;
  const verb = method || (body === undefined ? 'GET' : 'POST');
  const res = await fetch(url, {
    method: verb,
    headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: 'include',
    cache: 'no-store'
  });
  const data = await res.json().catch(function () { return {}; });
  return { ok: res.ok && data.ok, status: res.status, data: data };
}

async function initAccount(){
  try {
    const r = await acFetch('/me');
    accountMe = r.ok ? { userId: r.data.userId, username: r.data.username } : null;
  } catch (e) {
    accountMe = null;
  }
  renderAccount();
  if (accountMe) await mergeLocalTimeline();
}

function acCreds(){
  const u = (document.getElementById('acUser').value || '').trim();
  const p = document.getElementById('acPass').value || '';
  if (!/^[A-Za-z0-9_]{3,20}$/.test(u)) return { error: '用户名需为 3–20 位字母、数字或下划线' };
  if (/^\d{11}$/.test(u)) return { error: '用户名不能是手机号' };
  if (u.indexOf('@') !== -1) return { error: '用户名不能包含 @' };
  if (p.length < 8) return { error: '密码至少 8 位' };
  return { username: u, password: p };
}

async function acRegister(){
  const c = acCreds();
  if (c.error){ acMsg(c.error, 'err'); return; }
  const agree = document.getElementById('acAgree');
  if (!agree || !agree.checked){ acMsg('请先勾选同意匿名账号与反馈存储说明', 'err'); return; }
  acMsg('注册中…');
  try {
    const r = await acFetch('/register', { username: c.username, password: c.password, agree: true });
    if (!r.ok){ acMsg(r.data.error || '注册失败', 'err'); return; }
    accountMe = { userId: r.data.userId, username: r.data.username };
    renderAccount();
    await mergeLocalTimeline();
    const msg = document.getElementById('acMsg');
    if (msg){
      msg.className = 'ac-msg ok';
      msg.innerHTML = '注册成功。恢复码：<b>' + esc(r.data.recoveryCode || '') + '</b>（只显示这一次，请立即保存）';
    }
  } catch (e) {
    acMsg('网络不可用：账号功能需要线上后端，游客模式不受影响', 'err');
  }
}

async function acLogin(){
  const c = acCreds();
  if (c.error){ acMsg(c.error, 'err'); return; }
  acMsg('登录中…');
  try {
    const r = await acFetch('/login', { username: c.username, password: c.password });
    if (!r.ok){ acMsg(r.data.error || '用户名或密码错误', 'err'); return; }
    accountMe = { userId: r.data.userId, username: r.data.username };
    renderAccount();
    await mergeLocalTimeline();
    acMsg('已登录', 'ok');
  } catch (e) {
    acMsg('网络不可用，游客模式不受影响', 'err');
  }
}

async function acLogout(){
  try { await acFetch('/logout', {}); } catch (e) { /* 忽略 */ }
  accountMe = null;
  accountTimeline = null;
  clearTimelineData();
  renderAccount();
  renderTimeline();
  acMsg('已退出，当前为游客模式', 'ok');
}

async function acDelete(){
  if (!accountMe) return;
  if (!confirm('注销会立即删除账号、全部会话与名下反馈，无法恢复。确定继续？')) return;
  try {
    const r = await acFetch('/api/account/delete', {});
    if (!r.ok){ acMsg(r.data.error || '注销失败', 'err'); return; }
    accountMe = null;
    accountTimeline = null;
    clearTimelineData();
    renderAccount();
    renderTimeline();
    acMsg('账号与名下反馈已删除', 'ok');
  } catch (e) {
    acMsg('网络不可用，注销未完成', 'err');
  }
}

async function acRecover(){
  const u = (document.getElementById('acUser').value || '').trim();
  const code = (document.getElementById('acRecoverCode').value || '').trim();
  const np = document.getElementById('acNewPass').value || '';
  if (!u || !code){ acMsg('请填写用户名与恢复码', 'err'); return; }
  if (np.length < 8){ acMsg('新密码至少 8 位', 'err'); return; }
  acMsg('重置中…');
  try {
    const r = await acFetch('/recover', { username: u, recoveryCode: code, newPassword: np });
    if (!r.ok){ acMsg(r.data.error || '重置失败', 'err'); return; }
    const msg = document.getElementById('acMsg');
    if (msg){
      msg.className = 'ac-msg ok';
      msg.innerHTML = '密码已重置。新恢复码：<b>' + esc(r.data.recoveryCode || '') + '</b>（只显示这一次）';
    }
  } catch (e) {
    acMsg('网络不可用', 'err');
  }
}

/* ---------------- 登录引导（软门槛，不阻断游客） ---------------- */

function loginHintState(){
  try { return JSON.parse(localStorage.getItem(LOGIN_HINT_KEY) || 'null'); } catch (e) { return null; }
}

function maybeShowLoginHint(){
  const box = document.getElementById('loginHint');
  if (!box) return;
  const on = !!(accountMe && accountMe.userId);
  const state = loginHintState();
  const dismissedAt = state && typeof state.dismissedAt === 'number' ? state.dismissedAt : 0;
  const cooling = Date.now() - dismissedAt < LOGIN_HINT_COOLDOWN;
  box.classList.toggle('hidden', on || cooling);
}

function dismissLoginHint(){
  try {
    localStorage.setItem(LOGIN_HINT_KEY, JSON.stringify({ dismissedAt: Date.now() }));
  } catch (e) { /* 忽略 */ }
  const box = document.getElementById('loginHint');
  if (box) box.classList.add('hidden');
}

function openAccountPanel(){
  const modal = document.getElementById('profileModal');
  if (modal) modal.classList.remove('hidden');
  const user = document.getElementById('acUser');
  if (user) user.focus();
}

/* ---------------- 复诊提醒（仅本地，不申请后台推送） ---------------- */

function revisitReminder(){
  try { return JSON.parse(localStorage.getItem(REVISIT_KEY) || 'null'); } catch (e) { return null; }
}

function revisitIsDue(rem){
  return !!(rem && rem.date && rem.date <= dayKey(Date.now()));
}

function setRevisit(days){
  const rem = {
    date: revisitDate(days),
    days: Number(days) || 0,
    owner: (accountMe && accountMe.userId) || anonId(),
    notified: false,
    createdAt: Date.now()
  };
  try { localStorage.setItem(REVISIT_KEY, JSON.stringify(rem)); } catch (e) { /* 忽略 */ }
  renderRevisitState();
  return rem;
}

function renderRevisitState(){
  const state = document.getElementById('revisitState');
  if (state){
    const rem = revisitReminder();
    state.textContent = rem ? ('已设为 ' + rem.date + ' 复查') : '未设置';
  }
  const due = document.getElementById('revisitDue');
  if (due) due.classList.toggle('hidden', !revisitIsDue(revisitReminder()));
}

/* 页面打开时执行一次：到期弹一次通知；无权限降级为页面内提示 */
function checkRevisit(){
  const rem = revisitReminder();
  renderRevisitState();
  if (!rem || !revisitIsDue(rem) || rem.notified) return;

  const permission = (typeof Notification !== 'undefined' && Notification.permission)
    ? Notification.permission : 'denied';
  const channel = reminderChannel(permission);
  if (channel === 'system'){
    try {
      new Notification('复诊提醒', { body: '今天该复查了（' + (rem.date || '') + '）。如有加重请及时就医。' });
    } catch (e) { /* 某些浏览器限制构造通知，忽略 */ }
  } else {
    const due = document.getElementById('revisitDue');
    if (due){
      due.classList.remove('hidden');
      due.textContent = '今天该复查了（未开启系统通知，已在页面提示）';
    }
  }
  rem.notified = true;
  try { localStorage.setItem(REVISIT_KEY, JSON.stringify(rem)); } catch (e) { /* 忽略 */ }
}

/* =========================================================
   结果反馈：评分 + 标签 + 建议，POST 到 /api/feedback
   ========================================================= */
const FB_KEY = 'mingbian.feedback.v1';
let fbRating = 0;
const fbTags = new Set();

/* 匿名运营事件：仅症状数量 + 判红等级；失败静默，不影响分诊 */
let lastMetricKey = '';
function trackEvent(level){
  try {
    if (!level) return;
    const key = level + ':' + selected.size;
    if (key === lastMetricKey) return;
    lastMetricKey = key;
    const body = JSON.stringify({ symptomCount: selected.size, level: level });
    fetch(METRICS_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: body,
      keepalive: true
    }).catch(function () {});
  } catch (e) {}
}

/* 反馈上下文：记录这次分析对应的方向与症状，便于定位是哪条评估出了问题 */
function fbContext(){
  const list = (lastResults || []).slice(0, 3).map(r => ({
    id: r.id,
    name: r.name,
    score: Math.round(r.score * 100)
  }));
  return {
    top: list[0] || null,
    results: list,
    symptoms: [...selected].map(id => ({ id, label: SYMPTOMS[id] ? SYMPTOMS[id].label : id })),
    triage: lastTriage ? lastTriage.level : ''
  };
}

function fbSaveLocal(payload){
  try {
    const arr = JSON.parse(localStorage.getItem(FB_KEY) || '[]');
    arr.push(Object.assign({ t: Date.now() }, payload));
    localStorage.setItem(FB_KEY, JSON.stringify(arr.slice(-30)));
  } catch (e) {}
}

function fbSetStatus(text, cls){
  const el = document.getElementById('fbStatus');
  if (!el) return;
  el.textContent = text || '';
  el.className = 'fb-status' + (cls ? ' ' + cls : '');
}

/* 每次进入新的结果页都重置反馈表单，避免上一次提交把按钮锁死 */
function fbReset(){
  fbRating = 0;
  fbTags.clear();

  const stars = document.getElementById('fbStars');
  if (stars) stars.querySelectorAll('.fb-star').forEach(b => b.classList.remove('on'));

  const tagBox = document.getElementById('fbTags');
  if (tagBox) tagBox.querySelectorAll('.fb-tag').forEach(b => b.classList.remove('on'));

  const text = document.getElementById('fbText');
  if (text) text.value = '';

  const btn = document.getElementById('fbSubmit');
  if (btn){
    btn.disabled = false;
    btn.textContent = '提交反馈';
  }

  fbSetStatus('', '');
}

async function fbSubmit(){
  if (!fbRating){
    fbSetStatus('请先点一下星星打个分', 'warn');
    return;
  }
  const textEl = document.getElementById('fbText');
  const payload = {
    rating: fbRating,
    tags: Array.from(fbTags),
    text: (textEl && textEl.value || '').trim(),
    page: 'result',
    contentVersion: CONTENT_VERSION,
    context: fbContext()
  };

  /* 反馈归属：登录用户带 userId（后端与 session 校验），游客带本机匿名编号 */
  if (accountMe && accountMe.userId){
    payload.userId = accountMe.userId;
  } else {
    const a = anonId();
    if (a) payload.anonId = a;
  }

  fbSetStatus('提交中…', '');
  let ok = false;
  let serverId = '';
  try {
    const res = await fetch(FEEDBACK_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      credentials: 'include'
    });
    const data = await res.json().catch(() => ({}));
    ok = res.ok && data.ok;
    serverId = data.id || '';
    if (!ok) throw new Error(data.error || ('http ' + res.status));
  } catch (e) {
    ok = false;
  }

  if (ok){
    fbSaveLocal(Object.assign({}, payload, { status: 'open', serverId }));
    fbSetStatus('已收到，谢谢你的反馈', 'ok');
    const btn = document.getElementById('fbSubmit');
    if (btn){ btn.disabled = true; btn.textContent = '已提交'; }
    return;
  }

  /* 离线或后端未配置：保存到本机，并把内容复制到剪贴板方便转给开发者 */
  fbSaveLocal(payload);
  const line = '【明辨康途反馈】评分 ' + payload.rating + ' 星' +
    (payload.tags.length ? '，标签：' + payload.tags.join('、') : '') +
    (payload.text ? '，建议：' + payload.text : '');
  let copied = false;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText){
      await navigator.clipboard.writeText(line);
      copied = true;
    }
  } catch (e) {}
  fbSetStatus(copied
    ? '当前无法提交，内容已复制并保存在本机，可稍后重试，也可以直接粘贴发给开发者'
    : '当前无法提交，内容已保存在本机，可稍后重试（也可在「我的档案」里查看）', 'warn');
}

function initFeedback(){
  const stars = document.getElementById('fbStars');
  const tagsEl = document.getElementById('fbTags');
  const submit = document.getElementById('fbSubmit');
  if (!stars || !submit) return;

  stars.querySelectorAll('.fb-star').forEach(btn => {
    btn.addEventListener('click', () => {
      fbRating = Number(btn.dataset.v);
      stars.querySelectorAll('.fb-star').forEach(b => {
        b.classList.toggle('on', Number(b.dataset.v) <= fbRating);
      });
      fbSetStatus(fbRating + ' 星', '');
    });
  });

  if (tagsEl){
    tagsEl.querySelectorAll('.fb-tag').forEach(btn => {
      btn.addEventListener('click', () => {
        const t = btn.dataset.tag;
        if (fbTags.has(t)) fbTags.delete(t); else fbTags.add(t);
        btn.classList.toggle('on', fbTags.has(t));
      });
    });
  }

  submit.addEventListener('click', fbSubmit);
}

/* ---------------- 大字模式 ---------------- */
const LARGE_TEXT_KEY = 'mingbian.largeText';

function applyLargeText(on){
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('large-text', !!on);
}

function initLargeText(){
  let on = false;
  try { on = localStorage.getItem(LARGE_TEXT_KEY) === '1'; } catch (e) {}

  const toggle = document.getElementById('largeTextToggle');
  applyLargeText(on);
  if (!toggle) return;

  toggle.checked = on;
  toggle.addEventListener('change', () => {
    applyLargeText(toggle.checked);
    try { localStorage.setItem(LARGE_TEXT_KEY, toggle.checked ? '1' : '0'); } catch (e) {}
  });
}

function bindEvents(){
  document.getElementById('go').addEventListener('click', showTriage);
  document.getElementById('clear').addEventListener('click', clearAll);
  document.getElementById('back').addEventListener('click', () => {
    resetAnswers();
    document.getElementById('results').classList.add('hidden');
    document.getElementById('triage').classList.add('hidden');
    document.getElementById('intake').classList.remove('hidden');
    document.getElementById('notice').classList.remove('hidden');
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    renderCareBanner();
    window.scrollTo({top: 0, behavior: 'smooth'});
  });

  document.getElementById('triageBack').addEventListener('click', () => {
    resetAnswers();
    document.getElementById('triage').classList.add('hidden');
    document.getElementById('intake').classList.remove('hidden');
    document.getElementById('notice').classList.remove('hidden');
    window.scrollTo({top: 0, behavior: 'smooth'});
  });

  document.getElementById('toResults').addEventListener('click', showResults);

  /* 天气提示：保存城市后立即查询；点「看相关症状」勾选并滚到症状区 */
  const envSave = document.getElementById('envCitySave');
  if (envSave) envSave.addEventListener('click', saveEnvCity);

  const envList = document.getElementById('envTipList');
  if (envList){
    envList.addEventListener('click', e => {
      const btn = e.target && e.target.closest ? e.target.closest('.env-see') : null;
      if (!btn) return;
      selectSymptomForTip(btn.getAttribute('data-sym'));
    });
  }

  /* 已有城市时页面加载即请求，不阻塞主流程 */
  initWeatherTips();

  const restartBtn = document.getElementById('restart');
  if (restartBtn) restartBtn.addEventListener('click', restartAll);
  const clearInline = document.getElementById('clearInline');
  if (clearInline) clearInline.addEventListener('click', clearAll);

  document.getElementById('exportBtn').addEventListener('click', () => {
    window.print();
  });

  initFeedback();

  /* 匿名账号（可选）：绑定按钮并恢复登录态；失败不影响游客模式 */
  [
    ['acRegister', acRegister],
    ['acLogin', acLogin],
    ['acLogout', acLogout],
    ['acDelete', acDelete],
    ['acRecoverBtn', acRecover]
  ].forEach(pair => {
    const el = document.getElementById(pair[0]);
    if (el) el.addEventListener('click', pair[1]);
  });
  const acForgot = document.getElementById('acForgot');
  if (acForgot){
    acForgot.addEventListener('click', () => {
      const box = document.getElementById('acRecover');
      if (box) box.classList.toggle('hidden');
    });
  }
  initAccount();

  /* 登录引导与本地复诊提醒 */
  const hintGo = document.getElementById('loginHintGo');
  if (hintGo) hintGo.addEventListener('click', openAccountPanel);
  const hintLater = document.getElementById('loginHintLater');
  if (hintLater) hintLater.addEventListener('click', dismissLoginHint);
  document.querySelectorAll('[data-revisit]').forEach(btn => {
    btn.addEventListener('click', () => setRevisit(btn.getAttribute('data-revisit')));
  });
  const clearTl = document.getElementById('clearTimeline');
  if (clearTl) clearTl.addEventListener('click', clearMyTimeline);
  checkRevisit();

  /* 隐藏自检入口：连续点 logo 5 次进入 selftest.html（不影响普通点击） */
  const logoEl = document.querySelector('.logo');
  if (logoEl){
    let logoTaps = 0;
    let logoTimer = null;
    logoEl.addEventListener('click', () => {
      logoTaps += 1;
      clearTimeout(logoTimer);
      logoTimer = setTimeout(() => { logoTaps = 0; }, 1200);
      if (logoTaps >= 5){
        logoTaps = 0;
        location.href = 'selftest.html';
      }
    });
  }

  document.getElementById('skipTriage').addEventListener('click', () => {
    showResults();
  });

  const search = document.getElementById('search');
  search.addEventListener('input', () => {
    const q = search.value.trim().toLowerCase();
    const wrap = document.querySelector('.all-symptoms');
    if (wrap && q) wrap.open = true;
    document.querySelectorAll('.group').forEach(sec => {
      let any = false;
      sec.querySelectorAll('.chip').forEach(ch => {
        const show = symptomMatchesQuery(ch.dataset.id, q);
        ch.style.display = show ? '' : 'none';
        if (show) any = true;
      });
      sec.style.display = any ? '' : 'none';
    });
  });

  const nluInput = document.getElementById('nluInput');
  const nluBtn = document.getElementById('nluBtn');
  if (nluInput && nluBtn){
    let lastNluSource = 'local';

    /* 先试服务端 LLM 抽取（灰度）；失败/关闭/空则回退本地 parseSymptoms */
    async function nluParse(text){
      const local = parseSymptoms(text);
      if (!text || !text.trim()) return { parsed: local, source: 'local' };
      try {
        const res = await fetch((typeof window !== 'undefined' && window.__NLU_API__) || '/api/nlu', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: String(text).slice(0, 200) }),
          credentials: 'include',
          cache: 'no-store'
        });
        if (!res.ok) throw new Error('http');
        const data = await res.json();
        if (data && data.ok && data.source === 'llm' && Array.isArray(data.symptoms) && data.symptoms.length){
          const ids = data.symptoms.filter(id => SYMPTOMS[id]);
          if (ids.length){
            return {
              parsed: {
                ids: ids,
                negated: (Array.isArray(data.negated) ? data.negated : []).filter(id => SYMPTOMS[id]),
                words: ids.map(id => SYMPTOMS[id].label),
                coverage: 1,
                text: String(text)
              },
              source: 'llm'
            };
          }
        }
      } catch (e) { /* 回退本地 */ }
      return { parsed: local, source: 'local' };
    }

    const run = async scroll => {
      clearTimeout(nluTimer);
      const text = nluInput.value;
      const result = await nluParse(text);
      lastNluSource = result.source;
      if (DEBUG) console.log('[NLU] source=' + result.source + ' ids=' + result.parsed.ids.join(','));
      applyParsed(result.parsed, scroll);
    };

    /* 停笔 450ms 自动识别并勾选；点按钮或 Ctrl+Enter 立即识别 */
    nluInput.addEventListener('input', () => {
      clearTimeout(nluTimer);
      nluTimer = setTimeout(() => run(false), 450);
    });
    nluInput.addEventListener('keydown', e => {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)){
        e.preventDefault();
        run(true);
      }
    });
    nluBtn.addEventListener('click', () => run(true));
  }

  /* 皮肤拍照（可选，图片只在本机分析） */
  const skinPick = document.getElementById('skinPick');
  const skinFile = document.getElementById('skinFile');
  if (skinPick && skinFile){
    skinPick.addEventListener('click', () => {
      const consent = document.getElementById('skinConsent');
      if (!consent || !consent.checked){
        const box = document.getElementById('skinResult');
        if (box){
          box.classList.remove('hidden');
          box.innerHTML = '<p class="sp-note">请先勾选「照片仅用于本次自查，不构成诊断」再上传。</p>';
        }
        return;
      }
      skinFile.click();
    });
    skinFile.addEventListener('change', () => handleSkinFile(skinFile.files && skinFile.files[0]));
  }

  /* AI 识图设置：总开关默认关闭；测试连接走本站代理 */
  const skinAiEnabled = document.getElementById('skinAiEnabled');
  if (skinAiEnabled){
    skinAiEnabled.checked = !!skinAiSettings().enabled;
    skinAiEnabled.addEventListener('change', () => {
      saveSkinAiSettings({ enabled: skinAiEnabled.checked });
    });
  }
  const skinAiTest = document.getElementById('skinAiTest');
  if (skinAiTest){
    skinAiTest.addEventListener('click', async () => {
      skinAiMsg('测试中…');
      try {
        const res = await fetch('/api/skin/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ stage: 'analysis', image: 'data:image/jpeg;base64,AAAA', text: '连接测试' }),
          cache: 'no-store'
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.ok) skinAiMsg('连接成功', 'ok');
        else if (res.status === 503) skinAiMsg('服务端未开启 AI（SKIN_AI_ENABLED）', 'err');
        else skinAiMsg('连接失败：' + (data.error || res.status), 'err');
      } catch (e) {
        skinAiMsg('网络不可达', 'err');
      }
    });
  }
  const skinAiBox = document.getElementById('skinAiResult');
  if (skinAiBox){
    skinAiBox.addEventListener('click', (e) => {
      const btn = e.target && e.target.closest ? e.target.closest('[data-skin-act]') : null;
      if (!btn) return;
      const act = btn.getAttribute('data-skin-act');
      if (act === 'retake'){
        if (skinFile) skinFile.click();
      } else if (act === 'local'){
        skinAiBox.classList.add('hidden');
        const localBox = document.getElementById('skinResult');
        if (localBox) localBox.classList.remove('hidden');
      }
    });
  }

  const skinClear = document.getElementById('skinClear');
  if (skinClear){
    skinClear.addEventListener('click', () => {
      skinAnalysis = null;
      if (skinFile) skinFile.value = '';
      const preview = document.getElementById('skinPreview');
      if (preview){ preview.innerHTML = ''; preview.classList.add('hidden'); }
      const result = document.getElementById('skinResult');
      if (result){ result.innerHTML = ''; result.classList.add('hidden'); }
      const qBox = document.getElementById('skinQuestions');
      if (qBox){ qBox.innerHTML = ''; qBox.classList.add('hidden'); }
      const aiBox = document.getElementById('skinAiResult');
      if (aiBox){ aiBox.innerHTML = ''; aiBox.classList.add('hidden'); }
      skinAiState = null;
      skinClear.classList.add('hidden');
      renderSkinSummary();
    });
  }

  /* 年龄与长期用药 */
  const ageInput = document.getElementById('ageInput');
  const ageHint = document.getElementById('ageHint');
  if (ageInput){
    const applyAge = () => {
      const raw = ageInput.value.trim();
      const n = raw === '' ? null : Number(raw);
      patientAge = (n === null || isNaN(n) || n < 0 || n > 120) ? null : n;
      if (!ageHint) return;
      if (patientAge === null){
        ageHint.textContent = '填了才能检查儿童 / 老人用药禁忌';
      } else if (patientAge < 1){
        ageHint.textContent = '婴儿：发热需立即就医';
      } else if (patientAge < 14){
        ageHint.textContent = '儿童：已启用儿科用药禁忌检查';
      } else if (patientAge >= 65){
        ageHint.textContent = '老人：已启用多病共存用药冲突检查';
      } else {
        ageHint.textContent = '成人：按常规剂量提示';
      }
    };
    ageInput.addEventListener('input', applyAge);
    document.querySelectorAll('.age-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        ageInput.value = chip.getAttribute('data-age');
        applyAge();
      });
    });
    applyAge();
  }

  const chronicToggle = document.getElementById('chronicToggle');
  const chronicList = document.getElementById('chronicList');
  if (chronicToggle && chronicList){
    chronicList.innerHTML = CHRONIC_MEDS.map(m =>
      '<button type="button" class="chronic-chip" data-med="' + m.id + '">' + m.label + '</button>'
    ).join('');
    chronicToggle.addEventListener('click', () => {
      chronicList.classList.toggle('hidden');
      const mb = document.getElementById('medBox');
      if (mb) mb.classList.toggle('hidden', chronicList.classList.contains('hidden'));
    });
    chronicList.querySelectorAll('.chronic-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const id = chip.getAttribute('data-med');
        if (chronicMeds.has(id)) chronicMeds.delete(id); else chronicMeds.add(id);
        chip.classList.toggle('on', chronicMeds.has(id));
      });
    });

    /* 药名输入 → 归类到长期用药类别 */
    const medInput = document.getElementById('medInput');
    const medAdd = document.getElementById('medAdd');
    const medTags = document.getElementById('medTags');
    const medHint = document.getElementById('medHint');
    const medListEl = document.getElementById('medList');

    if (medListEl){
      medListEl.innerHTML = MED_DICT.map(m => '<option value="' + m.n + '"></option>').join('');
    }

    function renderMedTags(){
      if (!medTags) return;
      if (!chronicNames.length){ medTags.innerHTML = ''; return; }
      medTags.innerHTML = chronicNames.map((m, i) =>
        '<span class="med-tag"><b>' + esc(m.name) + '</b><span>' + esc(CAT_LABEL[m.cat] || '') + '</span>' +
        '<button type="button" data-i="' + i + '" aria-label="移除">×</button></span>'
      ).join('');
      medTags.querySelectorAll('button').forEach(btn => {
        btn.addEventListener('click', () => {
          const i = Number(btn.getAttribute('data-i'));
          const gone = chronicNames.splice(i, 1)[0];
          if (gone && !chronicNames.some(x => x.cat === gone.cat)){
            chronicMeds.delete(gone.cat);
            const chip = document.querySelector('.chronic-chip[data-med="' + gone.cat + '"]');
            if (chip) chip.classList.remove('on');
          }
          renderMedTags();
          if (medHint){ medHint.textContent = '已移除「' + gone.name + '」'; medHint.classList.remove('warn'); }
        });
      });
    }

    function addMedName(){
      const raw = (medInput && medInput.value || '').trim();
      if (!raw) return;
      const hit = matchMedName(raw);
      if (!hit){
        if (medHint){
          medHint.textContent = '未收录「' + raw + '」，可以换用通用名，或直接咨询药师。';
          medHint.classList.add('warn');
        }
        return;
      }
      chronicMeds.add(hit.cat);
      const chip = document.querySelector('.chronic-chip[data-med="' + hit.cat + '"]');
      if (chip) chip.classList.add('on');
      if (!chronicNames.some(x => x.name === hit.name)){
        chronicNames.push({ name: hit.name, cat: hit.cat });
      }
      renderMedTags();
      if (medHint){
        medHint.textContent = '已识别：' + hit.name + ' → ' + (CAT_LABEL[hit.cat] || hit.cat);
        medHint.classList.remove('warn');
      }
      if (medInput) medInput.value = '';
    }

    if (medAdd) medAdd.addEventListener('click', addMedName);
    if (medInput){
      medInput.addEventListener('keydown', e => {
        if (e.key === 'Enter'){ e.preventDefault(); addMedName(); }
      });
      medInput.addEventListener('change', () => { if (medInput.value.trim()) addMedName(); });
    }
  }

  initMedQuery();

  initMedAsk();

  /* 档案、提醒横幅与通知 */
  const profileBtn = document.getElementById('profileBtn');
  if (profileBtn) profileBtn.addEventListener('click', openProfile);

  const profileModal = document.getElementById('profileModal');
  if (profileModal){
    profileModal.addEventListener('click', e => {
      if (e.target === profileModal) profileModal.classList.add('hidden');
    });
  }

  const profileClose = document.getElementById('profileClose');
  if (profileClose){
    profileClose.addEventListener('click', () => {
      const modal = document.getElementById('profileModal');
      if (modal) modal.classList.add('hidden');
    });
  }

  const notifyBtn = document.getElementById('notifyBtn');
  if (notifyBtn) notifyBtn.addEventListener('click', enableNotify);

  const clearProfileBtn = document.getElementById('clearProfile');
  if (clearProfileBtn) clearProfileBtn.addEventListener('click', clearAllProfile);

  /* 时间轴：手动打卡 */
  const tlBtn = document.getElementById('tlManualBtn');
  if (tlBtn) tlBtn.addEventListener('click', () => {
    const box = document.getElementById('tlManual');
    if (box) box.classList.toggle('hidden');
  });

  const tlManual = document.getElementById('tlManual');
  if (tlManual) tlManual.addEventListener('click', e => {
    const target = e.target && e.target.closest ? e.target.closest('.tl-sev') : null;
    if (!target) return;
    setManualSeverity(Number(target.dataset.sev), [...selected]);
    renderTimeline();
    tlManual.classList.add('hidden');
  });

  const careBanner = document.getElementById('careBanner');
  if (careBanner){
    careBanner.addEventListener('click', e => {
      const target = e.target && e.target.closest ? e.target.closest('[data-care]') : null;
      if (target) handleCare(target.dataset.care);
    });
  }

  document.querySelectorAll('.preset').forEach(btn => {
    btn.addEventListener('click', () => {
      clearAll();
      (PRESETS[btn.dataset.preset] || []).forEach(id => {
        if (SYMPTOMS[id]) selected.add(id);
      });
      Object.entries(chipMap).forEach(([id, ch]) => {
        const on = selected.has(id);
        ch.classList.toggle('on', on);
        ch.setAttribute('aria-pressed', String(on));
      });
      updateCount();
      showTriage();
    });
  });
}

/* ---------------- 皮肤拍照：视图与交互 ---------------- */
let skinAnalysis = null;

function skinSection(title, items, cls){
  if (!items || !items.length) return '';
  return '<h5 class="' + (cls || '') + '">' + title + '</h5>' +
    '<ul>' + items.map(t => '<li class="' + (cls || '') + '">' + esc(t) + '</li>').join('') + '</ul>';
}

function renderSkinResult(){
  const box = document.getElementById('skinResult');
  if (!box || !skinAnalysis) return;
  const a = skinAnalysis.advice;
  box.classList.remove('hidden');
  box.innerHTML =
    '<span class="sp-badge">外观记录 · 不是诊断</span>' +
    '<div class="sp-urgent ' + a.urgency + '">' + esc(a.headline) + '</div>' +
    '<div><b>照片里能看到：</b>' + esc(skinAnalysis.description.join('、')) + '。</div>' +
    skinSection('今天可以这样做', a.steps) +
    skinSection('需要避免', a.avoid) +
    skinSection('什么情况必须就医', a.redFlags, 'warn') +
    skinSection('复查节点', a.followUp) +
    skinSection('就诊准备', a.prepare) +
    '<p class="sp-note">以上是外观记录与一般护理建议，不是诊断，也不替代医生面诊。图片没有上传，也没有保存。</p>';
}

/* 结果页 / 打印报告里的皮肤摘要（不含照片本身） */
function renderSkinSummary(){
  const box = document.getElementById('skinSummary');
  if (!box) return;
  if (!skinAnalysis){
    box.classList.add('hidden');
    box.innerHTML = '';
    return;
  }
  const a = skinAnalysis.advice;
  box.classList.remove('hidden');
  box.innerHTML =
    '<b>皮肤照片外观记录（非诊断）</b><br>' +
    '<span class="' + (a.urgency === 'home' ? '' : 'warn') + '">' + esc(a.headline) + '</span><br>' +
    esc(skinAnalysis.description.join('、')) + '。' +
    (a.redFlags.length ? '<br><span style="color:#a3271a">' + esc(a.redFlags.join('；')) + '</span>' : '');
}

function handleSkinFile(file){
  const box = document.getElementById('skinResult');
  if (!file) return;

  if (!/^image\//.test(file.type || '')){
    if (box){
      box.classList.remove('hidden');
      box.innerHTML = '<p class="sp-note">请选择图片文件。</p>';
    }
    return;
  }

  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    try {
      const max = 480;
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);
      const data = ctx.getImageData(0, 0, w, h).data;

      const features = analyzeSkinPixels(data, w, h);
      skinAnalysis = {
        features,
        description: describeSkinFeatures(features),
        advice: skinAdvice(selected, features)
      };

      const preview = document.getElementById('skinPreview');
      if (preview){
        preview.innerHTML = '<img alt="皮肤照片预览" src="' + canvas.toDataURL('image/jpeg', 0.8) + '">';
        preview.classList.remove('hidden');
      }
      const clearBtn = document.getElementById('skinClear');
      if (clearBtn) clearBtn.classList.remove('hidden');

      renderSkinResult();
      renderSkinSummary();

      const allowAi = document.getElementById('skinAllowAi');
      if (allowAi && allowAi.checked){
        const longSide = Math.max(img.width, img.height);
        const bright = features && typeof features.brightness === 'number' ? features.brightness * 255 : null;
        if (longSide < 640){
          skinAiMsg('照片太小，请靠近一点重拍', 'err');
        } else if (bright !== null && (bright < 40 || bright > 225)){
          skinAiMsg('太暗或太亮，请在自然光下重拍', 'err');
        } else {
          if (file.size > 8 * 1024 * 1024) skinAiMsg('照片较大，已压缩后再分析', '');
          runSkinAi('questions', canvas);
        }
      }
    } catch (e){
      if (box){
        box.classList.remove('hidden');
        box.innerHTML = '<p class="sp-note">这张图片读不出来，换一张试试，或直接描述症状。</p>';
      }
    } finally {
      URL.revokeObjectURL(url);
    }
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    if (box){
      box.classList.remove('hidden');
      box.innerHTML = '<p class="sp-note">图片加载失败，请换一张。</p>';
    }
  };
  img.src = url;
}

/* ---------------- 皮肤 AI 自查（可选，默认不上传） ---------------- */
const SKIN_AI_VERSION = 'skin-v1';
const SKIN_AI_DISCLAIMER = '以上为健康科普与就医参考，不构成诊断，具体以皮肤科医生面诊为准。';
const SKIN_AI_SETTINGS_KEY = 'mingbian.skin.ai.v1';
const SKIN_EMERGENCY_RE = /(胸痛|胸口痛|呼吸困难|喘不上气|意识不清|昏迷|晕倒)/;
let skinAiState = null;

function skinAiSettings(){
  const def = { enabled: false };
  try {
    const raw = JSON.parse(localStorage.getItem(SKIN_AI_SETTINGS_KEY) || 'null');
    return Object.assign({}, def, raw && typeof raw === 'object' ? raw : {});
  } catch (e) { return def; }
}

function saveSkinAiSettings(patch){
  const next = Object.assign({}, skinAiSettings(), patch || {});
  try { localStorage.setItem(SKIN_AI_SETTINGS_KEY, JSON.stringify(next)); } catch (e) { /* 忽略 */ }
  return next;
}

function skinAiMsg(text, cls){
  const el = document.getElementById('skinAiMsg');
  if (!el) return;
  el.textContent = text || '';
  el.className = 'ac-msg' + (cls ? ' ' + cls : '');
}

function skinImageData(canvas){
  const max = 1280;
  const scale = Math.min(1, max / Math.max(canvas.width, canvas.height));
  const w = Math.max(1, Math.round(canvas.width * scale));
  const h = Math.max(1, Math.round(canvas.height * scale));
  const c2 = document.createElement('canvas');
  c2.width = w;
  c2.height = h;
  c2.getContext('2d').drawImage(canvas, 0, 0, w, h);
  return c2.toDataURL('image/jpeg', 0.72);
}

async function skinAiRequest(stage, payload){
  const res = await fetch('/api/skin/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(Object.assign({ stage: stage, promptVersion: SKIN_AI_VERSION }, payload)),
    cache: 'no-store'
  });
  const data = await res.json().catch(function () { return {}; });
  if (!res.ok || !data.ok || !data.result) return null;
  return data.result;
}

async function runSkinAi(stage, canvas, extra){
  const box = document.getElementById('skinAiResult');
  const nlu = document.getElementById('nluInput');
  const text = (nlu && nlu.value || '').trim();

  /* 急救词前置：不发请求，直接提示就医 */
  if (SKIN_EMERGENCY_RE.test(text)){
    if (box){
      box.classList.remove('hidden');
      box.innerHTML = '<div class="ai-card ai-emergency"><p class="ai-title ai-red">请立即就医</p>' +
        '<p>你描述了需要紧急处理的情况（胸痛 / 呼吸困难 / 意识不清等）。请立即拨打 120 或前往急诊，不要等待 AI 分析。</p></div>';
    }
    return;
  }

  /* 默认关闭：未开启 AI 识图时绝不发请求 */
  if (!skinAiSettings().enabled){
    if (box){
      box.classList.remove('hidden');
      box.innerHTML = '<p class="ai-card">AI 识图未开启（可在「AI 识图设置」中开启）；以下为本机外观结论。</p>';
    }
    renderSkinResult();
    return;
  }

  if (box){
    box.classList.remove('hidden');
    box.innerHTML = '<p class="ai-card">AI 正在分析外观特征…</p>';
  }
  const payload = {
    image: skinImageData(canvas),
    text: text.slice(0, 300)
  };
  if (extra) Object.assign(payload, extra);

  let result = null;
  try { result = await skinAiRequest(stage, payload); } catch (e) { result = null; }
  if (!result){
    if (box) box.innerHTML = '<p class="ai-card ai-urgent">AI 分析暂不可用，以下为本机外观结论；如担心请直接就诊皮肤科。</p>';
    renderSkinResult();
    return;
  }
  skinAiState = { result: result, canvas: canvas };
  if (result.stage === 'questions' && result.questions && result.questions.length){
    renderSkinQuestions(result);
  } else {
    renderSkinAiResult(result);
  }
}

function renderSkinQuestions(result){
  const box = document.getElementById('skinQuestions');
  if (!box) return;
  box.classList.remove('hidden');
  const qs = result.questions || [];
  box.innerHTML = qs.map(function (q, qi) {
    return '<div class="sq-card" data-qid="' + esc(q.id) + '">' +
      '<p class="sq-q">' + (qi + 1) + '. ' + esc(q.question) + '</p>' +
      (q.why ? '<p class="sq-why">' + esc(q.why) + '</p>' : '') +
      '<div class="sq-opts">' + (q.options || []).map(function (o) {
        return '<button type="button" class="sq-opt" data-opt="' + esc(o) + '">' + esc(o) + '</button>';
      }).join('') + '</div>' +
      '<input class="sq-free" placeholder="也可以补充说明（可选）">' +
      '</div>';
  }).join('') + '<button type="button" class="btn primary" id="skinAnswerBtn">提交并查看分析</button>';

  box.querySelectorAll('.sq-opt').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const card = btn.closest('.sq-card');
      if (!card) return;
      card.querySelectorAll('.sq-opt').forEach(function (b) { b.classList.toggle('on', b === btn); });
    });
  });
  const submit = document.getElementById('skinAnswerBtn');
  if (submit) submit.addEventListener('click', submitSkinAnswers);
}

async function submitSkinAnswers(){
  const box = document.getElementById('skinQuestions');
  if (!box || !skinAiState) return;
  const answers = [];
  box.querySelectorAll('.sq-card').forEach(function (card) {
    const qid = card.getAttribute('data-qid');
    const picked = card.querySelector('.sq-opt.on');
    const free = card.querySelector('.sq-free');
    const val = (free && free.value.trim()) || (picked ? picked.getAttribute('data-opt') : '');
    if (val) answers.push({ id: qid, answer: val });
  });
  const canvas = skinAiState.canvas;
  const features = skinAiState.result.features;
  box.innerHTML = '';
  box.classList.add('hidden');
  await runSkinAi('analysis', canvas, { features: features, answers: answers });
}

function renderSkinAiResult(result){
  const box = document.getElementById('skinAiResult');
  if (!box) return;
  box.classList.remove('hidden');

  const q = result.image_quality || {};
  if (q.level === 'poor'){
    box.innerHTML = '<div class="ai-card ai-urgent"><p class="ai-title">照片质量不足</p>' +
      '<p>' + esc((q.retake_tips || []).join('；') || '请光线充足、距离 15–30cm、对焦清晰后重拍') + '</p></div>';
    return;
  }

  const parts = [];
  const urgency = result.urgency || {};
  const level = urgency.level || 'soon';
  const levelText = {
    emergency: '立即急诊 / 拨打 120',
    urgent: '24–48 小时内就诊',
    soon: '1 周内就诊',
    routine: '可预约皮肤科常规就诊'
  }[level] || '建议皮肤科就诊';

  /* 顺序固定：危险信号 → 就医指引 → 鉴别方向 → 免责 */
  if ((result.red_flags || []).length){
    parts.push('<div class="ai-card ai-emergency"><p class="ai-title ai-red">需要立刻就医的表现</p>' +
      '<ul class="ai-list">' + result.red_flags.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>');
  }

  parts.push('<div class="ai-card ai-' + esc(level) + '"><p class="ai-title">就医指引</p>' +
    '<p><b>' + esc(levelText) + '</b>' + (urgency.reason ? '：' + esc(urgency.reason) : '') + '</p>' +
    ((result.actions || []).length
      ? '<ul class="ai-list">' + result.actions.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'
      : '') +
    '</div>');

  const diffs = result.differential || [];
  if (diffs.length){
    parts.push('<div class="ai-card"><p class="ai-title">可能方向（按吻合度）</p><ul class="ai-list">' +
      diffs.map(function (d) {
        const fit = { high: '高', medium: '中', low: '低' }[d.fit] || '中';
        return '<li>' + esc(d.name) + '<span class="ai-pill">吻合度 ' + fit + '</span>' +
          ((d.support || []).length ? '<br>支持：' + esc(d.support.join('、')) : '') +
          ((d.against || []).length ? '<br>不支持：' + esc(d.against.join('、')) : '') +
          (d.must_rule_out ? '<br>最需要排除：是' : '') + '</li>';
      }).join('') + '</ul></div>');
  } else {
    parts.push('<div class="ai-card"><p>未从照片中得到足够信息，请补充描述或重拍皮损部位。</p></div>');
  }

  parts.push('<p class="sp-note">' + esc(result.disclaimer || SKIN_AI_DISCLAIMER) + '</p>');
  parts.push('<div class="sp-row"><button type="button" class="btn ghost" data-skin-act="retake">重新拍一张</button>' +
    '<button type="button" class="btn ghost" data-skin-act="local">改用本地分析</button></div>');
  box.innerHTML = parts.join('');
}

async function showResults(){
  if (!selected.size) return;

  let results = null;
  let flags = null;
  let mode = '本地分析';
  const triageCtx = { age: patientAge, durationDays: durationDaysFromAnswers() };

  /* 部署在华为云 FunctionGraph 上时，优先走云端分诊 API；失败自动回退本地 */
  if (CLOUD.enabled){
    const goBtn = document.getElementById('go');
    if (goBtn){
      goBtn.disabled = true;
      goBtn.textContent = '分析中…';
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 10000);
    try {
      const resp = await fetch(CLOUD.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ symptoms: [...selected] }),
        signal: ctrl.signal
      });
      if (resp.ok){
        const data = await resp.json();
        if (Array.isArray(data.results) && Array.isArray(data.flags)){
          results = data.results;
          /* 远端可能漏报危险信号：必须与本地并集，本地优先 */
          flags = mergeRedFlags(flagsFor(selected, triageCtx), data.flags);
          mode = '云端分析';
        }
      }
    } catch (e) {
      /* 超时或网络失败都回退本地计算，不向用户报错 */
      CLOUD.enabled = false;
    } finally {
      clearTimeout(timer);
      if (goBtn){
        goBtn.disabled = false;
        goBtn.textContent = '查看可能情况';
      }
    }
  }

  if (results === null){
    results = scoreConditions(selected, lastNegated, triageCtx);
    flags = flagsFor(selected, triageCtx);
  }

  const badge = document.getElementById('modeBadge');
  if (badge){
    badge.textContent = mode;
    badge.classList.toggle('cloud', mode === '云端分析');
  }

  /* 三色分诊 */
  const triage = computeTriage(results, flags);
  lastResults = results;
  lastTriage = triage;
  trackEvent(triage.level);

  /* 记到本机档案，用于就医提醒与康复关心（不会上传）；回到首页时再展示横幅 */
  const topResult = results[0];
  profile = recordVisit(
    [...selected],
    topResult ? topResult.id : '',
    topResult ? topResult.name : '',
    triage.level
  );

  /* 同步记一条当天严重度：登录用户写服务端，游客写本机 */
  if (accountMe && accountTimeline){
    const key = dayKey(Date.now());
    pushTimelineDays({ [key]: timelineEntryFor([...selected], triage.level, Date.now()) });
  } else {
    recordTimeline([...selected], triage.level);
  }

  const levelLabel = { red: '高风险 · 需急诊', yellow: '中风险 · 需就医', green: '低风险 · 可观察' };
  document.getElementById('urgent').innerHTML = renderUrgent(triage, flags);
  const analysisBox = document.getElementById('analysisFour');
  if (analysisBox) analysisBox.innerHTML = renderAnalysisFour(results, flags, triage);

  const meta = document.getElementById('printMeta');
  if (meta){
    meta.textContent = new Date().toLocaleString('zh-CN') + ' · 已选症状：' +
      [...selected].map(id => SYMPTOMS[id].label).join('、');
  }

  renderSafety(patientAge, chronicMeds, results);

  const fb = document.getElementById('feedback');
  if (fb){
    fbReset();
    fb.hidden = false;
  }

  /* 已选症状 */
  document.getElementById('selrow').innerHTML = [...selected]
    .map(id => '<span>' + SYMPTOMS[id].label + '</span>').join('');
  renderSkinSummary();

  /* 结果列表 */
  const list = document.getElementById('list');
  const hintHtml = '<p class="hint">按症状吻合程度排序。<b>“匹配度”只表示与你所选症状的吻合程度，不代表真实患病概率</b>，同一种表现可能对应多种情况，最终判断需要医生结合查体与检查。</p>';
  const degraded = results.length > 0 && results[0].degraded === true;
  const degradedHint = '<p class="hint"><b>' + DEGRADED_TITLE + '</b>：' + DEGRADED_HINT + '</p>';

  if (flags.length && results.length){
    /* 存在危险信号时，把“其他可能情况”收进折叠区，避免与急症提示冲突 */
    list.innerHTML =
      '<details class="morebox">' +
        '<summary>仍要查看其他可能情况（仅供参考）</summary>' +
        '<div class="morebody">' +
          '<p class="hint">排在前面不代表更可能，<b>更不能用来排除心梗、卒中、肺栓塞等急症</b>。请不要因为这里的排名而推迟就医。</p>' +
          results.map((c, i) => renderCondition(c, i, false)).join('') +
        '</div>' +
      '</details>';
  } else if (!results.length){
    if (flags.length){
      /* 急诊横幅已经说明一切，不再重复一张空状态卡 */
      list.innerHTML = '';
    } else {
      list.innerHTML =
        '<div class="empty card fade">' +
          '<div class="big">没有匹配到足够接近的情况</div>' +
          '<p>你选择的症状组合比较复杂或不够典型。建议补充更多症状后重试，或直接到医院让医生面诊。</p>' +
        '</div>';
    }
  } else {
    list.innerHTML = (degraded ? degradedHint + hintHtml : hintHtml) + results.map((c, i) => renderCondition(c, i)).join('');
  }

  document.getElementById('intake').classList.add('hidden');
  document.getElementById('notice').classList.add('hidden');
  document.getElementById('triage').classList.add('hidden');
  document.getElementById('results').classList.remove('hidden');

  let shareable = false;
  try {
    history.replaceState(null, '', '#s=' + encodeURIComponent([...selected].join(',')));
    shareable = true;
  } catch (e) { /* file:// 等环境可能不允许，忽略 */ }
  document.getElementById('shareHint').classList.toggle('hidden', !shareable);

  if (DEBUG && typeof console !== 'undefined' && console.table){
    const dbgCtx = { age: patientAge, durationDays: durationDaysFromAnswers() };
    console.table(results.map(r => {
      const d = debugInfoFor(r, selected, lastNegated, dbgCtx);
      return {
        方向: r.name,
        score: Number((typeof r.score === 'number' ? r.score : 0).toFixed(3)),
        matched: d.matched,
        core: d.core,
        negPenalty: Number(d.negPenalty.toFixed(3)),
        证据门槛: d.evidence ? '通过' : '未通过'
      };
    }));
  }


  /* 首次/未冷却时展示登录引导（软门槛，不阻断） */
  maybeShowLoginHint();

  window.scrollTo({top: 0, behavior: 'smooth'});
}

/* 可解释性：来源：仅展示层，不改 scoreConditions 的分数/排序 */
const DEBUG = typeof location !== 'undefined' && /[?&]debug=1/.test(String(location.search || ''));

/* 生成「为什么推荐」一行；无信息时返回空字符串，不占位 */
function explainFor(c, selectedSet, negatedSet, ctx){
  const sel = selectedSet instanceof Set ? selectedSet : new Set(selectedSet || []);
  const neg = negatedSet instanceof Set ? negatedSet : new Set(negatedSet || []);
  const cond = CONDITIONS.find(x => x.id === c.id) || c;
  const weights = cond.symptoms || {};
  const parts = [];

  const matched = (Array.isArray(c.matched) ? c.matched : []).slice()
    .sort((a, b) => (weights[b] || 0) - (weights[a] || 0))
    .slice(0, 2)
    .map(id => (SYMPTOMS[id] ? SYMPTOMS[id].label : String(id)));
  if (matched.length) parts.push('因为你提到：' + matched.join('、'));

  const negHit = (Array.isArray(c.keyNegatives) ? c.keyNegatives : [])
    .filter(id => neg.has(id))
    .map(id => (SYMPTOMS[id] ? SYMPTOMS[id].label : String(id)));
  if (negHit.length) parts.push('你也说没有：' + negHit.join('、') + '（已降低该方向权重）');

  if (Array.isArray(c.typicalDays) && ctx && typeof ctx.durationDays === 'number'){
    const lo = c.typicalDays[0], hi = c.typicalDays[1];
    if (ctx.durationDays >= lo && ctx.durationDays <= hi){
      parts.push('病程 ' + ctx.durationDays + ' 天，符合该病常见范围');
    }
  }

  return parts.length ? parts.join('；') : '';
}

/* 调试信息：复算展示用指标，不参与排序 */
function debugInfoFor(c, selectedSet, negatedSet, ctx){
  const sel = selectedSet instanceof Set ? selectedSet : new Set(selectedSet || []);
  const neg = negatedSet instanceof Set ? negatedSet : new Set(negatedSet || []);
  const cond = CONDITIONS.find(x => x.id === c.id) || c;
  const useIdf = RANK_FLAGS.v2 === true;
  const idf = useIdf ? symptomIdf() : null;
  let total = 0, hit = 0, negWeight = 0;
  Object.entries(cond.symptoms || {}).forEach(([sid, w]) => {
    const wEff = useIdf ? w * (idf[sid] || 1) : w;
    total += wEff;
    if (sel.has(sid)) hit += wEff;
    else if (neg.has(sid)) negWeight += wEff;
  });
  const penalty = (total > 0 && negWeight > 0)
    ? Math.min(0.4, (negWeight / total) * 1.5) : 0;
  const core = cond.core || [];
  const coreHitCount = core.filter(s => sel.has(s)).length;
  const coreAll = core.length > 0 && coreHitCount === core.length;
  const ratioOk = total > 0 && (hit / total) >= 0.34;
  const evidenceOk = sel.size === 1 || coreAll || coreHitCount > 0 ||
    ((c.matched || []).length !== 1 && ratioOk);
  return {
    score: c.score,
    matched: (c.matched || []).length,
    core: coreHitCount,
    negPenalty: penalty,
    evidence: evidenceOk
  };
}



function renderCondition(c, i, openFirst){
  const pct = Math.round(c.score * 100);
  const [grade, gradeCls] = gradeOf(c.score);
  const matched = (Array.isArray(c.matched) ? c.matched : []).map(id => {
    const label = SYMPTOMS[id] && SYMPTOMS[id].label ? SYMPTOMS[id].label : String(id);
    return '<span class="m">' + esc(label) + '</span>';
  }).join('');

  const care = (Array.isArray(c.care) ? c.care : []).map(t => '<li>' + esc(t) + '</li>').join('');
  const meds = (Array.isArray(c.meds) ? c.meds : []).map(m =>
    '<li><b>' + esc(m && m.n) + '</b><span>' + esc(m && m.note) + '</span></li>'
  ).join('');
  const isOpen = openFirst !== false && i === 0;
  const ctx = {
    age: typeof patientAge === 'number' ? patientAge : null,
    durationDays: durationDaysFromAnswers()
  };
  const reason = explainFor(c, selected, lastNegated, ctx);
  const dbg = DEBUG ? (() => {
    const d = debugInfoFor(c, selected, lastNegated, ctx);
    return '<pre class="dbg">score ' + (typeof d.score === 'number' ? d.score.toFixed(3) : '—') +
      ' · matched ' + d.matched + ' · core ' + d.core +
      ' · negPenalty ' + d.negPenalty.toFixed(3) +
      ' · 证据门槛 ' + (d.evidence ? '通过' : '未通过') + '</pre>';
  })() : '';
  const refs = (Array.isArray(c.refs) && c.refs.length) ? c.refs.filter(r => r && r.title) : (CONDITION_REFS[c.id] || []);
  const refsLine = refs.length
    ? '<p class="refs">依据：' + refs.map(r =>
        '<a href="' + esc(r.url || '') + '" target="_blank" rel="noopener">' + esc(r.title) + '</a>（' +
        esc(r.org || '') + (r.year ? '，' + r.year : '') +
        (r.scope === 'children' ? '，适用儿童' : (r.scope === 'specific' ? '，特定亚型' : '')) + '）'
      ).join('；') + '</p>'
    : '';

  return '' +
  '<details class="cond fade"' + (isOpen ? ' open' : '') + ' style="animation-delay:' + (i * 45) + 'ms">' +
    '<summary>' +
      '<span class="rank">' + (i + 1) + '</span>' +
      '<div>' +
        '<div class="cname">' + esc(c.name || '') + '</div>' +
        '<div class="ctags">' +
          '<span>' + esc(c.dept || '') + '</span>' +
          '<span class="' + gradeCls + '">' + grade + '</span>' +
          (c.tag ? '<span>' + esc(c.tag) + '</span>' : '') +
        '</div>' +
      '</div>' +
      '<div class="matchbox">' +
        '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
        '<b>' + pct + '%</b>' +
      '</div>' +
      '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>' +
    '</summary>' +
    '<div class="cbody">' +
      (reason ? '<p class="why">' + esc(reason) + '</p>' : '') +
      dbg +
      '<p class="sum">' + esc(c.summary || '') + '</p>' +
      '<p class="meta-src">来源：' + esc(c.source || '未标注') +
        ' · 审核：' + esc(c.reviewer || '待审核') +
        ' · 更新：' + esc(c.updated || '未标注') + '</p>' +
      refsLine +
      '<div class="mrow"><span class="k">你提到的症状：</span>' + matched + '</div>' +
      '<div class="cols">' +
        '<div class="block"><h4>自我照护</h4><ul>' + care + '</ul></div>' +
        '<div class="block"><h4>常用药物（通用名）</h4><ul class="meds">' + meds + '</ul></div>' +
      '</div>' +
      '<div class="warn"><b>何时就医</b>' + esc(c.see || '') + '</div>' +
    '</div>' +
  '</details>';
}

/* =========================================================
   天气健康提示（可选）：城市名 → Open-Meteo 天气/空气质量
   不请求定位；任一请求失败静默隐藏，不阻塞分诊
   ========================================================= */
const ENV_CITY_KEY = 'mingbian.envCity.v1';
const ENV_CACHE_KEY = 'mingbian.weatherCache.v1';
const ENV_CACHE_MS = 60 * 60 * 1000;

/* 纯函数：按天气/空气/月份生成提示卡（与是否选症状无关），最多 3 张。
   每张卡带 1–2 个相关症状按钮，点击后由 selectSymptomForTip 勾选。 */
function weatherTipsFor(input){
  const src = input || {};
  const tempC = typeof src.tempC === 'number' && !isNaN(src.tempC) ? src.tempC : null;
  const pm25 = typeof src.pm25 === 'number' && !isNaN(src.pm25) ? src.pm25 : null;
  const humidity = typeof src.humidity === 'number' && !isNaN(src.humidity) ? src.humidity : null;
  const month = typeof src.month === 'number' ? src.month : new Date().getMonth() + 1;
  const tips = [];

  if (tempC !== null && tempC >= 35){
    tips.push({
      id: 'heat',
      title: '高温 · 注意中暑与脱水',
      data: Math.round(tempC) + '℃',
      text: '气温偏高，注意补水、减少正午户外活动；出现头晕、恶心、少尿等情况需要留意。',
      symptoms: ['heat_exposure', 'dehydration']
    });
  }

  if (tempC !== null && tempC <= 5){
    tips.push({
      id: 'cold',
      title: '寒冷 · 呼吸道与心脑血管风险',
      data: Math.round(tempC) + '℃',
      text: '气温较低，注意保暖；冷空气可能加重咳嗽、胸闷，心脑血管人群需要留意。',
      symptoms: ['dry_cough', 'chest_tight']
    });
  }

  if (pm25 !== null && pm25 >= 75){
    tips.push({
      id: 'air',
      title: '空气质量 · 呼吸道症状可能加重',
      data: 'PM2.5 ' + Math.round(pm25),
      text: '空气质量较差，咳嗽、喘息等呼吸道症状可能加重，外出建议戴口罩并减少户外活动。',
      symptoms: ['dry_cough', 'wheeze']
    });
  }

  if (month >= 11 || month <= 3){
    tips.push({
      id: 'flu',
      title: '流感高发季',
      data: (month >= 11 ? month : month + 12) + ' 月',
      text: '当前为流感高发季，注意休息与手卫生；发热、咽痛、肌肉酸痛时建议尽早就医。',
      symptoms: ['fever', 'sore_throat']
    });
  }

  if (humidity !== null && tempC !== null && humidity >= 85 && tempC >= 28){
    tips.push({
      id: 'muggy',
      title: '闷热 · 皮肤不适',
      data: '湿度 ' + Math.round(humidity) + '% · ' + Math.round(tempC) + '℃',
      text: '闷热潮湿，皮肤容易出汗不透气，注意清洁与通风；皮疹、瘙痒加重时需要留意。',
      symptoms: ['itch', 'rash']
    });
  }

  return tips.slice(0, 3);
}

function envCityName(){
  try { return localStorage.getItem(ENV_CITY_KEY) || ''; } catch (e) { return ''; }
}

/* 同一城市 1 小时内不重复请求 */
function readWeatherCache(city){
  try {
    const raw = JSON.parse(localStorage.getItem(ENV_CACHE_KEY) || 'null');
    if (raw && raw.city === city && typeof raw.t === 'number' && Date.now() - raw.t < ENV_CACHE_MS){
      return raw.data || null;
    }
  } catch (e) { /* 缓存损坏时忽略 */ }
  return null;
}

function writeWeatherCache(city, data){
  try {
    localStorage.setItem(ENV_CACHE_KEY, JSON.stringify({ city, t: Date.now(), data }));
  } catch (e) { /* 隐私模式等场景忽略 */ }
}

async function fetchEnvJson(url){
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 6000);
  try {
    const resp = await fetch(url, { signal: ctrl.signal, cache: 'no-store' });
    if (!resp.ok) throw new Error('http ' + resp.status);
    return await resp.json();
  } finally {
    clearTimeout(timer);
  }
}

/* 把提示卡渲染到首页区块；无提示或失败时整块隐藏 */
function renderWeatherTips(tips){
  const box = document.getElementById('envTips');
  const list = document.getElementById('envTipList');
  const meta = document.getElementById('envMeta');
  if (!box || !list) return;

  if (!tips.length){
    list.innerHTML = '';
    if (meta){ meta.textContent = ''; meta.classList.add('hidden'); }
    box.hidden = true;
    return;
  }

  if (meta){
    meta.textContent = '数据来自 Open-Meteo，仅供参考';
    meta.classList.remove('hidden');
  }
  list.innerHTML = tips.map(t =>
    '<div class="env-tip">' +
      '<div class="env-tip-head"><b>' + esc(t.title) + '</b>' +
        '<span class="env-data">' + esc(t.data) + '</span></div>' +
      '<p>' + esc(t.text) + '</p>' +
      '<div class="env-links">' + (t.symptoms || []).map(id =>
        '<button type="button" class="env-see" data-sym="' + esc(id) + '">看相关症状：' +
          esc(SYMPTOMS[id] ? SYMPTOMS[id].label : id) + '</button>'
      ).join('') + '</div>' +
    '</div>'
  ).join('');
  box.hidden = false;
}

/* 点击「看相关症状」：勾选对应症状并滚到症状区，不自动出结果 */
function selectSymptomForTip(id){
  if (!SYMPTOMS[id]) return false;
  if (!selected.has(id)) toggle(id);
  if (typeof setPager === 'function') setPager(0, false);
  const box = document.getElementById('allSymptomsBox');
  if (box){
    box.open = true;
    if (box.scrollIntoView) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  highlightChips([id]);
  return true;
}

async function fetchWeatherData(city, force){
  if (!force){
    const cached = readWeatherCache(city);
    if (cached) return cached;
  }
  const geo = await fetchEnvJson('https://geocoding-api.open-meteo.com/v1/search?name=' +
    encodeURIComponent(city) + '&count=1&language=zh');
  const hit = geo && Array.isArray(geo.results) ? geo.results[0] : null;
  if (!hit) throw new Error('city not found');

  const lat = hit.latitude, lon = hit.longitude;
  const [weather, air] = await Promise.all([
    fetchEnvJson('https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon +
      '&current=temperature_2m,relative_humidity_2m'),
    fetchEnvJson('https://air-quality-api.open-meteo.com/v1/air-quality?latitude=' + lat + '&longitude=' + lon +
      '&current=pm2_5')
  ]);

  const data = {
    tempC: weather && weather.current ? weather.current.temperature_2m : null,
    humidity: weather && weather.current ? weather.current.relative_humidity_2m : null,
    pm25: air && air.current ? air.current.pm2_5 : null,
    month: new Date().getMonth() + 1
  };
  writeWeatherCache(city, data);
  return data;
}

/* 页面加载时调用：有城市才请求（优先 1 小时缓存），失败静默隐藏整块 */
async function initWeatherTips(){
  const box = document.getElementById('envTips');
  if (!box) return;
  const input = document.getElementById('envCityInput');
  const city = envCityName();
  if (input && !input.value) input.value = city;
  if (!city) return;

  try {
    const data = await fetchWeatherData(city, false);
    renderWeatherTips(weatherTipsFor(data));
  } catch (e) {
    box.hidden = true;
  }
}

/* 保存城市后立即请求（跳过缓存） */
async function saveEnvCity(){
  const input = document.getElementById('envCityInput');
  const city = input ? input.value.trim() : '';
  try {
    if (city) localStorage.setItem(ENV_CITY_KEY, city);
    else localStorage.removeItem(ENV_CITY_KEY);
    localStorage.removeItem(ENV_CACHE_KEY);
  } catch (e) { /* 隐私模式等场景忽略 */ }

  const box = document.getElementById('envTips');
  if (!city){
    if (box) box.hidden = true;
    return;
  }
  if (box) box.hidden = false;

  try {
    const data = await fetchWeatherData(city, true);
    renderWeatherTips(weatherTipsFor(data));
  } catch (e) {
    if (box) box.hidden = true;
  }
}

/* 急症横幅：所有来自远端/计算结果的字符串统一转义 */
/* 四段式「分析过程」：仅展示层，数据全部来自现有计算结果 */
const FOUR_LEVEL = { red: '高风险', yellow: '中风险', green: '低风险' };

function answerLabel(qid){
  const q = QUESTIONS.find(x => x.id === qid);
  if (!q) return '未填写';
  const idx = answers[qid];
  return (idx !== undefined && q.options[idx]) ? q.options[idx].label : '未填写';
}

function renderAnalysisFour(results, flags, triage){
  const list = Array.isArray(results) ? results : [];
  const flagList = Array.isArray(flags) ? flags : [];
  const level = (triage && triage.level) || 'green';

  const seen = new Set();
  list.forEach(r => (r.matched || []).forEach(id => seen.add(id)));
  const names = Array.from(seen).slice(0, 5).map(id => (SYMPTOMS[id] ? SYMPTOMS[id].label : id));
  const sectionA = '<section class="af-sec af-hear">' +
    '<h4>① 我听到的</h4>' +
    '<p>症状：' + esc(names.join('、') || '未记录') + '</p>' +
    '<p>病程：' + esc(answerLabel('duration')) +
      ' ｜ 体温：' + esc(answerLabel('fever')) +
      ' ｜ 状态：' + esc(answerLabel('activity')) + '</p>' +
    '</section>';

  const top3 = list.slice(0, 3).map(r =>
    '<li>' + esc(r.name || '') + ' · 吻合度 ' + Math.round((r.score || 0) * 100) + '%</li>'
  ).join('');
  const dirTitle = (list[0] && list[0].degraded === true) ? '② ' + DEGRADED_TITLE : '② 可能方向';
  const sectionB = '<section class="af-sec af-dir">' +
    '<h4>' + dirTitle + '</h4>' +
    '<ul>' + (top3 || '<li>暂无匹配方向</li>') + '</ul>' +
    '</section>';

  const firstReason = (triage && Array.isArray(triage.reasons) && triage.reasons.length)
    ? triage.reasons[0]
    : ((triage && triage.title) || '');
  const sectionC = flagList.length
    ? '<section class="af-sec af-risk red">' +
        '<h4>③ 风险判断</h4>' +
        '<p class="af-red">已命中：' + esc(flagList.map(f => f.title).join('；')) + '</p>' +
      '</section>'
    : '<section class="af-sec af-risk ' + esc(level) + '">' +
        '<h4>③ 风险判断</h4>' +
        '<p>' + esc(FOUR_LEVEL[level] || '需留意') + ' · ' + esc(firstReason) + '</p>' +
      '</section>';

  const sectionD = '<section class="af-sec af-advice">' +
    '<h4>④ 建议</h4>' +
    '<p>' + esc((triage && triage.advice) || '') + '</p>' +
    '</section>';

  /* 命中危险信号：③ 置顶，①② 折叠 */
  if (flagList.length){
    return '<div class="analysis-four alert">' + sectionC +
      '<details class="af-fold"><summary>① 我听到的 / ② 可能方向</summary>' + sectionA + sectionB + '</details>' +
      sectionD + '</div>';
  }
  return '<div class="analysis-four">' + sectionA + sectionB + sectionC + sectionD + '</div>';
}

function renderUrgent(triage, flags){
  const levelLabel = { red: '高风险 · 需急诊', yellow: '中风险 · 需就医', green: '低风险 · 可观察' };
  const reasons = Array.isArray(triage.reasons) ? triage.reasons : [];
  const flagList = Array.isArray(flags) ? flags : [];

  return '<div class="triage ' + esc(triage.level) + ' fade">' +
    '<span class="lv">' + esc(levelLabel[triage.level] || '分诊结果') + '</span>' +
    '<h3>' + esc(triage.title || '') + '</h3>' +
    '<p>' + esc(triage.advice || '') + '</p>' +
    (reasons.length
      ? '<div class="reasons">' + reasons.map(r => '<span>' + esc(r) + '</span>').join('') + '</div>'
      : '') +
    (triage.level === 'red' && flagList.length
      ? '<ul>' + flagList.map(f => '<li><b>' + esc(f.title) + '</b>：' + esc(f.msg) + '</li>').join('') + '</ul>' +
        '<a class="call" href="tel:120">📞 立即拨打 120</a>'
      : '') +
  '</div>';
}

if (typeof document !== 'undefined'){
  document.addEventListener('DOMContentLoaded', init);
}
if (typeof module !== 'undefined' && module.exports){
  module.exports = { SYMPTOMS, SYMPTOM_IDS, GROUPS, CONDITIONS, RED_FLAGS, PRESETS, BODY_PARTS, SYMPTOM_ALIASES, normalizeText, parseSymptoms, flagsFor, mergeRedFlags, scoreConditions, gradeOf, SKIN_SYMPTOMS, analyzeSkinPixels, describeSkinFeatures, skinAdvice, PROFILE_RULES, emptyProfile, summarizeProfile, recordVisit, TIMELINE_KEY, TIMELINE_DAYS, dayKey, timelinePoints, timelineSeries, estimateSeverity, recordTimeline, setManualSeverity, analyzeTimeline, weatherTipsFor, selectSymptomForTip, explainFor, debugInfoFor, timelineEntryFor, mergeTimelineDays, renderAnalysisFour, nextQuestions, activeQuestions, revisitDate, reminderDue, reminderChannel, revisitIsDue, REVISIT_KEY, LOGIN_HINT_KEY, ENV_CITY_KEY, ENV_CACHE_KEY, ENV_CACHE_MS, DEGRADED_TITLE, DEGRADED_HINT, MED_CATS, FOOD_INTERACTIONS, medQueryCheck, medQueryHtml, medAskRequest, medAskHtml, MED_ASK_SYSTEM };
}
/* =========================================================
   对话式自查（Agent v1）
   模型只做「听懂 + 追问」，判红/定级/排序全部复用现有函数
   ========================================================= */
/* AGENT-CORE-START */
function agentEmergencyHit(text){
  return /(胸痛|胸口疼|呼吸困难|喘不上气|意识不清|昏迷|抽搐|肢体无力|偏瘫|大出血|说不出话)/.test(String(text || ''));
}

function agentParseReply(content){
  var s = String(content || '').trim();
  if (!s) return null;
  s = s.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  var a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  var obj = null;
  try { obj = JSON.parse(s.slice(a, b + 1)); } catch (e) { return null; }
  if (!obj || typeof obj !== 'object') return null;
  var symptoms = Array.isArray(obj.symptoms) ? obj.symptoms.filter(function (x) { return typeof x === 'string'; }) : [];
  var question = typeof obj.question === 'string' ? obj.question.trim().slice(0, 80) : '';
  /* v2：只多认一个 ask；diagnosis / urgency / differential 等字段一律忽略 */
  var ask = null;
  if (obj.ask && typeof obj.ask === 'object' && !Array.isArray(obj.ask)) {
    var slot = typeof obj.ask.slot === 'string' ? obj.ask.slot.trim() : '';
    var aq = typeof obj.ask.question === 'string' ? obj.ask.question.trim().slice(0, 60) : '';
    if (slot || aq) ask = { slot: slot, question: aq };
  }
  if (!question && ask && ask.question) question = ask.question.slice(0, 80);
  return { symptoms: symptoms, question: question, ask: ask };
}

function agentPickIds(ids, dict){
  var out = [];
  (ids || []).forEach(function (id) {
    if (dict && Object.prototype.hasOwnProperty.call(dict, id) && out.indexOf(id) < 0) out.push(id);
  });
  return out.slice(0, 3);
}

/* v2 槽位：只允许这四个，缺一个才算缺 */
var AGENT_SLOTS = ['durationDays', 'fever', 'location', 'severity'];
var AGENT_SLOT_LABEL = { durationDays: '病程', fever: '体温', location: '部位', severity: '程度' };
var AGENT_ASK_LIMIT = 2;

function agentPickAsk(ask){
  if (!ask || typeof ask !== 'object') return null;
  var slot = typeof ask.slot === 'string' ? ask.slot.trim() : '';
  if (AGENT_SLOTS.indexOf(slot) < 0) return null;
  var q = typeof ask.question === 'string' ? ask.question.trim().slice(0, 60) : '';
  return { slot: slot, question: q };
}

function agentMissingSlots(slots){
  var s = slots || {};
  var out = [];
  AGENT_SLOTS.forEach(function (k) {
    var v = s[k];
    if (v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length)) out.push(k);
  });
  return out;
}

function agentSafeQuestion(text, names){
  var s = String(text || '').trim();
  var list = Array.isArray(names) ? names : [];
  for (var i = 0; i < list.length; i++) {
    var n = String(list[i] || '').trim();
    if (n && s.indexOf(n) >= 0) return '还有别的不舒服吗？';
  }
  return s;
}

function agentSlotQuestion(slot, names){
  var base = {
    durationDays: '这种情况多久了？',
    fever: '有没有发烧？大概多少度？',
    location: '主要不舒服的位置在哪里？',
    severity: '现在严重程度如何？能正常活动吗？'
  }[slot] || '还有别的不舒服吗？';
  return agentSafeQuestion(base, names);
}

function agentSlotOptions(slot){
  var map = {
    durationDays: ['今天/昨天', '3 天内', '1 周左右', '1 个月以上'],
    fever: ['没有发烧', '低烧（38 以下）', '38–39 度', '39 度以上'],
    location: ['头面部', '胸口', '肚子', '四肢/关节'],
    severity: ['很轻，能正常活动', '中等，有点影响', '严重，影响活动', '非常严重，动不了']
  };
  return (map[slot] || []).slice(0, 4);
}

function agentFillSlots(slots, text, slot){
  var s = slots || {};
  var t = String(text || '');
  var out = {
    durationDays: s.durationDays,
    fever: s.fever,
    location: s.location,
    severity: s.severity
  };
  var CN = { '一': 1, '两': 2, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '十': 10 };
  var m = t.match(/(\d+|[一二两三四五六七十])\s*个?\s*(天|日|周|星期|月)/);
  if (m) {
    var n = /\d/.test(m[1]) ? Number(m[1]) : (CN[m[1]] || 0);
    var unit = m[2];
    if (unit === '周' || unit === '星期') n *= 7;
    if (unit === '月') n *= 30;
    if (n > 0) out.durationDays = n;
  } else if (/今天|昨天|刚刚|刚才/.test(t)) out.durationDays = 1;
  else if (/一周|一个礼拜|7\s*天/.test(t)) out.durationDays = 7;
  else if (/一个月|30\s*天/.test(t)) out.durationDays = 30;

  if (/没有?发烧|不发热|没发热|体温正常/.test(t)) out.fever = 'none';
  else if (/39|40|高烧|高热/.test(t)) out.fever = 'high';
  else if (/38|低烧|低热/.test(t)) out.fever = 'mid';
  else if (/发烧|发热/.test(t)) out.fever = 'yes';

  var loc = (t.match(/(头|咽|嗓子|胸|腹|肚子|胃|腰|背|关节|皮肤|耳|眼|牙)/) || [])[1];
  if (loc) out.location = loc;

  if (/很轻|轻微|一点点|不严重/.test(t)) out.severity = 'mild';
  else if (/非常严重|动不了|受不了|剧烈/.test(t)) out.severity = 'severe';
  else if (/中等|一般|有点影响|影响工作/.test(t)) out.severity = 'moderate';

  return out;
}

/* v3：把已采集的体温槽位转成分诊症状；其他槽位不产生症状 */
function agentSlotsToSymptoms(slots){
  var s = slots || {};
  if (s.fever === 'high') return ['high_fever'];
  if (s.fever === 'yes' || s.fever === 'mid') return ['fever'];
  return [];
}

/* v3.1：评分用的合并集合 = 显式症状 ∪ 体温派生；同一体温维度只保留最终值（高热覆盖发热） */
function agentEffectiveIds(explicitIds, slotIds){
  var out = new Set();
  (explicitIds || []).forEach(function (id) { out.add(id); });
  (slotIds || []).forEach(function (id) { out.add(id); });
  if (out.has('high_fever')) out.delete('fever');
  return Array.from(out);
}

function agentAcceptAsk(ask, asked, asks, symptomCount){
  var a = agentPickAsk(ask);
  if (!a) return { accept: false, reason: 'bad_slot' };
  if ((Number(asks) || 0) >= AGENT_ASK_LIMIT) return { accept: false, reason: 'limit' };
  if (asked && asked[a.slot]) return { accept: false, reason: 'asked' };
  if ((Number(symptomCount) || 0) >= 2) return { accept: false, reason: 'enough' };
  return { accept: true, ask: a };
}

function agentShouldCallModel(text){
  var t = String(text || '').trim();
  if (!t) return false;
  if (agentEmergencyHit(t)) return false;
  return true;
}

function agentBuildPrompt(dict, extras){
  var pairs = Object.keys(dict || {}).map(function (id) { return id + '=' + dict[id].label; }).join('；');
  var slots = (extras && extras.slots) || {};
  var missing = (extras && extras.missing) || AGENT_SLOTS;
  return [
    '你是「明辨康途」的症状采集助手。你只做一件事：把用户的话转成结构化症状，必要时追问一句。',
    '你不做诊断、不判断病情、不说病名、不建议用药、不评价严重程度。',
    '可用症状表（id=名称）：' + pairs,
    '只输出 JSON，不要输出任何其它文字：',
    '{"symptoms":["症状id"],"ask":{"slot":"槽位","question":"要追问的一句话"}}',
    '规则：',
    '1. symptoms 只能从上面的症状表里选 id，一次最多 3 个，没有就给空数组。',
    '2. 用户说法模糊时选最接近的 id；完全对不上就不要猜。',
    '3. ask.slot 只能是 durationDays、fever、location、severity 之一；不需要追问时 ask 为 null。',
    '4. ask.question 只问症状，不超过 40 字；不要问姓名、年龄、性别、住址。',
    '5. 不要输出病名、不要输出"可能是什么病"，也不要输出 urgency、diagnosis、differential 等字段。',
    '已采集槽位：' + JSON.stringify(slots) + '；仍缺少：' + (missing.length ? missing.join('、') : '无'),
    '优先补缺少的槽位；已经问过的槽位不要重复问。'
  ].join('\n');
}
/* AGENT-CORE-END */

(function initAgentCard(){
  if (typeof document === 'undefined' || typeof document.getElementById !== 'function') return;
  var card = document.getElementById('agentCard');
  if (!card) return;

  var log = document.getElementById('agentLog');
  var input = document.getElementById('agentInput');
  var sendBtn = document.getElementById('agentSend');
  var resetBtn = document.getElementById('agentReset');
  /* 单测里 document 是桩，缺这些方法就直接跳过，不能影响主流程 */
  if (!log || !input || !sendBtn) return;
  if (typeof log.appendChild !== 'function' || typeof sendBtn.addEventListener !== 'function') return;

  var state = { ids: new Set(), slotIds: new Set(), history: [], turns: 0, busy: false, slots: {}, asked: {}, asks: 0 };
  var MAX_TURNS = 6;

  function agentNames(){
    try { return (typeof CONDITIONS !== 'undefined' ? CONDITIONS : []).map(function (c) { return c.name; }); } catch (e) { return []; }
  }

  function renderState(){
    var el = document.getElementById('agentState');
    if (!el) return;
    var effective = agentEffectiveIds(Array.from(state.ids), Array.from(state.slotIds));
    var parts = effective.map(function (id) {
      var fromSlot = state.slotIds.has(id) && !state.ids.has(id);
      return labelOf(id) + (fromSlot ? '（体温）' : '');
    });
    var missing = agentMissingSlots(state.slots).map(function (k) { return AGENT_SLOT_LABEL[k]; });
    var left = Math.max(0, AGENT_ASK_LIMIT - state.asks);
    var first = '已识别：' + (parts.length ? parts.join('、') : '暂无');
    var rest = [];
    if (effective.length >= 2 || left === 0) rest.push('信息足够，可直接出结果');
    else if (missing.length) rest.push('还差：' + missing.join('、'));
    el.innerHTML = '<b>' + esc(first) + '</b>' + (rest.length ? ' · ' + esc(rest.join(' · ')) : '');
  }

  function esc(s){
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function scrollBottom(){
    log.scrollTop = log.scrollHeight;
  }

  function addMsg(kind, html, isHtml){
    var wrap = document.createElement('div');
    wrap.className = 'agent-msg ' + kind;
    wrap.innerHTML = '<div><div class="who">' + (kind === 'user' ? '我' : kind === 'alert' ? '提示' : '助手') +
      '</div><div class="bubble">' + (isHtml ? html : esc(html)) + '</div></div>';
    log.appendChild(wrap);
    scrollBottom();
    return wrap;
  }

  function ctx(){
    var slotDays = state.slots && typeof state.slots.durationDays === 'number' ? state.slots.durationDays : null;
    var answerDays = (typeof durationDaysFromAnswers === 'function') ? durationDaysFromAnswers() : null;
    return {
      age: typeof patientAge === 'number' ? patientAge : null,
      durationDays: slotDays !== null ? slotDays : answerDays
    };
  }

  function labelOf(id){
    return (SYMPTOMS[id] && SYMPTOMS[id].label) || id;
  }

  function addResult(ids, source){
    var c = ctx();
    var effective = agentEffectiveIds(Array.from(state.ids), Array.from(state.slotIds));
    var results = [];
    try { results = scoreConditions(effective, new Set(), c) || []; } catch (e) { results = []; }
    var flags = [];
    try { flags = flagsFor(new Set(effective), c) || []; } catch (e) { flags = []; }
    var degraded = results.length > 0 && results[0].degraded === true;

    var html = '';
    if (ids.length) {
      html += '<div class="agent-tags">' + ids.map(function (id) {
        return '<span class="agent-tag">' + esc(labelOf(id)) + '</span>';
      }).join('') + '</div>';
    }
    if (flags.length) {
      flags.slice(0, 2).forEach(function (f) {
        html += '<div class="aflag">' + esc(f.title || f.name || '危险信号') + '：' + esc(f.msg || f.message || '建议尽快就医') + '</div>';
      });
    }
    if (results.length) {
      html += '<div class="agent-result"><div class="arow"><b>' + (degraded ? DEGRADED_TITLE : '可能方向（规则排序）') + '</b></div>';
      results.slice(0, 3).forEach(function (r) {
        var g = gradeOf(r.score);
        html += '<div class="arow">· ' + esc(r.name) + '　' + esc(g[0]) + '　' + Math.round(r.score * 100) + '%</div>';
      });
      html += '</div>';
    } else if (!ids.length) {
      html += '<div class="arow">还没听出具体症状。</div>';
    }
    if (degraded) {
      html += '<div class="agent-tip">' + esc(DEGRADED_HINT) + '</div>';
    }
    html += '<div class="agent-go"><button type="button" class="btn ghost agent-open">打开完整分析</button></div>';

    var node = addMsg('bot', html, true);
    var btn = node.querySelector('.agent-open');
    if (btn) {
      btn.addEventListener('click', function () {
        applyToResults();
      });
    }
    if (source) {
      var tip = document.createElement('div');
      tip.className = 'agent-tip';
      tip.textContent = source;
      node.querySelector('.bubble').appendChild(tip);
    }
    renderState();
    return node;
  }

  function askNext(ask){
    var decided = agentAcceptAsk(ask, state.asked, state.asks, agentEffectiveIds(Array.from(state.ids), Array.from(state.slotIds)).length);
    if (!decided.accept) return false;
    var names = agentNames();
    var q = agentSafeQuestion(decided.ask.question, names) || agentSlotQuestion(decided.ask.slot, names);
    var opts = agentSlotOptions(decided.ask.slot);
    var html = '<div>' + esc(q) + '</div>';
    if (opts.length) {
      html += '<div class="agent-opts">' + opts.map(function (o) {
        return '<button type="button" class="agent-opt" data-opt="' + esc(o) + '">' + esc(o) + '</button>';
      }).join('') + '</div>';
    }
    var node = addMsg('bot', html, true);
    var btns = node.querySelectorAll ? node.querySelectorAll('.agent-opt') : [];
    Array.prototype.forEach.call(btns || [], function (b) {
      b.addEventListener('click', function () { send(b.getAttribute('data-opt')); });
    });
    state.asked[decided.ask.slot] = true;
    state.asks += 1;
    renderState();
    return true;
  }

  function applyToResults(){
    try {
      selected.clear();
      Object.keys(chipMap).forEach(function (id) {
        var c = chipMap[id];
        if (c) { c.classList.remove('on'); c.setAttribute('aria-pressed', 'false'); }
      });
      agentEffectiveIds(Array.from(state.ids), Array.from(state.slotIds)).forEach(function (id) {
        selected.add(id);
        var c = chipMap[id];
        if (c) { c.classList.add('on'); c.setAttribute('aria-pressed', 'true'); }
      });
      if (typeof updateCount === 'function') updateCount();
      if (typeof showResults === 'function') showResults();
      var res = document.getElementById('results');
      if (res && res.scrollIntoView) setTimeout(function () { res.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 80);
    } catch (e) {}
  }

  function mergeIds(ids){
    var added = [];
    ids.forEach(function (id) {
      if (!state.ids.has(id)) { state.ids.add(id); added.push(id); }
    });
    return added;
  }

  function localFallback(text, why){
    var r = null;
    try { r = parseSymptoms(text); } catch (e) { r = null; }
    var ids = agentPickIds((r && r.ids) || [], SYMPTOMS);
    if (!ids.length) {
      addMsg('bot', '这句我没听出具体症状。可以换个说法，比如「咳嗽三天，有痰」，或者在下面直接勾选。' + (why ? '\n（' + why + '）' : ''));
      return;
    }
    mergeIds(ids);
    renderState();
    addResult(ids, why || '以上由本地词表识别，未调用模型。');
  }

  async function send(override){
    if (state.busy) return;
    var text = String(override != null ? override : (input && input.value) || '').trim();
    if (!text) return;
    if (text.length > 300) text = text.slice(0, 300);
    if (input) input.value = '';
    addMsg('user', text);

    if (agentEmergencyHit(text)) {
      addMsg('alert', '你描述的情况可能是急症：请立即拨打 120 或到最近医院急诊，不要等线上结果。');
      return;
    }

    /* v3.1：先算新槽位再全量替换派生集合（改口可撤回）；急救返回前不写持久状态 */
    state.slots = agentFillSlots(state.slots, text, null);
    state.slotIds = new Set(agentSlotsToSymptoms(state.slots));
    renderState();

    if (state.turns >= MAX_TURNS) {
      addMsg('bot', '我们已经聊了几轮，再问下去帮助不大。建议直接在下面勾选症状，看完整分析。');
      return;
    }
    state.turns += 1;
    state.busy = true;
    sendBtn.disabled = true;
    sendBtn.textContent = '识别中…';

    try {
      var messages = [{ role: 'system', content: agentBuildPrompt(SYMPTOMS, { slots: state.slots, missing: agentMissingSlots(state.slots) }) }]
        .concat(state.history.slice(-6))
        .concat([{ role: 'user', content: text }]);

      var resp = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: messages, model: 'qwen-plus', max_tokens: 300 })
      });
      var data = null;
      try { data = await resp.json(); } catch (e) { data = null; }

      if (!data || !data.ok) {
        localFallback(text, '模型暂不可用，已改用本地识别。');
        return;
      }

      var parsed = agentParseReply(data.content);
      if (!parsed) {
        localFallback(text, '模型返回格式异常，已改用本地识别。');
        return;
      }

      state.history.push({ role: 'user', content: text });
      state.history.push({ role: 'assistant', content: data.content.slice(0, 400) });

      var ids = agentPickIds(parsed.symptoms, SYMPTOMS);
      var added = mergeIds(ids);

      /* v2 停止条件：已有 ≥2 个症状，或追问次数用完 → 直接出结果 */
      if (agentEffectiveIds(Array.from(state.ids), Array.from(state.slotIds)).length >= 2 || state.asks >= AGENT_ASK_LIMIT) {
        renderState();
        addResult(added, '');
        return;
      }

      var names = agentNames();
      var ask = parsed.ask ? { slot: parsed.ask.slot, question: agentSafeQuestion(parsed.ask.question, names) } : null;
      if (ask && askNext(ask)) {
        if (added.length) addResult(added, '');
        return;
      }

      if (parsed.question) addMsg('bot', agentSafeQuestion(parsed.question, names));

      if (!added.length && !parsed.question) {
        addMsg('bot', '没听出新的症状。可以再补充一句，或者直接在下面勾选。');
        return;
      }
      if (added.length) addResult(added, '');
    } catch (e) {
      localFallback(text, '网络异常，已改用本地识别。');
    } finally {
      state.busy = false;
      sendBtn.disabled = false;
      sendBtn.textContent = '发送';
    }
  }

  sendBtn.addEventListener('click', send);
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
  });

  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      state.ids = new Set();
      state.slotIds = new Set();
      state.history = [];
      state.turns = 0;
      state.slots = {};
      state.asked = {};
      state.asks = 0;
      log.innerHTML = '';
      greet();
      renderState();
    });
  }

  function greet(){
    addMsg('bot', '你好，我是症状采集助手。用一句话说说哪里不舒服就行，我会帮你整理成症状，再由规则给出方向和分级。\n（不做诊断，也不建议用药）');
  }

  greet();
})();

