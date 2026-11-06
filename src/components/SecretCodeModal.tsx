import React, { useState } from 'react';
import { X, Check, RotateCcw } from 'lucide-react';
import {
  ButtonId,
  BUTTON_CONFIG,
  BUTTON_LIST,
  DEFAULT_SECRET_CODE,
} from '../logic/gates';

interface SecretCodeModalProps {
  currentCode: [ButtonId, ButtonId, ButtonId, ButtonId];
  onSave: (newCode: [ButtonId, ButtonId, ButtonId, ButtonId]) => void;
  onClose: () => void;
}

export const SecretCodeModal: React.FC<SecretCodeModalProps> = ({
  currentCode,
  onSave,
  onClose,
}) => {
  const [draft, setDraft] = useState<[ButtonId, ButtonId, ButtonId, ButtonId]>([
    ...currentCode,
  ]);
  const [activeSlot, setActiveSlot] = useState<number>(0);

  const handlePickButton = (btn: ButtonId) => {
    const updated: [ButtonId, ButtonId, ButtonId, ButtonId] = [...draft];
    updated[activeSlot] = btn;
    setDraft(updated);
    if (activeSlot < 3) {
      setActiveSlot(activeSlot + 1);
    }
  };

  const handleResetDefault = () => {
    setDraft([...DEFAULT_SECRET_CODE]);
    setActiveSlot(0);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="secret-code-modal-title"
    >
      <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between mb-4">
          <h2
            id="secret-code-modal-title"
            className="text-lg font-bold text-slate-900"
          >
            Change Secret Code
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-10 h-10 rounded-full flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-slate-500 mb-4">
          Click a slot below, then choose any colour button (repeats allowed).
        </p>

        {/* 4 Code Slots */}
        <div className="grid grid-cols-4 gap-2.5 mb-6">
          {draft.map((btnId, idx) => {
            const meta = BUTTON_CONFIG[btnId];
            const isSelected = activeSlot === idx;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveSlot(idx)}
                className={`flex flex-col items-center justify-center rounded-2xl p-2.5 border-2 transition-all ${
                  isSelected
                    ? 'border-slate-900 bg-slate-50 scale-105 shadow-sm'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <span className="text-[11px] font-medium text-slate-400 mb-1 whitespace-nowrap">
                  Digit {idx + 1}
                </span>
                <span
                  className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-base shadow-sm ${meta.bgClass}`}
                >
                  {meta.label}
                </span>
                <span className="mt-1 font-mono text-[11px] text-slate-500">
                  {meta.bits[0]}
                  {meta.bits[1]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Colour Picker Buttons */}
        <div className="mb-6">
          <div className="text-xs font-medium text-slate-500 mb-2.5 text-center">
            Set Digit {activeSlot + 1} to:
          </div>
          <div className="flex items-center justify-center gap-3">
            {BUTTON_LIST.map((btnId) => {
              const meta = BUTTON_CONFIG[btnId];
              return (
                <button
                  key={btnId}
                  type="button"
                  onClick={() => handlePickButton(btnId)}
                  className={`w-12 h-12 rounded-full text-white font-bold text-base shadow-md transition-transform active:scale-90 hover:scale-105 ${meta.bgClass}`}
                >
                  {meta.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Modal Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={handleResetDefault}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            <span>Default (BDAC)</span>
          </button>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => onSave(draft)}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span>Save Code</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
