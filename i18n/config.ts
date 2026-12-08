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
          motivations: {
            highProgress: ["目標まであと少し！", "順調に進んでいます！", "この調子で最後まで！"],
            onTrack: ["いいペースです！", "この調子で続けましょう！"],
            needsAttention: ["また始めましょう！", "今日の一回が力になります。"],
          },
          goalProgress: { prefix: "目標の", suffix: "を達成しました" },
        },
        analysis: { title: "現在のコンディション", weight: "体重", bmi: "BMI", bodyFat: "体脂肪率", weeklyChange: "今週", seeAnalysis: "詳しい分析を見る" },
        streak: { title: "今週の連続記録", days: "{{count}}日" },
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
