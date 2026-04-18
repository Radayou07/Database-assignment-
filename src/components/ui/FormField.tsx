import React from 'react';

interface FormFieldProps {
  label: string;
  required?: boolean;
  children: React.ReactNode;
  error?: string;
}

export const FormField: React.FC<FormFieldProps> = ({ label, required, children, error }) => (
  <div className="flex flex-col gap-1.5">
    <label className="text-sm font-medium text-gray-300">
      {label} {required && <span className="text-red-400">*</span>}
    </label>
    {children}
    {error && <p className="text-xs text-red-400">{error}</p>}
  </div>
);

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

export const Input: React.FC<InputProps> = (props) => (
  <input
    {...props}
    className={`w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-3 py-2 text-sm
      placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent
      disabled:opacity-50 transition-colors ${props.className ?? ''}`}
  />
);

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  children: React.ReactNode;
}

export const Select: React.FC<SelectProps> = ({ children, ...props }) => (
  <select
    {...props}
    className={`w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-3 py-2 text-sm
      focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent
      disabled:opacity-50 transition-colors ${props.className ?? ''}`}
  >
    {children}
  </select>
);

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

export const Textarea: React.FC<TextareaProps> = (props) => (
  <textarea
    {...props}
    rows={props.rows ?? 3}
    className={`w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-3 py-2 text-sm
      placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent
      disabled:opacity-50 transition-colors resize-none ${props.className ?? ''}`}
  />
);

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  loading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  loading,
  children,
  disabled,
  ...props
}) => {
  const variants = {
    primary: 'bg-indigo-600 hover:bg-indigo-500 text-white border-transparent',
    secondary: 'bg-gray-700 hover:bg-gray-600 text-white border-gray-600',
    danger: 'bg-red-600 hover:bg-red-500 text-white border-transparent',
    ghost: 'bg-transparent hover:bg-gray-700 text-gray-300 border-gray-600',
  };

  return (
    <button
      {...props}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium
        border rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed
        ${variants[variant]} ${props.className ?? ''}`}
    >
      {loading && (
        <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
      )}
      {children}
    </button>
  );
};
