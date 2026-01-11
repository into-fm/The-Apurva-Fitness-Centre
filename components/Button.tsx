
import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
}

export const Button: React.FC<ButtonProps> = ({ 
  children, 
  variant = 'primary', 
  size = 'md',
  fullWidth = false, 
  className = '', 
  ...props 
}) => {
  // Updated to rounded-full for the specific aesthetic requested, or rounded-xl for a slightly squarer look
  const baseStyles = "rounded-xl font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 active:scale-95";
  
  const sizes = {
    sm: "px-4 py-2 text-xs",
    md: "px-5 py-2.5 text-sm",
    lg: "px-8 py-4 text-base"
  };

  const variants = {
    primary: "bg-[#c5a880] text-black hover:bg-[#b09670] shadow-[0_4px_14px_0_rgba(197,168,128,0.39)]",
    secondary: "bg-[#333] text-white hover:bg-[#444] border border-[#444]",
    danger: "bg-red-900/20 text-red-400 hover:bg-red-900/30 border border-red-900/50",
    outline: "border border-[#c5a880] text-[#c5a880] hover:bg-[#c5a880]/10"
  };

  return (
    <button 
      className={`${baseStyles} ${sizes[size]} ${variants[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};
