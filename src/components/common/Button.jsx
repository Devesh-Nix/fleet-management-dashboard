import React from 'react';

const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  onClick,
  type = 'button',
  className = '',
  icon: Icon,
  iconPosition = 'left',
  ...props
}) => {
  // Perfect color scheme with #064737
  const variants = {
    primary: `
      bg-gradient-to-r from-[#064737] to-[#0a6b4f] 
      hover:from-[#053b2e] hover:to-[#085d43] 
      active:from-[#042a20] active:to-[#074f39]
      text-white border-0
      shadow-lg hover:shadow-xl
      ring-1 ring-black/5
    `,
    outline: `
      bg-white border-2 border-[#064737] text-[#064737] 
      hover:bg-gradient-to-r hover:from-[#064737] hover:to-[#0a6b4f] 
      hover:text-white hover:border-transparent hover:shadow-lg
      active:from-[#042a20] active:to-[#074f39]
      ring-1 ring-black/5
    `,
    ghost: `
      bg-transparent border-0 text-[#064737] 
      hover:bg-[#064737]/8 hover:text-[#053b2e]
      active:bg-[#064737]/12
      ring-0
    `,
    secondary: `
      bg-gray-100 border-0 text-[#064737] 
      hover:bg-[#064737]/10 hover:text-[#053b2e]
      active:bg-[#064737]/15
      ring-1 ring-black/5
    `,
    danger: `
      bg-gradient-to-r from-red-500 to-red-600 
      hover:from-red-600 hover:to-red-700 
      active:from-red-700 active:to-red-800
      text-white border-0
      shadow-lg hover:shadow-xl
      ring-1 ring-black/5
    `,
    light: `
      bg-[#064737]/5 border-0 text-[#064737] 
      hover:bg-[#064737]/10 hover:text-[#053b2e]
      active:bg-[#064737]/15
      ring-1 ring-black/5
    `,
  };

  const sizes = {
    xs: 'h-7 px-3 text-xs font-medium',
    sm: 'h-8 px-3 text-sm font-medium',
    md: 'h-10 px-4 text-sm font-semibold',
    lg: 'h-12 px-6 text-base font-semibold',
    xl: 'h-14 px-8 text-lg font-bold',
  };

  const baseClasses = `
    inline-flex items-center justify-center
    rounded-lg
    transition-all duration-200 ease-out
    focus:outline-none focus:ring-2 focus:ring-[#064737]/20 focus:ring-offset-2
    transform hover:scale-[1.02] active:scale-[0.98]
    select-none whitespace-nowrap
    cursor-pointer
    ${sizes[size]}
    ${variants[variant]}
    ${disabled ? 'opacity-40 cursor-not-allowed pointer-events-none transform-none hover:scale-100 active:scale-100 shadow-none hover:shadow-none' : ''}
    ${loading ? 'cursor-wait opacity-80' : ''}
    ${className}
  `.trim().replace(/\s+/g, ' ');

  const renderIcon = () => {
    if (loading) {
      return (
        <svg 
          className={`animate-spin ${iconPosition === 'right' ? 'ml-2' : 'mr-2'} h-4 w-4`}
          fill="none" 
          viewBox="0 0 24 24"
        >
          <circle 
            className="opacity-25" 
            cx="12" 
            cy="12" 
            r="10" 
            stroke="currentColor" 
            strokeWidth="4"
          />
          <path 
            className="opacity-75" 
            fill="currentColor" 
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
      );
    }

    if (Icon) {
      return (
        <Icon 
          className={`h-4 w-4 ${iconPosition === 'right' ? 'ml-2' : 'mr-2'}`} 
        />
      );
    }

    return null;
  };

  return (
    <button
      type={type}
      className={baseClasses}
      onClick={onClick}
      disabled={disabled || loading}
      {...props}
    >
      {iconPosition === 'left' && renderIcon()}
      {children}
      {iconPosition === 'right' && renderIcon()}
    </button>
  );
};

export default Button;
