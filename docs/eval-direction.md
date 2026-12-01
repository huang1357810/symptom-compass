# 方向评测（Hit@1 / Hit@3 / MRR）

> 由 `tools/eval-direction.js` 自动生成。数据集 `data/direction-eval.json`：132 条（train 70 / holdout 62）。
> gold 由 `CONDITIONS` 的 core 症状 + 人工判定确定，未使用 `scoreConditions` 输出反填。

## 当前指标

| 分组 | 条数 | Hit@1 | Hit@3 | MRR |
| --- | --- | --- | --- | --- |
| train | 70 | 95.7% | 98.6% | 0.9714 |
| holdout | 62 | 91.9% | 96.8% | 0.9435 |
| 全部 | 132 | 93.9% | 97.7% | 0.9583 |

## 改动前后对比

| 阶段 | 算法 | train Hit@1 | holdout Hit@1 | train Hit@3 | holdout Hit@3 | train MRR | holdout MRR | 结论 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 阶段 0 · 基线（gold 审计后） | hit / total | 0.9571 | 0.8333 | 0.9857 | 0.9667 | 0.9714 | 0.9000 | 修正 10 条 gold 后重算 |
| 阶段 1 · IDF+平滑 | hit/(hit+0.4(total-hit)+0.2) | 0.9571 | 0.8667 | 0.9857 | 0.9667 | 0.9714 | 0.9167 | 未胜出：holdout Hit@3 未提升（96.7%），不启用 |
| 阶段 1 · IDF+幂次 | hit/total^0.7 | 0.9571 | 0.8667 | 1.0000 | 1.0000 | 0.9762 | 0.9278 | 已启用：holdout Hit@3 96.7%→100%；7 条非红旗 Top1 不变，胸痛+气短仍判红 |
| 阶段 2 · 阴性按权重罚 | hit/total + negPenalty | 0.9571 | 0.8667 | 1.0000 | 1.0000 | 0.9762 | 0.9278 | 已开启：10 组混淆对 10/10；评测集无否定，指标同阶段 1 |
| 阶段 3 · core 加成（v2 下） | score×min(1.2,1+0.08·core) / hit≥0.8 | 0.9571 | 0.8667 | 1.0000 | 1.0000 | 0.9762 | 0.9333 | 已开启：holdout MRR +0.0055 |
| 阶段 4 · 乘子加强 ×1.15/×0.85/×1.10 | typicalDays ±15% + 年龄 ×1.10 | 0.9571 | 0.8000 | 1.0000 | 0.9667 | 0.9786 | 0.8833 | 回退：30 条仅变化 5/30（16.7%，要求 ≥50%），Hit@1/Hit@3 回落；gold 审计后仅 6 组可区分 |
| 阶段 5 · 阈值网格（审计前） | minScore 0.12–0.30 | 0.9571 | 0.8667 | 1.0000 | 1.0000 | 0.9762 | 0.9333 | 暂保持 0.18；未在审计后数据上重跑网格 |
| 阶段 6 · 分母回退 + 证据降权 | IDF+smooth / evidence ×0.55 | 0.9571 | 0.8667 | 0.9857 | 0.9667 | 0.9714 | 0.9167 | 已启用：优先 Top3 合理性；holdout Hit@3 100%→96.7%（≥70% 达标），手足口病/中暑被挤出 Top3 |
| 阶段 7 · 补齐典型病程 | typicalDays ±15%（ageDuration=true 试跑） | 0.8571 | 0.8000 | 0.9857 | 0.9667 | 0.9214 | 0.8833 | 未启用：补齐 20 条 typicalDays 后 holdout Hit@1 86.7%→80.0%、Hit@3 持平 96.7%，未满足「两项均不降且一项严格提升」；ageDuration 保持 false |
| 阶段 8 · 新增 6 个高判别症状 | throbbing_headache/nasal_itch/ear_fullness/interdigital_itch/annular_rash/radiating_flank_pain（权重 0.30–0.40） | 0.9571 | 0.8667 | 0.9857 | 0.9667 | 0.9714 | 0.9167 | 不倒退：holdout Hit@1 86.7%、Hit@3 96.7%，与基线一致。评测集不含这 6 个新症状样本，因此只能说明不倒退、为后续扩样做准备，不宣称提升准确率 |
| 阶段 9 · 评测集扩样（holdout 30→97） | 当前代码 / 并入 67 条人工确认候选（全 holdout） | 0.9571 | 0.8969 | 0.9857 | 0.9485 | 0.9714 | 0.9227 | 评测集 100→167 条（train 70 不变 / holdout 30→97）。holdout 集合已变，扩样前后 holdout 数字不可直接比较（分母 30→97，且新增样本覆盖大量易混对与 6 个新症状）；train 数字不变 |
| 阶段 9b · 清理重复样本（del 35 条） | 当前代码 / 清理后评测集 | 0.9571 | 0.8710 | 0.9857 | 0.9194 | 0.9714 | 0.8952 | 删除 30 条 train 泄漏 + 5 条重复，holdout 97→62（总 167→132），重建基线；此前 holdout 89.7% 因泄漏不采信 |
| 阶段 10 · 空结果降门槛兜底 + 搏动性头痛/放射痛入 core | 空结果→degraded Top3（去掉 coreHit||score>=0.5 强制项）；migraine/kidney_stone 的 core 各加 1 个高特异症状 | 0.9571 | 0.9032 | 0.9857 | 0.9677 | 0.9714 | 0.9355 | 正常门槛剔除全部病种时改为取 Top3 低置信度结果（degraded:true），前端标题改「可能方向（吻合度较低）」并附补描述提示；migraine/kidney_stone 的 core 各加一个高特异症状。holdout 87.1%→90.3%、91.9%→96.8% |
| 阶段 11 · 鼻痒/耳闷入 core | allergic_rhinitis core 加 nasal_itch；otitis core 加 ear_fullness | 0.9571 | 0.9194 | 0.9857 | 0.9677 | 0.9714 | 0.9435 | allergic_rhinitis 加 nasal_itch、otitis 加 ear_fullness；holdout Hit@1 90.3%→91.9%，降级样本 2→0；修复「鼻痒+眼痒」被结膜炎抢占第 1 的问题 |

## 8 个典型输入 Top1（回归对比）

| 输入 | 症状 id | 当前 Top1 |
| --- | --- | --- |
| 咽痛+发热 | sore_throat, fever | 急性咽炎 / 扁桃体炎 |
| 腹泻+恶心 | diarrhea, nausea | 急性胃肠炎 |
| 胸痛+气短 | chest_pain, dyspnea | 肺炎 |
| 头痛+恶心 | headache, nausea | 偏头痛 |
| 咳嗽+黄痰 | dry_cough, sputum | 急性支气管炎 |
| 高热+咽痛 | fever, high_fever, sore_throat | 急性咽炎 / 扁桃体炎 |
| 皮疹+发热 | rash, fever | 湿疹 / 皮炎 |
| 腹痛+呕吐 | abdominal_pain, vomiting | 急性胃肠炎 |

## 临床合理性（Top3）

> 原则：**优先保证 Top3 不出现明显不相关方向，其次追求 Hit@3**。
> 「改动前」= IDF + 幂次分母（无证据降权）；「改动后」= IDF + 平滑分母 + 证据充分性降权。

| 输入 | 改动前 Top3 | 改动后 Top3 |
| --- | --- | --- |
| 咽痛+发热 | 急性咽炎 / 扁桃体炎 / 手足口病 / 流行性感冒 | 急性咽炎 / 扁桃体炎 / 流行性感冒 / 普通感冒 |
| 干咳+咳痰 | 急性支气管炎 / 肺炎 / 肺结核（需排查） | 急性支气管炎 / 肺炎 |
| 腹泻+恶心 | 急性胃肠炎 | 急性胃肠炎 |
| 皮疹+发热 | 湿疹 / 皮炎 / 流行性感冒 | 湿疹 / 皮炎 / 流行性感冒 |
| 头痛+恶心 | 偏头痛 / 紧张性头痛 / 中暑 | 偏头痛 / 紧张性头痛 |
| 腹痛+呕吐 | 急性胃肠炎 | 急性胃肠炎 |

典型变化：咽痛+发热的「手足口病」被挤出 Top3，由流感/感冒补位；头痛+恶心的「中暑」被挤出。

## 错例（gold 未进 Top1，共 8 条）

| 编号 | 分组 | 输入症状 | gold | 当前 Top1 | 排名 |
| --- | --- | --- | --- | --- | --- |
| d001 | train | runny_nose + congestion + sneeze | cold | 过敏性鼻炎 | 第 2 位 |
| d074 | holdout | fever + ear_pain + sore_throat | pharyngitis | 急性中耳炎 | 第 2 位 |
| d080 | holdout | headache + nausea | tension_headache | 偏头痛 | 第 2 位 |
| d084 | holdout | epigastric_pain + heartburn | gerd | 急性胃炎 / 消化性溃疡 | 第 2 位 |
| d085 | train | fever + dry_cough | pneumonia | 急性支气管炎 | 未进 Top8 |
| d087 | train | dry_cough + night_sweat | bronchitis | 肺结核（需排查） | 第 2 位 |
| d090 | holdout | flank_pain + hematuria | uti | 泌尿系结石 | 未进 Top8 |
| d112 | holdout | fever + chest_tight | pneumonia | 流行性感冒 | 未进 Top8 |
