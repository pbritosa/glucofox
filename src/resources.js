/**
 * GlucoFox Read Me & Learning Center
 * Features:
 * - Default Glossary overview with 2-line summary cards for all 6 guides
 * - High-contrast button-styled Topic Switcher (clearly visible in Light & Dark Mode)
 * - Embedded 1-minute FPU Learning Center video
 * - Multi-language UI labels & Glossary summaries (EN, ES, PT-BR, PT-PT)
 */

import { t, getGlossaryItems, dirArrows } from './i18n.js';

export const RESOURCE_CHAPTERS = [
  {
    id: 'overview',
    eyebrow: 'GUIDE 1 OF 6 · STEP-BY-STEP & EXAMPLE',
    eyebrowClass: 'eyebrow-blue'
  },
  {
    id: 'fpu',
    eyebrow: 'GUIDE 2 OF 6 · FAT & PROTEIN',
    eyebrowClass: 'eyebrow-orange'
  },
  {
    id: 'cgm',
    eyebrow: 'GUIDE 3 OF 6 · 30-MINUTE MOMENTUM',
    eyebrowClass: 'eyebrow-indigo'
  },
  {
    id: 'sensitivity',
    eyebrow: 'GUIDE 4 OF 6 · WORKOUTS & ILLNESS',
    eyebrowClass: 'eyebrow-green'
  },
  {
    id: 'pumps-pens',
    eyebrow: 'GUIDE 5 OF 6 · PRACTICAL DELIVERY',
    eyebrowClass: 'eyebrow-blue'
  },
  {
    id: 'references',
    eyebrow: 'GUIDE 6 OF 6 · SCIENTIFIC SOURCES',
    eyebrowClass: 'eyebrow-blue'
  }
];

export function normalizeResourceTopic(topic) {
  if (!topic || topic === 'glossary' || topic === 'top') return 'glossary';
  if (topic === 'activity') return 'sensitivity';
  return RESOURCE_CHAPTERS.some(c => c.id === topic) ? topic : 'glossary';
}

export function renderReadMeSummaryCardHtml(lang = 'en') {
  const headings = {
    en: {
      title: '📖 How GlucoFox Works',
      badge: '4 Building Blocks',
      lead: 'Standard bolus calculators only look at <b>carbohydrates</b> and your <b>current blood sugar</b>. GlucoFox combines <b>four clear building blocks</b>—and lets you turn off any optional block you don\'t use:',
      req: 'Required',
      opt: 'Optional',
      p1Title: 'Core Carbs & Glucose Correction',
      p1Desc: 'Adapts to your equipment: <b>ICR</b>, <b>ISF</b>, and <b>Target</b> for all pumps & pens (plus Omnipod\'s optional <b>Correct Above</b> threshold).',
      p2Title: 'Fat & Protein Extended Split (FPU)',
      p2Desc: 'Uses the Warsaw / Katie Bartel RD <b>Fat-Protein Unit</b> model to add gentle extended insulin over <b>3–8 hours</b> for heavy meals.',
      p3Title: 'CGM Trend Arrow Projection',
      p3Desc: 'Projects 30-minute glucose direction across all four arrows (<b>↓ ↘ ↗ ↑</b>). Using fingersticks only? Toggle it off in one tap.',
      p4Title: 'Sensitivity Modes (−% & +%)',
      p4Desc: 'Custom percentage adjustments—reduce doses for workouts (<b>Walk −25%</b>, <b>Gym −40%</b>) or boost doses on resistant days (<b>Sick +25%</b>).',
      exploreCaps: 'LEARNING CENTER & 1-MINUTE VIDEO',
      vidTitle: 'Watch: What Is an FPU? (1-Min Video)',
      vidSub: 'Visual guide to why rich meals rise hours later',
      browseAllBtn: '📚 Browse All 6 Learning Guides'
    },
    es: {
      title: '📖 Cómo Funciona GlucoFox',
      badge: '4 Bloques',
      lead: 'Las calculadoras comunes solo miran los <b>carbohidratos</b> y tu <b>glucosa actual</b>. GlucoFox combina <b>cuatro bloques claros</b>—y puedes desactivar cualquier bloque opcional:',
      req: 'Obligatorio',
      opt: 'Opcional',
      p1Title: 'Carbohidratos Base y Corrección',
      p1Desc: 'Se adapta a tu equipo: <b>ICR</b>, <b>ISF</b> y <b>Objetivo</b> en bombas y plumas (más el umbral <b>Corregir Sobre</b> de Omnipod).',
      p2Title: 'Bolo Extendido por Grasas y Proteínas (FPU)',
      p2Desc: 'Usa el modelo <b>FPU</b> (Varsovia / Katie Bartel RD) para sugerir insulina suave durante <b>3–8 horas</b> en comidas ricas.',
      p3Title: 'Proyección de Flechas del Sensor (MCG)',
      p3Desc: 'Proyecta hacia dónde va tu glucosa en <b>30 minutos</b> (<b>↓ ↘ ↗ ↑</b>). ¿Solo usas glucómetro capilar? Apágalo en un toque.',
      p4Title: 'Modos de Sensibilidad (−% y +%)',
      p4Desc: 'Ajustes en porcentaje—reduce en ejercicio (<b>Caminata −25%</b>, <b>Gimnasio −40%</b>) o aumenta en enfermedad (<b>Enfermo +25%</b>).',
      exploreCaps: 'CENTRO DE APRENDIZAJE Y VIDEO DE 1 MINUTO',
      vidTitle: 'Ver: ¿Qué es una FPU? (Video de 1 min)',
      vidSub: 'Guía visual sobre subidas tardías por grasa y proteína',
      browseAllBtn: '📚 Ver todas las guías del glosario'
    },
    'pt-BR': {
      title: '📖 Como o GlucoFox Funciona',
      badge: '4 Blocos',
      lead: 'Calculadoras comuns olham apenas <b>carboidratos</b> e a <b>glicemia atual</b>. O GlucoFox combina <b>quatro blocos claros</b>—e você pode desligar qualquer bloco opcional:',
      req: 'Obrigatório',
      opt: 'Opcional',
      p1Title: 'Carboidratos e Correção de Glicemia',
      p1Desc: 'Adapta-se ao seu aparelho: <b>ICR</b>, <b>ISF</b> e <b>Meta</b> para bombas e canetas (mais o limite <b>Corrigir Acima</b> do Omnipod).',
      p2Title: 'Divisão Estendida de Gordura e Proteína (FPU)',
      p2Desc: 'Usa o modelo <b>FPU</b> (Varsóvia / Katie Bartel RD) para sugerir insulina suave por <b>3–8 horas</b> em refeições pesadas.',
      p3Title: 'Projeção das Setas do Sensor (CGM)',
      p3Desc: 'Projeta a direção da glicemia em <b>30 minutos</b> (<b>↓ ↘ ↗ ↑</b>). Usa apenas ponta de dedo? Desative com um toque.',
      p4Title: 'Modos de Sensibilidade (−% e +%)',
      p4Desc: 'Ajustes percentuais—reduza em treinos (<b>Walk −25%</b>, <b>Gym −40%</b>) ou aumente em dias resistentes (<b>Sick +25%</b>).',
      exploreCaps: 'CENTRAL DE APRENDIZADO E VÍDEO DE 1 MINUTO',
      vidTitle: 'Assistir: O que é FPU? (Vídeo de 1 min)',
      vidSub: 'Guia visual sobre altas tardias de gorduras e proteínas',
      browseAllBtn: '📚 Ver todos os 6 guias explicativos'
    },
    'pt-PT': {
      title: '📖 Como Funciona o GlucoFox',
      badge: '4 Blocos',
      lead: 'As calculadoras comuns olham apenas para os <b>hidratos de carbono</b> e a <b>glicemia atual</b>. O GlucoFox combina <b>quatro blocos claros</b>—podendo desligar qualquer bloco opcional:',
      req: 'Obrigatório',
      opt: 'Opcional',
      p1Title: 'Hidratos Base e Correção da Glicemia',
      p1Desc: 'Adapta-se ao seu dispositivo: <b>ICR</b>, <b>ISF</b> e <b>Alvo</b> para bombas e canetas (mais o limiar <b>Corrigir Acima</b> da Omnipod).',
      p2Title: 'Bólus Prolongado de Gordura e Proteína (FPU)',
      p2Desc: 'Aplica o modelo <b>FPU</b> (Varsóvia / Katie Bartel RD) para sugerir insulina suave ao longo de <b>3–8 horas</b> em refeições ricas.',
      p3Title: 'Projeção das Setas do Sensor (MCG)',
      p3Desc: 'Projeta a direção da glicemia a <b>30 minutos</b> (<b>↓ ↘ ↗ ↑</b>). Usa apenas picada no dedo? Desligue num toque.',
      p4Title: 'Modos de Sensibilidade (−% e +%)',
      p4Desc: 'Ajustes percentuais—reduza no exercício (<b>Walk −25%</b>, <b>Gym −40%</b>) ou aumente em dias de doença (<b>Sick +25%</b>).',
      exploreCaps: 'CENTRO DE APRENDIZAGEM E VÍDEO DE 1 MINUTO',
      vidTitle: 'Ver: O que é uma FPU? (Vídeo de 1 min)',
      vidSub: 'Guia visual sobre subidas tardias de gordura e proteína',
      browseAllBtn: '📚 Ver todos os 6 guias do glossário'
    },
    'zh-CN': {
      title: '📖 GlucoFox 计算原理',
      badge: '4 大模块',
      lead: '普通计算器只看<b>碳水化合物</b>和<b>当前血糖</b>。GlucoFox 结合<b>四个清晰模块</b>——任何您不需要的可选模块都可以随时关闭：',
      req: '必填',
      opt: '可选',
      p1Title: '基础碳水与血糖校正',
      p1Desc: '自动适配您的设备：所有胰岛素泵和笔通用的 <b>ICR</b>、<b>ISF</b> 与<b>目标血糖</b>（以及 Omnipod 专属的<b>起矫阈值</b>）。',
      p2Title: '脂肪与蛋白质延长剂量 (FPU)',
      p2Desc: '采用华沙 / Katie Bartel 营养师 <b>FPU 脂蛋白模型</b>，为高脂高蛋白餐食规划 <b>3–8 小时</b>的温和延长剂量。',
      p3Title: '动态血糖 (CGM) 趋势箭头预测',
      p3Desc: '根据四个方向箭头 (<b>↓ ↘ ↗ ↑</b>) 预测 30 分钟血糖走向。只用指尖血？一键即可关闭。',
      p4Title: '敏感度调节模式 (−% 与 +%)',
      p4Desc: '自定义百分比调节——运动时减少剂量 (<b>Walk −25%</b>、<b>Gym −40%</b>)，生病或抵抗时增加剂量 (<b>Sick +25%</b>)。',
      exploreCaps: '学习中心与 1 分钟动画短片',
      vidTitle: '观看：什么是脂蛋白单位 FPU？(1分钟短片)',
      vidSub: '直观了解丰盛餐食为何在几小时后升高血糖',
      browseAllBtn: '📚 浏览全部 6 篇学习指南'
    },
    'zh-TW': {
      title: '📖 GlucoFox 運作原理',
      badge: '4 大模組',
      lead: '一般計算機只看<b>碳水化合物</b>與<b>目前血糖</b>。GlucoFox 結合<b>四大清晰模組</b>——任何不使用的選用模組皆可一鍵關閉：',
      req: '必填',
      opt: '選用',
      p1Title: '基礎碳水與血糖校正',
      p1Desc: '自動適配您的裝置：所有幫浦與胰島素筆通用的 <b>ICR</b>、<b>ISF</b> 與<b>目標血糖</b>（加上 Omnipod 專屬的<b>校正門檻</b>）。',
      p2Title: '脂肪與蛋白質延長劑量 (FPU)',
      p2Desc: '採用華沙 / Katie Bartel 營養師 <b>FPU 脂蛋白模型</b>，為豐盛餐點規劃 <b>3–8 小時</b>的溫和延長輸注。',
      p3Title: 'CGM 血糖趨勢箭頭預測',
      p3Desc: '依四種趨勢箭頭 (<b>↓ ↘ ↗ ↑</b>) 預測 30 分鐘血糖走向。僅用指尖採血？一鍵即可關閉。',
      p4Title: '敏感度調節模式 (−% 與 +%)',
      p4Desc: '自訂百分比調整——運動時減少劑量 (<b>Walk −25%</b>、<b>Gym −40%</b>)，生病阻抗時增加劑量 (<b>Sick +25%</b>)。',
      exploreCaps: '學習中心與 1 分鐘短片',
      vidTitle: '觀看：什麼是 FPU？(1分鐘影片)',
      vidSub: '圖解為何高脂高蛋白餐點會在數小時後升糖',
      browseAllBtn: '📚 瀏覽全部 6 篇學習指南'
    },
    vi: {
      title: '📖 Cách GlucoFox Hoạt động',
      badge: '4 Thành phần',
      lead: 'Máy tính thông thường chỉ xét <b>tinh bột (carb)</b> và <b>đường huyết hiện tại</b>. GlucoFox kết hợp <b>bốn phần rõ ràng</b>—và cho phép tắt bất kỳ phần tùy chọn nào bạn không dùng:',
      req: 'Bắt buộc',
      opt: 'Tùy chọn',
      p1Title: 'Carb Cơ bản & Hiệu chỉnh Đường huyết',
      p1Desc: 'Tương thích thiết bị của bạn: <b>ICR</b>, <b>ISF</b> và <b>Mục tiêu</b> cho mọi bơm & bút tiêm (thêm ngưỡng <b>Correct Above</b> riêng cho Omnipod).',
      p2Title: 'Chia liều Kéo dài Béo & Đạm (FPU)',
      p2Desc: 'Áp dụng mô hình <b>Đơn vị Béo-Đạm</b> (Warsaw / Katie Bartel RD) để gợi ý liều kéo dài nhẹ nhàng trong <b>3–8 giờ</b>.',
      p3Title: 'Dự báo Mũi tên Xu hướng CGM',
      p3Desc: 'Dự báo hướng đi đường huyết sau <b>30 phút</b> (<b>↓ ↘ ↗ ↑</b>). Chỉ thử máu đầu ngón tay? Tắt gọn bằng một chạm.',
      p4Title: 'Chế độ Nhạy cảm (−% & +%)',
      p4Desc: 'Tùy chỉnh phần trăm—giảm liều khi tập luyện (<b>Walk −25%</b>, <b>Gym −40%</b>) hoặc tăng liều ngày ốm (<b>Sick +25%</b>).',
      exploreCaps: 'TRUNG TÂM KIẾN THỨC & VIDEO 1 PHÚT',
      vidTitle: 'Xem: FPU là gì? (Video 1 phút)',
      vidSub: 'Giải thích trực quan vì sao bữa ăn giàu đạm-béo tăng đường muộn',
      browseAllBtn: '📚 Xem tất cả 6 bài hướng dẫn'
    },
    ko: {
      title: '📖 GlucoFox 작동 원리',
      badge: '4가지 핵심 요소',
      lead: '일반 계산기는 <b>탄수화물</b>과 <b>현재 혈당</b>만 계산합니다. GlucoFox는 <b>네 가지 명확한 요소</b>를 결합하며, 사용하지 않는 선택 기능은 언제든 끌 수 있습니다:',
      req: '필수',
      opt: '선택',
      p1Title: '기본 탄수화물 및 혈당 교정',
      p1Desc: '사용 기기에 맞춘 <b>ICR</b>, <b>ISF</b>, <b>목표 혈당</b> 설정 (Omnipod 전용 <b>교정 시작 기준</b> 포함).',
      p2Title: '지방·단백질 연장 분할 주입 (FPU)',
      p2Desc: '바르샤바 / Katie Bartel RD의 <b>FPU 모델</b>을 적용해 고지방·고단백 식사 시 <b>3~8시간</b>에 걸친 완만한 연장 용량을 제안합니다.',
      p3Title: 'CGM 추세 화살표 30분 예측',
      p3Desc: '네 가지 추세 화살표(<b>↓ ↘ ↗ ↑</b>)로 30분 뒤 혈당 변화를 반영합니다. 채혈기만 사용한다면 한 번에 끌 수 있습니다.',
      p4Title: '민감도 조절 모드 (−% 및 +%)',
      p4Desc: '운동 시 감량(<b>Walk −25%</b>, <b>Gym −40%</b>)하거나 아픈 날 증량(<b>Sick +25%</b>)하는 맞춤 비율 프리셋입니다.',
      exploreCaps: '학습 센터 및 1분 설명 영상',
      vidTitle: '영상 보기: FPU란 무엇인가요? (1분 영상)',
      vidSub: '기름진 식사 후 몇 시간 뒤 혈당이 오르는 이유',
      browseAllBtn: '📚 6가지 학습 가이드 모두 보기'
    },
    ar: {
      title: '📖 كيف يعمل GlucoFox',
      badge: '4 ركائز واضحة',
      lead: 'تنظر الحاسبات التقليدية فقط إلى <b>الكربوهيدرات</b> و<b>سكر الدم الحالي</b>. يجمع GlucoFox بين <b>أربع ركائز واضحة</b>—ويمكنك إيقاف أي ميزة اختيارية لا تستخدمها بلمسة واحدة:',
      req: 'أساسي',
      opt: 'اختياري',
      p1Title: 'الكربوهيدرات الأساسية وتصحيح السكر',
      p1Desc: 'يتكيّف مع جهازك: معامل الكربوهيدرات <b>ICR</b> والتصحيح <b>ISF</b> و<b>الهدف</b> لكل المضخات والأقلام (مع حد <b>التصحيح أعلى من</b> الخاص بـ Omnipod).',
      p2Title: 'الجرعة الممتدة للدهون والبروتين (FPU)',
      p2Desc: 'يطبّق نموذج <b>وحدات الدهون والبروتين</b> (وارسو / Katie Bartel RD) لتوزيع أنسولين لطيف على مدى <b>3–8 ساعات</b> للوجبات الدسمة.',
      p3Title: 'توقّع أسهم اتجاه حساس السكر (CGM)',
      p3Desc: 'يتوقّع مسار السكر خلال <b>30 دقيقة</b> عبر الأسهم الأربعة (<b>↓ ↘ ↗ ↑</b>). تستخدم وخز الأصابع فقط؟ أوقفه بلمسة واحدة.',
      p4Title: 'أوضاع الحساسية والنشاط (−% و+%)',
      p4Desc: 'نسب مئوية مخصّصة—لتقليل الجرعة مع الرياضة (<b>Walk −25%</b>، <b>Gym −40%</b>) أو زيادتها أيام المرض (<b>Sick +25%</b>).',
      exploreCaps: 'مركز التعلّم وفيديو الدقيقة الواحدة',
      vidTitle: 'شاهد: ما هي وحدات الدهون والبروتين FPU؟ (دقيقة واحدة)',
      vidSub: 'شرح مرئي مبسّط لسبب ارتفاع السكر بعد ساعات من الوجبات الدسمة',
      browseAllBtn: '📚 استعراض جميع الأدلة التعليمية الستة'
    },
    tl: {
      title: '📖 Paano Gumagana ang GlucoFox',
      badge: '4 na Bahagi',
      lead: 'Ang karaniwang bolus calculator ay nakatingin lang sa <b>carbs</b> at <b>kasalukuyang blood sugar</b>. Pinagsasama ng GlucoFox ang <b>apat na malinaw na bahagi</b>—at puwede mong patayin ang anumang opsyonal na bahaging hindi mo ginagamit:',
      req: 'Kailangan',
      opt: 'Opsyonal',
      p1Title: 'Pangunahing Carbs at Pagwawasto ng Sugar',
      p1Desc: 'Umaangkop sa gamit mo: <b>ICR</b>, <b>ISF</b>, at <b>Target</b> para sa lahat ng pump at pen (kasama ang <b>Correct Above</b> ng Omnipod).',
      p2Title: 'Extended Split sa Taba at Protina (FPU)',
      p2Desc: 'Gamit ang Warsaw / Katie Bartel RD <b>FPU model</b> para sa banayad na extended insulin sa loob ng <b>3–8 oras</b> sa mabibigat na pagkain.',
      p3Title: '30-Minutong Tantya ng CGM Trend Arrows',
      p3Desc: 'Tinantya ang direksyon ng blood sugar sa 4 na arrow (<b>↓ ↘ ↗ ↑</b>). Fingerstick lang ang gamit? Patayin sa isang pindot.',
      p4Title: 'Sensitivity Modes (−% at +%)',
      p4Desc: 'Pasadyang bawas o dagdag—bawasan sa ehersisyo (<b>Walk −25%</b>, <b>Gym −40%</b>) o dagdagan kapag may sakit (<b>Sick +25%</b>).',
      exploreCaps: 'LEARNING CENTER AT 1-MINUTONG VIDEO',
      vidTitle: 'Panoorin: Ano ang FPU? (1-Min Video)',
      vidSub: 'Visual na gabay kung bakit huling tumataas ang sugar sa mabibigat na pagkain',
      browseAllBtn: '📚 Tingnan ang Lahat ng 6 na Gabay'
    }
  };
  const h = headings[lang] || headings.en;
  const arr = dirArrows(lang);

  return `
    <div class="card readme-hero-card">
      <div class="card-header-row" style="margin-bottom:8px;">
        <span class="card-title">${h.title}</span>
        <span class="badge badge-blue">${h.badge}</span>
      </div>
      <p class="explainer-lead">${h.lead}</p>

      <div class="readme-pillars">
        <div class="readme-pillar">
          <div class="pillar-num pillar-blue">1</div>
          <div>
            <div class="pillar-title">${h.p1Title} <span class="mini-tag tag-req">${h.req}</span></div>
            <div class="pillar-desc">${h.p1Desc}</div>
          </div>
        </div>

        <div class="readme-pillar">
          <div class="pillar-num pillar-orange">2</div>
          <div>
            <div class="pillar-title">${h.p2Title} <span class="mini-tag tag-opt">${h.opt}</span></div>
            <div class="pillar-desc">${h.p2Desc}</div>
          </div>
        </div>

        <div class="readme-pillar">
          <div class="pillar-num pillar-indigo">3</div>
          <div>
            <div class="pillar-title">${h.p3Title} <span class="mini-tag tag-opt">${h.opt}</span></div>
            <div class="pillar-desc">${h.p3Desc}</div>
          </div>
        </div>

        <div class="readme-pillar">
          <div class="pillar-num pillar-green">4</div>
          <div>
            <div class="pillar-title">${h.p4Title} <span class="mini-tag tag-opt">${h.opt}</span></div>
            <div class="pillar-desc">${h.p4Desc}</div>
          </div>
        </div>
      </div>

      <div class="readme-links-box">
        <div style="font-size:11px; font-weight:700; color:var(--text-secondary); margin-bottom:7px; letter-spacing:0.04em;">
          ${h.exploreCaps}
        </div>
        <button type="button" class="video-promo-btn" data-action="open-resources" data-topic="fpu">
          <span style="font-size:18px;">🎬</span>
          <span style="text-align:start; flex:1;">
            <b style="display:block; font-size:13px;">${h.vidTitle}</b>
            <span style="font-size:11.5px; opacity:0.88; font-weight:500;">${h.vidSub}</span>
          </span>
          <span>${arr.next}</span>
        </button>
        <button type="button" class="btn-ghost" style="width:100%; margin-top:8px; color:var(--blue); font-weight:700;" data-action="open-resources" data-topic="glossary">
          ${h.browseAllBtn}
        </button>
      </div>
    </div>
  `;
}

function renderFpuVideoEmbedHtml() {
  return `
    <div class="fpu-video-card">
      <div class="fpu-video-header">
        <span class="badge badge-orange" style="font-size:11px;">🎬 1-Minute Learning Center Video</span>
        <span style="font-size:11.5px; color:var(--text-secondary); font-weight:600;">Sound On 🔊</span>
      </div>
      <video
        class="fpu-video-player"
        controls
        playsinline
        preload="metadata"
        poster="./fpu-poster.jpg"
      >
        <source src="./fpu-explainer.mp4" type="video/mp4" />
        Your browser does not support embedded HTML5 video.
      </video>
    </div>
  `;
}

function renderChapterBodyHtml(chapterId) {
  switch (chapterId) {
    case 'overview':
      return `
        <p class="resource-p">
          GlucoFox turns all of your meal, glucose, and lifestyle factors into one transparent dose—using <b>plain everyday arithmetic</b> with no hidden black-box steps. First, here are the personal settings from your care team:
        </p>
        <ul class="resource-list" style="margin-bottom:14px;">
          <li><b>Carb Ratio (grams per 1 U):</b> How many grams of total carbohydrate are covered by <b>1 unit</b> of insulin (for example, <code>10 g/U</code> means 1 unit covers 10 grams of carbs).</li>
          <li><b>Sensitivity / Correction Factor:</b> How much <b>1 unit</b> of insulin lowers your blood sugar (for example, <code>50 mg/dL</code> or <code>2.8 mmol/L</code>).</li>
          <li><b>Target Blood Sugar:</b> The goal number your blood sugar correction aims for. <i>(If you use an <b>Omnipod</b>, you can also enter its separate <b>Correct Above</b> buffer; all other pumps and pens simply start correcting above Target.)</i></li>
          <li><b>Dosing Step &amp; Safety Limit:</b> Every recommendation rounds <i>down</i> to your pump or pen step size (<code>0.05 U</code>, <code>0.1 U</code>, or <code>0.5 U</code>) and never exceeds your personal <b>Maximum Bolus safety limit</b>.</li>
        </ul>

        <h3 class="resource-h3" style="font-size:15.5px; margin-top:12px;">The 5 Simple Steps Behind Every Dose</h3>
        <ul class="resource-list" style="margin-bottom:14px;">
          <li><b>Step 1 — Regular Meal Carbs (Food Insulin):</b> Start with the total carbohydrates in your meal, adjust up or down if you picked an activity or sick-day mode (like <b>Walk −25%</b> or <b>Sick +25%</b>), and divide by your <b>Carb Ratio</b>.</li>
          <li><b>Step 2 — Slow Fat &amp; Protein Add-On (FPUs):</b> Fat has 9 calories per gram and protein has 4 calories per gram. Every <b>100 fat-protein calories = 1 FPU</b>. When a rich meal passes your fat or protein threshold, each FPU adds slow-digesting carb equivalents (starting gently at <b>5g per FPU</b> on the 50% adult scale, also adjusted by your activity/sick mode) divided by your <b>Carb Ratio</b>.</li>
          <li><b>Step 3 — Blood Sugar, CGM Arrow &amp; Active Insulin:</b> If you use a CGM, GlucoFox looks 30 minutes ahead using your trend arrow, compares that number to your <b>Target</b> using your <b>Sensitivity Factor</b>, and subtracts any leftover correction <b>Insulin on Board (IOB)</b>. Below Target, Reverse Correction gently trims meal insulin to help prevent lows.</li>
          <li><b>Step 4 — Total Dose &amp; Safety Check:</b> Regular carb insulin, slow fat-protein insulin, and blood sugar adjustment are combined, rounded <i>down</i> to your device step size (never rounded up), and checked against your Maximum Bolus safety limit.</li>
          <li><b>Step 5 — When to Give It (Pump Extended Drip vs. Pen Split Timeline):</b>
            <b>Pumps</b> deliver regular carbs + any blood sugar correction <b>Right Now (Blue)</b> and drip the slow fat-protein insulin over <b>3–8 hours (Orange)</b>.
            <b>Insulin Pens</b> show a clear <b>Timed Injection Timeline</b>: <b>Dose 1 at mealtime</b>, followed by a smaller <b>Dose 2 follow-up injection 1.5 to 3 hours later</b> (or <b>+2h &amp; +4h</b> on very large 4+ FPU meals) after checking your CGM/blood sugar.
          </li>
        </ul>

        <div class="worked-example-card">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
            <span class="card-title" style="font-size:calc(14.5px * var(--font-scale, 1));">🍕 Complete Example (All Options Combined)</span>
            <span class="badge badge-blue">6.75 U Pump · 6.5 U Pen</span>
          </div>
          <p style="font-size:calc(12px * var(--font-scale, 1)); color:var(--text-secondary); margin:6px 0 0; line-height:1.45;">
            Imagine sitting down to <b>pizza &amp; chicken salad</b> right after a brisk <b>evening walk</b>, with slightly elevated blood sugar and a rising CGM arrow:
          </p>

          <div class="worked-scenario-grid">
            <div class="worked-scenario-tile">
              <div style="font-weight:800; color:var(--blue); margin-bottom:3px;">Saved Settings</div>
              Carb Ratio: <b>1 U per 10g</b><br/>
              Sensitivity: <b>50 mg/dL per 1 U</b><br/>
              Target: <b>110 mg/dL</b><br/>
              FPU Scale: <b>50% (5g / FPU)</b><br/>
              Safety Limit: <b>15 U max</b>
            </div>
            <div class="worked-scenario-tile">
              <div style="font-weight:800; color:var(--orange); margin-bottom:3px;">Meal &amp; Glucose Entered</div>
              Meal: <b>65g carbs · 20g fat · 30g protein</b><br/>
              Blood Sugar: <b>145 mg/dL</b><br/>
              CGM Arrow: <b>↗ Rising (+15)</b><br/>
              Active Corr IOB: <b>0.25 U</b><br/>
              Mode: <b>Walk (−25%)</b>
            </div>
          </div>

          <div class="worked-step-list">
            <div class="worked-step-item">
              <div class="worked-step-top">
                <b>1. Regular Meal Carbs (with Walk −25%)</b>
                <span class="badge badge-blue" style="font-size:11px;">4.88 U carbs</span>
              </div>
              Start with your <b>65g regular meal carbs</b>.<br/>
              Applying <b>Walk (−25%)</b> lowers 65g by a quarter to <b>48.8g carbs</b>.<br/>
              48.8g &divide; 10g per unit Carb Ratio = <b>4.88 U for regular carbs</b>.<br/>
              <span style="font-size:11px; opacity:0.88;"><i>(On a <b>Sick +25%</b> day instead of a walk, 65g + 25% would be 81.3g &divide; 10 = 8.13 U.)</i></span>
            </div>

            <div class="worked-step-item">
              <div class="worked-step-top">
                <b>2. Slow Fat &amp; Protein Add-On (FPUs)</b>
                <span class="badge badge-orange" style="font-size:11px;">+1.12 U FPU</span>
              </div>
              (20g fat &times; 9 = 180 cal) + (30g protein &times; 4 = 120 cal) = <b>300 calories</b> &rarr; <b>3.0 FPUs</b>.<br/>
              At 50% scale (5g per FPU), that adds <b>+15g slow carbs</b>, adjusted by <b>Walk (−25%)</b> to <b>11.2g</b> &divide; 10 = <b>+1.12 U</b>.<br/>
              <i>Combined food insulin (Step 1 + Step 2) = 4.88 U + 1.12 U = <b>6.00 U</b> (60g total effective carbs).</i>
            </div>

            <div class="worked-step-item">
              <div class="worked-step-top">
                <b>3. Blood Sugar, Rising Arrow &amp; Active IOB</b>
                <span class="badge badge-blue" style="font-size:11px;">+0.75 U correction</span>
              </div>
              145 mg/dL now + 15 mg/dL (↗ rising arrow) = <b>160 mg/dL expected in 30 min</b>.<br/>
              That is <b>50 mg/dL above</b> your 110 target: 50 &divide; 50 Sensitivity = <b>+1.00 U</b>.<br/>
              Subtracting <b>0.25 U</b> of leftover active insulin leaves <b>+0.75 U net correction</b>.
            </div>

            <div class="worked-step-item">
              <div class="worked-step-top">
                <b>4. Total Dose &amp; Safety Limit</b>
                <span class="badge badge-green" style="font-size:11px;">6.75 U (Pump) · 6.5 U (Pen)</span>
              </div>
              4.88 U (carbs) + 1.12 U (fat &amp; protein) + 0.75 U (blood sugar) = <b>6.75 U</b> (or rounded down to <b>6.5 U</b> on a half-unit pen) — safely under your <b>15 U safety limit</b>.
            </div>

            <div class="worked-step-item">
              <div class="worked-step-top">
                <b>5. When to Give It (Pump vs. Pen Timeline)</b>
                <span class="badge badge-orange" style="font-size:11px;">85% Now / 15% Later</span>
              </div>
              <b>If using an Insulin Pump (0.05 U step):</b><br/>
              <span style="color:var(--blue); font-weight:700;">● Right Now (85%): 5.70 U</span> (15–20 min before eating) + <span style="color:var(--orange); font-weight:700;">● Extended Drip (15%): 1.05 U over 5.0 hours</span>.<br/>
              <div style="margin-top:6px; padding-top:6px; border-top:1px dashed var(--border-subtle);">
                <b>If using an Insulin Pen (0.5 U half-unit step):</b><br/>
                <span style="color:var(--blue); font-weight:700;">● Dose 1 · Mealtime (0h): 5.5 U</span> (15–20 min before eating)<br/>
                <span style="color:var(--orange); font-weight:700;">● Dose 2 · +2.5 to 3 hrs later: 1.0 U</span> (set a phone timer &amp; check CGM/blood sugar before injecting!)
              </div>
              <span style="display:block; margin-top:5px; font-size:11px; opacity:0.88;"><i>(Note: On extra-high-fat meals with <b>35g+ fat</b>, GlucoFox also shifts 25% of your regular meal carbs into the delayed/extended portion and advises dosing right at your first bite.)</i></span>
            </div>
          </div>

          <button type="button" class="video-promo-btn" style="margin-top:11px;" data-action="pick-resource-chapter" data-topic="fpu">
            <span style="font-size:18px;">🎬</span>
            <span style="text-align:start; flex:1;">
              <b style="display:block; font-size:12.5px;">Next: Watch the 1-Minute FPU Video</b>
              <span style="font-size:11px; opacity:0.88; font-weight:500;">See visually why rich meals rise 3–6 hours later</span>
            </span>
            <span>&rarr;</span>
          </button>
        </div>
      `;

    case 'fpu':
      return `
        ${renderFpuVideoEmbedHtml()}

        <p class="resource-p">
          Have you ever nailed the carb count for pizza, sushi with tempura, steak, or creamy pasta—looked totally in range 90 minutes later—and then climbed sharply <b>3 to 6 hours after eating</b>? Two biological mechanisms cause this:
        </p>
        <ul class="resource-list">
          <li><b>Late Gluconeogenesis &amp; Free Fatty Acids:</b> Dietary protein converts slowly into glucose over several hours, while dietary fat causes temporary post-meal insulin resistance 3–6 hours later.</li>
          <li><b>High-Fat Gastric Delay (Bell et al.):</b> Large fat loads (typically <code>&ge; 35g</code> fat) physically slow stomach emptying. Delivering 100% of rapid insulin upfront can cause an early dip at 1 hour followed by a stubborn rebound high at 4–6 hours.</li>
        </ul>

        <div class="resource-formula-callout">
          <b>How GlucoFox Calculates FPUs (in Plain Numbers):</b><br/>
          1. Multiply <b>Fat grams &times; 9</b> and <b>Protein grams &times; 4</b> to get fat-protein calories.<br/>
          2. Divide by <b>100</b> &rarr; every <b>100 calories = 1.0 FPU</b>.<br/>
          3. Full Warsaw scale (100%) treats <code>1 FPU = 10g</code> of slow carbs.<br/>
          4. <b>Adult Starting Scale (50%):</b> Dietitian <b>Katie Bartel, RD CDE</b> recommends starting gently at <b>50% scale</b> (<b>1 FPU = 5g</b> of slow carbs) to avoid late lows, adjusting only if 4–6h glucose still rises &gt;30 mg/dL (1.7 mmol/L).
        </div>

        <ul class="resource-list">
          <li><b>Activation Gates (Fat &ge; 15g or Prot &ge; 30g):</b> Keeps extended splits turned off on everyday lean meals (unless it's a low-carb protein meal like salmon/steak with <code>Carbs &lt; 10g</code> and <code>FPU &ge; 1.5</code>).</li>
          <li><b>Duration Tiers:</b> <code>1 FPU</code> &rarr; <b>3h</b> &middot; <code>2 FPU</code> &rarr; <b>4h</b> &middot; <code>3 FPU</code> &rarr; <b>5h</b> &middot; <code>&ge;4 FPU</code> &rarr; <b>6–8h</b>.</li>
          <li><b>Heavy-Fat Split (&ge; 35g Fat):</b> Suggests bolusing at first bite (<code>0 min</code>) and shifts <b>25% of meal carbs</b> into the extended portion.</li>
        </ul>
      `;

    case 'cgm':
      return `
        <p class="resource-p">
          A Blood Glucose reading of <code>130 mg/dL (7.2 mmol/L)</code> rising rapidly (<code>↑</code>) behaves very differently over a meal than <code>130 mg/dL</code> dropping rapidly (<code>↓</code>). Published endocrine society guidelines (Aleppo et al., Laffel et al.) translate CGM rate-of-change arrows into an expected <b>30-minute glucose shift</b> divided by your personal <b>ISF</b>:
        </p>
        <ul class="resource-list">
          <li><b><code>↘</code> Falling / <code>↗</code> Rising (1–2 mg/dL/min &middot; 0.06–0.11 mmol/L/min):</b> Moderate momentum; GlucoFox defaults conservatively to <b><code>15 mg/dL</code> (<code>0.8 mmol/L</code>)</b>.</li>
          <li><b><code>↓</code> Falling Fast / <code>↑</code> Rising Fast (&gt;2 mg/dL/min &middot; &gt;0.11 mmol/L/min):</b> Rapid momentum; GlucoFox defaults conservatively to <b><code>30 mg/dL</code> (<code>1.7 mmol/L</code>)</b>.</li>
          <li><b>Independent 4-Way Tuning:</b> You can set gentler upward additions (or <code>0</code>) to prevent stacking while keeping stronger downward protections on <code>↘</code> and <code>↓</code>.</li>
          <li><b>Critical Safety Rule:</b> Never apply upward arrows (<code>↗</code> or <code>↑</code>) within 30 minutes of eating low-rescue carbs—rebound arrows can cause secondary hypoglycemia.</li>
          <li><b>No CGM?</b> Toggle <b>CGM Trend Directions</b> to <b>Off</b> in Settings for a clean fingerstick-only calculator.</li>
        </ul>
      `;

    case 'sensitivity':
      return `
        <p class="resource-p">
          Real-life insulin sensitivity isn't static—physical activity makes insulin work <i>faster and stronger</i>, whereas illness, fever, or acute stress triggers counter-regulatory hormones that cause temporary <i>insulin resistance</i>:
        </p>
        <ul class="resource-list">
          <li><b>Light-to-Moderate Activity (e.g., Walk <code>−25%</code>):</b> Consensus Type 1 Diabetes exercise guidelines (Riddell et al., <i>The Lancet Diabetes &amp; Endocrinology</i>) commonly recommend <b><code>−20%</code> to <code>−30%</code></b> less meal insulin when brisk walking or errands fall within 2 hours of eating.</li>
          <li><b>Workouts &amp; Training (e.g., Gym <code>−40%</code>):</b> Sustained aerobic or mixed workouts within 2 hours of eating commonly require <b><code>−35%</code> to <code>−50%</code></b> less meal insulin (often paired with temporary basal reduction or Exercise Mode on pumps).</li>
          <li><b>Illness &amp; Resistance Days (e.g., Sick <code>+25%</code>):</b> Colds, viral illness, stress, or luteal-phase hormone shifts frequently boost meal insulin requirements by <b><code>+15%</code> to <code>+30%</code></b>. Always check ketones when ill and follow your clinic's Sick-Day rules.</li>
          <li><b>Fully Customizable:</b> In Step 6 (Sensitivity), tap <code>−</code> (Reduce) or <code>+</code> (Increase) on any preset to tailor modes for your own life, or toggle Sensitivity Modes off completely.</li>
        </ul>
      `;

    case 'pumps-pens':
      return `
        <p class="resource-p">
          Insulin pumps can drip an extended bolus continuously over 3–8 hours, whereas insulin pens deliver discrete injections. Clinical trials (<b>Campbell et al., <i>Diabetes Care</i> 2016</b>) and <b>ISPAD / NHS / Katie Bartel RD</b> guidelines recommend replicating an extended bolus on pens with a <b>Timed Split Injection</b>:
        </p>
        <ul class="resource-list" style="margin-bottom:12px;">
          <li><b>Insulin Pumps (Extended / Dual-Wave Bolus):</b> Program the <b>Immediate % / Extended %</b> and <b>Duration Hours</b> shown on the Blue/Orange split bar. <i>(On Automated/AID pumps where extended boluses are disabled in auto mode, many users briefly use Manual Mode for heavy FPU meals or log delayed slow-carb entries per their clinician's advice.)</i></li>
          <li><b>Why Timed Delayed Pen Injections Work:</b> Standard rapid-acting pen insulin peaks <b>60–90 minutes after injection</b> and fades by 3–4 hours. Taking a smaller follow-up pen dose <b>1.5 to 3 hours after starting a rich meal</b> places its peak right at hours <b>2.5 to 4.5</b>—catching the late fat/protein rise without causing an early low!</li>
        </ul>

        <div class="resource-formula-callout">
          <b>🖊️ GlucoFox Pen Split-Dose Timeline (Automatic in Pen Mode):</b><br/>
          &bull; <b>Dose 1 — At Mealtime (0h):</b> Give the <b>Blue (Immediate)</b> dose before eating (or right at first bite when fat &ge; 35g).<br/>
          &bull; <b>1.0–1.99 FPUs (3h tail):</b> Give <b>Dose 2</b> at <b>+1.5 hours</b> (90 min after first bite).<br/>
          &bull; <b>2.0–2.99 FPUs (4h tail):</b> Give <b>Dose 2</b> at <b>+2 hours</b> after first bite.<br/>
          &bull; <b>3.0–3.99 FPUs (5h tail, e.g. pizza):</b> Give <b>Dose 2</b> at <b>+2.5 to 3 hours</b> after first bite.<br/>
          &bull; <b>4.0+ FPUs (6–8h heavy meal):</b> Give <b>Dose 2</b> at <b>+3 hours</b> (or split larger delayed doses &ge;2 U across <b>+2 hours</b> and <b>+4 hours</b>).
        </div>

        <ul class="resource-list">
          <li><b>Essential Pen Safety Check:</b> Unlike a pump drip that can be canceled mid-way, a pen injection cannot be undone. Always set a phone reminder and <b>check your CGM or blood sugar before injecting Dose 2</b>—if glucose is dropping or below ~95 mg/dL (5.3 mmol/L), hold or reduce the follow-up shot.</li>
          <li><b>Exact Pen Dial Rounding:</b> Every shot on the Pen Timeline automatically rounds to your exact pen increment (<code>0.1 U</code> smart pen, <code>0.5 U</code> half-unit pen, or <code>1.0 U</code> whole-unit pen).</li>
        </ul>
      `;

    case 'references':
    default:
      return `
        <div class="ref-links-list" style="margin-top:2px;">
          <a class="ref-link-item" href="https://www.katiebartel.ca/2021/08/12/calculating-fat-protein-math-for-type-1-diabetes/" target="_blank" rel="noopener noreferrer">
            <div class="ref-link-title">Katie Bartel, RD CDE (2021) &nearr;</div>
            <div class="ref-link-sub"><i>Calculating Fat &amp; Protein Math for Type 1 Diabetes</i> — Practical adult 50% FPU scaling &amp; extended duration tiers.</div>
          </a>

          <a class="ref-link-item" href="https://doi.org/10.2337/dc16-0709" target="_blank" rel="noopener noreferrer">
            <div class="ref-link-title">Campbell MD, Walker M, King D, et al. (2016) &middot; <i>Diabetes Care</i> &nearr;</div>
            <div class="ref-link-sub"><i>Secondary Postprandial Bolus Injection at 3 Hours on MDI</i> — Clinical trial demonstrating timed delayed pen injections prevent late high-fat hyperglycemia without hypoglycemia.</div>
          </a>

          <a class="ref-link-item" href="https://pubmed.ncbi.nlm.nih.gov/22040840/" target="_blank" rel="noopener noreferrer">
            <div class="ref-link-title">Pańkowska E, Błazik M, Groele L (2012) &middot; <i>Pediatric Diabetes</i> &nearr;</div>
            <div class="ref-link-sub"><i>Warsaw Fat-Protein Unit (FPU) Method</i> — Foundational 100 kcal Fat-Protein Unit clinical trial.</div>
          </a>

          <a class="ref-link-item" href="https://pubmed.ncbi.nlm.nih.gov/25904804/" target="_blank" rel="noopener noreferrer">
            <div class="ref-link-title">Bell KJ, Smart CE, Steil GM, et al. (2015) &middot; <i>Diabetes Care</i> &nearr;</div>
            <div class="ref-link-sub"><i>Impact of fat, protein, and glycemic index on postprandial glucose control in Type 1 Diabetes.</i></div>
          </a>

          <a class="ref-link-item" href="https://pubmed.ncbi.nlm.nih.gov/29344577/" target="_blank" rel="noopener noreferrer">
            <div class="ref-link-title">Aleppo G, Laffel LM, Ahmann AJ, et al. (2017) &middot; <i>J Endocr Soc</i> &nearr;</div>
            <div class="ref-link-sub"><i>A Practical Approach to Using Trend Arrows on Continuous Glucose Monitoring Systems in Adults.</i></div>
          </a>

          <a class="ref-link-item" href="https://pubmed.ncbi.nlm.nih.gov/28126459/" target="_blank" rel="noopener noreferrer">
            <div class="ref-link-title">Riddell MC, Gallen IW, Smart CE, et al. (2017) &middot; <i>Lancet Diabetes Endocrinol</i> &nearr;</div>
            <div class="ref-link-sub"><i>Exercise management in type 1 diabetes: a consensus statement.</i></div>
          </a>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:4px;">
            <a class="btn-ghost" style="text-decoration:none; font-size:12px;" href="./disclaimer.html" target="_blank" rel="noopener noreferrer">⚖️ Clinical Disclaimer</a>
            <a class="btn-ghost" style="text-decoration:none; font-size:12px;" href="./privacy.html" target="_blank" rel="noopener noreferrer">🔒 Privacy Policy</a>
          </div>
          <a class="btn-ghost" style="text-decoration:none; font-size:12.5px; width:100%;" href="https://github.com/pbritosa/glucofox" target="_blank" rel="noopener noreferrer">
            💻 View Open-Source Code on GitHub (AGPLv3) &nearr;
          </a>
        </div>
      `;
  }
}

export function renderResourcesLibraryViewHtml(
  activeTopic = 'glossary',
  returnTarget = 'calc',
  returnLabel = 'Calculator',
  fromSetupMode = false,
  lang = 'en',
  returnRightBadge = null
) {
  const cleanId = normalizeResourceTopic(activeTopic);
  const glossary = getGlossaryItems(lang);
  const arr = dirArrows(lang);
  const rightBadgeText = returnRightBadge !== null ? returnRightBadge : t(lang, 'draftSaved');

  // 1. GLOSSARY OVERVIEW PAGE (2-Line Summary Cards of All Guides!)
  if (cleanId === 'glossary') {
    return `
      ${fromSetupMode ? `
        <button type="button" class="learning-return-banner" data-action="nav" data-target="${returnTarget}">
          <span>${arr.back} ${returnLabel}</span>
          <span style="font-size:11px; opacity:0.88; font-weight:600;">${rightBadgeText}</span>
        </button>
      ` : ''}

      <div class="card learning-center-header-card">
        <div style="display:flex; align-items:center; justify-content:space-between; gap:10px;">
          <div style="display:flex; align-items:center; gap:10px;">
            <div class="learning-book-badge">📖</div>
            <div>
              <div style="font-size:16.5px; font-weight:800; letter-spacing:-0.015em;">${t(lang, 'lcTitle')}</div>
              <div style="font-size:12px; color:var(--text-secondary); line-height:1.4; margin-top:2px;">
                ${t(lang, 'lcGlossarySub')}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="glossary-card-list">
        ${glossary.map(item => `
          <button type="button" class="glossary-card-btn" data-action="pick-resource-chapter" data-topic="${item.id}">
            <div class="glossary-icon-box">${item.icon}</div>
            <div class="glossary-text-col">
              <div class="glossary-title-row">
                <span class="glossary-card-title">${item.title}</span>
                <span class="glossary-mini-badge ${item.id === 'fpu' ? 'is-video' : ''}">${item.badge}</span>
              </div>
              <div class="glossary-card-summary">${item.summary}</div>
            </div>
            <span class="glossary-chevron" aria-hidden="true">&rsaquo;</span>
          </button>
        `).join('')}
      </div>
    `;
  }

  // 2. INDIVIDUAL GUIDE VIEW (With Clear Dark-Mode-Proof Topic Switcher Button + Back to Glossary!)
  const idx = RESOURCE_CHAPTERS.findIndex(c => c.id === cleanId);
  const chapterMeta = RESOURCE_CHAPTERS[idx >= 0 ? idx : 0];
  const currentGlossaryItem = glossary.find(g => g.id === chapterMeta.id) || glossary[0];
  const prevChap = idx > 0 ? RESOURCE_CHAPTERS[idx - 1] : null;
  const nextChap = idx < RESOURCE_CHAPTERS.length - 1 ? RESOURCE_CHAPTERS[idx + 1] : null;

  return `
    ${fromSetupMode ? `
      <button type="button" class="learning-return-banner" data-action="nav" data-target="${returnTarget}">
        <span>${arr.back} ${returnLabel}</span>
        <span style="font-size:11px; opacity:0.88; font-weight:600;">${rightBadgeText}</span>
      </button>
    ` : ''}

    <!-- Distinct Warm Editorial Header + High-Contrast Topic Picker Button -->
    <div class="card learning-center-header-card">
      <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:11px;">
        <div style="display:flex; align-items:center; gap:9px;">
          <div class="learning-book-badge">📖</div>
          <div style="font-size:15px; font-weight:800; letter-spacing:-0.015em;">${t(lang, 'lcTitle')}</div>
        </div>
        <button type="button" class="btn-all-guides" data-action="pick-resource-chapter" data-topic="glossary">
          ${arr.back} ${t(lang, 'lcAllGuidesBtn')}
        </button>
      </div>

      <!-- Unmistakable Button-Styled Dropdown (Bright Up/Down Arrow Badge in Dark & Light Mode!) -->
      <div class="topic-picker-btn-wrap">
        <div class="topic-picker-visual">
          <div style="min-width:0; flex:1;">
            <span class="topic-picker-kicker">${t(lang, 'lcChooseTopicLbl')} (${idx + 1}/${RESOURCE_CHAPTERS.length})</span>
            <span class="topic-picker-current">${currentGlossaryItem.icon} ${currentGlossaryItem.title}</span>
          </div>
          <span class="topic-picker-arrows-pill" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m7 15 5 5 5-5"/><path d="m7 9 5-5 5 5"/></svg>
          </span>
        </div>
        <select id="sel-learning-topic" class="topic-picker-native-overlay" aria-label="${t(lang, 'lcChooseTopicLbl')}">
          ${glossary.map((g, i) => `
            <option value="${g.id}" ${g.id === chapterMeta.id ? 'selected' : ''}>
              ${i + 1}. ${g.title}
            </option>
          `).join('')}
        </select>
      </div>
    </div>

    <!-- Active Single Guide Article -->
    <div class="card resource-article-card learning-article-accent">
      <div class="section-eyebrow ${chapterMeta.eyebrowClass}">${chapterMeta.eyebrow}</div>
      <h2 class="resource-h3" style="font-size:18.5px; margin-bottom:10px;">${currentGlossaryItem.title}</h2>
      ${renderChapterBodyHtml(chapterMeta.id)}
    </div>

    <!-- Bottom Prev / Next Guide Navigation -->
    <div class="wizard-footer-row">
      ${prevChap ? `
        <button type="button" class="btn-ghost wizard-nav-btn" data-action="pick-resource-chapter" data-topic="${prevChap.id}">
          ${arr.back} ${t(lang, 'lcPrevGuide')}
        </button>
      ` : `
        <button type="button" class="btn-ghost wizard-nav-btn" data-action="pick-resource-chapter" data-topic="glossary">
          ${arr.back} ${t(lang, 'lcAllGuidesBtn')}
        </button>
      `}

      ${nextChap ? `
        <button type="button" class="btn-recalc wizard-nav-btn" style="background:var(--orange-soft); color:var(--orange);" data-action="pick-resource-chapter" data-topic="${nextChap.id}">
          ${t(lang, 'lcNextGuide')} ${arr.next}
        </button>
      ` : `
        <button type="button" class="btn-primary-blue wizard-nav-btn" data-action="pick-resource-chapter" data-topic="glossary">
          ${t(lang, 'lcDoneBtn')} &middot; ${t(lang, 'lcAllGuidesBtn')}
        </button>
      `}
    </div>
  `;
}
