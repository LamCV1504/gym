import enCommon from "./locales/en/common.json";
import enHome from "./locales/en/home.json";

import viCommon from "./locales/vi/common.json";
import viHome from "./locales/vi/home.json";

export const resources = {
  ja: {
    translation: {
      common: {
        actions: { save: "保存", cancel: "キャンセル", confirm: "確認", viewMore: "もっと見る", seeAnalysis: "分析を見る", start: "開始", book: "予約" },
        navigation: { home: "ホーム", workout: "ワークアウト", classes: "クラス", explore: "探す", community: "コミュニティ", membership: "会員プラン" },
      },
      home: {
        hero: {
          title: "フィットネス目標",
          checkInHook: "今日もトレーニングを始めよう！",
          goalRadar: "身体指標：現在値、目標値、達成率",
          motivations: {
            highProgress: ["目標まであと少し！", "順調に進んでいます！", "この調子で最後まで！"],
            onTrack: ["いいペースです！", "この調子で続けましょう！"],
            needsAttention: ["また始めましょう！", "今日の一回が力になります。"],
          },
          goalProgress: { prefix: "目標の", suffix: "を達成しました" },
        },
        analysis: { title: "現在のコンディション", weight: "体重", waist: "腹囲", smm: "SMM", bmi: "BMI", bodyFat: "体脂肪率", weeklyChange: "今週", seeAnalysis: "詳しい分析を見る" },
        streak: {
          title: "今週の連続記録", days: "{{count}}日", activityTitle: "トレーニング活動",
          daysShort: "累計日数", totalDetail: "登録後のトレーニング日数",
          current: "連続日数", currentDetail: "今日までの連続トレーニング日数",
          best: "最長記録", bestDetail: "登録後の最長連続トレーニング日数",
          weekShort: "今週", weekDetail: "今週のトレーニング日数", less: "少", more: "多",
        },
        daily: {
          left: "残り{{amount}}g", over: "{{amount}}g超過",
          nutrition: "栄養", habits: "毎日の習慣", sleep: "睡眠", water: "水分",
          steps: "歩数", mobility: "柔軟運動", protein: "たんぱく質", carbs: "炭水化物", fat: "脂質",
        },
        workout: { title: "今日のワークアウト", empty: "今日の予定はありません。", startWorkout: "トレーニングを開始" },
        recommendation: { title: "あなたへのおすすめ", workout: "おすすめのトレーニング", class: "おすすめのクラス", promotion: "特典" },
      },
    },
  },
  en: {
    translation: {
      common: enCommon,
      home: enHome,
    },
  },

  vi: {
    translation: {
      common: viCommon,
      home: viHome,
    },
  },
} as const;
