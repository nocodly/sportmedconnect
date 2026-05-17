import React, { useContext, memo } from 'react';
import { LanguageContext } from '@/contexts/LanguageContext';

const SpecialtyBadge = ({ specialty }) => {
  const { t } = useContext(LanguageContext);

  if (!specialty) return null;

  return (
    <span className="inline-flex items-center px-3 py-1 rounded-lg bg-blue-50 border border-blue-100 text-blue-700 text-[12px] font-medium shadow-sm">
      {t(specialty) || specialty}
    </span>
  );
};

export default memo(SpecialtyBadge);