import React, { useContext } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { LanguageContext } from '@/contexts/LanguageContext';

const CancelEventDialog = ({ isOpen, onConfirm, onClose }) => {
  const { t } = useContext(LanguageContext);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="bg-[#0B1733] border-[#1A2B55]/50 text-foreground w-[90vw] max-w-[320px] rounded-[18px] p-[24px]">
        <DialogHeader>
          <DialogTitle className="text-[18px] font-semibold text-[#EAF2FF] mb-2">
            {t('cancelConfirmTitle') || 'Cancel this event?'}
          </DialogTitle>
        </DialogHeader>
        
        <p className="text-[14px] text-[#A9B7D4] mb-6">
          {t('cancelConfirmDesc') || 'This action cannot be undone.'}
        </p>
        
        <div className="flex flex-col gap-3">
          <button 
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className="w-full h-[40px] bg-transparent border border-[#EF4444]/50 text-[#EF4444] rounded-[12px] font-semibold hover:bg-[#EF4444]/10 active:scale-[0.98] transition-all duration-200"
          >
            {t('cancelEvent') || 'Cancel Event'}
          </button>
          
          <button 
            onClick={onClose}
            className="w-full h-[40px] bg-[#1A2B55]/50 text-[#EAF2FF] rounded-[12px] font-semibold hover:bg-[#1A2B55] active:scale-[0.98] transition-all duration-200"
          >
            {t('keepEvent') || 'Keep Event'}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CancelEventDialog;