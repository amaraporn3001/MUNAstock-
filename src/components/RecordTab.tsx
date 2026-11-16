import React, { useState, useEffect } from 'react';
import {
  ItemDefinition,
  StockRecord,
  ProcedureCategory,
} from '../types';
import { BEDSIDE_ITEMS, PROCEDURE_CATEGORIES } from '../data/defaultData';
import {
  PackagePlus,
  PackageMinus,
  CheckCircle2,
  AlertCircle,
  Stethoscope,
  Boxes,
  Calendar,
  Layers,
  Sparkles,
  UserPlus,
  Clock,
  Image as ImageIcon,
  ImagePlus,
  ZoomIn,
  X,
} from 'lucide-react';

interface RecordTabProps {
  persons: string[];
  items: ItemDefinition[];
  records: StockRecord[];
  currentUser: string;
  selectedPerson: string;
  onSelectPerson: (person: string) => void;
  onAddRecord: (record: Omit<StockRecord, 'id'>) => void;
  onOpenManagePatients?: () => void;
  onOpenManageItems?: (itemName?: string) => void;
  onOpenAppointments?: () => void;
}

export const RecordTab: React.FC<RecordTabProps> = ({
  persons,
  items,
  records,
  currentUser,
  selectedPerson,
  onSelectPerson,
  onAddRecord,
  onOpenManagePatients,
  onOpenManageItems,
  onOpenAppointments,
}) => {
  const [subTab, setSubTab] = useState<'stock' | 'procedure'>('stock');
  const [selectedItemName, setSelectedItemName] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [customDateTime, setCustomDateTime] = useState<string>('');

  // Procedure form states
  const [procCategory, setProcCategory] = useState<ProcedureCategory | ''>('');
  const [procCount, setProcCount] = useState<number>(1);

  // Oxygen
  const [swi1000Checked, setSwi1000Checked] = useState(false);
  const [swi1000Qty, setSwi1000Qty] = useState(1);

  // NG
  const [ng14Checked, setNg14Checked] = useState(false);
  const [ng14Qty, setNg14Qty] = useState(1);

  // Suction
  const [oralChecked, setOralChecked] = useState(false);
  const [oralQty, setOralQty] = useState(1);
  const [suct16Checked, setSuct16Checked] = useState(false);
  const [suct16Qty, setSuct16Qty] = useState(1);

  // Wound
  const [dryWoundChecked, setDryWoundChecked] = useState(false);
  const [dryWoundCount, setDryWoundCount] = useState(1);
  const [dryWoundLoc, setDryWoundLoc] = useState('');
  const [nss5Checked, setNss5Checked] = useState(false);
  const [nss5Qty, setNss5Qty] = useState(1);
  const [nss100Checked, setNss100Checked] = useState(false);
  const [nss100Qty, setNss100Qty] = useState(1);

  const [infectWoundChecked, setInfectWoundChecked] = useState(false);
  const [infectWoundCount, setInfectWoundCount] = useState(1);
  const [infectWoundLoc, setInfectWoundLoc] = useState('');
  const [infectNss5Checked, setInfectNss5Checked] = useState(false);
  const [infectNss5Qty, setInfectNss5Qty] = useState(1);
  const [infectNss100Checked, setInfectNss100Checked] = useState(false);
  const [infectNss100Qty, setInfectNss100Qty] = useState(1);
  const [infectNss1000Checked, setInfectNss1000Checked] = useState(false);
  const [infectNss1000Qty, setInfectNss1000Qty] = useState(1);

  const [gauze33Checked, setGauze33Checked] = useState(false);
  const [gauze33Qty, setGauze33Qty] = useState(1);
  const [gauze44Checked, setGauze44Checked] = useState(false);
  const [gauze44Qty, setGauze44Qty] = useState(1);
  const [gauze55Checked, setGauze55Checked] = useState(false);
  const [gauze55Qty, setGauze55Qty] = useState(1);
  const [bactiChecked, setBactiChecked] = useState(false);
  const [bactiQty, setBactiQty] = useState(1);
  const [topgChecked, setTopgChecked] = useState(false);
  const [topgQty, setTopgQty] = useState(1);

  // Catheter
  const [cathDrainChecked, setCathDrainChecked] = useState(false);
  const [cathDrainQty, setCathDrainQty] = useState(1);
  const [cathRetainChecked, setCathRetainChecked] = useState(false);
  const [cathRetainQty, setCathRetainQty] = useState(1);

  const [foleyChecked, setFoleyChecked] = useState(false);
  const [foleyQty, setFoleyQty] = useState(1);
  const [surgGloveChecked, setSurgGloveChecked] = useState(false);
  const [surgGloveQty, setSurgGloveQty] = useState(1);
  const [urineBagChecked, setUrineBagChecked] = useState(false);
  const [urineBagQty, setUrineBagQty] = useState(1);
  const [swi10Checked, setSwi10Checked] = useState(false);
  const [swi10Qty, setSwi10Qty] = useState(1);
  const [nss100CathChecked, setNss100CathChecked] = useState(false);
  const [nss100CathQty, setNss100CathQty] = useState(1);

  // Injection
  const [needleChecked, setNeedleChecked] = useState(false);
  const [needleQty, setNeedleQty] = useState(1);
  const [syringeChecked, setSyringeChecked] = useState(false);
  const [syringeQty, setSyringeQty] = useState(1);
  const [procExtraDetail, setProcExtraDetail] = useState('');

  // Notification message
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' | 'warning' } | null>(null);

  // Success Notification Popup Modal
  interface SuccessPopupData {
    type: 'receive' | 'withdraw' | 'procedure';
    title: string;
    badge: string;
    itemName: string;
    itemImage?: string;
    amountText: string;
    patientName: string;
    userName: string;
    extraInfo?: string;
  }
  const [successPopup, setSuccessPopup] = useState<SuccessPopupData | null>(null);
  const [previewImageModal, setPreviewImageModal] = useState<{
    src: string;
    title: string;
    unit?: string;
  } | null>(null);

  // Auto-dismiss success popup after 3 seconds if not closed manually
  useEffect(() => {
    if (!successPopup) return;
    const timer = setTimeout(() => {
      setSuccessPopup(null);
    }, 3000);
    return () => clearTimeout(timer);
  }, [successPopup]);

  const showToast = (text: string, type: 'success' | 'error' | 'warning' = 'success') => {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 3500);
  };

  // Calculate balance for currently selected person & item
  const selectedItem = items.find((i) => i.name === selectedItemName);
  const currentItemBalance = React.useMemo(() => {
    if (!selectedPerson || !selectedItemName) return null;
    return records
      .filter((r) => r.person_name === selectedPerson && r.record_type === 'transaction' && r.item_name === selectedItemName)
      .reduce((sum, r) => sum + (r.action_type === 'receive' ? r.quantity : -r.quantity), 0);
  }, [selectedPerson, selectedItemName, records]);

  // Handle stock receive/withdraw
  const handleSaveStock = (type: 'receive' | 'withdraw') => {
    if (!selectedPerson) {
      showToast('กรุณาเลือกชื่อผู้ป่วย', 'warning');
      return;
    }
    if (!selectedItemName) {
      showToast('กรุณาเลือกรายการของใช้', 'warning');
      return;
    }
    if (!quantity || quantity <= 0) {
      showToast('กรุณาระบุจำนวนที่ถูกต้อง (มากกว่า 0)', 'warning');
      return;
    }

    const timestamp = customDateTime ? new Date(customDateTime).toISOString() : new Date().toISOString();

    onAddRecord({
      person_name: selectedPerson,
      item_name: selectedItemName,
      item_unit: selectedItem?.unit || 'ชิ้น',
      quantity: Number(quantity),
      action_type: type,
      performed_by: currentUser || 'ผู้ใช้ทั่วไป',
      timestamp,
      record_type: 'transaction',
    });

    const isReceive = type === 'receive';
    showToast(
      isReceive
        ? `บันทึกรับเข้า "${selectedItemName}" จำนวน ${quantity} ${selectedItem?.unit || ''} สำเร็จ`
        : `บันทึกเบิกออก "${selectedItemName}" จำนวน ${quantity} ${selectedItem?.unit || ''} สำเร็จ`,
      'success'
    );

    // Trigger popup modal for user confirmation
    setSuccessPopup({
      type,
      title: 'บันทึกเรียบร้อยแล้ว',
      badge: isReceive ? 'รับเข้าสต็อก' : 'เบิกใช้งาน',
      itemName: selectedItemName,
      itemImage: selectedItem?.image,
      amountText: `${quantity} ${selectedItem?.unit || 'ชิ้น'}`,
      patientName: selectedPerson,
      userName: currentUser || 'ผู้ใช้ทั่วไป',
    });

    setQuantity(1);
  };

  // Handle procedure save
  const handleSaveProcedure = () => {
    if (!selectedPerson) {
      showToast('กรุณาเลือกชื่อผู้ป่วย', 'warning');
      return;
    }
    if (!procCategory) {
      showToast('กรุณาเลือกหมวดหัตถการ', 'warning');
      return;
    }

    const timestamp = customDateTime ? new Date(customDateTime).toISOString() : new Date().toISOString();
    const supplies: Record<string, number> = {};
    let detailParts: string[] = [];
    let woundLoc = '';

    const catNameMap: Record<string, string> = {
      oxygen: 'การให้ออกซิเจน',
      ng: 'ใส่สายยาง NG',
      suction: 'การดูดเสมหะ (Suction)',
      wound: 'ทำแผล',
      catheter: 'ใส่สายสวนปัสสาวะ (F/C)',
      bronchodilator: 'พ่นยาขยายหลอดลม (ใช้ออกซิเจนติดผนัง)',
      injection: 'ฉีดยา (IV/IM/SC)',
    };

    if (procCategory === 'oxygen') {
      if (swi1000Checked && swi1000Qty > 0) {
        supplies['SWI 1000 ml'] = swi1000Qty;
      }
      detailParts.push(`ให้ออกซิเจน ${procCount} ครั้ง/วัน`);
    } else if (procCategory === 'ng') {
      if (ng14Checked && ng14Qty > 0) {
        supplies['สาย NG No.14, 16'] = ng14Qty;
      }
      detailParts.push(`ใส่สายยาง NG ${procCount} ครั้ง`);
    } else if (procCategory === 'suction') {
      if (oralChecked && oralQty > 0) supplies['Oral airway'] = oralQty;
      if (suct16Checked && suct16Qty > 0) supplies['สายดูดเสมหะ No.16'] = suct16Qty;
      detailParts.push(`ดูดเสมหะ ${procCount} ครั้ง`);
    } else if (procCategory === 'wound') {
      let totalNss5 = 0;
      let totalNss100 = 0;
      let totalNss1000 = 0;

      if (dryWoundChecked) {
        detailParts.push(`แผลแห้ง/เล็ก (${dryWoundCount} ตำแหน่ง / ${dryWoundCount} ครั้ง)`);
        if (dryWoundLoc) woundLoc += `แผลแห้ง: ${dryWoundLoc} `;
        if (nss5Checked && nss5Qty > 0) totalNss5 += nss5Qty;
        if (nss100Checked && nss100Qty > 0) totalNss100 += nss100Qty;
      }
      if (infectWoundChecked) {
        detailParts.push(`แผลติดเชื้อ/เปิด (${infectWoundCount} ตำแหน่ง / ${infectWoundCount} ครั้ง)`);
        if (infectWoundLoc) woundLoc += `แผลเปิด: ${infectWoundLoc} `;
        if (infectNss5Checked && infectNss5Qty > 0) totalNss5 += infectNss5Qty;
        if (infectNss100Checked && infectNss100Qty > 0) totalNss100 += infectNss100Qty;
        if (infectNss1000Checked && infectNss1000Qty > 0) totalNss1000 += infectNss1000Qty;
      }
      if (totalNss5 > 0) supplies['NSS 5ml'] = totalNss5;
      if (totalNss100 > 0) supplies['NSS 100ml'] = totalNss100;
      if (totalNss1000 > 0) supplies['NSS 1000ml'] = totalNss1000;

      if (gauze33Checked && gauze33Qty > 0) supplies['Gauze ปลอดเชื้อ 3*3'] = gauze33Qty;
      if (gauze44Checked && gauze44Qty > 0) supplies['Gauze ปลอดเชื้อ 4*4'] = gauze44Qty;
      if (gauze55Checked && gauze55Qty > 0) supplies['Gauze ปลอดเชื้อ 5*5'] = gauze55Qty;
      if (bactiChecked && bactiQty > 0) supplies['Bactigras'] = bactiQty;
      if (topgChecked && topgQty > 0) supplies['Top gauze'] = topgQty;
    } else if (procCategory === 'catheter') {
      if (cathDrainChecked && cathDrainQty > 0) detailParts.push(`สวนปัสสาวะทิ้ง ${cathDrainQty} ครั้ง`);
      if (cathRetainChecked && cathRetainQty > 0) detailParts.push(`สวนปัสสาวะคาสาย ${cathRetainQty} ครั้ง`);
      if (foleyChecked && foleyQty > 0) supplies['Foley cath'] = foleyQty;
      if (surgGloveChecked && surgGloveQty > 0) supplies['Surgical glove'] = surgGloveQty;
      if (urineBagChecked && urineBagQty > 0) supplies['Urine bag 2000ml'] = urineBagQty;
      if (swi10Checked && swi10Qty > 0) supplies['SWI 10ml'] = swi10Qty;
      if (nss100CathChecked && nss100CathQty > 0) supplies['NSS 100ml'] = nss100CathQty;
    } else if (procCategory === 'bronchodilator') {
      detailParts.push(`พ่นยา ${procCount} ครั้ง`);
    } else if (procCategory === 'injection') {
      if (needleChecked && needleQty > 0) supplies['เข็ม'] = needleQty;
      if (syringeChecked && syringeQty > 0) supplies['Syringe'] = syringeQty;
      detailParts.push(`ฉีดยา ${procCount} ครั้ง`);
      if (procExtraDetail) detailParts.push(procExtraDetail);
    }

    // สำหรับการทำแผล จำนวนตำแหน่ง และจำนวนครั้ง คือจำนวนเดียวกัน (1 ตำแหน่ง = 1 ครั้ง)
    let finalProcCount = procCount;
    if (procCategory === 'wound') {
      const totalWoundLocations =
        (dryWoundChecked ? dryWoundCount : 0) + (infectWoundChecked ? infectWoundCount : 0);
      finalProcCount = totalWoundLocations > 0 ? totalWoundLocations : 1;
    }

    onAddRecord({
      person_name: selectedPerson,
      item_name: catNameMap[procCategory] || procCategory,
      item_unit: '',
      quantity: 0,
      action_type: 'procedure',
      performed_by: currentUser || 'ผู้ใช้ทั่วไป',
      timestamp,
      record_type: 'procedure',
      procedure_category: procCategory,
      procedure_detail: detailParts.join(' | '),
      procedure_count: finalProcCount,
      supplies_used: JSON.stringify(supplies),
      wound_location: woundLoc.trim(),
    });

    const catTitle = catNameMap[procCategory] || procCategory;
    showToast(`บันทึกหัตถการ "${catTitle}" สำเร็จ`, 'success');

    // Trigger popup modal for user confirmation
    setSuccessPopup({
      type: 'procedure',
      title: 'บันทึกเรียบร้อยแล้ว',
      badge: 'บันทึกหัตถการ',
      itemName: catTitle,
      amountText: `${procCount} ครั้ง`,
      patientName: selectedPerson,
      userName: currentUser || 'ผู้ใช้ทั่วไป',
      extraInfo: detailParts.join(' | '),
    });

    // Reset procedure form counts
    setProcCount(1);
    setProcExtraDetail('');
    if (procCategory === 'wound') {
      setDryWoundChecked(false);
      setDryWoundLoc('');
      setInfectWoundChecked(false);
      setInfectWoundLoc('');
      setNss5Checked(false);
      setNss100Checked(false);
      setInfectNss5Checked(false);
      setInfectNss100Checked(false);
      setInfectNss1000Checked(false);
      setGauze33Checked(false);
      setGauze44Checked(false);
      setGauze55Checked(false);
      setBactiChecked(false);
      setTopgChecked(false);
    }
  };

  const isItemAlertActive =
    selectedItem && selectedItem.alert_enabled !== false && selectedItem.threshold > 0;

  return (
    <div className="space-y-2.5 sm:space-y-3">
      {/* Success Notification Popup Modal */}
      {successPopup && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="success-popup-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={() => setSuccessPopup(null)}
        >
          <div
            className="bg-white rounded-3xl shadow-2xl border border-emerald-100 max-w-sm w-full p-5 sm:p-6 text-center transform scale-100 animate-in zoom-in-95 duration-150 relative overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top decorative gradient glow */}
            <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-emerald-400 via-teal-500 to-emerald-600" />

            {/* Success Icon or Item Thumbnail */}
            {successPopup.itemImage ? (
              <div className="mx-auto w-20 h-20 rounded-2xl border-2 border-emerald-200 overflow-hidden mb-3.5 shadow-sm mt-1 bg-white relative">
                <img
                  src={successPopup.itemImage}
                  alt={successPopup.itemName}
                  className="w-full h-full object-cover"
                />
                <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center border-2 border-white shadow-xs">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              </div>
            ) : (
              <div className="mx-auto w-16 h-16 rounded-2xl bg-emerald-50 border-2 border-emerald-200 flex items-center justify-center mb-3.5 shadow-sm mt-1">
                <CheckCircle2 className="w-9 h-9 text-emerald-600 animate-pulse" />
              </div>
            )}

            {/* Popup Title */}
            <h3
              id="success-popup-title"
              className="text-xl sm:text-2xl font-bold text-slate-900 mb-1 tracking-tight"
            >
              {successPopup.title}
            </h3>

            {/* Action Type Badge */}
            <div className="flex justify-center mb-3">
              <span
                className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold border ${
                  successPopup.type === 'receive'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : successPopup.type === 'withdraw'
                    ? 'bg-rose-50 text-rose-800 border-rose-200'
                    : 'bg-pink-50 text-pink-800 border-pink-200'
                }`}
              >
                {successPopup.badge}
              </span>
            </div>

            {/* Summary Details Card */}
            <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3.5 text-xs sm:text-sm text-slate-700 text-left space-y-1.5 mb-5 shadow-2xs">
              <div className="flex justify-between items-start gap-2">
                <span className="text-slate-500 shrink-0">รายการ:</span>
                <span className="font-bold text-slate-900 text-right truncate">
                  {successPopup.itemName}
                </span>
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="text-slate-500 shrink-0">จำนวน:</span>
                <span className="font-bold text-purple-700">
                  {successPopup.amountText}
                </span>
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="text-slate-500 shrink-0">ผู้ป่วย / เตียง:</span>
                <span className="font-medium text-slate-800">
                  {successPopup.patientName}
                </span>
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="text-slate-500 shrink-0">ผู้บันทึก:</span>
                <span className="font-medium text-slate-600">
                  {successPopup.userName}
                </span>
              </div>
              {successPopup.extraInfo && (
                <div className="pt-1.5 border-t border-slate-200/70 text-[11px] text-slate-500 line-clamp-2">
                  {successPopup.extraInfo}
                </div>
              )}
            </div>

            {/* OK Dismiss Button */}
            <button
              type="button"
              id="btn-close-success-popup"
              onClick={() => setSuccessPopup(null)}
              className="w-full py-3 px-5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl font-bold text-sm sm:text-base shadow-md shadow-emerald-700/20 active:scale-[0.98] transition cursor-pointer"
              autoFocus
            >
              ตกลง
            </button>
          </div>
        </div>
      )}

      {/* Patient Selector Card */}
      <div className="bg-white/90 rounded-2xl p-3 sm:p-3.5 shadow-xs border border-purple-100/90">
        <div className="flex items-center justify-between mb-1">
          <label className="block text-xs sm:text-sm font-bold text-slate-800">
            เลือกชื่อผู้ป่วย <span className="text-rose-500">*</span>
          </label>
          <div className="flex items-center gap-1.5">
            {onOpenAppointments && (
              <button
                type="button"
                id="btn-record-appointments"
                onClick={onOpenAppointments}
                className="text-2xs sm:text-xs text-purple-700 hover:text-purple-900 bg-purple-50 hover:bg-purple-100/90 px-2 py-0.5 rounded-lg border border-purple-200/80 transition font-semibold flex items-center gap-1 shadow-2xs"
                title="ดูนัดหมาย Google Calendar"
              >
                <Calendar className="w-3 h-3 text-purple-600" />
                <span>ดูนัดหมาย</span>
              </button>
            )}
            {onOpenManagePatients && (
              <button
                type="button"
                onClick={onOpenManagePatients}
                className="text-2xs sm:text-xs text-purple-700 hover:text-purple-900 bg-purple-50/80 hover:bg-purple-100/80 px-2 py-0.5 rounded-lg border border-purple-200/60 transition font-semibold flex items-center gap-1"
                title="เพิ่มหรือลบรายชื่อผู้ป่วยในหอผู้ป่วย"
              >
                <UserPlus className="w-3 h-3 text-purple-500" />
                <span>เพิ่ม/ลบรายชื่อผู้ป่วย</span>
              </button>
            )}
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
          <div className="sm:col-span-2">
            <select
              id="record-person"
              value={selectedPerson}
              onChange={(e) => onSelectPerson(e.target.value)}
              className="w-full border border-purple-200/80 rounded-xl px-3 py-1.5 text-sm sm:text-base text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-purple-300 font-medium"
            >
              <option value="">
                {persons.length === 0
                  ? '-- ยังไม่มีรายชื่อผู้ป่วยในระบบ (กดเพิ่มผู้ป่วย) --'
                  : '-- เลือกชื่อผู้ป่วย --'}
              </option>
              {persons.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          {selectedPerson ? (
            <div className="text-xs bg-purple-50/80 text-purple-900 px-3 py-1.5 rounded-xl border border-purple-100 flex items-center justify-between">
              <span className="text-purple-600 font-medium">ผู้ป่วย:</span>
              <span className="font-bold text-sm text-purple-900">{selectedPerson}</span>
            </div>
          ) : (
            <div className="text-xs text-slate-400 italic px-2">
              {persons.length === 0 ? 'รอเพิ่มรายชื่อผู้ป่วย' : 'ยังไม่ได้เลือกผู้ป่วย'}
            </div>
          )}
        </div>

        {/* Quick patient selector pills bar in custom order */}
        {persons.length > 0 && (
          <div className="pt-2 mt-1 border-t border-purple-50 flex items-center gap-1.5 overflow-x-auto pb-0.5 text-xs">
            <span className="text-[11px] font-semibold text-slate-400 shrink-0">
              ผู้ป่วย:
            </span>
            <div className="flex items-center gap-1.5 flex-nowrap">
              {persons.map((p) => {
                const isSelected = selectedPerson === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => onSelectPerson(p)}
                    className={`px-3 py-1 rounded-xl text-xs font-semibold shrink-0 transition flex items-center gap-1.5 cursor-pointer ${
                      isSelected
                        ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-xs font-bold'
                        : 'bg-purple-50/70 hover:bg-purple-100 text-purple-900 border border-purple-100'
                    }`}
                    title={`เลือกผู้ป่วย: ${p}`}
                  >
                    <span>{p}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {persons.length === 0 && (
          <div className="mt-2 text-xs bg-amber-50/80 text-amber-900 border border-amber-200/60 rounded-xl p-2.5 flex items-center justify-between gap-2">
            <span>ยังไม่มีรายชื่อผู้ป่วยในระบบ สามารถกดปุ่มเพื่อเพิ่มชื่อหรือเตียงผู้ป่วยได้ทันที</span>
            {onOpenManagePatients && (
              <button
                type="button"
                onClick={onOpenManagePatients}
                className="bg-purple-500 hover:bg-purple-600 text-white font-semibold text-xs px-2.5 py-1 rounded-lg shrink-0 transition shadow-xs"
              >
                + เพิ่มผู้ป่วย
              </button>
            )}
          </div>
        )}
      </div>

      {/* Main Action Box */}
      <div className="bg-white/95 rounded-2xl shadow-xs border border-purple-100 overflow-hidden">
        {/* Sub-tab selection */}
        <div className="flex border-b border-purple-100/70 bg-purple-50/30 p-1 gap-1.5">
          <button
            type="button"
            id="subtab-stock"
            onClick={() => setSubTab('stock')}
            className={`flex-1 py-2 px-3 rounded-xl font-semibold text-sm transition-all flex items-center justify-center gap-1.5 ${
              subTab === 'stock'
                ? 'bg-gradient-to-r from-purple-500 to-indigo-400 text-white shadow-xs'
                : 'text-slate-600 hover:text-purple-700 hover:bg-purple-50/60'
            }`}
          >
            <Boxes className="w-4 h-4" />
            <span>รับ / เบิกของใช้</span>
          </button>
          <button
            type="button"
            id="subtab-procedure"
            onClick={() => setSubTab('procedure')}
            className={`flex-1 py-2 px-3 rounded-xl font-semibold text-sm transition-all flex items-center justify-center gap-1.5 ${
              subTab === 'procedure'
                ? 'bg-gradient-to-r from-pink-400 to-rose-400 text-white shadow-xs shadow-pink-200/50'
                : 'text-slate-600 hover:text-pink-600 hover:bg-pink-50/60'
            }`}
          >
            <Stethoscope className="w-4 h-4" />
            <span>ลงหัตถการ</span>
          </button>
        </div>

        {/* Content area */}
        <div className="p-3.5 sm:p-4">
          {/* Feedback Toast */}
          {message && (
            <div
              className={`mb-3 p-2.5 rounded-xl flex items-center gap-2 text-xs sm:text-sm font-medium transition-all ${
                message.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : message.type === 'warning'
                  ? 'bg-amber-50 text-amber-800 border border-amber-200'
                  : 'bg-rose-50 text-rose-800 border border-rose-200'
              }`}
            >
              {message.type === 'success' ? (
                <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4.5 h-4.5 text-amber-600 shrink-0" />
              )}
              <span>{message.text}</span>
            </div>
          )}

          {/* SUBTAB 1: Stock Receive / Withdraw */}
          {subTab === 'stock' && (
            <div className="space-y-2.5 sm:space-y-3">
              {/* Item selection */}
              <div>
                <div className="flex items-center justify-between mb-1 gap-2">
                  <label className="block text-xs sm:text-sm font-semibold text-slate-700">
                    ชื่อของใช้ <span className="text-rose-500">*</span>
                  </label>
                  {onOpenManageItems && (
                    <button
                      type="button"
                      onClick={() => onOpenManageItems(selectedItem?.name)}
                      className="text-2xs sm:text-xs text-purple-700 hover:text-purple-900 bg-purple-50/80 hover:bg-purple-100/80 px-2 py-0.5 rounded-lg border border-purple-200/60 transition font-semibold flex items-center gap-1 cursor-pointer"
                      title="เพิ่มรายการของใช้หรือเพิ่มรูปตัวอย่าง"
                    >
                      <ImagePlus className="w-3 h-3 text-purple-500" />
                      <span>{selectedItem ? (selectedItem.image ? 'แก้ไข/เปลี่ยนรูปของใช้' : 'เพิ่มรูปของใช้นี้') : 'จัดการ/เพิ่มรูปของใช้'}</span>
                    </button>
                  )}
                </div>
                <select
                  id="item-select"
                  value={selectedItemName}
                  onChange={(e) => setSelectedItemName(e.target.value)}
                  className="w-full border border-purple-200/80 rounded-xl px-3 py-1.5 text-sm sm:text-base text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-purple-300"
                >
                  <option value="">-- เลือกรายการของใช้ --</option>
                  {items.map((it) => (
                    <option key={it.name} value={it.name}>
                      {it.image ? '🖼️ ' : ''}
                      {it.name} ({it.unit})
                    </option>
                  ))}
                </select>
              </div>

              {/* Selected Item Image Preview Card */}
              {selectedItem && (
                selectedItem.image ? (
                  <div
                    id="item-image-preview-card"
                    className="bg-gradient-to-r from-purple-50/90 via-white to-indigo-50/60 border border-purple-200/80 rounded-2xl p-2.5 sm:p-3 flex items-center gap-3 shadow-2xs"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewImageModal({
                          src: selectedItem.image!,
                          title: selectedItem.name,
                          unit: selectedItem.unit,
                        })
                      }
                      className="relative group shrink-0 w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden border border-purple-200 bg-white shadow-xs cursor-zoom-in focus:outline-none focus:ring-2 focus:ring-purple-400"
                      title="คลิกเพื่อขยายดูรูปตัวอย่าง"
                    >
                      <img
                        src={selectedItem.image}
                        alt={`ตัวอย่าง ${selectedItem.name}`}
                        className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                      />
                      <span className="absolute bottom-1 right-1 bg-slate-900/65 text-white p-1 rounded-md opacity-90 group-hover:opacity-100 transition">
                        <ZoomIn className="w-3 h-3" />
                      </span>
                    </button>

                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-purple-700 bg-purple-100/80 px-2 py-0.5 rounded-md">
                          <ImageIcon className="w-3 h-3" />
                          <span>ตัวอย่างรูปของใช้</span>
                        </span>
                        <span className="text-[11px] text-slate-500 font-medium">
                          หน่วย: {selectedItem.unit}
                        </span>
                      </div>

                      <p className="font-bold text-sm sm:text-base text-slate-900 truncate">
                        {selectedItem.name}
                      </p>

                      {isItemAlertActive && (
                        <p className="text-[11px] text-slate-500">
                          เตือนเมื่อสต็อก ≤ <strong className="text-amber-700">{selectedItem.threshold}</strong> {selectedItem.unit}
                        </p>
                      )}

                      <div className="flex items-center gap-2 pt-0.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewImageModal({
                              src: selectedItem.image!,
                              title: selectedItem.name,
                              unit: selectedItem.unit,
                            })
                          }
                          className="text-[11px] font-semibold text-purple-700 hover:text-purple-900 bg-white hover:bg-purple-50 border border-purple-200 px-2 py-0.5 rounded-lg inline-flex items-center gap-1 transition cursor-pointer"
                        >
                          <ZoomIn className="w-3 h-3" />
                          <span>ดูรูปใหญ่</span>
                        </button>
                        {onOpenManageItems && (
                          <button
                            type="button"
                            onClick={() => onOpenManageItems(selectedItem.name)}
                            className="text-[11px] font-semibold text-slate-600 hover:text-purple-800 bg-white hover:bg-purple-50 border border-slate-200 px-2 py-0.5 rounded-lg inline-flex items-center gap-1 transition cursor-pointer"
                          >
                            <ImagePlus className="w-3 h-3" />
                            <span>เปลี่ยนรูป</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-slate-50/80 border border-dashed border-slate-200 rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 text-slate-500 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0 text-slate-400">
                        <ImageIcon className="w-4 h-4" />
                      </div>
                      <span className="truncate">
                        ยังไม่มีรูปตัวอย่างสำหรับ <strong className="text-slate-700">{selectedItem.name}</strong>
                      </span>
                    </div>
                    {onOpenManageItems && (
                      <button
                        type="button"
                        onClick={() => onOpenManageItems(selectedItem.name)}
                        className="shrink-0 text-[11px] font-bold text-purple-700 hover:text-purple-900 bg-purple-50 hover:bg-purple-100 border border-purple-200 px-2.5 py-1 rounded-lg inline-flex items-center gap-1 transition cursor-pointer"
                      >
                        <ImagePlus className="w-3.5 h-3.5" />
                        <span>+ เพิ่มรูป</span>
                      </button>
                    )}
                  </div>
                )
              )}

              {/* Dynamic Live Balance Badge */}
              {selectedPerson && selectedItemName && currentItemBalance !== null && (
                <div
                  className={`p-2 px-3 rounded-xl border flex items-center justify-between text-xs sm:text-sm ${
                    currentItemBalance < 0
                      ? 'bg-rose-50 border-rose-200 text-rose-800'
                      : currentItemBalance === 0 && BEDSIDE_ITEMS.includes(selectedItemName)
                      ? 'bg-purple-50/80 border-purple-200 text-purple-900'
                      : isItemAlertActive && currentItemBalance <= (selectedItem?.threshold || 0)
                      ? 'bg-amber-50 border-amber-200 text-amber-900'
                      : 'bg-slate-50/80 border-slate-200 text-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold">
                      ยอด {selectedPerson}:
                    </span>
                    <span className="font-bold text-sm sm:text-base">{currentItemBalance}</span>
                    <span>{selectedItem?.unit || 'ชิ้น'}</span>
                  </div>

                  <div>
                    {currentItemBalance < 0 ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold bg-rose-600 text-white">
                        ยืมแผนก ({Math.abs(currentItemBalance)})
                      </span>
                    ) : currentItemBalance === 0 && BEDSIDE_ITEMS.includes(selectedItemName) ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold bg-purple-600 text-white">
                        กำลังเปิดใช้งานข้างเตียง
                      </span>
                    ) : isItemAlertActive && currentItemBalance <= (selectedItem?.threshold || 0) ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-500 text-white">
                        ใกล้หมด
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-100 text-emerald-800">
                        พร้อมใช้งาน
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Quantity */}
              <div>
                <label className="block text-xs sm:text-sm font-semibold text-slate-700 mb-1">
                  จำนวน ({selectedItem?.unit || 'ชิ้น'}) <span className="text-rose-500">*</span>
                </label>
                <div className="flex items-center gap-2 max-w-sm flex-wrap">
                  <div className="flex items-center border border-purple-200/80 rounded-xl overflow-hidden bg-white shadow-2xs">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center text-slate-600 hover:bg-purple-50/80 active:bg-purple-100 font-bold text-base border-r border-purple-100 transition"
                      title="ลดจำนวน"
                    >
                      -
                    </button>
                    <input
                      id="item-qty"
                      type="number"
                      min="1"
                      value={quantity}
                      onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                      className="w-14 sm:w-16 text-center py-1 text-base font-bold text-slate-900 focus:outline-none bg-transparent"
                    />
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => q + 1)}
                      className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center text-slate-600 hover:bg-purple-50/80 active:bg-purple-100 font-bold text-base border-l border-purple-100 transition"
                      title="เพิ่มจำนวน"
                    >
                      +
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    {[1, 2, 5, 10].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setQuantity(num)}
                        className={`px-2 py-1 rounded-lg text-xs font-bold border transition min-h-[36px] min-w-[34px] active:scale-95 ${
                          quantity === num
                            ? 'bg-gradient-to-r from-purple-500 to-indigo-400 text-white border-purple-400 shadow-2xs'
                            : 'bg-white text-slate-700 border-purple-100 hover:bg-purple-50 hover:border-purple-200'
                        }`}
                      >
                        +{num}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Action Buttons: Receive vs Withdraw */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1.5">
                <button
                  type="button"
                  id="receive-btn"
                  onClick={() => handleSaveStock('receive')}
                  className="py-2.5 px-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-sm transition hover:shadow min-h-[44px]"
                >
                  <PackagePlus className="w-4.5 h-4.5" />
                  <span>รับเข้าสต็อก</span>
                </button>

                <button
                  type="button"
                  id="withdraw-btn"
                  onClick={() => handleSaveStock('withdraw')}
                  className="py-2.5 px-3 bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-700 hover:to-pink-700 text-white rounded-xl font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-sm transition hover:shadow min-h-[44px]"
                >
                  <PackageMinus className="w-4.5 h-4.5" />
                  <span>เบิกใช้งาน</span>
                </button>
              </div>
            </div>
          )}

          {/* SUBTAB 2: Bedside Procedures */}
          {subTab === 'procedure' && (
            <div className="space-y-2.5">
              <div>
                <label className="block text-xs sm:text-sm font-semibold text-slate-700 mb-1">
                  เลือกหมวดหัตถการ <span className="text-pink-600">*</span>
                </label>
                <select
                  id="proc-category"
                  value={procCategory}
                  onChange={(e) => setProcCategory(e.target.value as ProcedureCategory)}
                  className="w-full border border-pink-200 rounded-xl px-3 py-1.5 text-sm sm:text-base text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-pink-400 font-medium shadow-2xs"
                >
                  <option value="">-- เลือกหมวดหัตถการ --</option>
                  {PROCEDURE_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Category-specific dynamic forms */}
              {procCategory && (
                <div className="bg-pink-50/60 border border-pink-200/80 rounded-2xl p-3 sm:p-3.5 space-y-2.5 shadow-2xs">
                  {/* 1. Oxygen */}
                  {procCategory === 'oxygen' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-pink-950">การให้ออกซิเจน</span>
                        <label className="text-sm font-medium flex items-center gap-2 text-slate-700">
                          <span>จำนวน (ต่อวัน):</span>
                          <input
                            type="number"
                            min="1"
                            value={procCount}
                            onChange={(e) => setProcCount(Math.max(1, parseInt(e.target.value) || 1))}
                            className="w-20 bg-white border border-pink-200 rounded-lg px-2.5 py-1 text-center font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-pink-400"
                          />
                        </label>
                      </div>
                      <div className="border-t border-pink-100 pt-3">
                        <label className="flex items-center gap-2 text-sm font-medium cursor-pointer text-slate-800">
                          <input
                            type="checkbox"
                            checked={swi1000Checked}
                            onChange={(e) => setSwi1000Checked(e.target.checked)}
                            className="rounded text-pink-600 focus:ring-pink-400 w-4 h-4"
                          />
                          <span>SWI 1000 ml (ขวด)</span>
                        </label>
                        {swi1000Checked && (
                          <div className="ml-6 mt-1 flex items-center gap-2 text-xs text-slate-600">
                            <span>จำนวนที่ใช้:</span>
                            <input
                              type="number"
                              min="1"
                              value={swi1000Qty}
                              onChange={(e) => setSwi1000Qty(Math.max(1, parseInt(e.target.value) || 1))}
                              className="w-16 bg-white border border-pink-200 rounded px-2 py-0.5 text-center font-bold text-slate-800 focus:ring-pink-400"
                            />
                            <span>ขวด</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* 2. NG Tube */}
                  {procCategory === 'ng' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-pink-950">ใส่สายยาง NG</span>
                        <label className="text-sm font-medium flex items-center gap-2 text-slate-700">
                          <span>จำนวนครั้ง:</span>
                          <input
                            type="number"
                            min="1"
                            value={procCount}
                            onChange={(e) => setProcCount(Math.max(1, parseInt(e.target.value) || 1))}
                            className="w-20 bg-white border border-pink-200 rounded-lg px-2.5 py-1 text-center font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-pink-400"
                          />
                        </label>
                      </div>
                      <div className="border-t border-pink-100 pt-3">
                        <label className="flex items-center gap-2 text-sm font-medium cursor-pointer text-slate-800">
                          <input
                            type="checkbox"
                            checked={ng14Checked}
                            onChange={(e) => setNg14Checked(e.target.checked)}
                            className="rounded text-pink-600 focus:ring-pink-400 w-4 h-4"
                          />
                          <span>สาย NG No.14, 16 (เส้น)</span>
                        </label>
                        {ng14Checked && (
                          <div className="ml-6 mt-1 flex items-center gap-2 text-xs text-slate-600">
                            <span>จำนวนที่ใช้:</span>
                            <input
                              type="number"
                              min="1"
                              value={ng14Qty}
                              onChange={(e) => setNg14Qty(Math.max(1, parseInt(e.target.value) || 1))}
                              className="w-16 bg-white border border-pink-200 rounded px-2 py-0.5 text-center font-bold text-slate-800 focus:ring-pink-400"
                            />
                            <span>เส้น</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* 3. Suction */}
                  {procCategory === 'suction' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-pink-950">การดูดเสมหะ (Suction)</span>
                        <label className="text-sm font-medium flex items-center gap-2 text-slate-700">
                          <span>จำนวนครั้ง:</span>
                          <input
                            type="number"
                            min="1"
                            value={procCount}
                            onChange={(e) => setProcCount(Math.max(1, parseInt(e.target.value) || 1))}
                            className="w-20 bg-white border border-pink-200 rounded-lg px-2.5 py-1 text-center font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-pink-400"
                          />
                        </label>
                      </div>
                      <div className="border-t border-pink-100 pt-3 space-y-2">
                        <div>
                          <label className="flex items-center gap-2 text-sm font-medium cursor-pointer text-slate-800">
                            <input
                              type="checkbox"
                              checked={oralChecked}
                              onChange={(e) => setOralChecked(e.target.checked)}
                              className="rounded text-pink-600 focus:ring-pink-400 w-4 h-4"
                            />
                            <span>Oral airway No.80, 90, 100 (อัน)</span>
                          </label>
                          {oralChecked && (
                            <div className="ml-6 mt-1 flex items-center gap-2 text-xs text-slate-600">
                              <span>จำนวน:</span>
                              <input
                                type="number"
                                min="1"
                                value={oralQty}
                                onChange={(e) => setOralQty(Math.max(1, parseInt(e.target.value) || 1))}
                                className="w-16 bg-white border border-pink-200 rounded px-2 py-0.5 text-center font-bold text-slate-800 focus:ring-pink-400"
                              />
                            </div>
                          )}
                        </div>

                        <div>
                          <label className="flex items-center gap-2 text-sm font-medium cursor-pointer text-slate-800">
                            <input
                              type="checkbox"
                              checked={suct16Checked}
                              onChange={(e) => setSuct16Checked(e.target.checked)}
                              className="rounded text-pink-600 focus:ring-pink-400 w-4 h-4"
                            />
                            <span>สายดูดเสมหะ No.16 (เส้น)</span>
                          </label>
                          {suct16Checked && (
                            <div className="ml-6 mt-1 flex items-center gap-2 text-xs text-slate-600">
                              <span>จำนวน:</span>
                              <input
                                type="number"
                                min="1"
                                value={suct16Qty}
                                onChange={(e) => setSuct16Qty(Math.max(1, parseInt(e.target.value) || 1))}
                                className="w-16 bg-white border border-pink-200 rounded px-2 py-0.5 text-center font-bold text-slate-800 focus:ring-pink-400"
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 4. Wound */}
                  {procCategory === 'wound' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <span className="font-bold text-pink-950 block">ทำแผล (Wound Dressing)</span>
                        <span className="text-[11px] bg-pink-100 text-pink-800 font-bold px-2.5 py-0.5 rounded-full border border-pink-200">
                          จำนวนตำแหน่ง = จำนวนครั้งในการทำแผล (1 ตำแหน่ง = 1 ครั้ง)
                        </span>
                      </div>

                      {/* Wound Type 1: Dry wound */}
                      <div className="bg-white p-3 rounded-xl border border-pink-100 space-y-2">
                        <label className="flex items-center gap-2 text-sm font-semibold text-slate-800 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={dryWoundChecked}
                            onChange={(e) => setDryWoundChecked(e.target.checked)}
                            className="rounded text-pink-600 focus:ring-pink-400 w-4 h-4"
                          />
                          <span>แผลแห้ง / ขนาดเล็ก (&lt; 3x3 cms)</span>
                        </label>
                        {dryWoundChecked && (
                          <div className="ml-6 space-y-2 pt-1 text-xs">
                            <div className="flex gap-2 items-center flex-wrap">
                              <label className="flex items-center gap-1.5 text-slate-700 font-medium">
                                <span>จำนวนตำแหน่ง (ครั้ง):</span>
                                <input
                                  type="number"
                                  min="1"
                                  value={dryWoundCount}
                                  onChange={(e) => setDryWoundCount(Math.max(1, parseInt(e.target.value) || 1))}
                                  className="w-16 bg-slate-50 border border-slate-200 rounded px-2 py-1 text-center font-bold text-slate-800 focus:ring-pink-400"
                                />
                                <span className="text-[11px] text-pink-600 font-semibold">= {dryWoundCount} ครั้ง</span>
                              </label>
                              <input
                                type="text"
                                placeholder="ระบุตำแหน่งแผล (เช่น ก้นกบ, แขนขวา)"
                                value={dryWoundLoc}
                                onChange={(e) => setDryWoundLoc(e.target.value)}
                                className="flex-1 min-w-[200px] bg-slate-50 border border-slate-200 rounded px-2.5 py-1 text-xs text-slate-800 focus:ring-pink-400"
                              />
                            </div>
                            <div className="flex gap-4 items-center flex-wrap pt-1 border-t border-slate-100">
                              <label className="flex items-center gap-1 cursor-pointer text-slate-800">
                                <input
                                  type="checkbox"
                                  checked={nss5Checked}
                                  onChange={(e) => setNss5Checked(e.target.checked)}
                                  className="rounded text-pink-600 focus:ring-pink-400"
                                />
                                <span>NSS 5 ml</span>
                                {nss5Checked && (
                                  <input
                                    type="number"
                                    min="1"
                                    value={nss5Qty}
                                    onChange={(e) => setNss5Qty(Math.max(1, parseInt(e.target.value) || 1))}
                                    className="w-12 border border-pink-200 rounded px-1 text-center font-bold focus:ring-pink-400"
                                  />
                                )}
                              </label>

                              <label className="flex items-center gap-1 cursor-pointer text-slate-800">
                                <input
                                  type="checkbox"
                                  checked={nss100Checked}
                                  onChange={(e) => setNss100Checked(e.target.checked)}
                                  className="rounded text-pink-600 focus:ring-pink-400"
                                />
                                <span>NSS 100 ml</span>
                                {nss100Checked && (
                                  <input
                                    type="number"
                                    min="1"
                                    value={nss100Qty}
                                    onChange={(e) => setNss100Qty(Math.max(1, parseInt(e.target.value) || 1))}
                                    className="w-12 border border-pink-200 rounded px-1 text-center font-bold focus:ring-pink-400"
                                  />
                                )}
                              </label>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Wound Type 2: Infected / Open wound */}
                      <div className="bg-white p-3 rounded-xl border border-pink-100 space-y-2">
                        <label className="flex items-center gap-2 text-sm font-semibold text-slate-800 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={infectWoundChecked}
                            onChange={(e) => setInfectWoundChecked(e.target.checked)}
                            className="rounded text-pink-600 focus:ring-pink-400 w-4 h-4"
                          />
                          <span>แผลติดเชื้อ / แผลเปิด</span>
                        </label>
                        {infectWoundChecked && (
                          <div className="ml-6 space-y-2 pt-1 text-xs">
                            <div className="flex gap-2 items-center flex-wrap">
                              <label className="flex items-center gap-1.5 text-slate-700 font-medium">
                                <span>จำนวนตำแหน่ง (ครั้ง):</span>
                                <input
                                  type="number"
                                  min="1"
                                  value={infectWoundCount}
                                  onChange={(e) => setInfectWoundCount(Math.max(1, parseInt(e.target.value) || 1))}
                                  className="w-16 bg-slate-50 border border-slate-200 rounded px-2 py-1 text-center font-bold text-slate-800 focus:ring-pink-400"
                                />
                                <span className="text-[11px] text-pink-600 font-semibold">= {infectWoundCount} ครั้ง</span>
                              </label>
                              <input
                                type="text"
                                placeholder="ระบุตำแหน่งแผลติดเชื้อ"
                                value={infectWoundLoc}
                                onChange={(e) => setInfectWoundLoc(e.target.value)}
                                className="flex-1 min-w-[200px] bg-slate-50 border border-slate-200 rounded px-2.5 py-1 text-xs text-slate-800 focus:ring-pink-400"
                              />
                            </div>
                            <div className="flex gap-4 items-center flex-wrap pt-1 border-t border-slate-100">
                              <label className="flex items-center gap-1 cursor-pointer text-slate-800">
                                <input
                                  type="checkbox"
                                  checked={infectNss5Checked}
                                  onChange={(e) => setInfectNss5Checked(e.target.checked)}
                                  className="rounded text-pink-600 focus:ring-pink-400"
                                />
                                <span>NSS 5 ml</span>
                                {infectNss5Checked && (
                                  <input
                                    type="number"
                                    min="1"
                                    value={infectNss5Qty}
                                    onChange={(e) => setInfectNss5Qty(Math.max(1, parseInt(e.target.value) || 1))}
                                    className="w-12 border border-pink-200 rounded px-1 text-center font-bold focus:ring-pink-400"
                                  />
                                )}
                              </label>

                              <label className="flex items-center gap-1 cursor-pointer text-slate-800">
                                <input
                                  type="checkbox"
                                  checked={infectNss100Checked}
                                  onChange={(e) => setInfectNss100Checked(e.target.checked)}
                                  className="rounded text-pink-600 focus:ring-pink-400"
                                />
                                <span>NSS 100 ml</span>
                                {infectNss100Checked && (
                                  <input
                                    type="number"
                                    min="1"
                                    value={infectNss100Qty}
                                    onChange={(e) => setInfectNss100Qty(Math.max(1, parseInt(e.target.value) || 1))}
                                    className="w-12 border border-pink-200 rounded px-1 text-center font-bold focus:ring-pink-400"
                                  />
                                )}
                              </label>

                              <label className="flex items-center gap-1 cursor-pointer text-slate-800">
                                <input
                                  type="checkbox"
                                  checked={infectNss1000Checked}
                                  onChange={(e) => setInfectNss1000Checked(e.target.checked)}
                                  className="rounded text-pink-600 focus:ring-pink-400"
                                />
                                <span>NSS 1000 ml</span>
                                {infectNss1000Checked && (
                                  <input
                                    type="number"
                                    min="1"
                                    value={infectNss1000Qty}
                                    onChange={(e) => setInfectNss1000Qty(Math.max(1, parseInt(e.target.value) || 1))}
                                    className="w-12 border border-pink-200 rounded px-1 text-center font-bold focus:ring-pink-400"
                                  />
                                )}
                              </label>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Total wound summary indicator */}
                      {(dryWoundChecked || infectWoundChecked) && (
                        <div className="p-3 bg-gradient-to-r from-pink-50 via-rose-50 to-pink-50 rounded-xl border border-pink-200 text-xs flex items-center justify-between shadow-2xs">
                          <span className="text-pink-900 font-semibold flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-pink-500 animate-pulse" />
                            <span>สรุปรวมการทำแผล (1 ตำแหน่ง = 1 ครั้ง):</span>
                          </span>
                          <span className="font-bold text-xs bg-white px-3 py-1 rounded-lg border border-pink-200 text-pink-700 shadow-2xs">
                            {(dryWoundChecked ? dryWoundCount : 0) + (infectWoundChecked ? infectWoundCount : 0)} ตำแหน่ง = ทำแผล {(dryWoundChecked ? dryWoundCount : 0) + (infectWoundChecked ? infectWoundCount : 0)} ครั้ง
                          </span>
                        </div>
                      )}

                      {/* Wound dressing supplies */}
                      <div className="space-y-2 pt-1">
                        <span className="text-xs font-bold text-pink-950 block">อุปกรณ์ทำแผลเพิ่มเติมจาก set DW:</span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                          <label className="flex items-center justify-between p-2 bg-white rounded-lg border border-pink-100">
                            <span className="flex items-center gap-1.5 text-slate-800">
                              <input
                                type="checkbox"
                                checked={gauze33Checked}
                                onChange={(e) => setGauze33Checked(e.target.checked)}
                                className="rounded text-pink-600 focus:ring-pink-400"
                              />
                              <span>Gauze ปลอดเชื้อ 3*3</span>
                            </span>
                            {gauze33Checked && (
                              <input
                                type="number"
                                min="1"
                                value={gauze33Qty}
                                onChange={(e) => setGauze33Qty(Math.max(1, parseInt(e.target.value) || 1))}
                                className="w-14 border border-pink-200 rounded px-1.5 py-0.5 text-center font-bold text-slate-800 focus:ring-pink-400"
                              />
                            )}
                          </label>

                          <label className="flex items-center justify-between p-2 bg-white rounded-lg border border-pink-100">
                            <span className="flex items-center gap-1.5 text-slate-800">
                              <input
                                type="checkbox"
                                checked={gauze44Checked}
                                onChange={(e) => setGauze44Checked(e.target.checked)}
                                className="rounded text-pink-600 focus:ring-pink-400"
                              />
                              <span>Gauze ปลอดเชื้อ 4*4</span>
                            </span>
                            {gauze44Checked && (
                              <input
                                type="number"
                                min="1"
                                value={gauze44Qty}
                                onChange={(e) => setGauze44Qty(Math.max(1, parseInt(e.target.value) || 1))}
                                className="w-14 border border-pink-200 rounded px-1.5 py-0.5 text-center font-bold text-slate-800 focus:ring-pink-400"
                              />
                            )}
                          </label>

                          <label className="flex items-center justify-between p-2 bg-white rounded-lg border border-pink-100">
                            <span className="flex items-center gap-1.5 text-slate-800">
                              <input
                                type="checkbox"
                                checked={gauze55Checked}
                                onChange={(e) => setGauze55Checked(e.target.checked)}
                                className="rounded text-pink-600 focus:ring-pink-400"
                              />
                              <span>Gauze ปลอดเชื้อ 5*5</span>
                            </span>
                            {gauze55Checked && (
                              <input
                                type="number"
                                min="1"
                                value={gauze55Qty}
                                onChange={(e) => setGauze55Qty(Math.max(1, parseInt(e.target.value) || 1))}
                                className="w-14 border border-pink-200 rounded px-1.5 py-0.5 text-center font-bold text-slate-800 focus:ring-pink-400"
                              />
                            )}
                          </label>

                          <label className="flex items-center justify-between p-2 bg-white rounded-lg border border-pink-100">
                            <span className="flex items-center gap-1.5 text-slate-800">
                              <input
                                type="checkbox"
                                checked={bactiChecked}
                                onChange={(e) => setBactiChecked(e.target.checked)}
                                className="rounded text-pink-600 focus:ring-pink-400"
                              />
                              <span>Bactigras (แผ่น)</span>
                            </span>
                            {bactiChecked && (
                              <input
                                type="number"
                                min="1"
                                value={bactiQty}
                                onChange={(e) => setBactiQty(Math.max(1, parseInt(e.target.value) || 1))}
                                className="w-14 border border-pink-200 rounded px-1.5 py-0.5 text-center font-bold text-slate-800 focus:ring-pink-400"
                              />
                            )}
                          </label>

                          <label className="flex items-center justify-between p-2 bg-white rounded-lg border border-pink-100">
                            <span className="flex items-center gap-1.5 text-slate-800">
                              <input
                                type="checkbox"
                                checked={topgChecked}
                                onChange={(e) => setTopgChecked(e.target.checked)}
                                className="rounded text-pink-600 focus:ring-pink-400"
                              />
                              <span>Top gauze (แผ่น)</span>
                            </span>
                            {topgChecked && (
                              <input
                                type="number"
                                min="1"
                                value={topgQty}
                                onChange={(e) => setTopgQty(Math.max(1, parseInt(e.target.value) || 1))}
                                className="w-14 border border-pink-200 rounded px-1.5 py-0.5 text-center font-bold text-slate-800 focus:ring-pink-400"
                              />
                            )}
                          </label>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 5. Catheter (F/C) */}
                  {procCategory === 'catheter' && (
                    <div className="space-y-3">
                      <span className="font-bold text-pink-950 block">ใส่สายสวนปัสสาวะ (F/C)</span>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        <label className="flex items-center justify-between p-2.5 bg-white rounded-xl border border-pink-100">
                          <span className="flex items-center gap-2 font-medium text-slate-800">
                            <input
                              type="checkbox"
                              checked={cathDrainChecked}
                              onChange={(e) => setCathDrainChecked(e.target.checked)}
                              className="rounded text-pink-600 focus:ring-pink-400"
                            />
                            <span>สวนปัสสาวะทิ้ง (ครั้ง)</span>
                          </span>
                          {cathDrainChecked && (
                            <input
                              type="number"
                              min="1"
                              value={cathDrainQty}
                              onChange={(e) => setCathDrainQty(Math.max(1, parseInt(e.target.value) || 1))}
                              className="w-16 border border-pink-200 rounded px-2 py-0.5 text-center font-bold text-slate-800 focus:ring-pink-400"
                            />
                          )}
                        </label>

                        <label className="flex items-center justify-between p-2.5 bg-white rounded-xl border border-pink-100">
                          <span className="flex items-center gap-2 font-medium text-slate-800">
                            <input
                              type="checkbox"
                              checked={cathRetainChecked}
                              onChange={(e) => setCathRetainChecked(e.target.checked)}
                              className="rounded text-pink-600 focus:ring-pink-400"
                            />
                            <span>สวนปัสสาวะคาสาย (ครั้ง)</span>
                          </span>
                          {cathRetainChecked && (
                            <input
                              type="number"
                              min="1"
                              value={cathRetainQty}
                              onChange={(e) => setCathRetainQty(Math.max(1, parseInt(e.target.value) || 1))}
                              className="w-16 border border-pink-200 rounded px-2 py-0.5 text-center font-bold text-slate-800 focus:ring-pink-400"
                            />
                          )}
                        </label>
                      </div>

                      <div className="space-y-2 pt-2">
                        <span className="text-xs font-bold text-pink-950 block">อุปกรณ์ที่ใช้:</span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                          <label className="flex items-center justify-between p-2 bg-white rounded-lg border border-pink-100">
                            <span className="flex items-center gap-1.5 text-slate-800">
                              <input
                                type="checkbox"
                                checked={foleyChecked}
                                onChange={(e) => setFoleyChecked(e.target.checked)}
                                className="rounded text-pink-600 focus:ring-pink-400"
                              />
                              <span>Foley cath (เส้น)</span>
                            </span>
                            {foleyChecked && (
                              <input
                                type="number"
                                min="1"
                                value={foleyQty}
                                onChange={(e) => setFoleyQty(Math.max(1, parseInt(e.target.value) || 1))}
                                className="w-14 border border-pink-200 rounded px-1.5 py-0.5 text-center font-bold text-slate-800 focus:ring-pink-400"
                              />
                            )}
                          </label>

                          <label className="flex items-center justify-between p-2 bg-white rounded-lg border border-pink-100">
                            <span className="flex items-center gap-1.5 text-slate-800">
                              <input
                                type="checkbox"
                                checked={surgGloveChecked}
                                onChange={(e) => setSurgGloveChecked(e.target.checked)}
                                className="rounded text-pink-600 focus:ring-pink-400"
                              />
                              <span>Surgical glove (คู่)</span>
                            </span>
                            {surgGloveChecked && (
                              <input
                                type="number"
                                min="1"
                                value={surgGloveQty}
                                onChange={(e) => setSurgGloveQty(Math.max(1, parseInt(e.target.value) || 1))}
                                className="w-14 border border-pink-200 rounded px-1.5 py-0.5 text-center font-bold text-slate-800 focus:ring-pink-400"
                              />
                            )}
                          </label>

                          <label className="flex items-center justify-between p-2 bg-white rounded-lg border border-pink-100">
                            <span className="flex items-center gap-1.5 text-slate-800">
                              <input
                                type="checkbox"
                                checked={urineBagChecked}
                                onChange={(e) => setUrineBagChecked(e.target.checked)}
                                className="rounded text-pink-600 focus:ring-pink-400"
                              />
                              <span>Urine bag 2000ml (ถุง)</span>
                            </span>
                            {urineBagChecked && (
                              <input
                                type="number"
                                min="1"
                                value={urineBagQty}
                                onChange={(e) => setUrineBagQty(Math.max(1, parseInt(e.target.value) || 1))}
                                className="w-14 border border-pink-200 rounded px-1.5 py-0.5 text-center font-bold text-slate-800 focus:ring-pink-400"
                              />
                            )}
                          </label>

                          <label className="flex items-center justify-between p-2 bg-white rounded-lg border border-pink-100">
                            <span className="flex items-center gap-1.5 text-slate-800">
                              <input
                                type="checkbox"
                                checked={swi10Checked}
                                onChange={(e) => setSwi10Checked(e.target.checked)}
                                className="rounded text-pink-600 focus:ring-pink-400"
                              />
                              <span>SWI 10 ml (อัน)</span>
                            </span>
                            {swi10Checked && (
                              <input
                                type="number"
                                min="1"
                                value={swi10Qty}
                                onChange={(e) => setSwi10Qty(Math.max(1, parseInt(e.target.value) || 1))}
                                className="w-14 border border-pink-200 rounded px-1.5 py-0.5 text-center font-bold text-slate-800 focus:ring-pink-400"
                              />
                            )}
                          </label>

                          <label className="flex items-center justify-between p-2 bg-white rounded-lg border border-pink-100 sm:col-span-2">
                            <span className="flex items-center gap-1.5 text-slate-800">
                              <input
                                type="checkbox"
                                checked={nss100CathChecked}
                                onChange={(e) => setNss100CathChecked(e.target.checked)}
                                className="rounded text-pink-600 focus:ring-pink-400"
                              />
                              <span>NSS 100 ml (ขวด)</span>
                            </span>
                            {nss100CathChecked && (
                              <input
                                type="number"
                                min="1"
                                value={nss100CathQty}
                                onChange={(e) => setNss100CathQty(Math.max(1, parseInt(e.target.value) || 1))}
                                className="w-14 border border-pink-200 rounded px-1.5 py-0.5 text-center font-bold text-slate-800 focus:ring-pink-400"
                              />
                            )}
                          </label>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 6. Bronchodilator */}
                  {procCategory === 'bronchodilator' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-pink-950">พ่นยาขยายหลอดลม (ใช้ออกซิเจนติดผนัง)</span>
                        <label className="text-sm font-medium flex items-center gap-2 text-slate-700">
                          <span>จำนวนครั้ง:</span>
                          <input
                            type="number"
                            min="1"
                            value={procCount}
                            onChange={(e) => setProcCount(Math.max(1, parseInt(e.target.value) || 1))}
                            className="w-20 bg-white border border-pink-200 rounded-lg px-2.5 py-1 text-center font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-pink-400"
                          />
                        </label>
                      </div>
                    </div>
                  )}

                  {/* 7. Injection */}
                  {procCategory === 'injection' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-pink-950">ฉีดยา (IV / IM / SC)</span>
                        <label className="text-sm font-medium flex items-center gap-2 text-slate-700">
                          <span>จำนวนครั้ง:</span>
                          <input
                            type="number"
                            min="1"
                            value={procCount}
                            onChange={(e) => setProcCount(Math.max(1, parseInt(e.target.value) || 1))}
                            className="w-20 bg-white border border-pink-200 rounded-lg px-2.5 py-1 text-center font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-pink-400"
                          />
                        </label>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-2">
                        <label className="flex items-center justify-between p-2.5 bg-white rounded-xl border border-pink-100">
                          <span className="flex items-center gap-2 font-medium text-slate-800">
                            <input
                              type="checkbox"
                              checked={needleChecked}
                              onChange={(e) => setNeedleChecked(e.target.checked)}
                              className="rounded text-pink-600 focus:ring-pink-400"
                            />
                            <span>เข็มฉีดยา</span>
                          </span>
                          {needleChecked && (
                            <input
                              type="number"
                              min="1"
                              value={needleQty}
                              onChange={(e) => setNeedleQty(Math.max(1, parseInt(e.target.value) || 1))}
                              className="w-16 border border-pink-200 rounded px-2 py-0.5 text-center font-bold text-slate-800 focus:ring-pink-400"
                            />
                          )}
                        </label>

                        <label className="flex items-center justify-between p-2.5 bg-white rounded-xl border border-pink-100">
                          <span className="flex items-center gap-2 font-medium text-slate-800">
                            <input
                              type="checkbox"
                              checked={syringeChecked}
                              onChange={(e) => setSyringeChecked(e.target.checked)}
                              className="rounded text-pink-600 focus:ring-pink-400"
                            />
                            <span>Syringe</span>
                          </span>
                          {syringeChecked && (
                            <input
                              type="number"
                              min="1"
                              value={syringeQty}
                              onChange={(e) => setSyringeQty(Math.max(1, parseInt(e.target.value) || 1))}
                              className="w-16 border border-pink-200 rounded px-2 py-0.5 text-center font-bold text-slate-800 focus:ring-pink-400"
                            />
                          )}
                        </label>
                      </div>

                      <div className="pt-2">
                        <label className="block text-xs font-bold text-pink-950 mb-1">
                          รายละเอียดเพิ่มเติม (เช่น ชื่อยา, ตำแหน่งฉีด):
                        </label>
                        <textarea
                          rows={2}
                          value={procExtraDetail}
                          onChange={(e) => setProcExtraDetail(e.target.value)}
                          placeholder="ระบุชื่อยา หรือตำแหน่งที่ฉีด"
                          className="w-full bg-white border border-pink-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-pink-400"
                        />
                      </div>
                    </div>
                  )}

                  {/* Save Procedure Button */}
                  <div className="pt-2">
                    <button
                      type="button"
                      id="save-proc-btn"
                      onClick={handleSaveProcedure}
                      className="w-full py-3 px-4 bg-pink-600 hover:bg-pink-700 text-white rounded-xl font-bold text-base flex items-center justify-center gap-2 shadow-sm transition hover:shadow shadow-pink-200 active:scale-[0.99]"
                    >
                      <Stethoscope className="w-5 h-5" />
                      <span>บันทึกข้อมูลหัตถการ</span>
                    </button>
                  </div>

                  {/* Quick Link to Procedure History */}
                  <div className="pt-1 text-center">
                    <button
                      type="button"
                      onClick={() => {
                        const histProcTab = document.getElementById('tab-history-procedure');
                        if (histProcTab) {
                          histProcTab.click();
                        }
                        const histSection = document.getElementById('history-section');
                        if (histSection) {
                          histSection.scrollIntoView({ behavior: 'smooth' });
                        }
                      }}
                      className="text-xs text-pink-700 hover:text-pink-900 font-semibold inline-flex items-center gap-1.5 py-1 px-3 rounded-lg hover:bg-pink-50 transition cursor-pointer"
                    >
                      <Clock className="w-3.5 h-3.5 text-pink-600" />
                      <span>ดูประวัติ / เลือกลบประวัติหัตถการด้านล่าง ↓</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Image Zoom Lightbox Modal */}
      {previewImageModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setPreviewImageModal(null)}
        >
          <div
            className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden border border-purple-100 animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-purple-100 flex items-center justify-between bg-purple-50/60">
              <div className="min-w-0">
                <h4 className="font-bold text-slate-900 text-sm sm:text-base truncate">
                  {previewImageModal.title}
                </h4>
                {previewImageModal.unit && (
                  <p className="text-[11px] text-slate-500">หน่วย: {previewImageModal.unit}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setPreviewImageModal(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-purple-100 transition cursor-pointer"
                aria-label="ปิดรูปตัวอย่าง"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 bg-slate-50 flex items-center justify-center">
              <img
                src={previewImageModal.src}
                alt={previewImageModal.title}
                className="max-h-[65vh] w-auto object-contain rounded-2xl shadow-sm bg-white border border-slate-200"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
