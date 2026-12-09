import { BedSummaryItem, StockRecord } from '../types';
import { parseSupplies } from './csvExportHelper';

export interface AvgMetric {
  totalQty: number;
  uniqueDays: number;
  avgDay: string;
  avgMonth: number;
}

export interface PatientSummaryPngOptions {
  personName: string;
  items: BedSummaryItem[];
  filterMode?: 'all' | 'low' | 'borrowed';
  diaperAvg?: AvgMetric | null;
  underpadAvg?: AvgMetric | null;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number | [number, number, number, number]
) {
  const radii = typeof r === 'number' ? [r, r, r, r] : r;
  const [tl, tr, br, bl] = radii;
  ctx.beginPath();
  ctx.moveTo(x + tl, y);
  ctx.lineTo(x + w - tr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + tr);
  ctx.lineTo(x + w, y + h - br);
  ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
  ctx.lineTo(x + bl, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - bl);
  ctx.lineTo(x, y + tl);
  ctx.quadraticCurveTo(x, y, x + tl, y);
  ctx.closePath();
}

function loadSafeImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(null);
      }
    }, 3000);

    if (!src.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }

    img.onload = () => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolve(img);
      }
    };
    img.onerror = () => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolve(null);
      }
    };
    img.src = src;
  });
}

function fitTextWithEllipsis(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let trimmed = text;
  while (trimmed.length > 1 && ctx.measureText(trimmed + '...').width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return trimmed + '...';
}

export async function exportPatientSummaryToPng({
  personName,
  items,
  filterMode = 'all',
  diaperAvg = null,
  underpadAvg = null,
}: PatientSummaryPngOptions): Promise<string> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // continue even if font loading throws
    }
  }

  // Preload item images safely in parallel
  const loadedImages = new Map<string, HTMLImageElement>();
  await Promise.all(
    items.map(async (item) => {
      if (item.image) {
        const img = await loadSafeImage(item.image);
        if (img) loadedImages.set(item.name, img);
      }
    })
  );

  const scale = 2; // 2x Retina sharpness
  const width = 820;
  const padX = 28;
  const contentWidth = width - padX * 2;

  const headerH = 136;
  const statsRowH = 68;
  const cardH = 66;
  const cardGap = 10;
  const hasItems = items.length > 0;
  const cardsSectionH = hasItems
    ? items.length * cardH + Math.max(0, items.length - 1) * cardGap
    : 92;

  const showAvgSection = Boolean(diaperAvg || underpadAvg);
  const avgSectionH = showAvgSection ? 142 : 0;
  const footerH = 44;

  const totalHeight =
    padX +
    headerH +
    16 +
    statsRowH +
    18 +
    cardsSectionH +
    (showAvgSection ? 18 + avgSectionH : 0) +
    18 +
    footerH +
    16;

  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = totalHeight * scale;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('ไม่สามารถสร้าง Canvas สำหรับส่งออกไฟล์ PNG ได้');
  }

  ctx.scale(scale, scale);

  const fontFamily = '"Sarabun", "Noto Sans Thai", system-ui, -apple-system, sans-serif';

  // Background
  ctx.fillStyle = '#faf7fd';
  ctx.fillRect(0, 0, width, totalHeight);

  // Subtle outer card frame
  drawRoundedRect(ctx, 10, 10, width - 20, totalHeight - 20, 24);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#e9d5ff';
  ctx.stroke();

  let cursorY = padX;

  // 1. Header Banner
  const headerGrad = ctx.createLinearGradient(padX, cursorY, padX + contentWidth, cursorY + headerH);
  headerGrad.addColorStop(0, '#7e22ce');
  headerGrad.addColorStop(0.55, '#6d28d9');
  headerGrad.addColorStop(1, '#4f46e5');
  drawRoundedRect(ctx, padX, cursorY, contentWidth, headerH, 20);
  ctx.fillStyle = headerGrad;
  ctx.fill();

  const now = new Date();
  const dateStr = now.toLocaleDateString('th-TH', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const timeStr = now.toLocaleTimeString('th-TH', {
    hour: '2-digit',
    minute: '2-digit',
  });

  // Left side of Header
  ctx.fillStyle = '#e9d5ff';
  ctx.font = `600 13px ${fontFamily}`;
  ctx.textBaseline = 'top';
  ctx.fillText('หอผู้ป่วยผู้สูงอายุ (Aging Ward) • รายงานสรุปยอดคงเหลือ', padX + 22, cursorY + 18);

  ctx.fillStyle = '#ffffff';
  ctx.font = `700 24px ${fontFamily}`;
  ctx.fillText(
    fitTextWithEllipsis(ctx, `ผู้ป่วย: ${personName}`, contentWidth - 260),
    padX + 22,
    cursorY + 42
  );

  // Filter & Timestamp line
  const filterLabel =
    filterMode === 'low'
      ? 'ตัวกรอง: เฉพาะใกล้หมด'
      : filterMode === 'borrowed'
      ? 'ตัวกรอง: เฉพาะยืมแผนก'
      : 'ตัวกรอง: รายการทั้งหมด';

  ctx.fillStyle = '#f3e8ff';
  ctx.font = `500 13px ${fontFamily}`;
  ctx.fillText(
    `ข้อมูล ณ วันที่ ${dateStr} เวลา ${timeStr} น.   •   ${filterLabel}`,
    padX + 22,
    cursorY + 86
  );

  // Right side Patient Total Pill in Header
  const pillW = 175;
  const pillH = 74;
  const pillX = padX + contentWidth - pillW - 20;
  const pillY = cursorY + (headerH - pillH) / 2;
  drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 16);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#f3e8ff';
  ctx.font = `600 12px ${fontFamily}`;
  ctx.fillText('รายการที่แสดง', pillX + pillW / 2, pillY + 14);
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 26px ${fontFamily}`;
  ctx.fillText(`${items.length} รายการ`, pillX + pillW / 2, pillY + 34);
  ctx.textAlign = 'left';

  cursorY += headerH + 16;

  // 2. Quick Status Metrics Row (3 columns)
  const borrowedCount = items.filter((i) => i.isBorrowed).length;
  const lowCount = items.filter((i) => i.isLow && !i.isBorrowed).length;
  const normalCount = items.length - borrowedCount - lowCount;

  const boxGap = 12;
  const boxW = (contentWidth - boxGap * 2) / 3;

  const statsBoxes = [
    {
      label: 'พร้อมใช้งาน / ปกติ',
      value: `${normalCount} รายการ`,
      bg: '#ecfdf5',
      border: '#a7f3d0',
      labelColor: '#047857',
      valColor: '#065f46',
    },
    {
      label: 'ใกล้หมด (ถึงเกณฑ์เตือน)',
      value: `${lowCount} รายการ`,
      bg: '#fffbeb',
      border: '#fde68a',
      labelColor: '#b45309',
      valColor: '#92400e',
    },
    {
      label: 'ยืมแผนก (ติดลบ)',
      value: `${borrowedCount} รายการ`,
      bg: '#fff1f2',
      border: '#fecdd3',
      labelColor: '#be123c',
      valColor: '#9f1239',
    },
  ];

  statsBoxes.forEach((box, idx) => {
    const bx = padX + idx * (boxW + boxGap);
    drawRoundedRect(ctx, bx, cursorY, boxW, statsRowH, 14);
    ctx.fillStyle = box.bg;
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = box.border;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = box.labelColor;
    ctx.font = `600 12px ${fontFamily}`;
    ctx.fillText(box.label, bx + boxW / 2, cursorY + 13);

    ctx.fillStyle = box.valColor;
    ctx.font = `800 20px ${fontFamily}`;
    ctx.fillText(box.value, bx + boxW / 2, cursorY + 34);
  });
  ctx.textAlign = 'left';

  cursorY += statsRowH + 18;

  // 3. Item Cards List
  if (!hasItems) {
    drawRoundedRect(ctx, padX, cursorY, contentWidth, cardsSectionH, 16);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#e2e8f0';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#64748b';
    ctx.font = `600 16px ${fontFamily}`;
    ctx.fillText('ไม่พบรายการของใช้ตามตัวกรองที่เลือก', padX + contentWidth / 2, cursorY + 36);
    ctx.textAlign = 'left';
    cursorY += cardsSectionH;
  } else {
    items.forEach((item, idx) => {
      const cardY = cursorY + idx * (cardH + cardGap);
      const isBorrowed = item.isBorrowed;
      const isLow = item.isLow && !isBorrowed;

      // Card background
      drawRoundedRect(ctx, padX, cardY, contentWidth, cardH, 14);
      if (isBorrowed) {
        ctx.fillStyle = '#4c0519';
      } else if (isLow) {
        ctx.fillStyle = '#fffbeb';
      } else {
        ctx.fillStyle = '#ffffff';
      }
      ctx.fill();

      ctx.lineWidth = 1;
      ctx.strokeStyle = isBorrowed ? '#e11d48' : isLow ? '#fcd34d' : '#ede9fe';
      ctx.stroke();

      // Left accent stripe for Borrowed / Low
      if (isBorrowed || isLow) {
        drawRoundedRect(ctx, padX, cardY, 6, cardH, [14, 0, 0, 14]);
        ctx.fillStyle = isBorrowed ? '#e11d48' : '#f59e0b';
        ctx.fill();
      }

      let leftOffset = padX + 18;

      // Optional Item Thumbnail
      const img = loadedImages.get(item.name);
      if (img) {
        const thumbSize = 44;
        const thumbY = cardY + (cardH - thumbSize) / 2;
        ctx.save();
        drawRoundedRect(ctx, leftOffset, thumbY, thumbSize, thumbSize, 10);
        ctx.clip();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(leftOffset, thumbY, thumbSize, thumbSize);
        ctx.drawImage(img, leftOffset, thumbY, thumbSize, thumbSize);
        ctx.restore();

        drawRoundedRect(ctx, leftOffset, thumbY, thumbSize, thumbSize, 10);
        ctx.lineWidth = 1;
        ctx.strokeStyle = isBorrowed ? '#9f1239' : '#e9d5ff';
        ctx.stroke();

        leftOffset += thumbSize + 14;
      }

      // Item Name + Unit + Status Badge
      const rightAreaW = 140;
      const maxTextW = padX + contentWidth - rightAreaW - leftOffset - 12;

      ctx.fillStyle = isBorrowed ? '#ffffff' : '#0f172a';
      ctx.font = `700 16px ${fontFamily}`;
      const displayName = fitTextWithEllipsis(ctx, `${item.name} (${item.unit})`, maxTextW);
      ctx.fillText(displayName, leftOffset, cardY + 13);

      // Status Pill below item name
      let badgeText = 'พร้อมใช้งาน';
      let badgeBg = '#ecfdf5';
      let badgeBorder = '#a7f3d0';
      let badgeColor = '#065f46';

      if (isBorrowed) {
        badgeText = 'ยืมแผนก';
        badgeBg = '#881337';
        badgeBorder = '#be123c';
        badgeColor = '#ffe4e6';
      } else if (item.isBedsideActive) {
        badgeText = 'กำลังเปิดใช้งานข้างเตียง';
        badgeBg = '#f3e8ff';
        badgeBorder = '#d8b4fe';
        badgeColor = '#6b21a8';
      } else if (isLow) {
        badgeText = `ใกล้หมด (เกณฑ์เตือน ≤ ${item.threshold} ${item.unit})`;
        badgeBg = '#fef3c7';
        badgeBorder = '#fcd34d';
        badgeColor = '#92400e';
      }

      ctx.font = `600 11.5px ${fontFamily}`;
      const badgeTextW = ctx.measureText(badgeText).width;
      const badgeW = badgeTextW + 18;
      const badgeH = 22;
      const badgeY = cardY + 37;

      drawRoundedRect(ctx, leftOffset, badgeY, badgeW, badgeH, 11);
      ctx.fillStyle = badgeBg;
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = badgeBorder;
      ctx.stroke();

      ctx.fillStyle = badgeColor;
      ctx.fillText(badgeText, leftOffset + 9, badgeY + 4);

      // Right Quantity Display
      const qtyX = padX + contentWidth - 20;
      ctx.textAlign = 'right';
      ctx.fillStyle = isBorrowed ? '#ffffff' : isLow ? '#d97706' : '#059669';
      ctx.font = `800 22px ${fontFamily}`;
      ctx.fillText(`${item.quantity}`, qtyX, cardY + 13);

      ctx.fillStyle = isBorrowed ? '#fecdd3' : '#64748b';
      ctx.font = `500 12px ${fontFamily}`;
      ctx.fillText(item.unit, qtyX, cardY + 41);
      ctx.textAlign = 'left';
    });

    cursorY += cardsSectionH;
  }

  // 4. Average Consumption Analysis Section (if present)
  if (showAvgSection) {
    cursorY += 18;
    drawRoundedRect(ctx, padX, cursorY, contentWidth, avgSectionH, 16);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#e9d5ff';
    ctx.stroke();

    ctx.fillStyle = '#6b21a8';
    ctx.font = `700 14px ${fontFamily}`;
    ctx.fillText(`อัตราเฉลี่ยการเบิกใช้ (${personName})`, padX + 18, cursorY + 14);

    ctx.strokeStyle = '#f3e8ff';
    ctx.beginPath();
    ctx.moveTo(padX + 18, cursorY + 38);
    ctx.lineTo(padX + contentWidth - 18, cursorY + 38);
    ctx.stroke();

    const avgBoxW = (contentWidth - 36 - 14) / 2;
    const avgBoxH = 84;
    const avgBoxY = cursorY + 46;

    const avgEntries = [
      {
        title: 'แพมเพิส (ผู้ใหญ่)',
        unit: 'ชิ้น',
        metric: diaperAvg,
        emptyText: 'ยังไม่มีประวัติการเบิกแพมเพิส',
      },
      {
        title: 'แผ่นรองซับ (Underpads)',
        unit: 'แผ่น',
        metric: underpadAvg,
        emptyText: 'ยังไม่มีประวัติการเบิกแผ่นรองซับ',
      },
    ];

    avgEntries.forEach((entry, idx) => {
      const ax = padX + 18 + idx * (avgBoxW + 14);
      drawRoundedRect(ctx, ax, avgBoxY, avgBoxW, avgBoxH, 12);
      ctx.fillStyle = '#faf5ff';
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#f3e8ff';
      ctx.stroke();

      ctx.fillStyle = '#581c87';
      ctx.font = `700 13px ${fontFamily}`;
      ctx.fillText(entry.title, ax + 14, avgBoxY + 12);

      if (entry.metric) {
        ctx.textAlign = 'right';
        ctx.fillStyle = '#7e22ce';
        ctx.font = `600 11.5px ${fontFamily}`;
        ctx.fillText(`เบิกไปแล้ว ${entry.metric.totalQty} ${entry.unit}`, ax + avgBoxW - 14, avgBoxY + 13);
        ctx.textAlign = 'left';

        ctx.fillStyle = '#334155';
        ctx.font = `500 12.5px ${fontFamily}`;
        ctx.fillText('เฉลี่ยต่อวัน:', ax + 14, avgBoxY + 36);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#7e22ce';
        ctx.font = `700 14px ${fontFamily}`;
        ctx.fillText(`${entry.metric.avgDay} ${entry.unit}/วัน`, ax + avgBoxW - 14, avgBoxY + 35);
        ctx.textAlign = 'left';

        ctx.fillStyle = '#334155';
        ctx.font = `500 12.5px ${fontFamily}`;
        ctx.fillText('ประมาณการ 30 วัน:', ax + 14, avgBoxY + 58);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#6b21a8';
        ctx.font = `700 13px ${fontFamily}`;
        ctx.fillText(`${entry.metric.avgMonth} ${entry.unit}/เดือน`, ax + avgBoxW - 14, avgBoxY + 58);
        ctx.textAlign = 'left';
      } else {
        ctx.fillStyle = '#94a3b8';
        ctx.font = `500 12px ${fontFamily}`;
        ctx.fillText(entry.emptyText, ax + 14, avgBoxY + 42);
      }
    });

    cursorY += avgSectionH;
  }

  // 5. Footer Credit
  cursorY += 18;
  drawRoundedRect(ctx, padX, cursorY, contentWidth, footerH, 12);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#f1f5f9';
  ctx.stroke();

  ctx.fillStyle = '#64748b';
  ctx.font = `600 12px ${fontFamily}`;
  ctx.fillText('ผู้พัฒนาแอพพลิเคชั่น: อมราพร หงษ์น้อย', padX + 16, cursorY + 14);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#7e22ce';
  ctx.font = `600 12px ${fontFamily}`;
  ctx.fillText('Aging Ward • Mahidol University', padX + contentWidth - 16, cursorY + 14);
  ctx.textAlign = 'left';

  // Trigger download cleanly
  const safePerson = personName.replace(/[\\/:*?"<>|]/g, '_');
  const fileDate = now.toISOString().slice(0, 10);
  const filename = `สรุปยอด_${safePerson}_${fileDate}.png`;

  const blob: Blob | null = await new Promise((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png', 1.0)
  );

  if (blob) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  } else {
    const dataUrl = canvas.toDataURL('image/png', 1.0);
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return filename;
}

export interface ProcedureSummaryPngOptions {
  records: StockRecord[];
  personName: string;
}

const PROC_CATEGORY_LABELS: Record<string, string> = {
  oxygen: 'การให้ออกซิเจน',
  ng: 'ใส่สายยาง NG',
  suction: 'การดูดเสมหะ (Suction)',
  wound: 'ทำแผล',
  catheter: 'ใส่สายสวนปัสสาวะ (F/C)',
  bronchodilator: 'พ่นยาขยายหลอดลม (ใช้ออกซิเจนติดผนัง)',
  injection: 'ฉีดยา (IV/IM/SC)',
};

function formatThaiDateFromIso(isoTimestamp: string): string {
  if (!isoTimestamp) return '';
  const d = new Date(isoTimestamp);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleDateString('th-TH', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatThaiDateTimeFromIso(isoTimestamp: string): { dateStr: string; timeStr: string } {
  if (!isoTimestamp) return { dateStr: 'ไม่ระบุวันที่', timeStr: '' };
  const d = new Date(isoTimestamp);
  if (isNaN(d.getTime())) return { dateStr: 'ไม่ระบุวันที่', timeStr: '' };
  return {
    dateStr: d.toLocaleDateString('th-TH', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
    timeStr: d.toLocaleTimeString('th-TH', {
      hour: '2-digit',
      minute: '2-digit',
    }),
  };
}

function segmentTextTokens(text: string): string[] {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized) return [];

  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    try {
      const SegmenterCtor = (
        Intl as unknown as {
          Segmenter: new (
            locale: string,
            options: { granularity: 'word' | 'grapheme' }
          ) => { segment: (input: string) => Iterable<{ segment: string }> };
        }
      ).Segmenter;
      const wordSeg = new SegmenterCtor('th', { granularity: 'word' });
      return Array.from(wordSeg.segment(normalized), (s) => s.segment);
    } catch {
      // fall through
    }
  }
  return normalized.split(/( +)/);
}

function segmentGraphemes(text: string): string[] {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    try {
      const SegmenterCtor = (
        Intl as unknown as {
          Segmenter: new (
            locale: string,
            options: { granularity: 'word' | 'grapheme' }
          ) => { segment: (input: string) => Iterable<{ segment: string }> };
        }
      ).Segmenter;
      const graphSeg = new SegmenterCtor('th', { granularity: 'grapheme' });
      return Array.from(graphSeg.segment(text), (s) => s.segment);
    } catch {
      // fall through
    }
  }
  return Array.from(text);
}

interface LabeledWrappedBlock {
  label: string;
  labelColor: string;
  labelWidth: number;
  valueColor: string;
  lines: string[];
}

function buildLabeledWrappedBlock(
  ctx: CanvasRenderingContext2D,
  label: string,
  value: string,
  labelFont: string,
  valueFont: string,
  labelColor: string,
  valueColor: string,
  maxWidth: number
): LabeledWrappedBlock {
  ctx.font = labelFont;
  const labelWidth = ctx.measureText(label).width;

  ctx.font = valueFont;
  const firstMaxW = Math.max(80, maxWidth - labelWidth - 6);
  const restMaxW = Math.max(80, maxWidth - 12);

  const tokens = segmentTextTokens(value);
  const lines: string[] = [];
  let current = '';

  const currentLimit = () => (lines.length === 0 ? firstMaxW : restMaxW);

  for (const token of tokens) {
    const candidate = current + token;
    if (ctx.measureText(candidate).width <= currentLimit()) {
      current = candidate;
    } else {
      if (current.trim()) {
        lines.push(current.trimEnd());
        current = '';
      }
      const trimmedToken = token.trimStart();
      if (!trimmedToken) continue;

      if (ctx.measureText(trimmedToken).width <= currentLimit()) {
        current = trimmedToken;
      } else {
        for (const ch of segmentGraphemes(trimmedToken)) {
          if (ctx.measureText(current + ch).width <= currentLimit()) {
            current += ch;
          } else {
            if (current) lines.push(current);
            current = ch;
          }
        }
      }
    }
  }
  if (current.trim()) {
    lines.push(current.trimEnd());
  }

  return {
    label,
    labelColor,
    labelWidth,
    valueColor,
    lines: lines.length > 0 ? lines : ['-'],
  };
}

export async function exportProcedureSummaryToPng({
  records,
  personName,
}: ProcedureSummaryPngOptions): Promise<string> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // continue even if font loading throws
    }
  }

  const procRecords = records
    .filter((r) => r.record_type === 'procedure' && r.person_name === personName)
    .sort((a, b) => (a.timestamp || '').localeCompare(b.timestamp || ''));

  // 1. Aggregate by Procedure Category
  const categoryMap: Record<
    string,
    {
      name: string;
      recordCount: number;
      totalTimes: number;
      suppliesCount: number;
      woundLocations: Set<string>;
    }
  > = {};

  // 2. Aggregate by Supplies Used
  const supplyMap: Record<
    string,
    {
      name: string;
      unit: string;
      totalQty: number;
      procedures: Record<string, number>;
    }
  > = {};

  let grandTotalProcTimes = 0;
  let grandTotalSuppliesQty = 0;

  procRecords.forEach((r) => {
    const catName =
      (r.item_name && r.item_name.trim()) ||
      (r.procedure_category && PROC_CATEGORY_LABELS[r.procedure_category]) ||
      'หัตถการอื่นๆ';

    const times = Number(r.procedure_count) > 0 ? Number(r.procedure_count) : 1;
    grandTotalProcTimes += times;

    if (!categoryMap[catName]) {
      categoryMap[catName] = {
        name: catName,
        recordCount: 0,
        totalTimes: 0,
        suppliesCount: 0,
        woundLocations: new Set<string>(),
      };
    }
    categoryMap[catName].recordCount += 1;
    categoryMap[catName].totalTimes += times;

    if (r.wound_location && r.wound_location.trim()) {
      categoryMap[catName].woundLocations.add(r.wound_location.trim());
    }

    const supplies = parseSupplies(r.supplies_used);
    supplies.forEach((sup) => {
      categoryMap[catName].suppliesCount += sup.quantity;
      grandTotalSuppliesQty += sup.quantity;

      if (!supplyMap[sup.name]) {
        supplyMap[sup.name] = {
          name: sup.name,
          unit: sup.unit,
          totalQty: 0,
          procedures: {},
        };
      }
      supplyMap[sup.name].totalQty += sup.quantity;
      supplyMap[sup.name].procedures[catName] =
        (supplyMap[sup.name].procedures[catName] || 0) + sup.quantity;
    });
  });

  const sortedCategories = Object.values(categoryMap).sort(
    (a, b) => b.totalTimes - a.totalTimes || b.recordCount - a.recordCount
  );
  const sortedSupplies = Object.values(supplyMap).sort(
    (a, b) => b.totalQty - a.totalQty || a.name.localeCompare(b.name, 'th')
  );

  // Newest-first chronological list for detailed log section (dates + wound location)
  const detailRecords = [...procRecords].sort((a, b) =>
    (b.timestamp || '').localeCompare(a.timestamp || '')
  );

  // Setup measurement context before creating final sized canvas
  const width = 820;
  const padX = 28;
  const contentWidth = width - padX * 2;
  const fontFamily = '"Sarabun", "Noto Sans Thai", system-ui, -apple-system, sans-serif';

  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d');
  if (!mCtx) {
    throw new Error('ไม่สามารถสร้าง Canvas สำหรับส่งออกไฟล์ PNG ได้');
  }

  // Pre-compute Section 1 category row layouts (include wound_location if recorded)
  const catRowLayouts = sortedCategories.map((cat) => {
    const woundList = Array.from(cat.woundLocations);
    let woundBlock: LabeledWrappedBlock | null = null;
    if (woundList.length > 0) {
      woundBlock = buildLabeledWrappedBlock(
        mCtx,
        'ตำแหน่งแผล:',
        woundList.join(', '),
        `700 12px ${fontFamily}`,
        `500 12px ${fontFamily}`,
        '#9d174d',
        '#475569',
        contentWidth - 28 - 190
      );
    }
    const rowH = woundBlock ? 60 + woundBlock.lines.length * 17 + 4 : 60;
    return { cat, woundBlock, rowH };
  });

  // Pre-compute Section 3 detail log cards (dates + wound location + detail + supplies)
  const detailCardInnerW = contentWidth - 28;
  const detailTextMaxW = detailCardInnerW - 28;
  const lineH = 18;

  const detailCardLayouts = detailRecords.map((r) => {
    const catName =
      (r.item_name && r.item_name.trim()) ||
      (r.procedure_category && PROC_CATEGORY_LABELS[r.procedure_category]) ||
      'หัตถการอื่นๆ';
    const times = Number(r.procedure_count) > 0 ? Number(r.procedure_count) : 1;
    const { dateStr, timeStr } = formatThaiDateTimeFromIso(r.timestamp);
    const supplies = parseSupplies(r.supplies_used);

    const blocks: LabeledWrappedBlock[] = [];
    const woundText = r.wound_location?.trim() || '';
    const isWoundProcedure =
      r.procedure_category === 'wound' || catName.includes('แผล');

    if (woundText) {
      blocks.push(
        buildLabeledWrappedBlock(
          mCtx,
          'ตำแหน่งแผล:',
          woundText,
          `700 12.5px ${fontFamily}`,
          `600 12.5px ${fontFamily}`,
          '#be123c',
          '#881337',
          detailTextMaxW
        )
      );
    } else if (isWoundProcedure) {
      blocks.push(
        buildLabeledWrappedBlock(
          mCtx,
          'ตำแหน่งแผล:',
          'ไม่ได้ระบุตำแหน่งแผล',
          `700 12px ${fontFamily}`,
          `500 12px ${fontFamily}`,
          '#9f1239',
          '#94a3b8',
          detailTextMaxW
        )
      );
    }

    if (r.procedure_detail && r.procedure_detail.trim()) {
      blocks.push(
        buildLabeledWrappedBlock(
          mCtx,
          'รายละเอียด:',
          r.procedure_detail.trim(),
          `700 12px ${fontFamily}`,
          `500 12px ${fontFamily}`,
          '#475569',
          '#334155',
          detailTextMaxW
        )
      );
    }

    if (supplies.length > 0) {
      const supText = supplies
        .map((s) => `${s.name} x${s.quantity} ${s.unit}`)
        .join(', ');
      blocks.push(
        buildLabeledWrappedBlock(
          mCtx,
          'อุปกรณ์ที่ใช้:',
          supText,
          `700 12px ${fontFamily}`,
          `500 12px ${fontFamily}`,
          '#5b21b6',
          '#475569',
          detailTextMaxW
        )
      );
    }

    const totalLines = blocks.reduce((sum, b) => sum + b.lines.length, 0);
    const blockGaps = Math.max(0, blocks.length - 1) * 4;
    const headerStripH = 38;
    const bodyH = blocks.length > 0 ? totalLines * lineH + blockGaps + 10 : 6;
    const rowH = Math.max(54, headerStripH + bodyH);

    return {
      record: r,
      catName,
      times,
      dateStr,
      timeStr,
      blocks,
      rowH,
    };
  });

  // Canvas Heights
  const headerH = 138;
  const statsRowH = 68;
  const sectionHeaderH = 44;

  const catRowGap = 8;
  const catTotalBarH = 44;
  const catRowsSumH = catRowLayouts.reduce((s, item) => s + item.rowH, 0);
  const catBodyH =
    catRowLayouts.length > 0
      ? catRowsSumH +
        Math.max(0, catRowLayouts.length - 1) * catRowGap +
        12 +
        catTotalBarH
      : 70;
  const catSectionH = sectionHeaderH + catBodyH + 16;

  const supRowH = 58;
  const supRowGap = 8;
  const supTotalBarH = 44;
  const supBodyH =
    sortedSupplies.length > 0
      ? sortedSupplies.length * supRowH +
        Math.max(0, sortedSupplies.length - 1) * supRowGap +
        12 +
        supTotalBarH
      : 70;
  const supSectionH = sectionHeaderH + supBodyH + 16;

  const detailRowGap = 8;
  const detailRowsSumH = detailCardLayouts.reduce((s, item) => s + item.rowH, 0);
  const detailBodyH =
    detailCardLayouts.length > 0
      ? detailRowsSumH + Math.max(0, detailCardLayouts.length - 1) * detailRowGap + 4
      : 70;
  const detailSectionH = sectionHeaderH + detailBodyH + 16;

  const footerH = 44;

  const totalHeight =
    padX +
    headerH +
    16 +
    statsRowH +
    18 +
    catSectionH +
    16 +
    supSectionH +
    16 +
    detailSectionH +
    18 +
    footerH +
    18;

  // Keep canvas within safe GPU/browser height limits for long patient histories
  let scale = 2;
  if (totalHeight * scale > 15000) {
    scale = 1.5;
  }
  if (totalHeight * scale > 15000) {
    scale = 1;
  }

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(totalHeight * scale);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('ไม่สามารถสร้าง Canvas สำหรับส่งออกไฟล์ PNG ได้');
  }

  ctx.scale(scale, scale);

  // Background
  ctx.fillStyle = '#fdf7fa';
  ctx.fillRect(0, 0, width, totalHeight);

  // Outer frame
  drawRoundedRect(ctx, 10, 10, width - 20, totalHeight - 20, 24);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#fbcfe8';
  ctx.stroke();

  let cursorY = padX;

  // 1. Header Banner (Pink / Rose / Purple gradient)
  const headerGrad = ctx.createLinearGradient(padX, cursorY, padX + contentWidth, cursorY + headerH);
  headerGrad.addColorStop(0, '#be185d');
  headerGrad.addColorStop(0.55, '#db2777');
  headerGrad.addColorStop(1, '#7e22ce');
  drawRoundedRect(ctx, padX, cursorY, contentWidth, headerH, 20);
  ctx.fillStyle = headerGrad;
  ctx.fill();

  const now = new Date();
  const exportDateStr = now.toLocaleDateString('th-TH', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const exportTimeStr = now.toLocaleTimeString('th-TH', {
    hour: '2-digit',
    minute: '2-digit',
  });

  let periodLabel = 'ประวัติหัตถการทั้งหมด (ทุกวัน)';
  if (procRecords.length > 0) {
    const firstDate = formatThaiDateFromIso(procRecords[0].timestamp);
    const lastDate = formatThaiDateFromIso(procRecords[procRecords.length - 1].timestamp);
    if (firstDate && lastDate) {
      periodLabel =
        firstDate === lastDate
          ? `วันที่ลงข้อมูล: ${firstDate}`
          : `ช่วงวันที่ลงข้อมูล: ${firstDate} – ${lastDate}`;
    }
  }

  ctx.textBaseline = 'top';
  ctx.fillStyle = '#fce7f3';
  ctx.font = `600 13px ${fontFamily}`;
  ctx.fillText(
    'หอผู้ป่วยผู้สูงอายุ (Aging Ward) • สรุปประวัติหัตถการ อุปกรณ์ที่ใช้ และตำแหน่งแผล',
    padX + 22,
    cursorY + 18
  );

  ctx.fillStyle = '#ffffff';
  ctx.font = `700 24px ${fontFamily}`;
  ctx.fillText(
    fitTextWithEllipsis(ctx, `ผู้ป่วย: ${personName}`, contentWidth - 230),
    padX + 22,
    cursorY + 44
  );

  ctx.fillStyle = '#fdf2f8';
  ctx.font = `500 13px ${fontFamily}`;
  const subMeta = `${periodLabel}  •  ส่งออกเมื่อ ${exportDateStr} ${exportTimeStr} น.`;
  ctx.fillText(
    fitTextWithEllipsis(ctx, subMeta, contentWidth - 230),
    padX + 22,
    cursorY + 88
  );

  // Right KPI Pill in Header
  const pillW = 178;
  const pillH = 78;
  const pillX = padX + contentWidth - pillW - 20;
  const pillY = cursorY + (headerH - pillH) / 2;
  drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 16);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#fce7f3';
  ctx.font = `600 12px ${fontFamily}`;
  ctx.fillText('รวมทำหัตถการ (SUM)', pillX + pillW / 2, pillY + 13);
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 26px ${fontFamily}`;
  ctx.fillText(`${grandTotalProcTimes} ครั้ง`, pillX + pillW / 2, pillY + 35);
  ctx.textAlign = 'left';

  cursorY += headerH + 16;

  // 2. Overview Metric Cards (3 Columns)
  const boxGap = 12;
  const boxW = (contentWidth - boxGap * 2) / 3;
  const kpiBoxes = [
    {
      label: 'ประวัติหัตถการทั้งหมดของรายชื่อ',
      value: `${procRecords.length} รายการบันทึก`,
      bg: '#fdf2f8',
      border: '#fbcfe8',
      labelColor: '#be185d',
      valColor: '#831843',
    },
    {
      label: 'จำนวนหมวดหัตถการ / ครั้งรวม',
      value: `${sortedCategories.length} หมวด • ${grandTotalProcTimes} ครั้ง`,
      bg: '#faf5ff',
      border: '#e9d5ff',
      labelColor: '#7e22ce',
      valColor: '#581c87',
    },
    {
      label: 'ยอดใช้อุปกรณ์รวม (SUM)',
      value: `${grandTotalSuppliesQty} ชิ้น (${sortedSupplies.length} ชนิด)`,
      bg: '#eef2ff',
      border: '#c7d2fe',
      labelColor: '#4338ca',
      valColor: '#312e81',
    },
  ];

  kpiBoxes.forEach((box, idx) => {
    const bx = padX + idx * (boxW + boxGap);
    drawRoundedRect(ctx, bx, cursorY, boxW, statsRowH, 14);
    ctx.fillStyle = box.bg;
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = box.border;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = box.labelColor;
    ctx.font = `600 12px ${fontFamily}`;
    ctx.fillText(box.label, bx + boxW / 2, cursorY + 13);

    ctx.fillStyle = box.valColor;
    ctx.font = `800 17px ${fontFamily}`;
    ctx.fillText(fitTextWithEllipsis(ctx, box.value, boxW - 18), bx + boxW / 2, cursorY + 36);
  });
  ctx.textAlign = 'left';

  cursorY += statsRowH + 18;

  // 3. SECTION 1: SUM หมวดหมู่หัตถการ
  drawRoundedRect(ctx, padX, cursorY, contentWidth, catSectionH, 16);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = '#fbcfe8';
  ctx.stroke();

  drawRoundedRect(ctx, padX, cursorY, contentWidth, sectionHeaderH, [16, 16, 0, 0]);
  ctx.fillStyle = '#fdf2f8';
  ctx.fill();

  ctx.fillStyle = '#9d174d';
  ctx.font = `700 15px ${fontFamily}`;
  ctx.fillText('1. สรุปยอดแยกตามหมวดหมู่หัตถการ (SUM หมวดหมู่หัตถการ)', padX + 18, cursorY + 13);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#be185d';
  ctx.font = `700 13px ${fontFamily}`;
  ctx.fillText(`${sortedCategories.length} หมวดหมู่`, padX + contentWidth - 18, cursorY + 15);
  ctx.textAlign = 'left';

  let innerY = cursorY + sectionHeaderH + 10;

  if (catRowLayouts.length === 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#94a3b8';
    ctx.font = `500 14px ${fontFamily}`;
    ctx.fillText('ไม่พบประวัติหัตถการของผู้ป่วยรายนี้', padX + contentWidth / 2, innerY + 20);
    ctx.textAlign = 'left';
  } else {
    catRowLayouts.forEach(({ cat, woundBlock, rowH }, idx) => {
      const rowX = padX + 14;
      const rowW = contentWidth - 28;
      const rowY = innerY;

      drawRoundedRect(ctx, rowX, rowY, rowW, rowH, 12);
      ctx.fillStyle = idx % 2 === 0 ? '#fffbfd' : '#fdf7fa';
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#fce7f3';
      ctx.stroke();

      // Pink left accent bar
      drawRoundedRect(ctx, rowX, rowY, 5, rowH, [12, 0, 0, 12]);
      ctx.fillStyle = '#ec4899';
      ctx.fill();

      // Rank badge
      const badgeSize = 26;
      const badgeX = rowX + 16;
      const badgeY = rowY + 17;
      drawRoundedRect(ctx, badgeX, badgeY, badgeSize, badgeSize, 8);
      ctx.fillStyle = '#fce7f3';
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#be185d';
      ctx.font = `700 12px ${fontFamily}`;
      ctx.fillText(`${idx + 1}`, badgeX + badgeSize / 2, badgeY + 6);
      ctx.textAlign = 'left';

      // Title & meta
      const textX = badgeX + badgeSize + 12;
      const maxTextW = rowW - 190;
      ctx.fillStyle = '#0f172a';
      ctx.font = `700 15px ${fontFamily}`;
      ctx.fillText(fitTextWithEllipsis(ctx, cat.name, maxTextW), textX, rowY + 10);

      const subLine = [
        `บันทึก ${cat.recordCount} รายการ`,
        cat.suppliesCount > 0 ? `ใช้อุปกรณ์รวม ${cat.suppliesCount} ชิ้น` : 'ไม่ได้ระบุอุปกรณ์ประกอบ',
      ].join('  •  ');

      ctx.fillStyle = '#64748b';
      ctx.font = `500 12px ${fontFamily}`;
      ctx.fillText(fitTextWithEllipsis(ctx, subLine, maxTextW), textX, rowY + 34);

      if (woundBlock) {
        let wy = rowY + 54;
        woundBlock.lines.forEach((line, lIdx) => {
          if (lIdx === 0) {
            ctx.font = `700 12px ${fontFamily}`;
            ctx.fillStyle = woundBlock.labelColor;
            ctx.fillText(woundBlock.label, textX, wy);

            ctx.font = `500 12px ${fontFamily}`;
            ctx.fillStyle = woundBlock.valueColor;
            ctx.fillText(line, textX + woundBlock.labelWidth + 6, wy);
          } else {
            ctx.font = `500 12px ${fontFamily}`;
            ctx.fillStyle = woundBlock.valueColor;
            ctx.fillText(line, textX + 12, wy);
          }
          wy += 17;
        });
      }

      // Right SUM count
      const rightX = rowX + rowW - 16;
      ctx.textAlign = 'right';
      ctx.fillStyle = '#be185d';
      ctx.font = `800 19px ${fontFamily}`;
      ctx.fillText(`${cat.totalTimes} ครั้ง`, rightX, rowY + 11);

      ctx.fillStyle = '#9d174d';
      ctx.font = `500 11px ${fontFamily}`;
      ctx.fillText(`(${cat.recordCount} รายการบันทึก)`, rightX, rowY + 36);
      ctx.textAlign = 'left';

      innerY += rowH + catRowGap;
    });

    // Category SUM Footer Row
    const catTotalY = innerY - catRowGap + 10;
    const totalBarX = padX + 14;
    const totalBarW = contentWidth - 28;
    drawRoundedRect(ctx, totalBarX, catTotalY, totalBarW, catTotalBarH, 12);
    ctx.fillStyle = '#be185d';
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = `700 14px ${fontFamily}`;
    ctx.fillText('รวมยอดหมวดหมู่หัตถการทั้งหมด (SUM)', totalBarX + 16, catTotalY + 13);

    ctx.textAlign = 'right';
    ctx.font = `800 16px ${fontFamily}`;
    ctx.fillText(
      `${grandTotalProcTimes} ครั้ง (${procRecords.length} บันทึก)`,
      totalBarX + totalBarW - 16,
      catTotalY + 12
    );
    ctx.textAlign = 'left';
  }

  cursorY += catSectionH + 16;

  // 4. SECTION 2: SUM อุปกรณ์ / เวชภัณฑ์ที่ใช้
  drawRoundedRect(ctx, padX, cursorY, contentWidth, supSectionH, 16);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = '#ddd6fe';
  ctx.stroke();

  drawRoundedRect(ctx, padX, cursorY, contentWidth, sectionHeaderH, [16, 16, 0, 0]);
  ctx.fillStyle = '#f5f3ff';
  ctx.fill();

  ctx.fillStyle = '#5b21b6';
  ctx.font = `700 15px ${fontFamily}`;
  ctx.fillText('2. สรุปยอดอุปกรณ์ / เวชภัณฑ์ที่ใช้ทั้งหมด (SUM อุปกรณ์ที่ใช้)', padX + 18, cursorY + 13);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#6d28d9';
  ctx.font = `700 13px ${fontFamily}`;
  ctx.fillText(`${sortedSupplies.length} ชนิดอุปกรณ์`, padX + contentWidth - 18, cursorY + 15);
  ctx.textAlign = 'left';

  const supInnerY = cursorY + sectionHeaderH + 10;

  if (sortedSupplies.length === 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#94a3b8';
    ctx.font = `500 14px ${fontFamily}`;
    ctx.fillText('ไม่มีรายการอุปกรณ์ที่ใช้ในหัตถการช่วงนี้', padX + contentWidth / 2, supInnerY + 20);
    ctx.textAlign = 'left';
  } else {
    sortedSupplies.forEach((sup, idx) => {
      const rowX = padX + 14;
      const rowW = contentWidth - 28;
      const rowY = supInnerY + idx * (supRowH + supRowGap);

      drawRoundedRect(ctx, rowX, rowY, rowW, supRowH, 12);
      ctx.fillStyle = idx % 2 === 0 ? '#ffffff' : '#faf8ff';
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#ede9fe';
      ctx.stroke();

      // Indigo left accent stripe
      drawRoundedRect(ctx, rowX, rowY, 5, supRowH, [12, 0, 0, 12]);
      ctx.fillStyle = '#7c3aed';
      ctx.fill();

      // Rank badge
      const badgeSize = 26;
      const badgeX = rowX + 16;
      const badgeY = rowY + (supRowH - badgeSize) / 2;
      drawRoundedRect(ctx, badgeX, badgeY, badgeSize, badgeSize, 8);
      ctx.fillStyle = '#ede9fe';
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#5b21b6';
      ctx.font = `700 12px ${fontFamily}`;
      ctx.fillText(`${idx + 1}`, badgeX + badgeSize / 2, badgeY + 6);
      ctx.textAlign = 'left';

      // Supply Name & Procedure breakdown
      const textX = badgeX + badgeSize + 12;
      const maxTextW = rowW - 185;
      ctx.fillStyle = '#0f172a';
      ctx.font = `700 15px ${fontFamily}`;
      ctx.fillText(fitTextWithEllipsis(ctx, `${sup.name} (${sup.unit})`, maxTextW), textX, rowY + 9);

      const procBreakdown = Object.entries(sup.procedures)
        .sort((a, b) => b[1] - a[1])
        .map(([pName, qty]) => `${pName} (${qty})`)
        .join(', ');

      ctx.fillStyle = '#64748b';
      ctx.font = `500 12px ${fontFamily}`;
      ctx.fillText(
        fitTextWithEllipsis(ctx, `ใช้ในหัตถการ: ${procBreakdown}`, maxTextW),
        textX,
        rowY + 32
      );

      // Right SUM quantity
      const rightX = rowX + rowW - 16;
      ctx.textAlign = 'right';
      ctx.fillStyle = '#6d28d9';
      ctx.font = `800 19px ${fontFamily}`;
      ctx.fillText(`${sup.totalQty}`, rightX, rowY + 9);

      ctx.fillStyle = '#64748b';
      ctx.font = `500 12px ${fontFamily}`;
      ctx.fillText(sup.unit, rightX, rowY + 33);
      ctx.textAlign = 'left';
    });

    // Supplies SUM Footer Row
    const supTotalY =
      supInnerY +
      sortedSupplies.length * supRowH +
      Math.max(0, sortedSupplies.length - 1) * supRowGap +
      10;
    const totalBarX = padX + 14;
    const totalBarW = contentWidth - 28;
    drawRoundedRect(ctx, totalBarX, supTotalY, totalBarW, supTotalBarH, 12);
    ctx.fillStyle = '#5b21b6';
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = `700 14px ${fontFamily}`;
    ctx.fillText('รวมยอดอุปกรณ์ที่ใช้ทั้งหมด (SUM)', totalBarX + 16, supTotalY + 13);

    ctx.textAlign = 'right';
    ctx.font = `800 16px ${fontFamily}`;
    ctx.fillText(
      `${grandTotalSuppliesQty} ชิ้น/ขวด/อัน (${sortedSupplies.length} ชนิด)`,
      totalBarX + totalBarW - 16,
      supTotalY + 12
    );
    ctx.textAlign = 'left';
  }

  cursorY += supSectionH + 16;

  // 5. SECTION 3: รายการลงข้อมูลหัตถการทั้งหมด (วันที่ลงข้อมูล & ตำแหน่งแผล)
  drawRoundedRect(ctx, padX, cursorY, contentWidth, detailSectionH, 16);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = '#fecdd3';
  ctx.stroke();

  drawRoundedRect(ctx, padX, cursorY, contentWidth, sectionHeaderH, [16, 16, 0, 0]);
  ctx.fillStyle = '#fff1f2';
  ctx.fill();

  ctx.fillStyle = '#9f1239';
  ctx.font = `700 15px ${fontFamily}`;
  ctx.fillText(
    '3. รายละเอียดประวัติหัตถการ (วันที่ลงข้อมูล & ตำแหน่งแผล)',
    padX + 18,
    cursorY + 13
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = '#be123c';
  ctx.font = `700 13px ${fontFamily}`;
  ctx.fillText(`${detailCardLayouts.length} รายการบันทึก`, padX + contentWidth - 18, cursorY + 15);
  ctx.textAlign = 'left';

  let detailInnerY = cursorY + sectionHeaderH + 10;

  if (detailCardLayouts.length === 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#94a3b8';
    ctx.font = `500 14px ${fontFamily}`;
    ctx.fillText('ไม่พบประวัติหัตถการของผู้ป่วยรายนี้', padX + contentWidth / 2, detailInnerY + 20);
    ctx.textAlign = 'left';
  } else {
    detailCardLayouts.forEach(({ record, catName, times, dateStr, timeStr, blocks, rowH }, idx) => {
      const rowX = padX + 14;
      const rowW = contentWidth - 28;
      const rowY = detailInnerY;

      drawRoundedRect(ctx, rowX, rowY, rowW, rowH, 12);
      ctx.fillStyle = idx % 2 === 0 ? '#ffffff' : '#fffafb';
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#ffe4e6';
      ctx.stroke();

      // Rose accent stripe
      drawRoundedRect(ctx, rowX, rowY, 5, rowH, [12, 0, 0, 12]);
      ctx.fillStyle = '#e11d48';
      ctx.fill();

      // Top line inside card: Date/Time pill + Procedure Name + Times & Recorder
      const dateLabel = timeStr ? `${dateStr} • ${timeStr} น.` : dateStr;
      ctx.font = `700 11.5px ${fontFamily}`;
      const datePillW = ctx.measureText(dateLabel).width + 18;
      const datePillX = rowX + 14;
      const datePillY = rowY + 9;
      const datePillH = 22;

      drawRoundedRect(ctx, datePillX, datePillY, datePillW, datePillH, 7);
      ctx.fillStyle = '#ffe4e6';
      ctx.fill();
      ctx.fillStyle = '#9f1239';
      ctx.fillText(dateLabel, datePillX + 9, datePillY + 4);

      // Right side: Count + Performed By
      const rightMetaText = `${times} ครั้ง  •  โดย ${record.performed_by || 'ไม่ระบุ'}`;
      ctx.font = `600 11.5px ${fontFamily}`;
      const rightMetaW = ctx.measureText(rightMetaText).width;
      const rightX = rowX + rowW - 14;
      ctx.textAlign = 'right';
      ctx.fillStyle = '#be123c';
      ctx.fillText(rightMetaText, rightX, rowY + 13);
      ctx.textAlign = 'left';

      // Procedure Category Name between date pill and right meta
      const titleX = datePillX + datePillW + 10;
      const titleMaxW = Math.max(80, rowX + rowW - 14 - rightMetaW - 12 - titleX);
      ctx.fillStyle = '#0f172a';
      ctx.font = `700 14px ${fontFamily}`;
      ctx.fillText(fitTextWithEllipsis(ctx, catName, titleMaxW), titleX, rowY + 11);

      // Render wrapped detail blocks (wound_location, procedure_detail, supplies)
      let blockY = rowY + 38;
      const textStartX = rowX + 14;

      blocks.forEach((block) => {
        block.lines.forEach((line, lIdx) => {
          if (lIdx === 0) {
            ctx.font =
              block.label === 'ตำแหน่งแผล:'
                ? `700 12.5px ${fontFamily}`
                : `700 12px ${fontFamily}`;
            ctx.fillStyle = block.labelColor;
            ctx.fillText(block.label, textStartX, blockY);

            ctx.font =
              block.label === 'ตำแหน่งแผล:' && block.valueColor === '#881337'
                ? `600 12.5px ${fontFamily}`
                : `500 12px ${fontFamily}`;
            ctx.fillStyle = block.valueColor;
            ctx.fillText(line, textStartX + block.labelWidth + 6, blockY);
          } else {
            ctx.font =
              block.label === 'ตำแหน่งแผล:' && block.valueColor === '#881337'
                ? `600 12.5px ${fontFamily}`
                : `500 12px ${fontFamily}`;
            ctx.fillStyle = block.valueColor;
            ctx.fillText(line, textStartX + 12, blockY);
          }
          blockY += lineH;
        });
        blockY += 4;
      });

      detailInnerY += rowH + detailRowGap;
    });
  }

  cursorY += detailSectionH + 18;

  // 6. Footer Credit
  drawRoundedRect(ctx, padX, cursorY, contentWidth, footerH, 12);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#f1f5f9';
  ctx.stroke();

  ctx.fillStyle = '#64748b';
  ctx.font = `600 12px ${fontFamily}`;
  ctx.fillText('ผู้พัฒนาแอพพลิเคชั่น: อมราพร หงษ์น้อย', padX + 16, cursorY + 14);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#be185d';
  ctx.font = `600 12px ${fontFamily}`;
  ctx.fillText('Aging Ward • Mahidol University', padX + contentWidth - 16, cursorY + 14);
  ctx.textAlign = 'left';

  // Trigger download cleanly
  const safeScope = (personName || 'ผู้ป่วยทุกคน').replace(/[\\/:*?"<>|]/g, '_');
  const fileDate = now.toISOString().slice(0, 10);
  const filename = `สรุปหัตถการและอุปกรณ์_${safeScope}_${fileDate}.png`;

  const blob: Blob | null = await new Promise((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png', 1.0)
  );

  if (blob) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  } else {
    const dataUrl = canvas.toDataURL('image/png', 1.0);
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return filename;
}


