import { BedSummaryItem } from '../types';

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
