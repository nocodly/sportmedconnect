import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

const CustomDropdown = ({ value, onChange, options, placeholder = "Select option", label, className }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedOption = options.find(opt => opt.value === value);

  return (
    <div className={cn("relative w-full", className)} ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full h-[42px] bg-white border border-[rgba(0,0,0,0.08)] shadow-[0_4px_6px_rgba(0,0,0,0.02)] rounded-lg px-4 flex items-center justify-between transition-colors hover:bg-gray-50 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
      >
        <div className="flex items-center gap-2 overflow-hidden">
          {label && <span className="text-[14px] font-medium text-gray-600 shrink-0">{label}:</span>}
          <span className={cn("text-[14px] font-medium truncate", !selectedOption ? "text-gray-400" : "text-gray-900")}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </div>
        <ChevronDown className={cn("w-4 h-4 text-gray-400 transition-transform duration-200 shrink-0", isOpen && "rotate-180")} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.15 }}
            className="absolute z-50 w-full mt-2 py-2 bg-white border border-[rgba(0,0,0,0.08)] rounded-xl shadow-[0_10px_25px_rgba(0,0,0,0.1)] overflow-hidden"
          >
            <div className="max-h-[250px] overflow-y-auto custom-scrollbar">
              {options.length === 0 ? (
                <div className="px-4 py-3 text-[14px] text-gray-500 text-center">No options available</div>
              ) : (
                options.map((option, index) => {
                  const isSelected = option.value === value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => {
                        onChange(option.value);
                        setIsOpen(false);
                      }}
                      className={cn(
                        "w-full h-[44px] px-4 flex items-center justify-between text-[14px] font-medium transition-colors duration-150",
                        isSelected ? "bg-blue-50 text-blue-600" : "text-gray-700 hover:bg-gray-50"
                      )}
                    >
                      <span className="truncate pr-4">{option.label}</span>
                      {isSelected && <Check className="w-4 h-4 text-blue-600 shrink-0" />}
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default CustomDropdown;