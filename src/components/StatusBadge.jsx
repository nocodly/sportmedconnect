import React, { memo } from 'react';

const normalizeEventStatus = (status) => {
  const value = String(status || '').toLowerCase();

  if (
    value === 'doctor_selected' ||
    value.includes('selected') ||
    value.includes('обрано')
  ) {
    return 'doctor_selected';
  }

  if (
    value === 'application_sent' ||
    value.includes('sent') ||
    value.includes('відправ')
  ) {
    return 'application_sent';
  }

  return value || 'draft';
};

const getEventStatusLabel = (status) => {
  const normalizedStatus = normalizeEventStatus(status);

  switch (normalizedStatus) {
    case 'doctor_selected':
      return 'Doctor Selected';
    case 'application_sent':
      return 'Application Sent';
    case 'open':
      return 'Open';
    case 'confirmed':
      return 'Confirmed';
    case 'completed':
      return 'Completed';
    case 'cancelled':
      return 'Cancelled';
    case 'draft':
    default:
      return 'Draft';
  }
};

const StatusBadge = ({ status }) => {
  const normalizedStatus = normalizeEventStatus(status);

  const statusConfig = {
    draft: { label: 'Draft', className: 'bg-gray-100 text-gray-700 border-gray-200' },
    open: { label: 'Open', className: 'bg-gray-100 text-gray-700 border-gray-200' },
    confirmed: { label: 'Confirmed', className: 'bg-gray-100 text-gray-700 border-gray-200' },
    completed: { label: 'Completed', className: 'bg-gray-100 text-gray-700 border-gray-200' },
    cancelled: { label: 'Cancelled', className: 'bg-gray-100 text-gray-700 border-gray-200' },
    doctor_selected: { label: 'Doctor Selected', className: 'bg-green-100 text-green-800 border-green-200' },
    application_sent: { label: 'Application Sent', className: 'bg-blue-100 text-blue-800 border-blue-200' },
  };

  const config = statusConfig[normalizedStatus] || {
    ...statusConfig.draft,
    label: getEventStatusLabel(status),
  };

  return (
    <div className={`border ${config.className} px-3 py-1 rounded-lg text-[12px] font-medium uppercase tracking-wide shadow-sm`}>
      {config.label}
    </div>
  );
};

export default memo(StatusBadge);