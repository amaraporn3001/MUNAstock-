import React, { useState, useEffect } from 'react';
import { ItemDefinition } from '../types';
import {
  Plus,
  X,
  Package,
  Trash2,
  RefreshCw,
  Pencil,
  Check,
  Bell,
  BellOff,
  Settings,
  Users,
  UserPlus,
  User,
  Search,
  Eraser,
  GripVertical,
  ChevronUp,
  ChevronDown,
  ArrowUpDown,
  ImagePlus,
  Image as ImageIcon,
  ZoomIn,
} from 'lucide-react';
import { compressImageFile } from '../utils/imageHelper';

interface ManageModalProps {
  isOpen: boolean;
  items: ItemDefinition[];
  persons?: string[];
  initialTab?: 'items' | 'patients' | 'settings';
  initialEditItemName?: string | null;
  onClose: () => void;
  onAddItem: (item: ItemDefinition) => void;
  onDeleteItem?: (itemName: string) => void;
  onEditItem?: (oldName: string, updatedItem: ItemDefinition) => void;
  onUpdateItem?: (itemName: string, updated: Partial<ItemDefinition>) => void;
  onAddPerson?: (personName: string) => void;
  onDeletePerson?: (personName: string) => void;
  onEditPerson?: (oldName: string, newName: string) => void;
  onReorderPersons?: (newPersons: string[]) => void;
  onResetData: () => void;
  onOpenClearHistory?: () => void;
}

export const ManageModal: React.FC<ManageModalProps> = ({
  isOpen,
  items,
  persons = [],
  initialTab = 'items',
  initialEditItemName = null,
  onClose,
  onAddItem,
  onDeleteItem,
  onEditItem,
  onUpdateItem,
  onAddPerson,
  onDeletePerson,
  onEditPerson,
  onReorderPersons,
  onResetData,
  onOpenClearHistory,
}) => {
  const [activeTab, setActiveTab] = useState<'items' | 'patients' | 'settings'>(initialTab);

  // New Item states
  const [newItemName, setNewItemName] = useState('');
  const [newItemUnit, setNewItemUnit] = useState('ชิ้น');
  const [newItemAlertEnabled, setNewItemAlertEnabled] = useState(true);
  const [newItemThreshold, setNewItemThreshold] = useState(1);
  const [newItemImage, setNewItemImage] = useState<string>('');
  const [isProcessingNewImage, setIsProcessingNewImage] = useState(false);
  const [itemError, setItemError] = useState('');

  // Full Editing Item state
  const [editingItem, setEditingItem] = useState<ItemDefinition | null>(null);
  const [editItemName, setEditItemName] = useState('');
  const [editItemUnit, setEditItemUnit] = useState('ชิ้น');
  const [editItemAlertEnabled, setEditItemAlertEnabled] = useState(true);
  const [editItemThreshold, setEditItemThreshold] = useState(1);
  const [editItemImage, setEditItemImage] = useState<string>('');
  const [isProcessingEditImage, setIsProcessingEditImage] = useState(false);
  const [editItemError, setEditItemError] = useState('');

  // Preview lightbox state
  const [previewLightbox, setPreviewLightbox] = useState<{ src: string; title: string } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      if (initialEditItemName) {
        const target = items.find((it) => it.name === initialEditItemName);
        if (target) {
          setEditingItem(target);
          setEditItemName(target.name);
          setEditItemUnit(target.unit);
          setEditItemAlertEnabled(target.alert_enabled !== false && target.threshold > 0);
          setEditItemThreshold(target.threshold > 0 ? target.threshold : 1);
          setEditItemImage(target.image || '');
          setEditItemError('');
        }
      }
    } else {
      setPreviewLightbox(null);
    }
  }, [isOpen, initialTab, initialEditItemName]);

  // Patient states
  const [newPersonName, setNewPersonName] = useState('');
  const [personError, setPersonError] = useState('');
  const [personSearch, setPersonSearch] = useState('');
  const [editingPersonName, setEditingPersonName] = useState<string | null>(null);
  const [editPersonNewName, setEditPersonNewName] = useState('');
  const [editPersonError, setEditPersonError] = useState('');

  // Drag & drop reorder states
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [reorderSuccessMsg, setReorderSuccessMsg] = useState<string | null>(null);

  const showReorderNotice = (name: string) => {
    setReorderSuccessMsg(`ย้ายลำดับ "${name}" เรียบร้อย`);
    setTimeout(() => {
      setReorderSuccessMsg(null);
    }, 2500);
  };

  const movePerson = (fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex) return;
    if (fromIndex < 0 || toIndex < 0 || fromIndex >= persons.length || toIndex >= persons.length) return;
    const updated = [...persons];
    const [moved] = updated.splice(fromIndex, 1);
    updated.splice(toIndex, 0, moved);
    if (onReorderPersons) {
      onReorderPersons(updated);
    }
    showReorderNotice(moved);
  };

  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    try {
      e.dataTransfer.setData('text/plain', index.toString());
    } catch {
      // ignore
    }
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverIndex !== index) {
      setDragOverIndex(index);
    }
  };

  const handleDragLeave = (index: number) => {
    if (dragOverIndex === index) {
      setDragOverIndex(null);
    }
  };

  const handleDrop = (e: React.DragEvent, targetFilteredIndex: number) => {
    e.preventDefault();
    if (draggedIndex !== null && draggedIndex !== targetFilteredIndex) {
      const fromPerson = filteredPersons[draggedIndex];
      const toPerson = filteredPersons[targetFilteredIndex];
      if (fromPerson && toPerson) {
        const actualFromIndex = persons.indexOf(fromPerson);
        const actualToIndex = persons.indexOf(toPerson);
        if (actualFromIndex !== -1 && actualToIndex !== -1) {
          movePerson(actualFromIndex, actualToIndex);
        }
      }
    }
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  if (!isOpen) return null;

  // PATIENT HANDLERS
  const handleAddPersonSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newPersonName.trim();
    if (!clean) {
      setPersonError('กรุณากรอกชื่อหรือเตียงผู้ป่วย');
      return;
    }
    if (persons.some((p) => p.trim().toLowerCase() === clean.toLowerCase())) {
      setPersonError('มีชื่อผู้ป่วยนี้อยู่ในระบบแล้ว');
      return;
    }

    if (onAddPerson) {
      onAddPerson(clean);
    }
    setNewPersonName('');
    setPersonError('');
  };

  const handleDeletePersonClick = (name: string) => {
    if (window.confirm(`ต้องการลบรายชื่อผู้ป่วย "${name}" ออกจากระบบใช่หรือไม่?`)) {
      if (onDeletePerson) {
        onDeletePerson(name);
      }
    }
  };

  const handleStartEditPerson = (name: string) => {
    setEditingPersonName(name);
    setEditPersonNewName(name);
    setEditPersonError('');
  };

  const handleSaveEditPerson = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPersonName) return;
    const clean = editPersonNewName.trim();
    if (!clean) {
      setEditPersonError('กรุณากรอกชื่อหรือเตียงผู้ป่วย');
      return;
    }
    if (
      clean.toLowerCase() !== editingPersonName.toLowerCase() &&
      persons.some((p) => p.trim().toLowerCase() === clean.toLowerCase())
    ) {
      setEditPersonError('มีชื่อผู้ป่วยนี้อยู่ในระบบแล้ว');
      return;
    }

    if (onEditPerson) {
      onEditPerson(editingPersonName, clean);
    }
    setEditingPersonName(null);
    setEditPersonNewName('');
    setEditPersonError('');
  };

  const filteredPersons = persons.filter((p) =>
    p.toLowerCase().includes(personSearch.trim().toLowerCase())
  );

  // ITEM HANDLERS
  const handleNewImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsProcessingNewImage(true);
    setItemError('');
    try {
      const compressed = await compressImageFile(file, 480, 0.78);
      setNewItemImage(compressed);
    } catch (err) {
      setItemError(err instanceof Error ? err.message : 'ไม่สามารถอัปโหลดรูปภาพได้');
    } finally {
      setIsProcessingNewImage(false);
      e.target.value = '';
    }
  };

  const handleEditImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsProcessingEditImage(true);
    setEditItemError('');
    try {
      const compressed = await compressImageFile(file, 480, 0.78);
      setEditItemImage(compressed);
    } catch (err) {
      setEditItemError(err instanceof Error ? err.message : 'ไม่สามารถอัปโหลดรูปภาพได้');
    } finally {
      setIsProcessingEditImage(false);
      e.target.value = '';
    }
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newItemName.trim();
    if (!name) {
      setItemError('กรุณากรอกชื่อของใช้');
      return;
    }
    if (items.some((i) => i.name.toLowerCase() === name.toLowerCase())) {
      setItemError('มีชื่อของใช้นี้ในระบบแล้ว');
      return;
    }

    const itemPayload: ItemDefinition = {
      name,
      unit: newItemUnit.trim() || 'ชิ้น',
      threshold: newItemAlertEnabled ? Number(newItemThreshold) || 1 : 0,
      alert_enabled: newItemAlertEnabled,
    };
    if (newItemImage.trim()) {
      itemPayload.image = newItemImage.trim();
    }

    onAddItem(itemPayload);

    setNewItemName('');
    setNewItemUnit('ชิ้น');
    setNewItemThreshold(1);
    setNewItemAlertEnabled(true);
    setNewItemImage('');
    setItemError('');
  };

  const handleDeleteItem = (itemName: string) => {
    if (window.confirm(`ต้องการลบรายการ "${itemName}" ออกจากระบบใช่หรือไม่?`)) {
      if (onDeleteItem) {
        onDeleteItem(itemName);
      }
    }
  };

  const startEditItem = (item: ItemDefinition) => {
    setEditingItem(item);
    setEditItemName(item.name);
    setEditItemUnit(item.unit);
    setEditItemAlertEnabled(item.alert_enabled !== false && item.threshold > 0);
    setEditItemThreshold(item.threshold > 0 ? item.threshold : 1);
    setEditItemImage(item.image || '');
    setEditItemError('');
  };

  const cancelEditItem = () => {
    setEditingItem(null);
    setEditItemName('');
    setEditItemUnit('ชิ้น');
    setEditItemThreshold(1);
    setEditItemAlertEnabled(true);
    setEditItemImage('');
    setEditItemError('');
  };

  const handleSaveEditItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;

    const trimmedName = editItemName.trim();
    if (!trimmedName) {
      setEditItemError('กรุณากรอกชื่อของใช้');
      return;
    }

    if (
      trimmedName.toLowerCase() !== editingItem.name.toLowerCase() &&
      items.some((i) => i.name.toLowerCase() === trimmedName.toLowerCase())
    ) {
      setEditItemError('มีชื่อรายการของใช้นี้ในระบบแล้ว');
      return;
    }

    const updated: ItemDefinition = {
      name: trimmedName,
      unit: editItemUnit.trim() || 'ชิ้น',
      threshold: editItemAlertEnabled ? Number(editItemThreshold) || 1 : 0,
      alert_enabled: editItemAlertEnabled,
    };
    if (editItemImage.trim()) {
      updated.image = editItemImage.trim();
    }

    if (onEditItem) {
      onEditItem(editingItem.name, updated);
    } else if (onUpdateItem) {
      onUpdateItem(editingItem.name, updated);
    }

    cancelEditItem();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white w-full max-w-xl rounded-2xl shadow-xl border border-purple-100 overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-purple-100 flex items-center justify-between bg-purple-50/50">
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-purple-700" />
            <h3 className="font-bold text-slate-900 text-base">จัดการข้อมูลระบบ (Aging Ward)</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab switch */}
        <div className="flex border-b border-purple-100 bg-slate-50/70 p-1.5 gap-1.5 overflow-x-auto">
          <button
            type="button"
            id="tab-manage-patients"
            onClick={() => setActiveTab('patients')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs sm:text-sm font-semibold transition flex items-center justify-center gap-1.5 shrink-0 ${
              activeTab === 'patients'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-purple-50'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>รายชื่อผู้ป่วย ({persons.length})</span>
          </button>

          <button
            type="button"
            id="tab-manage-items"
            onClick={() => setActiveTab('items')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs sm:text-sm font-semibold transition flex items-center justify-center gap-1.5 shrink-0 ${
              activeTab === 'items'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-purple-50'
            }`}
          >
            <Package className="w-4 h-4" />
            <span>รายการของใช้ ({items.length})</span>
          </button>

          <button
            type="button"
            id="tab-manage-settings"
            onClick={() => setActiveTab('settings')}
            className={`py-2 px-3 rounded-xl text-xs sm:text-sm font-semibold transition shrink-0 ${
              activeTab === 'settings'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-purple-50'
            }`}
          >
            ตั้งค่า
          </button>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4">
          {/* TAB: Patients */}
          {activeTab === 'patients' && (
            <div className="space-y-4">
              {/* Form to Add New Patient */}
              <form
                onSubmit={handleAddPersonSubmit}
                className="bg-purple-50/60 p-3.5 sm:p-4 rounded-xl border border-purple-200 space-y-2.5"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-purple-900">
                  <UserPlus className="w-4 h-4 text-purple-700" />
                  <span>เพิ่มรายชื่อผู้ป่วยใหม่:</span>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="flex-1">
                    <input
                      type="text"
                      placeholder="ระบุชื่อหรือเตียงผู้ป่วย เช่น กิมกี, เตียง 12 นายสมคิด"
                      value={newPersonName}
                      onChange={(e) => {
                        setNewPersonName(e.target.value);
                        if (personError) setPersonError('');
                      }}
                      className="w-full bg-white border border-purple-200 rounded-lg px-3 py-2 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 placeholder:text-slate-400 font-medium"
                    />
                  </div>
                  <button
                    type="submit"
                    className="bg-purple-700 hover:bg-purple-800 active:scale-[0.98] text-white rounded-lg px-4 py-2 text-xs sm:text-sm font-bold transition flex items-center justify-center gap-1.5 shadow-xs shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>เพิ่มผู้ป่วย</span>
                  </button>
                </div>

                {personError && <p className="text-rose-600 text-xs font-medium">{personError}</p>}
              </form>

              {/* Editing Patient Modal Form if editing */}
              {editingPersonName && (
                <form
                  onSubmit={handleSaveEditPerson}
                  className="bg-purple-100/70 p-3.5 rounded-xl border border-purple-300 shadow-sm space-y-2.5 animate-in fade-in duration-150"
                >
                  <div className="flex items-center justify-between border-b border-purple-200 pb-1.5">
                    <span className="text-xs font-bold text-purple-950 flex items-center gap-1.5">
                      <Pencil className="w-3.5 h-3.5 text-purple-700" />
                      แก้ไขชื่อผู้ป่วย: <span className="underline decoration-purple-400">{editingPersonName}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditingPersonName(null)}
                      className="text-slate-400 hover:text-slate-600 text-xs flex items-center gap-0.5"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>ยกเลิก</span>
                    </button>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={editPersonNewName}
                      onChange={(e) => {
                        setEditPersonNewName(e.target.value);
                        if (editPersonError) setEditPersonError('');
                      }}
                      className="flex-1 bg-white border border-purple-300 rounded-lg px-3 py-1.5 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                    <div className="flex gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditingPersonName(null)}
                        className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg text-xs font-medium transition"
                      >
                        ยกเลิก
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-1.5 bg-purple-700 hover:bg-purple-800 text-white rounded-lg text-xs font-bold transition flex items-center gap-1 shadow-xs"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>บันทึก</span>
                      </button>
                    </div>
                  </div>
                  {editPersonError && <p className="text-rose-600 text-xs font-medium">{editPersonError}</p>}
                </form>
              )}

              {/* Patients List Header & Search */}
              <div className="space-y-2">
                {/* Reorder feedback notice */}
                {reorderSuccessMsg && (
                  <div className="p-2 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-semibold flex items-center justify-between animate-in fade-in duration-150">
                    <div className="flex items-center gap-1.5">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{reorderSuccessMsg}</span>
                    </div>
                    <span className="text-[10px] text-emerald-600">บันทึกเรียบร้อย</span>
                  </div>
                )}

                {/* Reorder guidance banner */}
                {persons.length > 1 && !personSearch && (
                  <div className="bg-purple-50/70 border border-purple-200/80 rounded-xl p-2 px-3 text-xs text-purple-900 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <GripVertical className="w-4 h-4 text-purple-600 shrink-0" />
                      <span className="truncate">
                        คลิกลาก <strong className="font-bold">⠿</strong> เพื่อสลับจัดลำดับ หรือกดปุ่มลูกศรขึ้น-ลง
                      </span>
                    </div>
                    <span className="text-[10px] bg-purple-200/80 text-purple-800 font-bold px-2 py-0.5 rounded-full shrink-0">
                      ลำดับจะซิงค์ทันที
                    </span>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500 px-1">
                  <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-purple-600" />
                    <span>รายชื่อผู้ป่วยในระบบ ({persons.length} คน)</span>
                  </span>
                  {persons.length > 5 && (
                    <div className="relative w-full sm:w-48">
                      <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        placeholder="ค้นหาชื่อผู้ป่วย..."
                        value={personSearch}
                        onChange={(e) => setPersonSearch(e.target.value)}
                        className="w-full pl-8 pr-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-purple-400"
                      />
                    </div>
                  )}
                </div>

                <div className="space-y-1.5 max-h-[360px] overflow-y-auto pr-1">
                  {persons.length === 0 ? (
                    <div className="text-center py-6 text-xs text-slate-500 bg-purple-50/40 rounded-xl border border-dashed border-purple-200 p-4 space-y-1">
                      <p className="font-semibold text-slate-700">ยังไม่มีรายชื่อผู้ป่วยในระบบ</p>
                      <p className="text-slate-400">
                        กรุณากรอกชื่อหรือเตียงผู้ป่วยในช่องด้านบน แล้วกดปุ่ม "+ เพิ่มผู้ป่วย" เพื่อเริ่มต้นใช้งาน
                      </p>
                    </div>
                  ) : filteredPersons.length === 0 ? (
                    <div className="text-center py-6 text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                      ไม่พบรายชื่อผู้ป่วยที่ตรงกับ "{personSearch}"
                    </div>
                  ) : (
                    filteredPersons.map((p, index) => {
                      const actualIndex = persons.indexOf(p);
                      const isEditing = editingPersonName === p;
                      const isDragging = draggedIndex === index;
                      const isDragOver = dragOverIndex === index;

                      return (
                        <div
                          key={p}
                          draggable={!editingPersonName && !personSearch}
                          onDragStart={(e) => handleDragStart(e, index)}
                          onDragOver={(e) => handleDragOver(e, index)}
                          onDragLeave={() => handleDragLeave(index)}
                          onDrop={(e) => handleDrop(e, index)}
                          onDragEnd={handleDragEnd}
                          className={`flex items-center justify-between p-2 sm:p-2.5 rounded-xl border transition-all duration-150 select-none ${
                            isDragging
                              ? 'opacity-40 border-dashed border-purple-500 bg-purple-50 scale-[0.98]'
                              : isDragOver
                              ? 'border-t-4 border-t-purple-600 bg-purple-100/70 shadow-sm'
                              : isEditing
                              ? 'bg-purple-50 border-purple-300 ring-2 ring-purple-200'
                              : 'bg-white border-purple-100 hover:border-purple-300 hover:shadow-xs'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {/* Drag handle */}
                            <div
                              className={`p-1 text-slate-400 hover:text-purple-700 cursor-grab active:cursor-grabbing rounded transition flex items-center justify-center shrink-0 ${
                                personSearch ? 'opacity-30 cursor-not-allowed' : ''
                              }`}
                              title={personSearch ? 'ล้างช่องค้นหาก่อนคลิกลากจัดลำดับ' : 'คลิกลากเพื่อเปลี่ยนลำดับ'}
                            >
                              <GripVertical className="w-4 h-4" />
                            </div>

                            {/* Patient name */}
                            <div className="flex items-center gap-1.5 truncate">
                              <User className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                              <span className="font-semibold text-xs sm:text-sm text-slate-800 truncate">
                                {p}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {/* Move Up / Down Arrow buttons */}
                            <div className="flex items-center gap-0.5 mr-1 border-r border-purple-100 pr-1.5">
                              <button
                                type="button"
                                disabled={actualIndex <= 0 || Boolean(personSearch)}
                                onClick={() => movePerson(actualIndex, actualIndex - 1)}
                                className="p-1 text-slate-400 hover:text-purple-700 hover:bg-purple-50 disabled:opacity-20 disabled:hover:bg-transparent rounded transition cursor-pointer"
                                title="ย้ายขึ้น 1 ลำดับ"
                              >
                                <ChevronUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={actualIndex >= persons.length - 1 || Boolean(personSearch)}
                                onClick={() => movePerson(actualIndex, actualIndex + 1)}
                                className="p-1 text-slate-400 hover:text-purple-700 hover:bg-purple-50 disabled:opacity-20 disabled:hover:bg-transparent rounded transition cursor-pointer"
                                title="ย้ายลง 1 ลำดับ"
                              >
                                <ChevronDown className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            {/* Edit button */}
                            <button
                              type="button"
                              onClick={() => handleStartEditPerson(p)}
                              className="p-1.5 text-slate-400 hover:text-purple-700 hover:bg-purple-50 rounded-lg transition"
                              title="แก้ไขชื่อผู้ป่วย"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>

                            {/* Delete button */}
                            {onDeletePerson && (
                              <button
                                type="button"
                                onClick={() => handleDeletePersonClick(p)}
                                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                                title="ลบรายชื่อผู้ป่วย"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Items */}
          {activeTab === 'items' && (
            <div className="space-y-4">
              {/* Form to Add New Item */}
              <form onSubmit={handleAddItem} className="bg-purple-50/50 p-4 rounded-xl border border-purple-100 space-y-3">
                <span className="text-xs font-bold text-purple-900 block">เพิ่มรายการของใช้ชนิดใหม่:</span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-2xs font-semibold text-slate-600 mb-1">ชื่อของใช้ *</label>
                    <input
                      type="text"
                      placeholder="เช่น สำลีก้อนปลอดเชื้อ"
                      value={newItemName}
                      onChange={(e) => {
                        setNewItemName(e.target.value);
                        if (itemError) setItemError('');
                      }}
                      className="w-full bg-white border border-purple-200 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-purple-400"
                    />
                  </div>

                  <div>
                    <label className="block text-2xs font-semibold text-slate-600 mb-1">หน่วยนับ *</label>
                    <input
                      type="text"
                      placeholder="เช่น ชิ้น, แผ่น, ซอง, กล่อง"
                      value={newItemUnit}
                      onChange={(e) => setNewItemUnit(e.target.value)}
                      className="w-full bg-white border border-purple-200 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-purple-400"
                    />
                  </div>
                </div>

                {/* Image upload for new item */}
                <div className="bg-white p-2.5 rounded-lg border border-purple-100 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-2xs font-semibold text-slate-700 flex items-center gap-1">
                      <ImageIcon className="w-3.5 h-3.5 text-purple-600" />
                      <span>รูปภาพตัวอย่างของใช้ (ไม่บังคับ)</span>
                    </span>
                    {newItemImage && (
                      <button
                        type="button"
                        onClick={() => setNewItemImage('')}
                        className="text-2xs text-rose-600 hover:text-rose-800 font-semibold flex items-center gap-0.5 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>ลบรูป</span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    {newItemImage ? (
                      <div className="relative group shrink-0">
                        <img
                          src={newItemImage}
                          alt="ตัวอย่างรูปของใช้"
                          onClick={() =>
                            setPreviewLightbox({
                              src: newItemImage,
                              title: newItemName || 'ตัวอย่างรูปของใช้ใหม่',
                            })
                          }
                          className="w-16 h-16 rounded-xl object-cover border border-purple-200 bg-white shadow-2xs cursor-zoom-in"
                        />
                      </div>
                    ) : (
                      <div className="w-16 h-16 rounded-xl border border-dashed border-purple-200 bg-purple-50/40 flex flex-col items-center justify-center text-slate-400 shrink-0">
                        <ImageIcon className="w-5 h-5 text-purple-300" />
                        <span className="text-[9px] mt-0.5">ไม่มีรูป</span>
                      </div>
                    )}

                    <div className="flex-1 space-y-1.5 min-w-0">
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200 rounded-lg text-xs font-semibold transition cursor-pointer">
                        <ImagePlus className="w-3.5 h-3.5 text-purple-600" />
                        <span>{isProcessingNewImage ? 'กำลังย่อรูป...' : newItemImage ? 'เปลี่ยนรูปภาพ' : 'อัปโหลดรูป / ถ่ายภาพ'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          disabled={isProcessingNewImage}
                          onChange={handleNewImageUpload}
                          className="hidden"
                        />
                      </label>
                      <input
                        type="url"
                        placeholder="หรือวางลิงก์รูปภาพ (https://...)"
                        value={newItemImage.startsWith('data:') ? '' : newItemImage}
                        onChange={(e) => setNewItemImage(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-[11px] focus:outline-none focus:ring-1 focus:ring-purple-400"
                      />
                    </div>
                  </div>
                </div>

                {/* Notification alert toggle */}
                <div className="bg-white p-2.5 rounded-lg border border-purple-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <label className="flex items-center gap-2 cursor-pointer text-xs">
                    <input
                      type="checkbox"
                      checked={newItemAlertEnabled}
                      onChange={(e) => setNewItemAlertEnabled(e.target.checked)}
                      className="w-4 h-4 rounded text-purple-600 focus:ring-purple-400 border-purple-300"
                    />
                    <span className="font-semibold text-slate-800 flex items-center gap-1">
                      {newItemAlertEnabled ? (
                        <Bell className="w-3.5 h-3.5 text-purple-600" />
                      ) : (
                        <BellOff className="w-3.5 h-3.5 text-slate-400" />
                      )}
                      เปิดการแจ้งเตือนใกล้หมด
                    </span>
                  </label>

                  {newItemAlertEnabled && (
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-slate-600">เตือนเมื่อเหลือน้อยกว่าหรือเท่ากับ:</span>
                      <input
                        type="number"
                        min="1"
                        value={newItemThreshold}
                        onChange={(e) => setNewItemThreshold(Math.max(1, Number(e.target.value)))}
                        className="w-16 bg-purple-50/50 border border-purple-200 rounded px-2 py-1 text-xs text-center font-bold text-purple-900 focus:outline-none focus:ring-1 focus:ring-purple-400"
                      />
                      <span className="text-slate-500">{newItemUnit || 'ชิ้น'}</span>
                    </div>
                  )}
                </div>

                {itemError && <p className="text-rose-600 text-xs">{itemError}</p>}

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    disabled={isProcessingNewImage}
                    className="bg-purple-600 hover:bg-purple-700 disabled:bg-purple-300 text-white rounded-lg px-4 py-1.5 text-xs font-bold transition flex items-center gap-1 shadow-xs cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>เพิ่มของใช้</span>
                  </button>
                </div>
              </form>

              {/* Editing Form Modal Card if an item is being edited */}
              {editingItem && (
                <form
                  onSubmit={handleSaveEditItem}
                  className="bg-purple-100/60 p-4 rounded-xl border border-purple-300 shadow-sm space-y-3 animate-in fade-in duration-150"
                >
                  <div className="flex items-center justify-between border-b border-purple-200 pb-2">
                    <span className="text-xs font-bold text-purple-950 flex items-center gap-1.5">
                      <Pencil className="w-3.5 h-3.5 text-purple-700" />
                      แก้ไขรายการ: <span className="underline decoration-purple-400">{editingItem.name}</span>
                    </span>
                    <button
                      type="button"
                      onClick={cancelEditItem}
                      className="text-slate-400 hover:text-slate-600 text-xs flex items-center gap-0.5 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>ยกเลิก</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-2xs font-semibold text-slate-700 mb-1">ชื่อของใช้ *</label>
                      <input
                        type="text"
                        value={editItemName}
                        onChange={(e) => {
                          setEditItemName(e.target.value);
                          if (editItemError) setEditItemError('');
                        }}
                        className="w-full bg-white border border-purple-300 rounded-lg px-3 py-1.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>

                    <div>
                      <label className="block text-2xs font-semibold text-slate-700 mb-1">หน่วยนับ *</label>
                      <input
                        type="text"
                        value={editItemUnit}
                        onChange={(e) => setEditItemUnit(e.target.value)}
                        className="w-full bg-white border border-purple-300 rounded-lg px-3 py-1.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>
                  </div>

                  {/* Image upload for editing item */}
                  <div className="bg-white/95 p-2.5 rounded-lg border border-purple-200 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-2xs font-semibold text-slate-700 flex items-center gap-1">
                        <ImageIcon className="w-3.5 h-3.5 text-purple-600" />
                        <span>รูปภาพตัวอย่างของใช้</span>
                      </span>
                      {editItemImage && (
                        <button
                          type="button"
                          onClick={() => setEditItemImage('')}
                          className="text-2xs text-rose-600 hover:text-rose-800 font-semibold flex items-center gap-0.5 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>ลบรูปภาพ</span>
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      {editItemImage ? (
                        <img
                          src={editItemImage}
                          alt={editItemName}
                          onClick={() =>
                            setPreviewLightbox({
                              src: editItemImage,
                              title: editItemName || editingItem.name,
                            })
                          }
                          className="w-16 h-16 rounded-xl object-cover border border-purple-200 bg-white shadow-2xs shrink-0 cursor-zoom-in"
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-xl border border-dashed border-purple-200 bg-purple-50/40 flex flex-col items-center justify-center text-slate-400 shrink-0">
                          <ImageIcon className="w-5 h-5 text-purple-300" />
                          <span className="text-[9px] mt-0.5">ไม่มีรูป</span>
                        </div>
                      )}

                      <div className="flex-1 space-y-1.5 min-w-0">
                        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-semibold transition cursor-pointer shadow-2xs">
                          <ImagePlus className="w-3.5 h-3.5" />
                          <span>{isProcessingEditImage ? 'กำลังย่อรูป...' : editItemImage ? 'อัปโหลดรูปใหม่' : 'เลือกรูปภาพ / ถ่ายภาพ'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            disabled={isProcessingEditImage}
                            onChange={handleEditImageUpload}
                            className="hidden"
                          />
                        </label>
                        <input
                          type="url"
                          placeholder="หรือวางลิงก์รูปภาพ (https://...)"
                          value={editItemImage.startsWith('data:') ? '' : editItemImage}
                          onChange={(e) => setEditItemImage(e.target.value)}
                          className="w-full bg-slate-50 border border-purple-200 rounded-lg px-2.5 py-1 text-[11px] focus:outline-none focus:ring-1 focus:ring-purple-400"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Edit alert options */}
                  <div className="bg-white/90 p-2.5 rounded-lg border border-purple-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <label className="flex items-center gap-2 cursor-pointer text-xs">
                      <input
                        type="checkbox"
                        checked={editItemAlertEnabled}
                        onChange={(e) => setEditItemAlertEnabled(e.target.checked)}
                        className="w-4 h-4 rounded text-purple-600 focus:ring-purple-400 border-purple-300"
                      />
                      <span className="font-semibold text-slate-800 flex items-center gap-1">
                        {editItemAlertEnabled ? (
                          <Bell className="w-3.5 h-3.5 text-purple-600" />
                        ) : (
                          <BellOff className="w-3.5 h-3.5 text-slate-400" />
                        )}
                        เปิดการแจ้งเตือนใกล้หมด
                      </span>
                    </label>

                    {editItemAlertEnabled && (
                      <div className="flex items-center gap-2 text-xs">
                        <span className="text-slate-600">เตือนเมื่อเหลือน้อยกว่าหรือเท่ากับ:</span>
                        <input
                          type="number"
                          min="1"
                          value={editItemThreshold}
                          onChange={(e) => setEditItemThreshold(Math.max(1, Number(e.target.value)))}
                          className="w-16 bg-purple-50 border border-purple-300 rounded px-2 py-1 text-xs text-center font-bold text-purple-900 focus:outline-none focus:ring-1 focus:ring-purple-500"
                        />
                        <span className="text-slate-500">{editItemUnit || 'ชิ้น'}</span>
                      </div>
                    )}
                  </div>

                  {editItemError && <p className="text-rose-600 text-xs font-medium">{editItemError}</p>}

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={cancelEditItem}
                      className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg text-xs font-medium transition cursor-pointer"
                    >
                      ยกเลิก
                    </button>
                    <button
                      type="submit"
                      disabled={isProcessingEditImage}
                      className="px-4 py-1.5 bg-purple-700 hover:bg-purple-800 disabled:bg-purple-300 text-white rounded-lg text-xs font-bold transition flex items-center gap-1 shadow-xs cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>บันทึกการแก้ไข</span>
                    </button>
                  </div>
                </form>
              )}

              {/* Items List */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-500 px-1">
                  <span>รายการของใช้ที่มีอยู่ ({items.length} รายการ)</span>
                  <span>กดไอคอนรูป/ดินสอเพื่อเพิ่มหรือแก้ไขรูปภาพ</span>
                </div>

                <div className="space-y-1.5 max-h-[360px] overflow-y-auto pr-1">
                  {items.map((it) => {
                    const isAlertOn = it.alert_enabled !== false && it.threshold > 0;
                    const isCurrentEditing = editingItem?.name === it.name;

                    return (
                      <div
                        key={it.name}
                        className={`flex items-center justify-between p-2 sm:p-2.5 rounded-xl border transition ${
                          isCurrentEditing
                            ? 'bg-purple-50 border-purple-300 ring-2 ring-purple-200'
                            : 'bg-white border-purple-100 hover:border-purple-200'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {it.image ? (
                            <button
                              type="button"
                              onClick={() => setPreviewLightbox({ src: it.image!, title: it.name })}
                              className="relative group w-10 h-10 rounded-lg overflow-hidden border border-purple-200 bg-white shrink-0 cursor-zoom-in"
                              title="คลิกเพื่อดูรูปขนาดใหญ่"
                            >
                              <img
                                src={it.image}
                                alt={it.name}
                                className="w-full h-full object-cover"
                              />
                              <span className="absolute inset-0 bg-slate-900/30 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                                <ZoomIn className="w-3.5 h-3.5 text-white" />
                              </span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => startEditItem(it)}
                              className="w-10 h-10 rounded-lg border border-dashed border-purple-200 bg-purple-50/50 hover:bg-purple-100/70 flex items-center justify-center shrink-0 transition cursor-pointer"
                              title="คลิกเพื่อเพิ่มรูปภาพของใช้"
                            >
                              <Package className="w-4 h-4 text-purple-400" />
                            </button>
                          )}

                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-semibold text-xs text-slate-800 truncate">
                                {it.name}
                              </span>
                              <span className="text-2xs bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-normal shrink-0">
                                หน่วย: {it.unit}
                              </span>
                              {isAlertOn ? (
                                <span className="text-2xs bg-amber-50 text-amber-800 border border-amber-200 px-1.5 py-0.5 rounded font-medium flex items-center gap-1 shrink-0">
                                  <Bell className="w-2.5 h-2.5 text-amber-600" />
                                  เตือน ≤ {it.threshold}
                                </span>
                              ) : (
                                <span className="text-2xs bg-slate-50 text-slate-400 border border-slate-200 px-1.5 py-0.5 rounded font-normal shrink-0">
                                  ปิดเตือน
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEditItem(it)}
                            className={`p-1.5 rounded-lg transition cursor-pointer ${
                              it.image
                                ? 'text-purple-600 hover:bg-purple-50'
                                : 'text-slate-400 hover:text-purple-700 hover:bg-purple-50'
                            }`}
                            title={it.image ? 'เปลี่ยนรูป / แก้ไขข้อมูล' : 'เพิ่มรูปภาพ / แก้ไขข้อมูล'}
                          >
                            <ImagePlus className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => startEditItem(it)}
                            className="p-1.5 text-slate-400 hover:text-purple-700 hover:bg-purple-50 rounded-lg transition cursor-pointer"
                            title="แก้ไขข้อมูลของใช้"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>

                          {onDeleteItem && (
                            <button
                              type="button"
                              onClick={() => handleDeleteItem(it.name)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                              title="ลบรายการของใช้"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Settings & Data Reset */}
          {activeTab === 'settings' && (
            <div className="space-y-4 text-xs text-slate-600">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                <h4 className="font-bold text-slate-800 text-sm">การจัดเก็บข้อมูลและการสำรอง</h4>
                <p>
                  ข้อมูลสต็อกของใช้ รายชื่อผู้ป่วย และประวัติหัตถการจะถูกบันทึกและซิงค์ผ่าน Firebase Cloud Firestore (stockMUNAaging)
                  เพื่อให้พยาบาลและเจ้าหน้าที่ทุกเวรสามารถเรียกดูและบันทึกได้อย่างรวดเร็วและเป็นข้อมูลเดียวกัน
                </p>
              </div>

              {onOpenClearHistory && (
                <div className="p-4 border border-amber-200 rounded-xl bg-amber-50/70 space-y-2">
                  <div className="flex items-center gap-2">
                    <Eraser className="w-4 h-4 text-amber-700" />
                    <span className="font-bold text-amber-900 block text-xs sm:text-sm">
                      เคลียร์ประวัติเก่าเพื่อลดภาระ Firebase (คงยอดคงเหลือเท่าเดิม):
                    </span>
                  </div>
                  <p className="text-amber-800 leading-relaxed text-[11px]">
                    ลบประวัติรับ/เบิกของใช้ หรือประวัติหัตถการเก่าตามวันที่และชื่อผู้ป่วยที่เลือกออกจาก Firebase โดยระบบจะตั้งยอดยกมา (Opening Balance) รองรับไว้ เพื่อให้ยอดคงเหลือในหน้าสรุปยอดเท่าเดิม 100%
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenClearHistory();
                    }}
                    className="px-3.5 py-2 bg-amber-600 text-white font-semibold rounded-xl hover:bg-amber-700 transition flex items-center gap-1.5 cursor-pointer shadow-2xs active:scale-95"
                  >
                    <Eraser className="w-3.5 h-3.5" />
                    <span>เปิดหน้าต่างเคลียร์ประวัติ (ยอดยกมา)</span>
                  </button>
                </div>
              )}

              <div className="p-4 border border-rose-100 rounded-xl bg-rose-50/50 space-y-2">
                <span className="font-bold text-rose-800 block">รีเซ็ตข้อมูลตัวอย่างเริ่มต้น:</span>
                <p className="text-rose-700">
                  หากต้องการคืนค่าข้อมูลเริ่มต้นของ Aging Ward และชุดข้อมูลสาธิต สามารถกดปุ่มด้านล่าง
                </p>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm('ต้องการรีเซ็ตข้อมูลกลับสู่ค่าเริ่มต้นของ Aging Ward ใช่หรือไม่?')) {
                      onResetData();
                      onClose();
                    }
                  }}
                  className="px-3 py-2 bg-rose-600 text-white font-semibold rounded-lg hover:bg-rose-700 transition flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>รีเซ็ตข้อมูลตั้งต้น</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 bg-slate-50 border-t border-slate-100 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold rounded-xl text-xs transition cursor-pointer"
          >
            ปิดหน้าต่าง
          </button>
        </div>
      </div>

      {/* Enlarged Image Preview Lightbox */}
      {previewLightbox && (
        <div
          className="fixed inset-0 z-[60] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setPreviewLightbox(null)}
        >
          <div
            className="bg-white rounded-2xl p-3 sm:p-4 max-w-md w-full shadow-2xl space-y-2.5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="font-bold text-sm text-slate-800 truncate">{previewLightbox.title}</span>
              <button
                type="button"
                onClick={() => setPreviewLightbox(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-slate-50 rounded-xl overflow-hidden border border-slate-100 flex items-center justify-center max-h-[65vh]">
              <img
                src={previewLightbox.src}
                alt={previewLightbox.title}
                className="max-h-[60vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

