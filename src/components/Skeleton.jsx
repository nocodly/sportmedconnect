import React from 'react';

export function Skeleton({ className = '', variant = 'text', ...props }) {
  const baseClasses = 'animate-pulse bg-muted rounded-md';
  
  const variants = {
    text: 'h-4 w-full',
    avatar: 'h-16 w-16 rounded-full',
    card: 'h-48 w-full rounded-xl',
    button: 'h-10 w-24 rounded-lg'
  };

  return (
    <div 
      className={`${baseClasses} ${variants[variant] || variants.text} ${className} transition-opacity duration-300`} 
      {...props} 
    />
  );
}