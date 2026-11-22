'use client';

import React, { useState, useEffect, useRef } from 'react';
import { AlertCircle, CheckCircle, Info, XCircle } from 'lucide-react';

interface AlertProps {
  type?: 'success' | 'error' | 'warning' | 'info';
  title?: string;
  message: string;
  onClose?: () => void;
  className?: string;
  autoDismiss?: boolean;
  duration?: number;
}

export function Alert({
  type = 'info',
  title,
  message,
  onClose,
  className = '',
  autoDismiss = true,
  duration = 5000,
}: AlertProps) {
  const [visible, setVisible] = useState(true);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    setVisible(true);
    if (!autoDismiss) return;

    const timer = setTimeout(() => {
      setVisible(false);
      onCloseRef.current?.();
    }, duration);

    return () => {
      clearTimeout(timer);
    };
  }, [message, type, autoDismiss, duration]);

  if (!visible) return null;

  const handleClose = () => {
    setVisible(false);
    onCloseRef.current?.();
  };

  const styles = {
    success: 'bg-green-50 border-green-200 text-green-800',
    error: 'bg-red-50 border-red-200 text-red-800',
    warning: 'bg-amber-50 border-amber-200 text-amber-800',
    info: 'bg-blue-50 border-blue-200 text-blue-800',
  };

  const icons = {
    success: <CheckCircle className="w-5 h-5 text-green-500 shrink-0" />,
    error: <XCircle className="w-5 h-5 text-red-500 shrink-0" />,
    warning: <AlertCircle className="w-5 h-5 text-amber-500 shrink-0" />,
    info: <Info className="w-5 h-5 text-blue-500 shrink-0" />,
  };

  return (
    <div
      className={`border rounded-xl p-4 flex items-start gap-3 text-sm shadow-xs ${styles[type]} ${className}`}
      role="alert"
    >
      {icons[type]}
      <div className="flex-1">
        {title && <h4 className="font-semibold mb-1 text-base">{title}</h4>}
        <div className="whitespace-pre-line">{message}</div>
      </div>
      <button
        onClick={handleClose}
        type="button"
        className="text-gray-400 hover:text-gray-700 p-1 rounded-lg text-xs cursor-pointer"
        aria-label="إغلاق"
      >
        ✕
      </button>
    </div>
  );
}
